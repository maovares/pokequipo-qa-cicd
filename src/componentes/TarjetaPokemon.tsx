import { calcularDebilidades, formatearMultiplicador } from '../dominio/debilidades';
import type { Pokemon } from '../dominio/equipo';
import { InsigniaTipo } from './InsigniaTipo';

interface Props {
  pokemon: Pokemon;
  enEquipo: boolean;
  equipoLleno: boolean;
  onAgregar: (pokemon: Pokemon) => void;
}

export function TarjetaPokemon({ pokemon, enEquipo, equipoLleno, onAgregar }: Props) {
  const debilidades = calcularDebilidades(pokemon.tipos);
  const etiqueta = enEquipo ? 'Ya está en tu equipo' : equipoLleno ? 'Equipo lleno' : 'Agregar al equipo';

  return (
    <article className="tarjeta" aria-labelledby={`pk-${pokemon.id}`}>
      {pokemon.imagen && <img src={pokemon.imagen} alt={pokemon.nombre} width={160} height={160} />}
      <div>
        <p className="numero">#{String(pokemon.id).padStart(4, '0')}</p>
        <h2 id={`pk-${pokemon.id}`} className="nombre">{pokemon.nombre}</h2>
        <p className="tipos">
          {pokemon.tipos.map((t) => <InsigniaTipo key={t} tipo={t} />)}
        </p>
        <h3>Débil contra</h3>
        <ul className="lista-insignias" aria-label="Debilidades">
          {debilidades.map((d) => (
            <li key={d.tipo}>
              <InsigniaTipo tipo={d.tipo} sufijo={formatearMultiplicador(d.valor)} />
            </li>
          ))}
        </ul>
        <button type="button" disabled={enEquipo || equipoLleno} onClick={() => onAgregar(pokemon)}>
          {etiqueta}
        </button>
      </div>
    </article>
  );
}
