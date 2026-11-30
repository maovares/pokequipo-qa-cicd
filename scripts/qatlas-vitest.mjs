#!/usr/bin/env node
/**
 * Envía a QAtlas los resultados de Vitest (unit, component, contract).
 *
 *   node scripts/qatlas-vitest.mjs reports/unit.json unit
 *
 * Usa la API de ingesta (POST /test-runs/ingest). Con el mismo QATLAS_RUN_ID
 * que usan los jobs de Playwright, todo el pipeline queda en UNA ejecución.
 *
 * Variables: QATLAS_URL, QATLAS_TOKEN, QATLAS_PROJECT (obligatorias),
 * QATLAS_RUN_ID, QATLAS_RUN_NAME, QATLAS_CREATE_MISSING_CASES, QATLAS_FAIL_ON_ERROR.
 *
 * Igual que el reporter de Playwright: si QAtlas no responde, avisa y NO rompe el job.
 */
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

const [archivo, etapa = 'vitest'] = process.argv.slice(2);
const env = process.env;
const verdadero = (v) => ['1', 'true', 'yes', 'si', 'sí'].includes(String(v ?? '').toLowerCase());
const avisar = (msg) => console.warn(`[QAtlas] ⚠ ${msg}`);
const fallar = (msg) => {
  if (verdadero(env.QATLAS_FAIL_ON_ERROR)) {
    console.error(`[QAtlas] ${msg}`);
    process.exit(1);
  }
  avisar(msg);
  process.exit(0);
};

if (!archivo) fallar('uso: node scripts/qatlas-vitest.mjs <reporte.json> <etapa>');
const faltan = ['QATLAS_URL', 'QATLAS_TOKEN', 'QATLAS_PROJECT'].filter((k) => !env[k]);
if (faltan.length) fallar(`configuración incompleta (${faltan.join(', ')}): no se envían resultados.`);

const ESTADOS = { passed: 'passed', failed: 'failed', skipped: 'skipped', pending: 'skipped', todo: 'skipped' };

let reporte;
try {
  reporte = JSON.parse(readFileSync(archivo, 'utf8'));
} catch (error) {
  fallar(`no se pudo leer ${archivo} (${error.message})`);
}

const archivoDe = new Map();
const resultados = reporte.testResults.flatMap((suite) =>
  suite.assertionResults.map((t) => ({
    // ID de automatización estable: "<etapa> › <describe> › <título>"
    automation_id: [etapa, ...t.ancestorTitles, t.title].join(' › '),
    title: t.title,
    status: ESTADOS[t.status] ?? 'skipped',
    error_message: t.failureMessages?.length
      ? `${relative(process.cwd(), suite.name)}\n${t.failureMessages.join('\n')}`.slice(0, 4000)
      : undefined,
    duration_ms: Math.round(t.duration ?? 0) || undefined,
    _archivo: relative(process.cwd(), suite.name),
    _errores: t.failureMessages ?? [],
  })),
);
for (const r of resultados) {
  archivoDe.set(r.automation_id, { archivo: r._archivo, errores: r._errores, duracion: r.duration_ms });
  delete r._archivo;
  delete r._errores;
}
if (resultados.length === 0) fallar('el reporte no trae pruebas');

const run = {
  name: env.QATLAS_RUN_NAME ?? `Vitest #${env.GITHUB_RUN_NUMBER ?? new Date().toISOString()}`,
  external_id: env.QATLAS_RUN_ID ?? (env.GITHUB_RUN_ID ? `gh-${env.GITHUB_RUN_ID}` : undefined),
  environment: env.QATLAS_ENVIRONMENT ?? (env.CI ? 'ci' : 'local'),
  branch: env.GITHUB_REF_NAME,
  commit_sha: env.GITHUB_SHA,
  build: env.GITHUB_RUN_NUMBER,
  ci_url: env.GITHUB_RUN_ID
    ? `${env.GITHUB_SERVER_URL ?? 'https://github.com'}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`
    : undefined,
};
for (const k of Object.keys(run)) if (!run[k]) delete run[k];

let respuesta;
try {
  respuesta = await fetch(`${env.QATLAS_URL.replace(/\/$/, '')}/test-runs/ingest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.QATLAS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      project: env.QATLAS_PROJECT,
      run,
      results: resultados,
      create_missing_cases: verdadero(env.QATLAS_CREATE_MISSING_CASES),
      create_bug_on_failure: verdadero(env.QATLAS_CREATE_BUG_ON_FAILURE),
    }),
  });
} catch (error) {
  fallar(`no se pudo contactar a QAtlas (${error.message})`);
}
if (!respuesta.ok) fallar(`QAtlas respondió ${respuesta.status}: ${(await respuesta.text()).slice(0, 500)}`);

const { summary: s, test_run: ejecucion, rows } = await respuesta.json();
const web = env.QATLAS_URL.replace(/\/api\/?$/, '');
console.log(
  `[QAtlas] ${etapa}: ${s.passed} aprobados, ${s.failed} fallidos, ${s.skipped} omitidos` +
    (s.unmatched ? `, ${s.unmatched} sin caso` : '') +
    (s.created_cases ? `, ${s.created_cases} casos creados` : '') +
    ` → ${web}/test-runs/${ejecucion.code}`,
);
for (const fila of rows.filter((r) => !r.matched)) console.log(`[QAtlas]   sin caso: ${fila.key}`);

// EVIDENCIA: un log por caso ejecutado, subido al paso que falló o, si pasó, al último
// paso del caso (QAtlas muestra la evidencia de una ejecución dentro de sus pasos).
const pasosDe = new Map((ejecucion.cases ?? []).map((c) => [c.id, c.step_results ?? []]));
const NOMBRE_ESTADO = { passed: 'APROBADO', failed: 'FALLIDO', skipped: 'OMITIDO (pendiente)' };
let evidencias = 0;
for (const fila of rows.filter((r) => r.matched && r.test_run_case_id)) {
  const resultado = resultados.find((r) => r.automation_id === fila.key);
  if (!resultado) continue;
  const extra = archivoDe.get(fila.key) ?? {};
  const pasos = pasosDe.get(fila.test_run_case_id) ?? [];
  const pasoFallido = pasos.find((p) => p.status === 'fallido');
  const paso = pasoFallido?.order ?? (pasos.length || 1);
  const log = [
    'EVIDENCIA DE EJECUCIÓN AUTOMATIZADA',
    '===================================',
    `Caso (ID de automatización): ${fila.key}`,
    `Código en QAtlas:            ${fila.test_case_code ?? '—'}`,
    `Etapa del pipeline:          ${etapa} (Vitest)`,
    `Archivo de prueba:           ${extra.archivo ?? '—'}`,
    `Resultado:                   ${NOMBRE_ESTADO[resultado.status] ?? resultado.status}`,
    `Duración:                    ${extra.duracion ?? 0} ms`,
    `Fecha (UTC):                 ${new Date().toISOString()}`,
    `Ambiente:                    ${run.environment ?? '—'}`,
    `Rama / commit:               ${run.branch ?? '—'} / ${run.commit_sha ?? '—'}`,
    `Corrida de CI:               ${run.ci_url ?? '—'}`,
    '',
    resultado.status === 'failed'
      ? `Detalle del fallo:\n${(extra.errores ?? []).join('\n').slice(0, 6000)}`
      : resultado.status === 'passed'
        ? 'Todas las verificaciones (expect) del caso se cumplieron con los datos de prueba de sus pasos.'
        : 'La prueba está pendiente de implementar (it.todo) o fue omitida.',
    '',
  ].join('\n');
  const nombre = `evidencia-${etapa}-${fila.test_case_code ?? fila.test_run_case_id}.txt`;
  const formulario = new FormData();
  formulario.append('entity_type', 'test_run_case');
  formulario.append('entity_id', String(fila.test_run_case_id));
  formulario.append('step_order', String(paso));
  formulario.append('file', new Blob([log], { type: 'text/plain' }), nombre);
  try {
    const subida = await fetch(`${env.QATLAS_URL.replace(/\/$/, '')}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.QATLAS_TOKEN}` },
      body: formulario,
    });
    if (subida.ok) evidencias += 1;
    else avisar(`no se pudo subir la evidencia de "${fila.key}" (${subida.status})`);
  } catch (error) {
    avisar(`no se pudo subir la evidencia de "${fila.key}" (${error.message})`);
  }
}
console.log(`[QAtlas] ${etapa}: ${evidencias} evidencias (log por caso) adjuntas.`);

// Deja el id de la ejecución como salida del job, para la compuerta de calidad.
if (env.GITHUB_OUTPUT) {
  const { appendFileSync } = await import('node:fs');
  appendFileSync(env.GITHUB_OUTPUT, `qatlas_run_id=${ejecucion.id}\nqatlas_run_code=${ejecucion.code}\n`);
}
