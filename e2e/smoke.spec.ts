import { expect, test } from '@playwright/test';
import { paso } from './soporte';

// SMOKE post-despliegue: contra el sitio publicado y la PokéAPI REAL.
// Pocas pruebas, rápidas: "¿está vivo y hace lo esencial?".
test.describe('Smoke', { tag: '@smoke' }, () => {
  test('el sitio carga', async ({ page }) => {
    await paso(page, 'Abrir el sitio publicado', async () => {
      const respuesta = await page.goto('./');
      expect(respuesta?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: 'PokéQuipo' })).toBeVisible();
    });
  });

  test('está desplegada la versión esperada', async ({ page }) => {
    test.skip(!process.env.EXPECTED_VERSION, 'Sin EXPECTED_VERSION');
    await paso(page, 'Abrir el sitio publicado', async () => {
      await page.goto('./');
    });
    await paso(page, 'Leer la versión del pie de página', async () => {
      await expect(page.getByRole('contentinfo')).toContainText(`Versión ${process.env.EXPECTED_VERSION?.slice(0, 7)}`);
    });
  });

  test('busca un Pokémon contra la API real', async ({ page }) => {
    await paso(page, 'Abrir el sitio publicado', async () => {
      await page.goto('./');
    });
    await paso(page, 'Buscar "pikachu" en la PokéAPI real', async () => {
      await page.getByLabel('Buscar Pokémon').fill('pikachu');
      await page.getByRole('button', { name: 'Buscar' }).click();
      await expect(page.getByRole('heading', { level: 2, name: 'pikachu' })).toBeVisible({ timeout: 15_000 });
    });
  });
});
