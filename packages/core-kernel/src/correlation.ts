export const CORRELATION_HEADER = 'x-correlation-id';
const MAX_LENGTH = 128;
const SAFE_ID = /^[A-Za-z0-9._:-]+$/;

/**
 * Misma política que `apps/api/src/common/http/correlation-id.ts`: acepta `X-Correlation-Id` o
 * `X-Request-Id` solo si es seguro (≤128, `[A-Za-z0-9._:-]`); si no, genera uno nuevo.
 */
export function resolveCorrelationId(
  headers: { get(name: string): string | null },
  generate: () => string = () => globalThis.crypto.randomUUID()
): string {
  const incoming = headers.get(CORRELATION_HEADER) ?? headers.get('x-request-id');
  return incoming && incoming.length <= MAX_LENGTH && SAFE_ID.test(incoming) ? incoming : generate();
}
