import { describe, expect, it, vi } from 'vitest';
import { buscarPokemon, ErrorPokeApi } from '../../src/api/pokeapi';
import pikachu from '../fixtures/pikachu.json';

// Aquí "fetch" es un doble de prueba (stub): controlamos cada respuesta.
const responder = (status: number, cuerpo: unknown = {}) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(cuerpo), { status }));

describe('buscarPokemon', () => {
  it('normaliza el texto antes de pedirlo', async () => {
    const fetchFalso = responder(200, pikachu);
    await buscarPokemon('  PIKACHU ', fetchFalso);
    expect(fetchFalso).toHaveBeenCalledWith('https://pokeapi.co/api/v2/pokemon/pikachu');
  });

  it('devuelve el Pokémon mapeado', async () => {
    const p = await buscarPokemon('pikachu', responder(200, pikachu));
    expect(p).toMatchObject({ id: 25, tipos: ['electric'] });
  });

  it.each([
    ['vacío', '   ', responder(200), 'vacio'],
    ['404', 'agumon', responder(404), 'no-encontrado'],
    ['500', 'pikachu', responder(500), 'red'],
    ['sin red', 'pikachu', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')), 'red'],
    ['contrato roto', 'pikachu', responder(200, { id: 'x' }), 'contrato'],
  ])('error: %s', async (_caso, texto, fetchFalso, motivo) => {
    const promesa = buscarPokemon(texto, fetchFalso);
    await expect(promesa).rejects.toBeInstanceOf(ErrorPokeApi);
    await expect(promesa).rejects.toMatchObject({ motivo });
  });
});
