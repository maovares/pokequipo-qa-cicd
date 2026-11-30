import { describe, expect, it } from 'vitest';
import {
  calcularDebilidades,
  calcularResistencias,
  formatearMultiplicador,
  multiplicadorContra,
  resumenDelEquipo,
} from '../../src/dominio/debilidades';
import type { Tipo } from '../../src/dominio/tipos';

// Cada `it` es un CASO DE PRUEBA de QAtlas (ver qatlas/casos.json): mismo título,
// mismos datos de prueba. Las tablas de datos son los pasos del caso.

describe('Efectividad de tipos', () => {
  it('un tipo defensor: ×2, ×½, ×0 y ×1 según la tabla', () => {
    // Partición de equivalencia: una entrada por clase de resultado.
    const casos: [Tipo, Tipo, number][] = [
      ['water', 'fire', 2],
      ['fire', 'water', 0.5],
      ['electric', 'ground', 0],
      ['normal', 'fire', 1],
    ];
    for (const [ataque, defensor, esperado] of casos) {
      expect(multiplicadorContra(ataque, [defensor]), `${ataque} → ${defensor}`).toBe(esperado);
    }
  });

  it('dos tipos defensores: los multiplicadores se multiplican', () => {
    // Tabla de decisión: combinaciones de (débil, neutro, resistente, inmune) en cada tipo.
    const casos: [Tipo, [Tipo, Tipo], number][] = [
      ['grass', ['water', 'ground'], 4],
      ['fire', ['grass', 'water'], 1],
      ['ice', ['fire', 'water'], 0.25],
      ['ground', ['flying', 'electric'], 0],
    ];
    for (const [ataque, defensor, esperado] of casos) {
      expect(multiplicadorContra(ataque, defensor), `${ataque} → ${defensor.join('/')}`).toBe(esperado);
    }
  });
});

describe('Debilidades de un Pokémon', () => {
  it('Pikachu (Eléctrico) solo es débil a Tierra', () => {
    expect(calcularDebilidades(['electric'])).toEqual([{ tipo: 'ground', valor: 2 }]);
  });

  it('Charizard (Fuego/Volador): Roca ×4 primero, de mayor a menor', () => {
    const debilidades = calcularDebilidades(['fire', 'flying']);
    expect(debilidades[0]).toEqual({ tipo: 'rock', valor: 4 });
    expect(debilidades.map((d) => d.tipo)).toEqual(['rock', 'water', 'electric']);
    expect(debilidades.every((d) => d.valor > 1)).toBe(true);
  });

  it('acepta uno o dos tipos y rechaza 0 o 3', () => {
    // Valores límite de la cantidad de tipos: 0 | 1 | 2 | 3.
    expect(() => calcularDebilidades([])).toThrow('uno o dos tipos');
    expect(() => calcularDebilidades(['fire'])).not.toThrow();
    expect(() => calcularDebilidades(['fire', 'water'])).not.toThrow();
    expect(() => calcularDebilidades(['fire', 'water', 'grass'])).toThrow('uno o dos tipos');
  });

  // TODO (Lab A1): escribe esta prueba (caso POKE en QAtlas con sus pasos).
  // Gyarados es Agua/Volador. ¿Cuánto le hace un ataque Eléctrico? Verifica también
  // que aparezca PRIMERO en calcularDebilidades(['water', 'flying']).
  it.todo('Gyarados (Agua/Volador) recibe ×4 de Eléctrico');
});

describe('Resistencias de un Pokémon', () => {
  it('Gengar (Fantasma/Veneno): inmunidades primero', () => {
    const resistencias = calcularResistencias(['ghost', 'poison']);
    expect(resistencias[0].valor).toBe(0);
    expect(resistencias.filter((r) => r.valor === 0).map((r) => r.tipo).sort()).toEqual(['fighting', 'normal']);
  });
});

describe('Análisis del equipo', () => {
  it('cuenta débiles y resistentes por tipo de ataque', () => {
    const agua = resumenDelEquipo([['fire'], ['grass'], ['water']]).find((f) => f.tipo === 'water');
    expect(agua).toMatchObject({ debiles: 1, resistentes: 2, critica: false });
  });

  it('crítica desde 3 débiles sin resistencias (límite 2/3)', () => {
    // Valores límite de la regla "3 o más débiles": 2 → no crítica, 3 → crítica.
    const roca = (equipo: Tipo[][]) => resumenDelEquipo(equipo).find((f) => f.tipo === 'rock');
    expect(roca([['fire'], ['ice']])?.critica).toBe(false);
    expect(roca([['fire'], ['ice'], ['flying']])?.critica).toBe(true);
  });

  it('una sola resistencia anula la crítica', () => {
    const roca = resumenDelEquipo([['fire'], ['ice'], ['flying'], ['steel']]).find((f) => f.tipo === 'rock');
    expect(roca).toMatchObject({ debiles: 3, resistentes: 1, critica: false });
  });

  it('un equipo vacío no tiene debilidades', () => {
    expect(resumenDelEquipo([]).every((f) => f.debiles === 0 && !f.critica)).toBe(true);
  });
});

describe('Formato de multiplicadores', () => {
  it('muestra ×4, ×2, ×½, ×¼ y ×0', () => {
    const casos: [number, string][] = [
      [4, '×4'],
      [2, '×2'],
      [0.5, '×½'],
      [0.25, '×¼'],
      [0, '×0'],
    ];
    for (const [valor, texto] of casos) expect(formatearMultiplicador(valor)).toBe(texto);
  });
});
