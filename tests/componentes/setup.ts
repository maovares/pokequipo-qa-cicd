import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { servidor } from './servidor';

// MSW intercepta las peticiones a la PokéAPI: los componentes se prueban
// con datos conocidos, sin depender de la red.
beforeAll(() => servidor.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  servidor.resetHandlers();
  cleanup();
  localStorage.clear();
});
afterAll(() => servidor.close());
