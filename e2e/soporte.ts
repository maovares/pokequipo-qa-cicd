import { test as base, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Gestión de datos de prueba: las pruebas E2E usan SIEMPRE las mismas respuestas
// (tests/fixtures), así no fallan porque la API externa esté lenta o cambie.
// La API real se valida en el job "contract" y en el smoke post-despliegue.
const fixture = (nombre: string) => readFileSync(new URL(`../tests/fixtures/${nombre}.json`, import.meta.url), 'utf8');
const NOMBRES = ['pikachu', 'charizard', 'bulbasaur', 'gengar', 'gyarados', 'snorlax', 'lucario'];
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

export async function simularPokeApi(page: Page) {
  await page.route('https://pokeapi.co/api/v2/pokemon/*', (ruta) => {
    const nombre = ruta.request().url().split('/').pop() ?? '';
    return NOMBRES.includes(nombre)
      ? ruta.fulfill({ contentType: 'application/json', body: fixture(nombre) })
      : ruta.fulfill({ status: 404, body: 'Not Found' });
  });
  await page.route('https://raw.githubusercontent.com/**', (ruta) =>
    ruta.fulfill({ contentType: 'image/png', body: PNG_1PX }),
  );
}

export const test = base.extend({
  page: async ({ page }, usar) => {
    await simularPokeApi(page);
    await usar(page);
  },
});
export { expect };

/** Pasos reutilizables (aparecen como pasos en el reporte y en QAtlas). */
export async function buscar(page: Page, nombre: string) {
  await test.step(`buscar "${nombre}"`, async () => {
    await page.getByLabel('Buscar Pokémon').fill(nombre);
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByRole('heading', { level: 2, name: nombre, exact: true })).toBeVisible();
  });
}

export async function agregar(page: Page, nombre: string) {
  await buscar(page, nombre);
  await test.step(`agregar "${nombre}" al equipo`, async () => {
    await page.getByRole('button', { name: 'Agregar al equipo' }).click();
  });
}

export const equipo = (page: Page) => page.getByRole('list', { name: 'Miembros del equipo' });
