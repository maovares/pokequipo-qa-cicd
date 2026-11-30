// Lighthouse CI: rendimiento, accesibilidad y buenas prácticas del build.
// Los umbrales son la "compuerta" de esta etapa: si bajan, el job falla.
const basePath = process.env.BASE_PATH ?? '/';

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'npx vite preview --port 4175 --strictPort',
      startServerReadyPattern: 'Local',
      url: [`http://localhost:4175${basePath}`],
      numberOfRuns: 3,
      settings: { preset: 'desktop' },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.85 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
        'total-byte-weight': ['warn', { maxNumericValue: 400_000 }],
      },
    },
    upload: { target: 'filesystem', outputDir: 'reports/lighthouse' },
  },
};
