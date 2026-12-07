/**
 * Normalización común de errores de la API para los adaptadores de cada módulo.
 *
 * Cada módulo conserva su propia clase de error (pantallas y pruebas dependen de ella);
 * este archivo traduce `ApiClientError`, red y timeout a un objeto plano que esas
 * clases consumen, conservando el `correlationId` del servidor como `traceId` (V7 de ASVS:
 * se muestra el identificador, nunca la traza).
 */
import {
  ApiClientError,
  NetworkOfflineError,
  RequestTimeoutError
} from './client';

export interface NormalizedApiError {
  /** Estado HTTP; 0 para fallos de red y 408 para timeout del cliente. */
  status: number;
  /** Código estable de negocio (`code` de RFC 9457) o uno derivado del estado. */
  code: string;
  message: string;
  traceId: string;
  retryAfterSeconds?: number;
  /** Primer campo señalado por la API en errores de validación, si se puede deducir. */
  field?: string;
  /** Errores de validación campo a campo (RFC 9457 `errors`). */
  errors?: string[];
}

const CODE_BY_STATUS: Record<number, string> = {
  0: 'NETWORK',
  400: 'UNPROCESSABLE',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  408: 'TIMEOUT',
  409: 'CONFLICT',
  410: 'GONE',
  412: 'PRECONDITION_FAILED',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'UNPROCESSABLE',
  428: 'PRECONDITION_REQUIRED',
  429: 'TOO_MANY_REQUESTS',
  501: 'NOT_IMPLEMENTED',
  503: 'SERVICE_UNAVAILABLE'
};

export function codeForStatus(status: number): string {
  return CODE_BY_STATUS[status] ?? (status >= 500 ? 'INTERNAL' : 'UNPROCESSABLE');
}

function localTraceId(): string {
  return `web-${Date.now().toString(36)}`;
}

/** Traduce cualquier error lanzado por `apiFetch*` a una forma común. */
export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof ApiClientError) {
    const details = error.errorDetails;
    const errors = Array.isArray(details.errors)
      ? details.errors
      : Array.isArray(details.message)
        ? details.message
        : undefined;
    const field = errors?.[0]?.split(/\s/)[0];
    return {
      status: error.statusCode,
      code: details.code ?? codeForStatus(error.statusCode),
      message: error.message,
      traceId: error.traceId ?? localTraceId(),
      retryAfterSeconds: error.retryAfterSeconds,
      field: field && /^[a-zA-Z_.]+$/.test(field) ? field : undefined,
      errors
    };
  }
  if (error instanceof RequestTimeoutError) {
    return { status: 408, code: 'TIMEOUT', message: error.message, traceId: localTraceId() };
  }
  if (error instanceof NetworkOfflineError) {
    return { status: 0, code: 'NETWORK', message: 'Sin conexión con el servidor.', traceId: localTraceId() };
  }
  return {
    status: 500,
    code: 'INTERNAL',
    message: error instanceof Error ? error.message : 'Error inesperado.',
    traceId: localTraceId()
  };
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === 'AbortError'
    : error instanceof Error && error.name === 'AbortError';
}

export type DeferredRelease = 'R2' | 'R3';

/**
 * Funcionalidad fuera del MVP (Release 2/3) o sin endpoint aprobado.
 * Las pantallas lo muestran como estado controlado («Disponible en Release N» /
 * «Pendiente de especificación»), nunca con datos simulados.
 */
export class DeferredFeatureError extends Error {
  readonly status = 501;
  readonly code = 'FEATURE_DEFERRED';
  readonly traceId = 'deferred';

  constructor(
    public readonly rf: string,
    public readonly release: DeferredRelease | 'PENDIENTE_ESPECIFICACION',
    feature?: string
  ) {
    super(
      release === 'PENDIENTE_ESPECIFICACION'
        ? `${feature ?? 'Esta funcionalidad'} está pendiente de especificación (${rf}): aún no tiene endpoint aprobado.`
        : `${feature ?? 'Esta funcionalidad'} estará disponible en ${release === 'R2' ? 'Release 2' : 'Release 3'} (${rf}).`
    );
    this.name = 'DeferredFeatureError';
  }
}

export function isDeferredFeatureError(error: unknown): error is DeferredFeatureError {
  return error instanceof DeferredFeatureError;
}

/** Lanza el error controlado; útil como cuerpo de métodos diferidos. */
export function deferred(rf: string, release: DeferredRelease | 'PENDIENTE_ESPECIFICACION', feature?: string): never {
  throw new DeferredFeatureError(rf, release, feature);
}
