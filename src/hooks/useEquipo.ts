import { useEffect, useState } from 'react';
import { agregarAlEquipo, quitarDelEquipo, type Pokemon, type ResultadoAgregar } from '../dominio/equipo';

const CLAVE = 'pokequipo:equipo';

function leerGuardado(): Pokemon[] {
  try {
    const crudo = localStorage.getItem(CLAVE);
    const datos: unknown = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(datos) ? (datos as Pokemon[]) : [];
  } catch {
    return [];
  }
}

export function useEquipo() {
  const [equipo, setEquipo] = useState<Pokemon[]>(leerGuardado);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(equipo));
    } catch {
      // Sin almacenamiento (modo privado): el equipo vive solo en memoria.
    }
  }, [equipo]);

  function agregar(pokemon: Pokemon): ResultadoAgregar {
    const resultado = agregarAlEquipo(equipo, pokemon);
    if (resultado.ok) setEquipo(resultado.equipo);
    return resultado;
  }

  function quitar(id: number) {
    setEquipo((actual) => quitarDelEquipo(actual, id));
  }

  function vaciar() {
    setEquipo([]);
  }

  return { equipo, agregar, quitar, vaciar };
}
