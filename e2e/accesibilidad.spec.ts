import AxeBuilder from '@axe-core/playwright';
import { agregar, expect, test } from './soporte';

// ACCESIBILIDAD automatizada con axe-core (WCAG 2.1 A y AA).
// Detecta ~30-50 % de los problemas; el resto requiere revisión humana.
const analizar = (page: import('@playwright/test').Page) =>
  new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

test.describe('Accesibilidad', { tag: '@a11y' }, () => {
  test('la página inicial no tiene violaciones WCAG AA', async ({ page }) => {
    await page.goto('./');
    expect((await analizar(page)).violations).toEqual([]);
  });

  test('la vista con resultado y equipo no tiene violaciones WCAG AA', async ({ page }) => {
    await page.goto('./');
    for (const nombre of ['charizard', 'gyarados', 'bulbasaur']) await agregar(page, nombre);
    expect((await analizar(page)).violations).toEqual([]);
  });
});
