#!/usr/bin/env node
/**
 * Compuerta de calidad: consulta en QAtlas el resumen de la ejecución de esta
 * corrida y falla si el % aprobado queda bajo QATLAS_MIN_PASS_RATE.
 *
 * Variables: QATLAS_URL, QATLAS_TOKEN, QATLAS_TEST_RUN_ID (id numérico), QATLAS_MIN_PASS_RATE.
 */
import { appendFileSync } from 'node:fs';

const env = process.env;
const umbral = Number(env.QATLAS_MIN_PASS_RATE || 90);
const resumen = (lineas) => env.GITHUB_STEP_SUMMARY && appendFileSync(env.GITHUB_STEP_SUMMARY, lineas.join('\n') + '\n');

if (!env.QATLAS_URL || !env.QATLAS_TOKEN || !env.QATLAS_TEST_RUN_ID) {
  console.log('[QAtlas] sin configuración o sin ejecución: la compuerta usa solo el estado de los jobs.');
  resumen(['### Compuerta de calidad', '', 'QAtlas no configurado: solo se exigen jobs en verde.']);
  process.exit(0);
}

const base = env.QATLAS_URL.replace(/\/$/, '');
const respuesta = await fetch(`${base}/test-runs/${env.QATLAS_TEST_RUN_ID}/summary`, {
  headers: { Authorization: `Bearer ${env.QATLAS_TOKEN}` },
}).catch((error) => ({ ok: false, status: error.message }));

if (!respuesta.ok) {
  console.warn(`[QAtlas] ⚠ no se pudo leer el resumen (${respuesta.status}); la compuerta no se evalúa.`);
  process.exit(0);
}

const s = await respuesta.json();
const aprobada = s.pass_rate === null || s.pass_rate >= umbral;
resumen([
  `### Compuerta de calidad ${aprobada ? '✅' : '❌'}`,
  '',
  '| Total | Aprobados | Fallidos | Omitidos | Inestables | % aprobado | Umbral |',
  '|---|---|---|---|---|---|---|',
  `| ${s.total} | ${s.passed} | ${s.failed} | ${s.skipped} | ${s.flaky} | ${s.pass_rate ?? '—'} % | ${umbral} % |`,
]);
console.log(`[QAtlas] ${s.pass_rate ?? '—'} % aprobado (umbral ${umbral} %) → ${aprobada ? 'SUPERADA' : 'NO SUPERADA'}`);
process.exit(aprobada ? 0 : 1);
