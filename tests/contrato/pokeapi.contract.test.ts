import { describe, expect, it } from 'vitest';
import { PokemonApiSchema } from '../../src/api/esquemas';
import { POKEAPI_URL } from '../../src/api/pokeapi';
import { TIPOS } from '../../src/dominio/tipos';

// PRUEBAS DE CONTRATO (dirigidas por el consumidor): verifican que la API REAL
// sigue entregando lo que nuestra app espera. Los mocks de MSW pueden "mentir"; esta etapa no.
async function obtener(ruta: string): Promise<unknown> {
  const respuesta = await fetch(`${POKEAPI_URL}${ruta}`);
  if (!respuesta.ok) throw new Error(`GET ${ruta} respondió ${respuesta.status}`);
  return respuesta.json();
}

describe('Contrato PokéAPI', () => {
  it('GET /pokemon/{nombre} cumple el esquema (un tipo, dos tipos y nombre compuesto)', async () => {
    for (const nombre of ['pikachu', 'charizard', 'gengar', 'mr-mime']) {
      const resultado = PokemonApiSchema.safeParse(await obtener(`/pokemon/${nombre}`));
      // Si falla, el reporte muestra exactamente qué campo rompió el contrato.
      expect({ nombre, problemas: resultado.error?.issues ?? [] }).toEqual({ nombre, problemas: [] });
    }
  });

  it('un Pokémon inexistente responde 404', async () => {
    const respuesta = await fetch(`${POKEAPI_URL}/pokemon/agumon`);
    expect(respuesta.status).toBe(404);
  });

  it('la API conoce los 18 tipos que usa nuestra tabla', async () => {
    const datos = (await obtener('/type?limit=100')) as { results: { name: string }[] };
    expect(datos.results.map((t) => t.name)).toEqual(expect.arrayContaining([...TIPOS]));
  });
});
