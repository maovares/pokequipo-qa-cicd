// Etiqueta visible del entorno donde corre la app (ayuda a QA a no confundir ambientes).
const ENTORNOS: Record<string, string> = {
  localhost: 'desarrollo',
  '127.0.0.1': 'desarrollo',
  'github.com': 'producción',
};

export function etiquetaEntorno(): string {
  return ENTORNOS[window.location.hostname].toUpperCase();
}
