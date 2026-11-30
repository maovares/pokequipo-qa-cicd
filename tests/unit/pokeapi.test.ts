import { describe, expect, it, vi } from 'vitest';
import { buscarPokemon, ErrorPokeApi, type MotivoError } from '../../src/api/pokeapi';
import pikachu from '../fixtures/pikachu.json';

// Aquí "fetch" es un doble de prueba (stub): controlamos cada respuesta.
const responder = (status: number, cuerpo: unknown = {}) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(cuerpo), { status }));

describe('Cliente de la PokéAPI', () => {
  it('normaliza el texto, pide el recurso y devuelve el Pokémon mapeado', async () => {
    const fetchFalso = responder(200, pikachu);
    const p = await buscarPokemon('  PIKACHU ', fetchFalso);
    expect(fetchFalso).toHaveBeenCalledWith('https://pokeapi.co/api/v2/pokemon/pikachu');
    expect(p).toMatchObject({ id: 25, tipos: ['electric'] });
  });

  it('clasifica los errores: vacío, 404, 500, sin red y contrato roto', async () => {
    // Tabla de decisión: condición de la respuesta → motivo del error.
    const casos: [string, typeof fetch, MotivoError][] = [
      ['   ', responder(200), 'vacio'],
      ['agumon', responder(404), 'no-encontrado'],
      ['pikachu', responder(500), 'red'],
      ['pikachu', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')), 'red'],
      ['pikachu', responder(200, { id: 'x' }), 'contrato'],
    ];
    for (const [texto, fetchFalso, motivo] of casos) {
      const promesa = buscarPokemon(texto, fetchFalso);
      await expect(promesa).rejects.toBeInstanceOf(ErrorPokeApi);
      await expect(promesa).rejects.toMatchObject({ motivo });
    }
  });
});
