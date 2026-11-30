import { useState } from 'react';
import { buscarPokemon, ErrorPokeApi } from './api/pokeapi';
import { Buscador } from './componentes/Buscador';
import { PanelEquipo } from './componentes/PanelEquipo';
import { ResumenDebilidades } from './componentes/ResumenDebilidades';
import { TarjetaPokemon } from './componentes/TarjetaPokemon';
import { equipoLleno, estaEnEquipo, type Pokemon } from './dominio/equipo';
import { etiquetaEntorno } from './entorno';
import { useEquipo } from './hooks/useEquipo';

type Estado =
  | { tipo: 'inicial' }
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'resultado'; pokemon: Pokemon };

export default function App() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'inicial' });
  const { equipo, agregar, quitar, vaciar } = useEquipo();

  async function buscar(texto: string) {
    setEstado({ tipo: 'cargando' });
    try {
      setEstado({ tipo: 'resultado', pokemon: await buscarPokemon(texto) });
    } catch (error) {
      const mensaje = error instanceof ErrorPokeApi ? error.message : 'Error inesperado';
      setEstado({ tipo: 'error', mensaje });
    }
  }

  return (
    <>
      <header className="encabezado">
        <h1>PokéQuipo</h1>
        <p>Arma tu equipo de seis y descubre sus debilidades.</p>
      </header>
      <main>
        <div className="columna">
          <Buscador onBuscar={buscar} cargando={estado.tipo === 'cargando'} />
          {estado.tipo === 'error' && (
            <p role="alert" className="error">
              {estado.mensaje}
            </p>
          )}
          {estado.tipo === 'resultado' && (
            <TarjetaPokemon
              pokemon={estado.pokemon}
              enEquipo={estaEnEquipo(equipo, estado.pokemon.id)}
              equipoLleno={equipoLleno(equipo)}
              onAgregar={agregar}
            />
          )}
        </div>
        <div className="columna">
          <PanelEquipo equipo={equipo} onQuitar={quitar} onVaciar={vaciar} />
          <ResumenDebilidades equipo={equipo} />
        </div>
      </main>
      <footer>
        Datos: <a href="https://pokeapi.co">PokéAPI</a> · Versión {__APP_VERSION__} · {etiquetaEntorno()}
      </footer>
    </>
  );
}
