import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ResumenDebilidades } from '../../src/componentes/ResumenDebilidades';
import type { Pokemon } from '../../src/dominio/equipo';
import type { Tipo } from '../../src/dominio/tipos';

const pk = (id: number, ...tipos: Tipo[]): Pokemon => ({ id, nombre: `pk-${id}`, tipos, imagen: null, estadisticas: [] });

describe('ResumenDebilidades', () => {
  it('no muestra nada con el equipo vacío', () => {
    const { container } = render(<ResumenDebilidades equipo={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('alerta una debilidad crítica', () => {
    render(<ResumenDebilidades equipo={[pk(1, 'fire'), pk(2, 'ice'), pk(3, 'flying')]} />);
    expect(screen.getByRole('status')).toHaveTextContent('Debilidad crítica: Roca');
  });

  it('dice que no hay críticas cuando el equipo se cubre', () => {
    render(<ResumenDebilidades equipo={[pk(1, 'fire'), pk(2, 'water'), pk(3, 'grass')]} />);
    expect(screen.getByRole('status')).toHaveTextContent('Sin debilidades críticas');
  });
});
