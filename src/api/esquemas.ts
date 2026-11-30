import { z } from 'zod';
import { esTipo } from '../dominio/tipos';
import type { Pokemon } from '../dominio/equipo';

/**
 * CONTRATO con la PokéAPI: solo lo que la app realmente usa.
 * Si la API cambia algo de esto, el job "contract" del pipeline falla
 * ANTES de desplegar, aunque las pruebas con mocks sigan en verde.
 */
export const PokemonApiSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  types: z
    .array(
      z.object({
        slot: z.number().int(),
        type: z.object({ name: z.string().refine(esTipo, { message: 'tipo desconocido' }) }),
      }),
    )
    .min(1)
    .max(2),
  sprites: z.object({
    front_default: z.string().url().nullable(),
    other: z
      .object({
        'official-artwork': z.object({ front_default: z.string().url().nullable() }).optional(),
      })
      .optional(),
  }),
  stats: z.array(
    z.object({
      base_stat: z.number().int().nonnegative(),
      stat: z.object({ name: z.string() }),
    }),
  ),
});

export type PokemonApi = z.infer<typeof PokemonApiSchema>;

/** Traduce la respuesta (en inglés, anidada) al modelo de la app. */
export function aPokemon(api: PokemonApi): Pokemon {
  return {
    id: api.id,
    nombre: api.name,
    tipos: [...api.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name).filter(esTipo),
    imagen: api.sprites.other?.['official-artwork']?.front_default ?? api.sprites.front_default,
    estadisticas: api.stats.map((s) => ({ nombre: s.stat.name, valor: s.base_stat })),
  };
}
