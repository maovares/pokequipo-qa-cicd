import { describe, expect, it } from 'vitest';
import {
  agregarAlEquipo,
  equipoLleno,
  MAX_EQUIPO,
  normalizarBusqueda,
  quitarDelEquipo,
  type Pokemon,
} from '../../src/dominio/equipo';

// Datos de prueba deterministas: siempre los mismos, construidos aquí.
function pokemon(id: number): Pokemon {
  return { id, nombre: `pk-${id}`, tipos: ['normal'], imagen: null, estadisticas: [] };
}
const equipoDe = (n: number) => Array.from({ length: n }, (_, i) => pokemon(i + 1));

describe('agregarAlEquipo', () => {
  it('agrega a un equipo con espacio', () => {
    const resultado = agregarAlEquipo(equipoDe(2), pokemon(99));
    expect(resultado.ok).toBe(true);
    expect(resultado.equipo).toHaveLength(3);
  });

  it('no permite repetidos', () => {
    const resultado = agregarAlEquipo(equipoDe(2), pokemon(1));
    expect(resultado).toMatchObject({ ok: false, motivo: 'repetido' });
  });

  it(`no permite más de ${MAX_EQUIPO}`, () => {
    const resultado = agregarAlEquipo(equipoDe(MAX_EQUIPO), pokemon(99));
    expect(resultado).toMatchObject({ ok: false, motivo: 'lleno' });
    expect(resultado.equipo).toHaveLength(MAX_EQUIPO);
  });

  it('no muta el equipo original', () => {
    const original = equipoDe(1);
    agregarAlEquipo(original, pokemon(99));
    expect(original).toHaveLength(1);
  });
});

describe('equipoLleno', () => {
  it.each([
    [0, false],
    [5, false],
    [6, true],
  ])('con %d miembros → %s', (n, esperado) => {
    expect(equipoLleno(equipoDe(n))).toBe(esperado);
  });
});

describe('quitarDelEquipo', () => {
  it('quita por id', () => {
    expect(quitarDelEquipo(equipoDe(3), 2).map((p) => p.id)).toEqual([1, 3]);
  });
});

describe('normalizarBusqueda', () => {
  it.each([
    ['  Pikachu ', 'pikachu'],
    ['Mr. Mime', 'mr-mime'],
    ["Farfetch'd", 'farfetchd'],
    ['Flabébé', 'flabebe'],
    ['25', '25'],
    ['   ', ''],
  ])('"%s" → "%s"', (entrada, salida) => {
    expect(normalizarBusqueda(entrada)).toBe(salida);
  });
});
