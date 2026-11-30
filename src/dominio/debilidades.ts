import { efectividad, TIPOS, type Tipo } from './tipos';

export interface Multiplicador {
  tipo: Tipo;
  valor: number;
}

/**
 * Multiplicador que recibe un Pokémon (uno o dos tipos) frente a un ataque.
 * Con dos tipos, los multiplicadores se MULTIPLICAN: Planta/Veneno vs Psíquico = 1 × 2 = ×2,
 * Roca/Tierra vs Agua = 2 × 2 = ×4.
 */
export function multiplicadorContra(atacante: Tipo, defensor: readonly Tipo[]): number {
  return defensor.reduce((acumulado, tipo) => acumulado * efectividad(atacante, tipo), 1);
}

/** Todos los tipos de ataque que hacen MÁS daño de lo normal (×2 o ×4), de mayor a menor. */
export function calcularDebilidades(defensor: readonly Tipo[]): Multiplicador[] {
  if (defensor.length === 0 || defensor.length > 2) {
    throw new Error('Un Pokémon tiene uno o dos tipos');
  }
  return TIPOS.map((tipo) => ({ tipo, valor: multiplicadorContra(tipo, defensor) }))
    .filter((m) => m.valor > 1)
    .sort((a, b) => b.valor - a.valor);
}

/** Tipos de ataque que hacen MENOS daño (×½, ×¼) o ninguno (×0). */
export function calcularResistencias(defensor: readonly Tipo[]): Multiplicador[] {
  return TIPOS.map((tipo) => ({ tipo, valor: multiplicadorContra(tipo, defensor) }))
    .filter((m) => m.valor < 1)
    .sort((a, b) => a.valor - b.valor);
}

export interface FilaResumen {
  tipo: Tipo;
  debiles: number;
  resistentes: number;
  /** Tres o más miembros débiles y ninguno que lo resista. */
  critica: boolean;
}

/** Para cada tipo de ataque: cuántos miembros del equipo son débiles y cuántos lo resisten. */
export function resumenDelEquipo(equipo: readonly (readonly Tipo[])[]): FilaResumen[] {
  return TIPOS.map((tipo) => {
    const multiplicadores = equipo.map((tipos) => multiplicadorContra(tipo, tipos));
    const debiles = multiplicadores.filter((m) => m > 1).length;
    const resistentes = multiplicadores.filter((m) => m < 1).length;
    return { tipo, debiles, resistentes, critica: debiles >= 3 && resistentes === 0 };
  });
}

/** 0.5 → "×½", 0.25 → "×¼", 4 → "×4". */
export function formatearMultiplicador(valor: number): string {
  if (valor === 0.25) return '×¼';
  if (valor === 0.5) return '×½';
  return `×${valor}`;
}
