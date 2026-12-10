/**
 * Ruta de la petición apta para logs y respuestas de error: sin query string (puede llevar
 * términos de búsqueda `?q=`) y con el token del QR público oculto (RF-047).
 * Política de sanitización: docs/arquitectura/routes-map.json → systemErrorsAndLogs.piiLogSanitization.
 */
export function safeUrl(url: string | undefined): string {
  const path = (url ?? '').split('?')[0] ?? '';
  return path.replace(/(\/qr\/)[^/]+/gi, '$1[OCULTO]');
}
