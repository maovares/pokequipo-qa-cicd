import { describe, expect, it } from 'vitest';
import {
  calcularDebilidades,
  calcularResistencias,
  formatearMultiplicador,
  multiplicadorContra,
  resumenDelEquipo,
} from '../../src/dominio/debilidades';

describe('multiplicadorContra', () => {
  it('un tipo: Agua contra Fuego es ×2', () => {
    expect(multiplicadorContra('water', ['fire'])).toBe(2);
  });

  it('un tipo: Eléctrico contra Tierra es ×0 (inmunidad)', () => {
    expect(multiplicadorContra('electric', ['ground'])).toBe(0);
  });

  it('dos tipos: los multiplicadores se multiplican (Planta vs Agua/Tierra = ×4)', () => {
    expect(multiplicadorContra('grass', ['water', 'ground'])).toBe(4);
  });

  it('dos tipos: una debilidad y una resistencia se anulan (Fuego vs Planta/Agua = ×1)', () => {
    expect(multiplicadorContra('fire', ['grass', 'water'])).toBe(1);
  });

  it('dos tipos: una inmunidad gana siempre (Tierra vs Volador/Eléctrico = ×0)', () => {
    expect(multiplicadorContra('ground', ['flying', 'electric'])).toBe(0);
  });
});

describe('calcularDebilidades', () => {
  it('Pikachu (Eléctrico) solo es débil a Tierra', () => {
    expect(calcularDebilidades(['electric'])).toEqual([{ tipo: 'ground', valor: 2 }]);
  });

  it('Charizard (Fuego/Volador) es ×4 contra Roca y aparece primero', () => {
    const debilidades = calcularDebilidades(['fire', 'flying']);
    expect(debilidades[0]).toEqual({ tipo: 'rock', valor: 4 });
    expect(debilidades.map((d) => d.tipo)).toEqual(['rock', 'water', 'electric']);
  });

  it('no incluye tipos neutros ni resistencias', () => {
    const debilidades = calcularDebilidades(['steel']);
    expect(debilidades.every((d) => d.valor > 1)).toBe(true);
  });

  it.each([[[]], [['fire', 'water', 'grass']]] as const)('rechaza %j tipos', (tipos) => {
    expect(() => calcularDebilidades(tipos)).toThrow('uno o dos tipos');
  });

  // TODO (Lab A1): escribe esta prueba.
  // Pista: Gyarados es Agua/Volador. ¿Cuánto le hace un ataque Eléctrico?
  // Debe fallar si alguien cambia la multiplicación por otra operación.
  it.todo('Gyarados (Agua/Volador) recibe ×4 de Eléctrico');
});

describe('calcularResistencias', () => {
  it('ordena de menor a mayor e incluye inmunidades (Gengar)', () => {
    const resistencias = calcularResistencias(['ghost', 'poison']);
    expect(resistencias[0].valor).toBe(0);
    expect(resistencias.map((r) => r.tipo)).toContain('normal');
    expect(resistencias.map((r) => r.tipo)).toContain('fighting');
  });
});

describe('resumenDelEquipo', () => {
  it('cuenta débiles y resistentes por tipo de ataque', () => {
    const fila = resumenDelEquipo([['fire'], ['grass'], ['water']]).find((f) => f.tipo === 'water');
    // Agua: Fuego es débil; Planta y Agua resisten.
    expect(fila).toMatchObject({ debiles: 1, resistentes: 2, critica: false });
  });

  it('marca crítica con 3 o más débiles y ninguno que resista', () => {
    const roca = resumenDelEquipo([['fire'], ['ice'], ['flying']]).find((f) => f.tipo === 'rock');
    expect(roca?.critica).toBe(true);
  });

  it('un equipo vacío no tiene debilidades', () => {
    expect(resumenDelEquipo([]).every((f) => f.debiles === 0 && !f.critica)).toBe(true);
  });
});

describe('formatearMultiplicador', () => {
  it.each([
    [4, '×4'],
    [2, '×2'],
    [0.5, '×½'],
    [0.25, '×¼'],
    [0, '×0'],
  ])('%d → %s', (valor, texto) => {
    expect(formatearMultiplicador(valor)).toBe(texto);
  });
});
