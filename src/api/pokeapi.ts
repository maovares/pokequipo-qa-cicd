import { aPokemon, PokemonApiSchema } from './esquemas';
import { normalizarBusqueda, type Pokemon } from '../dominio/equipo';

export const POKEAPI_URL = 'https://pokeapi.co/api/v2';

export type MotivoError = 'vacio' | 'no-encontrado' | 'red' | 'contrato';

export class ErrorPokeApi extends Error {
  readonly motivo: MotivoError;

  constructor(motivo: MotivoError, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorPokeApi';
    this.motivo = motivo;
  }
}

export async function buscarPokemon(texto: string, fetchImpl: typeof fetch = fetch): Promise<Pokemon> {
  const nombre = normalizarBusqueda(texto);
  if (!nombre) throw new ErrorPokeApi('vacio', 'Escribe un nombre o número');

  let respuesta: Response;
  try {
    respuesta = await fetchImpl(`${POKEAPI_URL}/pokemon/${encodeURIComponent(nombre)}`);
  } catch {
    throw new ErrorPokeApi('red', 'No se pudo conectar con la PokéAPI');
  }

  if (respuesta.status === 404) throw new ErrorPokeApi('no-encontrado', `No existe "${texto.trim()}"`);
  if (!respuesta.ok) throw new ErrorPokeApi('red', `La PokéAPI respondió ${respuesta.status}`);

  const datos = PokemonApiSchema.safeParse(await respuesta.json());
  if (!datos.success) {
    throw new ErrorPokeApi('contrato', 'La respuesta de la PokéAPI no tiene el formato esperado');
  }
  return aPokemon(datos.data);
}
