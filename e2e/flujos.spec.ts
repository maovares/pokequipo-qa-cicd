import { agregar, buscar, equipo, expect, test } from './soporte';

// E2E: flujos críticos de punta a punta, como los haría una persona.
// Pocos, pero sobre lo que más valor tiene para el usuario.
test.describe('Flujos principales', { tag: '@e2e' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
  });

  test('buscar un Pokémon y ver sus debilidades', async ({ page }) => {
    await buscar(page, 'charizard');
    const debilidades = page.getByRole('list', { name: 'Debilidades' });
    await expect(debilidades.getByText('Roca')).toBeVisible();
    await expect(debilidades.getByText('×4')).toBeVisible();
  });

  test('armar un equipo y detectar una debilidad crítica', async ({ page }) => {
    // Pikachu (Eléctrico) y Gengar (Fantasma/Veneno): ambos débiles a Tierra, sin crisis aún…
    for (const nombre of ['pikachu', 'gengar']) await agregar(page, nombre);
    await expect(equipo(page).getByRole('listitem')).toHaveCount(2);
    await expect(page.getByRole('status')).toHaveText('Sin debilidades críticas');

    // …Lucario (Lucha/Acero) es el tercero débil a Tierra y nadie la resiste.
    await agregar(page, 'lucario');
    await expect(page.getByRole('status')).toHaveText('Debilidad crítica: Tierra');
  });

  // TODO (Lab B2): escribe este E2E y cambia test.fixme por test.
  //  1. Agrega 6 Pokémon distintos (hay fixtures de: pikachu, charizard, bulbasaur,
  //     gengar, gyarados, snorlax, lucario).
  //  2. Verifica que el contador diga (6/6).
  //  3. Busca el 7.º y verifica que el botón diga "Equipo lleno" y esté deshabilitado.
  //  Extra: agrégale la etiqueta @regression para que también corra en esa suite.
  test.fixme('armar un equipo completo de seis', async () => {});
});
