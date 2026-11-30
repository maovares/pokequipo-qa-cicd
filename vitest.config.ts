import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Tres "proyectos" de Vitest = tres etapas distintas del pipeline:
//   unit      → lógica pura (dominio), sin DOM ni red. Etapa 1 (commit).
//   component → componentes React en jsdom, API mockeada con MSW. Etapa 2 (build e integración).
//   contract  → PokéAPI REAL validada con el esquema Zod. Etapa 2 (build e integración).
export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify('test') },
  test: {
    projects: [
      {
        extends: true,
        test: { name: 'unit', environment: 'node', include: ['tests/unit/**/*.test.ts'] },
      },
      {
        extends: true,
        test: {
          name: 'component',
          environment: 'jsdom',
          include: ['tests/componentes/**/*.test.tsx'],
          setupFiles: ['tests/componentes/setup.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'contract',
          environment: 'node',
          include: ['tests/contrato/**/*.test.ts'],
          testTimeout: 20_000,
          retry: 1,
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/dominio/**', 'src/api/**'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: { lines: 90, functions: 90, branches: 85 },
    },
  },
})
