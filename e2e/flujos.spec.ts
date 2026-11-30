import { abrir, agregar, buscar, expect, paso, test } from './soporte';

// E2E: flujos críticos de punta a punta, como los haría una persona.
// Pocos, pero sobre lo que más valor tiene. Cada paso = un paso del caso en QAtlas.
test.describe('Flujos principales', { tag: '@e2e' }, () => {
  test('buscar un Pokémon y ver sus debilidades', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Buscar "charizard"', async () => {
      await buscar(page, 'charizard');
      await expect(page.locator('.tarjeta .tipos')).toHaveText(/Fuego.*Volador/);
    });
    await paso(page, 'Revisar la lista "Débil contra"', async () => {
      const debilidades = page.getByRole('list', { name: 'Debilidades' }).getByRole('listitem');
      await expect(debilidades).toHaveText(['Roca ×4', 'Agua ×2', 'Eléctrico ×2']);
    });
  });

  test('armar un equipo y detectar una debilidad crítica', async ({ page }) => {
    await paso(page, 'Abrir la aplicación', () => abrir(page));
    await paso(page, 'Agregar a pikachu y gengar', async () => {
      await agregar(page, 'pikachu', 'gengar');
      await expect(page.getByText('(2/6)')).toBeVisible();
      await expect(page.getByRole('status')).toHaveText('Sin debilidades críticas');
    });
    await paso(page, 'Agregar a lucario', async () => {
      await agregar(page, 'lucario');
      await expect(page.getByRole('status')).toHaveText('Debilidad crítica: Tierra');
      await expect(page.getByRole('row', { name: /Tierra/ })).toHaveClass('critica');
    });
  });

  // TODO (Lab B2): escribe este E2E y cambia test.fixme por test.
  // Sigue los pasos del caso en QAtlas (uno por paso(), con el mismo título):
  //  1. "Abrir la aplicación"
  //  2. "Agregar seis Pokémon": pikachu, charizard, bulbasaur, gengar, gyarados, snorlax → (6/6)
  //  3. "Buscar a lucario": el botón dice "Equipo lleno" y está deshabilitado
  test.fixme('armar un equipo completo de seis', async () => {});
});
