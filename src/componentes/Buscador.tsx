import { useState, type FormEvent } from 'react';

interface Props {
  onBuscar: (texto: string) => void;
  cargando: boolean;
}

export function Buscador({ onBuscar, cargando }: Props) {
  const [texto, setTexto] = useState('');

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    onBuscar(texto);
  }

  return (
    <form className="buscador" role="search" onSubmit={enviar}>
      <label htmlFor="busqueda">Buscar Pokémon</label>
      <div className="buscador-fila">
        <input
          id="busqueda"
          type="search"
          placeholder="pikachu, 25, mr. mime…"
          autoComplete="off"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button type="submit" disabled={cargando}>
          {cargando ? 'Buscando…' : 'Buscar'}
        </button>
      </div>
    </form>
  );
}
