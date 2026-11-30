#!/usr/bin/env node
/**
 * Sincroniza el diseño de pruebas (qatlas/requisitos.json + qatlas/casos.json) con QAtlas.
 *
 *   node scripts/qatlas-sync.mjs --check     # sin red: ¿cada prueba tiene su caso y cada caso su prueba?
 *   node scripts/qatlas-sync.mjs --dry-run   # muestra qué crearía/actualizaría, sin escribir
 *   node scripts/qatlas-sync.mjs             # crea o actualiza requisitos y casos en QAtlas
 *
 * Variables: QATLAS_URL, QATLAS_TOKEN (rol Test Manager en el proyecto), QATLAS_PROJECT.
 *
 * - Requisitos: se emparejan por título.
 * - Casos: se emparejan por ID de automatización y se ACTUALIZAN en su lugar (mismo código).
 * - Un caso automatizado de QAtlas cuyo ID ya no existe en el catálogo pasa a "obsoleto"
 *   (no se borra: las ejecuciones pasadas lo siguen referenciando).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const args = new Set(process.argv.slice(2));
const env = process.env;
const leer = (ruta) => JSON.parse(readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8'));

// ───────────────────────────── catálogo ─────────────────────────────
const { requisitos } = leer('qatlas/requisitos.json');
const { grupos } = leer('qatlas/casos.json');

const casos = grupos.flatMap((g) =>
  g.casos.map((c) => ({
    ...c,
    automationId: g.prefijo ? `${g.prefijo} › ${c.id}` : c.id,
    grupo: g,
  })),
);

function descripcion(c) {
  const g = c.grupo;
  return [
    `Objetivo: ${c.objetivo}`,
    '',
    `Nivel de prueba (ISTQB): ${g.nivel}`,
    `Tipo de prueba: ${g.tipo}`,
    `Técnica de diseño: ${c.tecnica}`,
    `Etapa del pipeline: ${g.etapa}`,
    `Herramienta: ${g.herramienta}`,
    c.archivo ? `Archivo: ${c.archivo}` : null,
    c.laboratorio ? `Laboratorio: lo implementa el estudiante (paso ${c.laboratorio} de la guía).` : null,
  ]
    .filter((linea) => linea !== null)
    .join('\n');
}

function etiquetas(c) {
  const g = c.grupo;
  const etapa = g.etapa.split('›')[0].trim().replace(/\s*·\s*/, '-').toLowerCase().replace(/\s+/g, '-');
  const slug = (texto) =>
    texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[(,+]/)[0].trim().replace(/\s+/g, '-');
  return [`etapa:${etapa}`, `nivel:${slug(g.nivel)}`, `tecnica:${slug(c.tecnica)}`, c.laboratorio ? 'laboratorio' : null]
    .filter(Boolean);
}

// ───────────────────────────── --check ─────────────────────────────
function idsDeLasPruebas() {
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const vitest = JSON.parse(execFileSync(npx, ['vitest', 'list', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  const deVitest = vitest.map((t) => t.name.replace(/^/, `${t.projectName ?? ''} > `))
    .map((nombre) => nombre.split(' > ').filter(Boolean).join(' › '));
  const playwright = JSON.parse(
    execFileSync(npx, ['playwright', 'test', '--list', '--reporter=json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }),
  );
  const dePlaywright = [];
  const recorrer = (suite, bloques) => {
    const titulo = suite.title && !suite.title.endsWith('.ts') ? [...bloques, suite.title] : bloques;
    for (const spec of suite.specs ?? []) dePlaywright.push([...titulo, spec.title].join(' › '));
    for (const hija of suite.suites ?? []) recorrer(hija, titulo);
  };
  for (const suite of playwright.suites) recorrer(suite, []);
  return new Set([...deVitest, ...dePlaywright]);
}

function revisar() {
  const pruebas = idsDeLasPruebas();
  const catalogo = new Set(casos.map((c) => c.automationId));
  const sinCaso = [...pruebas].filter((id) => !catalogo.has(id));
  // Los casos del laboratorio pueden estar todavía como it.todo (vitest list no los incluye).
  const pendientes = new Set(casos.filter((c) => c.laboratorio).map((c) => c.automationId));
  const sinPrueba = [...catalogo].filter((id) => !pruebas.has(id) && !pendientes.has(id));
  const idsRequisitos = new Set(requisitos.map((r) => r.id));
  const problemas = [
    ...sinCaso.map((id) => `prueba sin caso en qatlas/casos.json: ${id}`),
    ...sinPrueba.map((id) => `caso sin prueba automatizada: ${id}`),
    ...casos.filter((c) => !idsRequisitos.has(c.requisito)).map((c) => `requisito inexistente (${c.requisito}) en: ${c.automationId}`),
    ...casos.filter((c) => !c.pasos?.length || c.pasos.length > 8).map((c) => `debe tener entre 1 y 8 pasos: ${c.automationId}`),
    ...casos.filter((c) => c.pasos?.some((p) => !p.accion || !p.esperado)).map((c) => `paso sin acción o sin resultado esperado: ${c.automationId}`),
  ];
  if (problemas.length) {
    console.error(`Trazabilidad: ${problemas.length} problema(s)\n - ${problemas.join('\n - ')}`);
    process.exit(1);
  }
  console.log(`Trazabilidad OK: ${pruebas.size} pruebas ↔ ${catalogo.size} casos ↔ ${requisitos.length} requisitos.`);
}

if (args.has('--check')) {
  revisar();
  process.exit(0);
}

// ───────────────────────────── sincronización ─────────────────────────────
const faltan = ['QATLAS_URL', 'QATLAS_TOKEN', 'QATLAS_PROJECT'].filter((k) => !env[k]);
if (faltan.length) {
  console.error(`Faltan variables: ${faltan.join(', ')}`);
  process.exit(1);
}
const base = env.QATLAS_URL.replace(/\/$/, '');
const seco = args.has('--dry-run');

async function api(metodo, ruta, cuerpo) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${env.QATLAS_TOKEN}`, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!respuesta.ok) throw new Error(`${metodo} ${ruta} → ${respuesta.status}: ${(await respuesta.text()).slice(0, 400)}`);
  return respuesta.status === 204 ? null : respuesta.json();
}

async function todos(ruta) {
  const filas = [];
  for (let pagina = 1; ; pagina += 1) {
    const sep = ruta.includes('?') ? '&' : '?';
    const datos = await api('GET', `${ruta}${sep}page[number]=${pagina}&page[size]=100`);
    filas.push(...datos.data);
    if (filas.length >= datos.meta.total || datos.data.length === 0) return filas;
  }
}

const proyectos = await api('GET', '/projects/me');
const proyecto = proyectos.find((p) => p.code === env.QATLAS_PROJECT);
if (!proyecto) throw new Error(`No tienes acceso al proyecto ${env.QATLAS_PROJECT}`);
console.log(`Proyecto ${proyecto.code} (#${proyecto.id})${seco ? ' — simulación, no se escribe nada' : ''}`);

// 1. Requisitos
const requisitosQAtlas = await todos(`/requirements?project_id=${proyecto.id}`);
const idRequisito = new Map();
for (const r of requisitos) {
  const cuerpo = {
    title: r.titulo,
    format: 'historia_usuario',
    role: r.rol,
    i_want: r.quiero,
    so_that: r.para,
    acceptance_criteria: r.criterios_aceptacion,
    priority: r.prioridad,
    status: 'aprobado',
  };
  const existente = requisitosQAtlas.find((q) => q.title === r.titulo);
  if (existente) {
    if (!seco) await api('PATCH', `/requirements/${existente.id}`, cuerpo);
    idRequisito.set(r.id, existente.id);
    console.log(`  requisito actualizado  ${existente.code}  ${r.titulo}`);
  } else {
    const creado = seco ? { id: -1, code: '(nuevo)' } : await api('POST', '/requirements', { project_id: proyecto.id, ...cuerpo });
    idRequisito.set(r.id, creado.id);
    console.log(`  requisito creado       ${creado.code}  ${r.titulo}`);
  }
}

// 2. Casos de prueba
const casosQAtlas = await todos(`/test-cases?project_id=${proyecto.id}`);
const porAutomatizacion = new Map(casosQAtlas.filter((c) => c.automation_id).map((c) => [c.automation_id, c]));
let creados = 0;
let actualizados = 0;
for (const c of casos) {
  const cuerpo = {
    title: c.automationId.split(' › ').pop(),
    description: descripcion(c),
    preconditions: c.grupo.precondiciones,
    steps: c.pasos.map((p, i) => ({ order: i + 1, action: p.accion, expected_result: p.esperado, test_data: p.datos ?? null })),
    priority: c.prioridad,
    status: 'listo',
    category: c.grupo.categoria,
    execution_type: 'automatizado',
    requirement_ids: [idRequisito.get(c.requisito)].filter((id) => id > 0),
    tags: etiquetas(c),
    automation_id: c.automationId,
  };
  const existente = porAutomatizacion.get(c.automationId);
  if (existente) {
    if (!seco) await api('PATCH', `/test-cases/${existente.id}`, cuerpo);
    actualizados += 1;
    console.log(`  caso actualizado  ${existente.code}  ${c.automationId}`);
  } else {
    const creado = seco ? { code: '(nuevo)' } : await api('POST', '/test-cases', { project_id: proyecto.id, ...cuerpo });
    creados += 1;
    console.log(`  caso creado       ${creado.code}  ${c.automationId}`);
  }
}

// 3. Casos automatizados que ya no están en el catálogo → obsoletos (no se borran).
const vigentes = new Set(casos.map((c) => c.automationId));
let obsoletos = 0;
for (const viejo of casosQAtlas.filter((c) => c.automation_id && !vigentes.has(c.automation_id) && c.status !== 'obsoleto')) {
  if (!seco) await api('PATCH', `/test-cases/${viejo.id}`, { status: 'obsoleto', tags: [...new Set([...(viejo.tags ?? []), 'reemplazado'])] });
  obsoletos += 1;
  console.log(`  caso obsoleto     ${viejo.code}  ${viejo.automation_id}`);
}

console.log(`Listo: ${requisitos.length} requisitos; casos: ${creados} creados, ${actualizados} actualizados, ${obsoletos} marcados obsoletos.`);
