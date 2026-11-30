import { MAX_EQUIPO, type Pokemon } from '../dominio/equipo';
import { InsigniaTipo } from './InsigniaTipo';

interface Props {
  equipo: Pokemon[];
  onQuitar: (id: number) => void;
  onVaciar: () => void;
}

export function PanelEquipo({ equipo, onQuitar, onVaciar }: Props) {
  return (
    <section className="panel" aria-labelledby="titulo-equipo">
      <div className="panel-encabezado">
        <h2 id="titulo-equipo">
          Tu equipo <span className="contador">({equipo.length}/{MAX_EQUIPO})</span>
        </h2>
        {equipo.length > 0 && (
          <button type="button" className="secundario" onClick={onVaciar}>
            Vaciar
          </button>
        )}
      </div>
      {equipo.length === 0 ? (
        <p className="vacio">Tu equipo está vacío. Busca un Pokémon y agrégalo.</p>
      ) : (
        <ul className="equipo" aria-label="Miembros del equipo">
          {equipo.map((p) => (
            <li key={p.id}>
              {p.imagen && <img src={p.imagen} alt="" width={48} height={48} />}
              <span className="nombre">{p.nombre}</span>
              <span className="tipos">
                {p.tipos.map((t) => <InsigniaTipo key={t} tipo={t} />)}
              </span>
              <button type="button" className="secundario" aria-label={`Quitar ${p.nombre}`} onClick={() => onQuitar(p.id)}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
