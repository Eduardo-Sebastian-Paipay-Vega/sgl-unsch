/** Host sintético al que apunta `SESSION_DO_BASE_URL` dentro del Container cuando hay Service Binding. */
export const INTERNAL_SESSION_HOST = 'session-do.internal';
export const INTERNAL_SESSION_URL = `http://${INTERNAL_SESSION_HOST}`;

/**
 * Decide la URL de sesión que ve la API. Con Service Binding y sesiones en Durable Objects se usa el host
 * interno (interceptado, sin viaje por internet); si falta cualquiera de los dos, se conserva la URL pública.
 */
export function resolveSessionBaseUrl(publicUrl: string | undefined, hasGatewayBinding: boolean): string | undefined {
  if (!publicUrl) return undefined;
  return hasGatewayBinding ? INTERNAL_SESSION_URL : publicUrl;
}
