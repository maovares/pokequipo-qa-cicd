import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import App from '../../src/App';
import { servidor } from './servidor';

// Pruebas de INTEGRACIÓN de componentes: App + hooks + dominio + cliente de API,
// con la red reemplazada por MSW (datos: tests/fixtures).
async function buscar(texto: string) {
  const usuario = userEvent.setup();
  await usuario.clear(screen.getByLabelText('Buscar Pokémon'));
  await usuario.type(screen.getByLabelText('Buscar Pokémon'), texto);
  await usuario.click(screen.getByRole('button', { name: 'Buscar' }));
  return usuario;
}

describe('Búsqueda', () => {
  it('muestra las debilidades de Charizard con su multiplicador', async () => {
    render(<App />);
    await buscar('Charizard');

    expect(await screen.findByRole('heading', { name: 'charizard' })).toBeInTheDocument();
    const debilidades = screen.getByRole('list', { name: 'Debilidades' });
    expect(within(debilidades).getByText('Roca')).toBeInTheDocument();
    expect(within(debilidades).getByText('×4')).toBeInTheDocument();
  });

  it('avisa cuando el Pokémon no existe', async () => {
    render(<App />);
    await buscar('agumon');
    expect(await screen.findByRole('alert')).toHaveTextContent('No existe "agumon"');
  });

  it('muestra un error claro si la API responde algo inesperado', async () => {
    servidor.use(http.get('https://pokeapi.co/api/v2/pokemon/:nombre', () => HttpResponse.json({ hola: 1 })));
    render(<App />);
    await buscar('pikachu');
    expect(await screen.findByRole('alert')).toHaveTextContent('formato esperado');
  });

  // TODO (Lab A2): escribe esta prueba (caso POKE en QAtlas con sus pasos).
  // Usa servidor.use(...) con HttpResponse.error() para simular que no hay red
  // y verifica el mensaje "No se pudo conectar con la PokéAPI".
  it.todo('muestra un error cuando no hay conexión con la PokéAPI');
});

describe('Equipo', () => {
  it('agrega al equipo y no deja agregar el mismo dos veces', async () => {
    render(<App />);
    const usuario = await buscar('pikachu');
    await usuario.click(await screen.findByRole('button', { name: 'Agregar al equipo' }));

    const equipo = screen.getByRole('list', { name: 'Miembros del equipo' });
    expect(within(equipo).getByText('pikachu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ya está en tu equipo' })).toBeDisabled();
    expect(screen.getByText('(1/6)')).toBeInTheDocument();
  });

  it('quita un miembro del equipo', async () => {
    render(<App />);
    const usuario = await buscar('pikachu');
    await usuario.click(await screen.findByRole('button', { name: 'Agregar al equipo' }));
    await usuario.click(screen.getByRole('button', { name: 'Quitar pikachu' }));
    expect(screen.getByText(/Tu equipo está vacío/)).toBeInTheDocument();
  });
});
