import { NOMBRE_TIPO, type Tipo } from '../dominio/tipos';

export function InsigniaTipo({ tipo, sufijo }: { tipo: Tipo; sufijo?: string }) {
  return (
    <span className={`insignia tipo-${tipo}`}>
      {NOMBRE_TIPO[tipo]}
      {sufijo && <strong> {sufijo}</strong>}
    </span>
  );
}
