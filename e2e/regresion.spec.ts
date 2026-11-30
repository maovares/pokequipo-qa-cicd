import { agregar, buscar, equipo, expect, test } from './soporte';

// REGRESIÓN: comportamientos que ya funcionaban y no queremos volver a romper.
// Cada bug corregido debería dejar aquí una prueba.
test.describe('Regresión', { tag: '@regression' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
  });

  test('no permite agregar un séptimo miembro', async ({ page }) => {
    for (const nombre of ['pikachu', 'charizard', 'bulbasaur', 'gengar', 'gyarados', 'snorlax']) {
      await agregar(page, nombre);
    }
    await expect(page.getByText('(6/6)')).toBeVisible();

    await buscar(page, 'lucario');
    await expect(page.getByRole('button', { name: 'Equipo lleno' })).toBeDisabled();
    await expect(equipo(page).getByRole('listitem')).toHaveCount(6);
  });

  test('no permite agregar dos veces el mismo Pokémon', async ({ page }) => {
    await agregar(page, 'pikachu');
    await expect(page.getByRole('button', { name: 'Ya está en tu equipo' })).toBeDisabled();
  });

  test('el equipo se conserva al recargar la página', async ({ page }) => {
    await agregar(page, 'gengar');
    await page.reload();
    await expect(equipo(page).getByText('gengar')).toBeVisible();
  });

  test('vaciar el equipo', async ({ page }) => {
    await agregar(page, 'snorlax');
    await page.getByRole('button', { name: 'Vaciar' }).click();
    await expect(page.getByText(/Tu equipo está vacío/)).toBeVisible();
  });

  test('un nombre inexistente muestra un mensaje y no rompe la página', async ({ page }) => {
    await page.getByLabel('Buscar Pokémon').fill('agumon');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByRole('alert')).toHaveText('No existe "agumon"');
    await buscar(page, 'pikachu');
  });

  test('la búsqueda tolera mayúsculas y espacios', async ({ page }) => {
    await page.getByLabel('Buscar Pokémon').fill('  PIKACHU ');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'pikachu' })).toBeVisible();
  });
});
