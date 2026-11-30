import { abrir, agregar, buscar, equipo, expect, paso, test } from './soporte';

// REGRESIÓN: comportamientos que ya funcionaban y no queremos volver a romper.
// Cada bug corregido debería dejar aquí una prueba.
test.describe('Regresión', { tag: '@regression' }, () => {
  test('no permite agregar un séptimo miembro', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Agregar seis Pokémon', async () => {
      await agregar(page, 'pikachu', 'charizard', 'bulbasaur', 'gengar', 'gyarados', 'snorlax');
      await expect(page.getByText('(6/6)')).toBeVisible();
    });
    await paso(page, 'Buscar a lucario', async () => {
      await buscar(page, 'lucario');
      await expect(page.getByRole('button', { name: 'Equipo lleno' })).toBeDisabled();
    });
    await paso(page, 'Revisar el equipo', async () => {
      await expect(equipo(page).getByRole('listitem')).toHaveCount(6);
      await expect(equipo(page).getByText('lucario')).toHaveCount(0);
    });
  });

  test('no permite agregar dos veces el mismo Pokémon', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Agregar a pikachu', () => agregar(page, 'pikachu'));
    await paso(page, 'Revisar el botón y el contador', async () => {
      await expect(page.getByRole('button', { name: 'Ya está en tu equipo' })).toBeDisabled();
      await expect(page.getByText('(1/6)')).toBeVisible();
    });
  });

  test('el equipo se conserva al recargar la página', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Agregar a gengar', () => agregar(page, 'gengar'));
    await paso(page, 'Recargar la página', async () => {
      await page.reload();
      await expect(equipo(page).getByText('gengar')).toBeVisible();
      await expect(page.getByText('(1/6)')).toBeVisible();
    });
  });

  test('vaciar el equipo', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Agregar a snorlax', () => agregar(page, 'snorlax'));
    await paso(page, 'Vaciar el equipo', async () => {
      await page.getByRole('button', { name: 'Vaciar' }).click();
      await expect(page.getByText(/Tu equipo está vacío/)).toBeVisible();
      await expect(page.getByText('(0/6)')).toBeVisible();
    });
  });

  test('un nombre inexistente muestra un mensaje y no rompe la página', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Buscar "agumon"', async () => {
      await page.getByLabel('Buscar Pokémon').fill('agumon');
      await page.getByRole('button', { name: 'Buscar' }).click();
      await expect(page.getByRole('alert')).toHaveText('No existe "agumon"');
    });
    await paso(page, 'Buscar "pikachu"', () => buscar(page, 'pikachu'));
  });

  test('la búsqueda tolera mayúsculas y espacios', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Buscar "  PIKACHU "', () => buscar(page, '  PIKACHU '));
  });
});
