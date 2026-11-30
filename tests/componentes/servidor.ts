import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import bulbasaur from '../fixtures/bulbasaur.json';
import charizard from '../fixtures/charizard.json';
import gengar from '../fixtures/gengar.json';
import gyarados from '../fixtures/gyarados.json';
import lucario from '../fixtures/lucario.json';
import pikachu from '../fixtures/pikachu.json';
import snorlax from '../fixtures/snorlax.json';

export const FIXTURES: Record<string, unknown> = { pikachu, charizard, bulbasaur, gengar, gyarados, snorlax, lucario };

export const pokeapiFeliz = http.get('https://pokeapi.co/api/v2/pokemon/:nombre', ({ params }) => {
  const datos = FIXTURES[String(params.nombre)];
  return datos ? HttpResponse.json(datos) : new HttpResponse('Not Found', { status: 404 });
});

export const servidor = setupServer(pokeapiFeliz);
