import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { abrir, agregar, expect, paso, test } from './soporte';

// ACCESIBILIDAD automatizada con axe-core (WCAG 2.1 A y AA).
// Detecta una parte de los problemas; el resto requiere revisión humana.
async function sinViolaciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  // Evidencia: el informe de axe (reglas revisadas y violaciones) queda adjunto al paso.
  await test.info().attach('informe axe', {
    body: JSON.stringify({ revisadas: resultado.passes.map((r) => r.id), violaciones: resultado.violations }, null, 2),
    contentType: 'application/json',
  });
  expect(resultado.violations).toEqual([]);
}

test.describe('Accesibilidad', { tag: '@a11y' }, () => {
  test('la página inicial no tiene violaciones WCAG AA', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Analizar con axe (WCAG 2.1 AA)', () => sinViolaciones(page));
  });

  test('la vista con resultado y equipo no tiene violaciones WCAG AA', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Agregar a charizard, gyarados y bulbasaur', () =>
      agregar(page, 'charizard', 'gyarados', 'bulbasaur'),
    );
    await paso(page, 'Analizar con axe (WCAG 2.1 AA)', () => sinViolaciones(page));
  });
});
