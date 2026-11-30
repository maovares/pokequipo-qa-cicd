import { resumenDelEquipo } from '../dominio/debilidades';
import type { Pokemon } from '../dominio/equipo';
import { NOMBRE_TIPO } from '../dominio/tipos';

export function ResumenDebilidades({ equipo }: { equipo: Pokemon[] }) {
  if (equipo.length === 0) return null;

  const filas = resumenDelEquipo(equipo.map((p) => p.tipos)).filter((f) => f.debiles > 0 || f.resistentes > 0);
  const criticas = filas.filter((f) => f.critica);

  return (
    <section className="panel" aria-labelledby="titulo-resumen">
      <h2 id="titulo-resumen">Análisis de debilidades</h2>
      <p role="status" className={criticas.length ? 'alerta' : 'ok'}>
        {criticas.length
          ? `Debilidad crítica: ${criticas.map((f) => NOMBRE_TIPO[f.tipo]).join(', ')}`
          : 'Sin debilidades críticas'}
      </p>
      <table>
        <caption>Miembros débiles y resistentes por tipo de ataque</caption>
        <thead>
          <tr>
            <th scope="col">Ataque</th>
            <th scope="col">Débiles</th>
            <th scope="col">Resisten</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.tipo} className={f.critica ? 'critica' : undefined}>
              <th scope="row">{NOMBRE_TIPO[f.tipo]}</th>
              <td>{f.debiles}</td>
              <td>{f.resistentes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
