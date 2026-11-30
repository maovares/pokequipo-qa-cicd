import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

// Dos modos:
//  - Sin BASE_URL: levanta `vite preview` del build (dist/) y prueba ahí. Etapa 3 (pre-despliegue).
//  - Con BASE_URL: prueba el sitio YA desplegado (smoke). Etapa 4 (post-despliegue).
const basePath = process.env.BASE_PATH ?? '/';
const baseURL = process.env.BASE_URL ?? `http://localhost:4173${basePath}`;
const enCI = Boolean(process.env.CI);

const reporter: ReporterDescription[] = [
  [enCI ? 'github' : 'list'],
  ['html', { open: 'never' }],
  ['junit', { outputFile: 'reports/playwright-junit.xml' }],
];
// Reporte a QAtlas solo si hay token (en el CI, como secret).
if (process.env.QATLAS_TOKEN) {
  reporter.push(['./qatlas/qatlas-reporter.cjs', { attachments: 'failed' }]);
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: enCI,
  retries: enCI ? 1 : 0,
  reporter,
  use: {
    baseURL,
    locale: 'es-CR',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npx vite preview --port 4173 --strictPort',
        url: baseURL,
        reuseExistingServer: !enCI,
        timeout: 60_000,
      },
});
