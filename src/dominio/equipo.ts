import type { Tipo } from './tipos';

export const MAX_EQUIPO = 6;

export interface Pokemon {
  id: number;
  nombre: string;
  tipos: Tipo[];
  imagen: string | null;
  estadisticas: { nombre: string; valor: number }[];
}

export type ResultadoAgregar =
  | { ok: true; equipo: Pokemon[] }
  | { ok: false; equipo: Pokemon[]; motivo: 'lleno' | 'repetido' };

export function equipoLleno(equipo: readonly Pokemon[]): boolean {
  return equipo.length >= MAX_EQUIPO;
}

export function estaEnEquipo(equipo: readonly Pokemon[], id: number): boolean {
  return equipo.some((p) => p.id === id);
}

/** Agrega sin mutar. Reglas: máximo 6 y sin repetidos. */
export function agregarAlEquipo(equipo: readonly Pokemon[], pokemon: Pokemon): ResultadoAgregar {
  if (estaEnEquipo(equipo, pokemon.id)) return { ok: false, equipo: [...equipo], motivo: 'repetido' };
  if (equipoLleno(equipo)) return { ok: false, equipo: [...equipo], motivo: 'lleno' };
  return { ok: true, equipo: [...equipo, pokemon] };
}

export function quitarDelEquipo(equipo: readonly Pokemon[], id: number): Pokemon[] {
  return equipo.filter((p) => p.id !== id);
}

/** Normaliza lo que escribe la persona: "  Mr. Mime " → "mr-mime". */
export function normalizarBusqueda(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[.'’]/g, '')
    .replace(/\s+/g, '-');
}
