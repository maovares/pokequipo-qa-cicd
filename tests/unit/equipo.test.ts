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

describe('Reglas del equipo', () => {
  it('agrega a un equipo con espacio sin modificar el original', () => {
    const original = equipoDe(2);
    const resultado = agregarAlEquipo(original, pokemon(99));
    expect(resultado.ok).toBe(true);
    expect(resultado.equipo.map((p) => p.id)).toEqual([1, 2, 99]);
    expect(original).toHaveLength(2);
  });

  it('no permite agregar dos veces el mismo Pokémon', () => {
    expect(agregarAlEquipo(equipoDe(2), pokemon(1))).toMatchObject({ ok: false, motivo: 'repetido' });
  });

  it('límite de 6 miembros (valores límite 5, 6 y 7)', () => {
    // 5 → hay espacio; 6 → lleno; intentar el 7.º → rechazado.
    expect(equipoLleno(equipoDe(MAX_EQUIPO - 1))).toBe(false);
    expect(agregarAlEquipo(equipoDe(MAX_EQUIPO - 1), pokemon(99)).ok).toBe(true);
    expect(equipoLleno(equipoDe(MAX_EQUIPO))).toBe(true);
    const septimo = agregarAlEquipo(equipoDe(MAX_EQUIPO), pokemon(99));
    expect(septimo).toMatchObject({ ok: false, motivo: 'lleno' });
    expect(septimo.equipo).toHaveLength(MAX_EQUIPO);
  });

  it('quita un miembro por su número', () => {
    expect(quitarDelEquipo(equipoDe(3), 2).map((p) => p.id)).toEqual([1, 3]);
  });
});

describe('Normalización de la búsqueda', () => {
  it('ignora mayúsculas, espacios, puntos, apóstrofos y tildes', () => {
    const casos: [string, string][] = [
      ['  Pikachu ', 'pikachu'],
      ['Mr. Mime', 'mr-mime'],
      ["Farfetch'd", 'farfetchd'],
      ['Flabébé', 'flabebe'],
      ['25', '25'],
      ['   ', ''],
    ];
    for (const [entrada, salida] of casos) expect(normalizarBusqueda(entrada), JSON.stringify(entrada)).toBe(salida);
  });
});
