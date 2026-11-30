import { expect, test } from '@playwright/test';

// SMOKE post-despliegue: contra el sitio publicado y la PokéAPI REAL.
// Pocas pruebas, rápidas: "¿está vivo y hace lo esencial?".
test.describe('Smoke', { tag: '@smoke' }, () => {
  test('el sitio carga', async ({ page }) => {
    const respuesta = await page.goto('./');
    expect(respuesta?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'PokéQuipo' })).toBeVisible();
  });

  test('está desplegada la versión esperada', async ({ page }) => {
    test.skip(!process.env.EXPECTED_VERSION, 'Sin EXPECTED_VERSION');
    await page.goto('./');
    await expect(page.getByRole('contentinfo')).toContainText(`Versión ${process.env.EXPECTED_VERSION?.slice(0, 7)}`);
  });

  test('busca un Pokémon contra la API real', async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Buscar Pokémon').fill('pikachu');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'pikachu' })).toBeVisible({ timeout: 15_000 });
  });
});
