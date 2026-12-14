/**
 * Etiqueta de respaldo para un código de estado, prioridad o severidad que la API envíe y que la
 * pantalla no tenga en su mapa (valor nuevo, nulo o con otro formato desde un Worker).
 * Se muestra el código tal cual, o "Sin dato", en lugar de romper la pantalla.
 */
export function fallbackLabel(code: unknown): string {
  if (code === null || code === undefined) return 'Sin dato';
  const text = String(code).trim();
  return text === '' ? 'Sin dato' : text;
}
