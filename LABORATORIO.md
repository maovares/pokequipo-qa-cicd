# Lab guide · QA en un pipeline CI/CD

Guía paso a paso de **Lab A** (sesión 1) y **Lab B** (sesión 2). Cada paso termina con un **checkpoint** ✅: no sigas al siguiente hasta cumplirlo.

Los nombres de botones, menús, jobs y workflows están **tal como aparecen en GitHub y en QAtlas** (en inglés). Si tu QAtlas está en español, el nombre equivalente va entre paréntesis.

**Qué necesitas:** cuenta de GitHub, Git, Node 22 o superior, un editor y tu cuenta de QAtlas (te la da el profesor).

**Qué vas a entregar:** ver [Deliverables](#deliverables--entrega) al final.

### Glosario rápido

| Término | Qué es aquí |
|---|---|
| **Workflow** | Archivo en `.github/workflows/`: `Quality pipeline`, `Rollback`, `Sync test cases to QAtlas` |
| **Workflow run** / **pipeline run** | Una ejecución del workflow (tiene un `run_id` en su URL) |
| **Stage** | Grupo de jobs: `1 · Commit`, `2 · Integration`, `3 · Pre-deploy`, `4 · Deploy`, `5 · Post-deploy` |
| **Job** / **step** | Un job corre en una máquina limpia; un step es un comando dentro del job |
| **Artifact** | Archivo que un job guarda: `dist`, `e2e-report`, `regression-report`… |
| **Required status checks** | Jobs que deben estar en verde para poder hacer merge de un pull request |
| **Test case** (caso de prueba) | El diseño de la prueba en QAtlas: objective, preconditions, steps con test data y expected result |
| **Test run** (ejecución) | Lo que crea cada pipeline run en QAtlas, con el resultado y la evidence de cada test case |
| **Defect** (defecto) | Lo que QAtlas abre automáticamente cuando falla un E2E test |

---

## Lab A · Quality from the first commit (60 min)

### A0 · Setup del fork (15 min)

1. Abre el repositorio del curso y pulsa **Fork**. **Desmarca "Copy the `main` branch only"**: necesitas las branches `bug/*` y `feature/*`.
2. Clónalo e instala:
   ```bash
   git clone https://github.com/<tu-usuario>/pokequipo-qa-cicd.git
   cd pokequipo-qa-cicd
   npm ci
   npx playwright install chromium
   npm run dev        # http://localhost:5173 — prueba la app
   ```
3. En tu fork, en GitHub:
   - **Actions** → *I understand my workflows, go ahead and enable them*.
   - **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. En QAtlas: **Profile → API tokens → New token** (*Perfil → Tokens de API*), **Scope: Ingest only (CI)**, proyecto **POKE** → **Create token**. Cópialo: solo se muestra una vez.
5. En tu fork: **Settings → Secrets and variables → Actions**:

   | Name | Pestaña | Value |
   |---|---|---|
   | `QATLAS_TOKEN` | **Secrets** → *New repository secret* | el token del paso 4 |
   | `QATLAS_URL` | **Variables** → *New repository variable* | la URL que te dio el profesor (termina en `/api`) |
   | `QATLAS_PROJECT` | **Variables** | `POKE` |

   > El token es una credencial: **nunca** lo pegues en el código, en un commit, en un issue ni en un chat.
6. **Actions → Quality pipeline → Run workflow** (branch `main`).

✅ **Checkpoint:** los 11 jobs en verde, la app publicada en `https://<tu-usuario>.github.io/pokequipo-qa-cicd/` y, en QAtlas → **Test Runs** (*Ejecuciones*), un test run con tu usuario de GitHub: `<tu-usuario> · main · #1`.

**Explora (5 min):** abre un job y lee sus steps; en el **Summary** del run descarga el artifact `e2e-report` y abre `index.html`; en QAtlas abre tu test run, un test case E2E, y mira el screenshot de cada step.

---

### A1 · Your unit test (10 min)

El test case ya está **diseñado** en QAtlas: en **Test Cases** busca *"Gyarados (Agua/Volador) recibe ×4 de Eléctrico"* y lee su objective, su test technique y sus steps (action, test data, expected result). Tu trabajo es **automatizarlo** siguiendo esos steps.

1. Crea una branch: `git switch -c lab/a1-gyarados`
2. En `tests/unit/debilidades.test.ts`, cambia el `it.todo(...)` por un `it(...)` **con el mismo título** que verifique los dos steps del test case.
3. Córrelo: `npm run test:unit`
4. **Comprueba que tu test sirve:** cambia temporalmente el `*` por `+` en `multiplicadorContra` (`src/dominio/debilidades.ts`). Tu test debe fallar. Deshaz el cambio.
5. `npm run qatlas:check` (traceability) y `npm run lint`.
6. Commit, push y abre un **pull request** hacia `main` **de tu fork** (*base repository*: el tuyo, no el del curso).

✅ **Checkpoint:** el pull request tiene todos los checks en verde y, en QAtlas, ese test case pasa de *Skipped* a *Passed* en el test run de tu PR, con su log de evidence.

> ¿Por qué el título tiene que ser idéntico? Porque es el **automation ID** que enlaza el test con su test case en QAtlas. Si lo cambias, `qatlas:check` falla en el job `1 · Commit › Lint, types & traceability`.

---

### A2 · Your component test (10 min)

Test case en QAtlas: *"muestra un error cuando no hay conexión con la PokéAPI"*.

1. En `tests/componentes/App.test.tsx`, implementa el `it.todo` del bloque **Búsqueda**:
   - simula que no hay red: `servidor.use(http.get('https://pokeapi.co/api/v2/pokemon/:nombre', () => HttpResponse.error()))`;
   - busca un Pokémon y verifica que la alerta diga **"No se pudo conectar con la PokéAPI"**.
2. `npm run test:component`
3. Agrégalo al mismo pull request o a uno nuevo.

✅ **Checkpoint:** checks en verde y el test case *Passed* en QAtlas.

---

### A3 · Seeded bug #1: `bug/multiplicador` (10 min)

Alguien "simplificó" el cálculo con dos tipos.

1. Abre un pull request de `bug/multiplicador` → `main` (en tu fork). **No hagas merge.**
2. Mira qué job falla y lee su log.
3. Responde en la descripción del PR (usa el template):
   - ¿Qué stage lo atrapó? ¿Qué tests fallaron y con qué test data?
   - ¿Por qué pasó `1 · Commit › Lint, types & traceability`?
   - ¿Qué test technique lo detectó? (pista: mira la decision table del test case en QAtlas)
4. Corrige el bug **en esa misma branch** y verifica que los checks vuelvan a verde.

✅ **Checkpoint:** PR en verde, con la root cause explicada.

---

### A4 · Seeded bug #2: `bug/contrato` (15 min)

Alguien decidió "usar siempre el arte oficial" como imagen.

1. Abre un pull request de `bug/contrato` → `main`.
2. Observa: `Unit tests` y `Component tests` **pasan**; falla `2 · Integration › API contract`.
3. Revisa el diff completo (**Files changed**: código, `tests/fixtures/*.json` y un unit test) y responde:
   - ¿Por qué los tests con mocks (MSW) y fixtures no lo detectaron?
   - ¿Qué hizo el autor con el unit test para que "pasara"? ¿Es válido?
   - ¿Qué dice el log del contract test sobre el campo que falta?
4. Corrige la branch: revierte el schema, el mapeo, los fixtures y el test.

✅ **Checkpoint:** PR en verde y una explicación de por qué el contract testing contra la API real es un stage distinto de los tests con mocks.

---

## Lab B · Ship with confidence (70 min)

### B1 · Branch protection (10 min)

1. En tu fork: **Settings → Rules → Rulesets → New ruleset → New branch ruleset**:
   - **Enforcement status: Active**; **Target branches → Add target → Include default branch** (`main`);
   - **Require a pull request before merging**;
   - **Require status checks to pass** → **Add checks**: todos los jobs de los stages 1 a 3 (`1 · Commit › Lint, types & traceability`, `1 · Commit › Unit tests`, `2 · Integration › …`, `3 · Pre-deploy › …`).
   - **No** agregues `4 · Deploy › GitHub Pages` ni `5 · Post-deploy › Smoke tests (production)`: en un pull request no corren y el PR quedaría bloqueado.
2. Intenta `git push` directo a `main` con un cambio trivial: GitHub debe rechazarlo.

✅ **Checkpoint:** captura del ruleset y del push rechazado.

---

### B2 · Your E2E test (20 min)

Test case en QAtlas: *"armar un equipo completo de seis"*. Tiene 3 steps: **"Abrir la aplicación"**, **"Agregar seis Pokémon"**, **"Buscar a lucario"**.

1. En `e2e/flujos.spec.ts`, cambia `test.fixme` por `test` e impleméntalo con `paso(page, '<título del step>', …)`: **un `paso` por cada step del test case, con el mismo título**. Usa los helpers de `e2e/soporte.ts` (`abrir`, `agregar`, `buscar`).
2. Agrégale `{ tag: '@regression' }` para que también corra en la regression suite.
3. Córrelo en local:
   ```bash
   npm run build
   npm run test:e2e
   npx playwright show-report
   ```
4. Pull request → `main`.

✅ **Checkpoint:** en QAtlas, tu test run muestra ese test case *Passed* **con un screenshot en cada uno de sus 3 steps** y el `trace.zip`.

---

### B3 · Seeded bug #3: `bug/ui` (15 min)

1. Pull request de `bug/ui` → `main`. Falla `3 · Pre-deploy › Regression tests` (y tu E2E test de B2, si ya hiciste merge).
2. Investiga la evidence:
   - el Playwright report (artifact `regression-report`): mensaje, step y línea;
   - el **trace**: `npx playwright show-trace trace.zip`;
   - en QAtlas: el step que falló con su screenshot, y el **defect** creado automáticamente.
3. Responde: ¿por qué pasaron `Unit tests` y `Component tests`? ¿Qué test technique apunta justo a este error?
4. Corrige y vuelve a correr. En QAtlas, cierra el defect dejando como evidence el test run aprobado.

✅ **Checkpoint:** PR en verde y defect cerrado con evidence.

---

### B4 · Deploy (5 min)

1. Haz merge de tus pull requests en verde de A1, A2 y B2 (y de las correcciones de los bugs, si quieres).
2. Mira el workflow run en `main`: después del `Quality gate` corren `4 · Deploy › GitHub Pages` y `5 · Post-deploy › Smoke tests (production)`.
3. **Anota el `run_id` de este run verde**: el número al final de su URL (`…/actions/runs/<run_id>`). Lo necesitas en B5.

✅ **Checkpoint:** smoke tests en verde y el footer de tu sitio muestra la versión (commit) que acabas de desplegar.

---

### B5 · Rollback en vivo (20 min)

1. Abre un pull request de `feature/etiqueta-entorno` → `main`. Todo pasa. Haz merge.
2. En el run de `main`: el deploy funciona, pero **los smoke tests fallan**. Abre tu sitio: página en blanco. Abre la consola del navegador (F12) y lee el error.
3. **Restaura production:** **Actions → Rollback → Run workflow** → `run_id` de B4.
4. Verifica: el job `Rollback › Smoke tests` queda en verde y tu sitio vuelve a funcionar, con la versión de B4 en el footer.
5. **Roll-forward:** corrige `src/entorno.ts` en una branch nueva (que no falle con un dominio desconocido), pull request, pipeline completo, merge.
6. Discute y responde:
   - ¿Por qué ningún stage antes del deploy lo detectó?
   - ¿Qué lo habría detectado antes? Activa `"noUncheckedIndexedAccess": true` en `tsconfig.app.json` y corre `npm run typecheck`.
   - ¿Rollback o roll-forward? ¿Cuándo cada uno?

✅ **Checkpoint:** el run de **Rollback** en verde y, después, el roll-forward desplegado.

---

## Deliverables / entrega

Un documento corto (o el README de tu fork) con los links y respuestas:

| # | Evidence | Peso |
|---|---|---|
| 1 | Link a un pipeline run verde con todos los stages | 15 % |
| 2 | Pull request(s) con A1, A2 y B2 resueltos (tests significativos, no triviales) | 25 % |
| 3 | Un pull request por seeded bug (#1, #2, #3) con root cause, stage que lo atrapó y regression test | 20 % |
| 4 | Captura del ruleset y de un PR bloqueado y luego aprobado | 10 % |
| 5 | Run del workflow Rollback y smoke tests en verde después; roll-forward | 15 % |
| 6 | En QAtlas: tus test runs con evidence y el defect del bug #3 cerrado | 10 % |
| 7 | Reflexión (½ página): ¿QA frena o acelera la entrega? Con datos de tu pipeline | 5 % |

## Troubleshooting / problemas frecuentes

| Síntoma | Causa probable |
|---|---|
| No aparecen las branches `bug/*` | Hiciste fork solo de `main`. Agrega el remote del curso: `git remote add curso <url>` y `git fetch curso`, luego `git push origin curso/bug/ui:refs/heads/bug/ui` (igual con las demás). |
| El job `4 · Deploy › GitHub Pages` falla con "Pages not enabled" | Falta **Settings → Pages → Source: GitHub Actions**. |
| `[QAtlas] configuración incompleta` en los logs | Falta el secret o alguna variable, o el token quedó en *Variables* en vez de *Secrets*. |
| `[QAtlas] … 403` | Tu token no tiene acceso al proyecto POKE o tu usuario no es miembro: avisa al profesor. |
| `Trazabilidad: prueba sin caso…` | Cambiaste el título de un test: debe coincidir con su test case en QAtlas. |
| El PR queda en *Expected — Waiting for status to be reported* | Agregaste como required checks los jobs de deploy o smoke tests (solo corren en `main`). |
| El quality gate dice 9x % sin fallos | Los test cases pendientes (TODO) cuentan como *Skipped*. Al resolver A1, A2 y B2 sube. |
