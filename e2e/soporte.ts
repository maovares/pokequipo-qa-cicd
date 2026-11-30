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

/**
 * Un PASO del caso de prueba (ver qatlas/casos.json): mismo título y mismo orden.
 * Al terminar deja una captura de pantalla DENTRO del paso: el reporter de QAtlas
 * la sube como evidencia de ese paso de la ejecución.
 */
export async function paso(page: Page, titulo: string, cuerpo: () => Promise<void>) {
  await base.step(titulo, async () => {
    await cuerpo();
    await base.info().attach(`captura - ${titulo.replace(/["']/g, '')}`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
}

/** Acciones reutilizables (sin pasos propios: el paso lo pone cada prueba). */
export async function buscar(page: Page, nombre: string) {
  await page.getByLabel('Buscar Pokémon').fill(nombre);
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByRole('heading', { level: 2, name: nombre.trim().toLowerCase(), exact: true })).toBeVisible();
}

export async function agregar(page: Page, ...nombres: string[]) {
  for (const nombre of nombres) {
    await buscar(page, nombre);
    await page.getByRole('button', { name: 'Agregar al equipo' }).click();
  }
}

export async function abrir(page: Page) {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'PokéQuipo' })).toBeVisible();
}

export const equipo = (page: Page) => page.getByRole('list', { name: 'Miembros del equipo' });
