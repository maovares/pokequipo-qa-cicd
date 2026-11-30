# PokéQuipo · QA en un pipeline CI/CD

Arma tu equipo Pokémon de seis y descubre sus debilidades. La app es pequeña a propósito: lo importante es el **pipeline de calidad** que la rodea.

Material de laboratorio del curso *Aseguramiento de la Calidad del Software* (Tecnológico de Costa Rica).

**→ Lab guide paso a paso: [LABORATORIO.md](LABORATORIO.md)**

## El pipeline (Quality pipeline)

```
 1 · COMMIT                 2 · INTEGRATION              3 · PRE-DEPLOY                     4 · DEPLOY       5 · POST-DEPLOY
┌──────────────────────┐   ┌─────────────────┐         ┌─────────────────────────────┐
│ Lint, types &        │─┐ │ API contract    │─┐       │ E2E tests                   │─┐
│ traceability         │ ├▶└─────────────────┘ ├▶Build▶│ Regression tests            │ ├▶ Quality ▶ GitHub Pages ▶ Smoke tests
└──────────────────────┘ │ ┌─────────────────┐ │       │ Performance & accessibility │─┘  gate                    (production)
┌──────────────────────┐ │ │ Component tests │─┘       └─────────────────────────────┘
│ Unit tests           │─┘ └─────────────────┘
└──────────────────────┘    Todos los resultados ──▶ QAtlas (un test run por pipeline run)
```

Los nombres de esta tabla son los mismos que ves en **Actions** y los que eliges como *required status checks*.

| Stage | Job | Qué prueba | Tool | Archivo(s) |
|---|---|---|---|---|
| 1 · Commit | `Lint, types & traceability` | Static analysis, reglas de accesibilidad en JSX, type check; cada test con su test case y su requirement | oxlint, TypeScript, `qatlas:check` | `.oxlintrc.json`, `qatlas/` |
| | `Unit tests` | Lógica pura: tabla de tipos, debilidades, reglas del equipo | Vitest + coverage | `tests/unit/` |
| 2 · Integration | `API contract` | Que la **PokéAPI real** siga entregando lo que la app espera | Vitest + Zod | `tests/contrato/`, `src/api/esquemas.ts` |
| | `Component tests` | La UI integrada con el dominio, con la red simulada | Testing Library + MSW | `tests/componentes/` |
| | `Build` | Compila **una vez**; ese artifact se prueba y se despliega | Vite | `vite.config.ts` |
| 3 · Pre-deploy | `E2E tests` | Flujos críticos de punta a punta | Playwright `@e2e` | `e2e/flujos.spec.ts` |
| | `Regression tests` | Lo que ya funcionaba y no debe romperse | Playwright `@regression` | `e2e/regresion.spec.ts` |
| | `Performance & accessibility` | WCAG 2.1 AA y performance budget | axe-core, Lighthouse CI | `e2e/accesibilidad.spec.ts`, `lighthouserc.cjs` |
| | `Quality gate` | Pass rate del test run en QAtlas ≥ threshold | QAtlas API | `scripts/qatlas-gate.mjs` |
| 4 · Deploy | `GitHub Pages` | Publica el artifact (solo `main`) | GitHub Actions | `.github/workflows/pipeline.yml` |
| 5 · Post-deploy | `Smoke tests (production)` | ¿Está vivo, es la versión esperada y funciona con la API real? | Playwright `@smoke` | `e2e/smoke.spec.ts` |
| Manual | Workflow `Rollback` | Re-despliega el artifact de un run verde y lo valida con smoke tests | GitHub Actions | `.github/workflows/rollback.yml` |

**Artifacts** de cada run: `coverage`, `dist`, `e2e-report`, `regression-report`, `quality-report`, `smoke-report`.

## Empezar

Necesitas Node 22 o superior.

```bash
npm ci
npm run dev            # http://localhost:5173
```

### Correr cada etapa en tu máquina

```bash
npm run lint           # 1 · análisis estático
npm run typecheck      # 1 · tipos
npm run test:unit      # 1 · unitarias + cobertura (coverage/index.html)
npm run test:contract  # 2 · contrato contra la PokéAPI real
npm run test:component # 2 · componentes con MSW
npm run build          # 2 · artefacto en dist/

npx playwright install chromium   # solo la primera vez
npm run test:e2e       # 3 · E2E sobre el build
npm run test:regression
npm run test:a11y
npm run lhci           # 3 · Lighthouse (requiere Google Chrome)

npm run verify         # todo lo anterior salvo contrato y Lighthouse
npx playwright show-report        # ver el reporte HTML, con trace y video de los fallos
```

## Configurar tu fork

1. **Fork** de este repositorio en tu cuenta.
2. **Actions** → *I understand my workflows, go ahead and enable them*.
3. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Settings → Secrets and variables → Actions**:

   | Nombre | Tipo | Valor |
   |---|---|---|
   | `QATLAS_TOKEN` | Secret | Tu token de QAtlas (Profile → API tokens → Scope: *Ingest only (CI)*) |
   | `QATLAS_URL` | Variable | La URL del API de QAtlas que te dio tu profesor (termina en `/api`) |
   | `QATLAS_PROJECT` | Variable | `POKE` |

5. Ejecuta el pipeline: **Actions → Quality pipeline → Run workflow**.

Sin el token de QAtlas el pipeline funciona igual; solo no reporta resultados.

### Variables opcionales

| Variable | Por defecto | Para qué |
|---|---|---|
| `QATLAS_MIN_PASS_RATE` | `90` | Threshold del quality gate (%) |
| `QATLAS_CREATE_BUG_ON_FAILURE` | `1` | Abrir un defecto en QAtlas por cada prueba E2E que falle |
| `QATLAS_CREATE_MISSING_CASES` | `0` | Crear en QAtlas los casos que no existan (requiere rol Test Manager) |

## Diseño de pruebas (ISTQB) y evidencia

El diseño de pruebas vive **en el repositorio**, versionado como el código:

- `qatlas/requisitos.json`: historias de usuario con criterios de aceptación.
- `qatlas/casos.json`: un caso por prueba automatizada, con objetivo, nivel y tipo de prueba (ISTQB), técnica de diseño (partición de equivalencia, valores límite, tabla de decisión…), precondiciones, requisito y **pasos** (acción, datos de prueba y resultado esperado).
- `npm run qatlas:check` (fase 1 del pipeline) falla si una prueba no tiene caso, si un caso no tiene prueba o si un caso no tiene requisito o pasos.
- El workflow **Sync test cases to QAtlas** (manual, rol Test Manager) publica el catálogo en QAtlas.

En las pruebas E2E, **cada `paso(...)` es un paso del caso**: mismo título, mismo orden. Cada paso deja una **captura** como evidencia de ese paso en QAtlas, y cada prueba sube además su **trace** (reprodúcelo con `npx playwright show-trace`). El video está apagado; actívalo con `E2E_VIDEO=on`. Las pruebas de Vitest (sin pantalla) suben un **log de evidencia** por caso.

## Trazabilidad con QAtlas

Cada prueba se relaciona con un **caso de prueba** de QAtlas por su *ID de automatización*:

- Vitest: `<etapa> › <describe> › <título>`, por ejemplo `unit › calcularDebilidades › Pikachu (Eléctrico) solo es débil a Tierra`.
- Playwright: `<describe> › <título>`, por ejemplo `Regresión › no permite agregar un séptimo miembro`.
- También puedes fijar el caso explícitamente:
  `test.info().annotations.push({ type: 'qatlas', description: 'POKE-TC-12' })`.

Cada corrida del pipeline crea **una ejecución** con tu usuario de GitHub, la rama y el número de corrida, y **todas** las pruebas suben evidencia al paso correspondiente (capturas y trace en E2E; log en Vitest).

## Estructura

```
src/
  dominio/      lógica pura (tipos, debilidades, equipo): lo más fácil y barato de probar
  api/          cliente de la PokéAPI y su contrato (Zod)
  componentes/  UI en React
  hooks/        estado del equipo (con localStorage)
tests/
  unit/         Vitest, sin DOM ni red
  componentes/  Vitest + jsdom + Testing Library + MSW
  contrato/     Vitest contra la API real
  fixtures/     respuestas reales de la PokéAPI, guardadas (datos de prueba deterministas)
e2e/            Playwright: e2e, regresión, accesibilidad y smoke
scripts/        integración con QAtlas (ingesta de Vitest y compuerta de calidad)
qatlas/         reporter de Playwright para QAtlas
.github/        pipeline, rollback y la acción "preparar"
```

## Créditos

Datos e imágenes: [PokéAPI](https://pokeapi.co). Pokémon y sus nombres son marcas de Nintendo, Creatures Inc. y GAME FREAK inc.; este es un proyecto educativo sin fines de lucro.
