import { describe, expect, it } from 'vitest';
import { aPokemon, PokemonApiSchema } from '../../src/api/esquemas';
import charizard from '../fixtures/charizard.json';

// Prueba UNITARIA del mapeo usando un fixture guardado (sin red).
// La prueba de CONTRATO (tests/contrato) valida lo mismo contra la API real.
describe('Mapeo de la respuesta de la API', () => {
  it('traduce la respuesta al modelo de la app', () => {
    const p = aPokemon(PokemonApiSchema.parse(charizard));
    expect(p).toMatchObject({ id: 6, nombre: 'charizard', tipos: ['fire', 'flying'] });
    expect(p.imagen).toContain('official-artwork');
    expect(p.estadisticas.find((s) => s.nombre === 'hp')?.valor).toBeGreaterThan(0);
  });

  it('usa el sprite básico si no hay arte oficial', () => {
    const sinArte = {
      ...charizard,
      sprites: { front_default: 'https://x.test/6.png', official_artwork: { front_default: 'https://x.test/6.png' } },
    };
    expect(aPokemon(PokemonApiSchema.parse(sinArte)).imagen).toBe('https://x.test/6.png');
  });

  it('respeta el orden de los slots aunque la API los mande desordenados', () => {
    const desordenado = { ...charizard, types: [...charizard.types].reverse() };
    expect(aPokemon(PokemonApiSchema.parse(desordenado)).tipos).toEqual(['fire', 'flying']);
  });

  it('rechaza un tipo que la app no conoce', () => {
    const raro = { ...charizard, types: [{ slot: 1, type: { name: 'stellar' } }] };
    expect(PokemonApiSchema.safeParse(raro).success).toBe(false);
  });
});
