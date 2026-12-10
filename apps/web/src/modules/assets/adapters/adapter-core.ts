/**
 * Núcleo común de los adaptadores de M2 (assets): error tipado y traducción de los
 * errores de `apiFetch` (apps/web/src/shared/api/client.ts) a `AdapterError`.
 *
 * Las utilidades de simulación (`?simular=`, `networkDelay`) quedan solo para los
 * adaptadores diferidos que aún no se conectan; los métodos MVP no las usan (PD-R01).
 *
 * Simulación en desarrollo: añadir `?simular=<lista>` a la URL de la pantalla.
 *   lento   → latencia de 1.6 s (permite ver Skeleton / ProgressBar)
 *   vacio   → listas vacías (Empty first-use)
 *   error   → 500 con traceId
 *   red     → fallo de red (NETWORK)
 *   403 | 404 | 409 | 410 | 412 | 413 | 422 | 429 → fuerza ese código HTTP
 */

import {
  codeForStatus,
  DeferredFeatureError,
  isAbortError,
  isDeferredFeatureError,
  normalizeApiError
} from '@/shared/api/errors';

export type AdapterErrorCode =
  | 'NETWORK'
  | 'FORBIDDEN'
  | 'ASSET_NOT_FOUND'
  | 'DUPLICATE_ASSET_CODE'
  | 'DUPLICATE_SERIAL'
  | 'BATCH_EXPIRED'
  | 'PRECONDITION_FAILED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNPROCESSABLE'
  | 'ASSET_DECOMMISSIONED'
  | 'ILLEGAL_STATE_TRANSITION'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAUTHORIZED'
  | 'TIMEOUT'
  | 'FEATURE_DEFERRED'
  // Códigos de negocio RFC 9457 que define la API (p. ej. `ASSET_NOT_OPERATIVE`).
  | (string & {});

export class AdapterError<TDetail = unknown> extends Error {
  readonly status: number;
  readonly code: AdapterErrorCode;
  readonly traceId: string;
  readonly retryAfterSeconds?: number;
  /** Campo del formulario afectado (409/422). */
  readonly field?: string;
  /** Datos adicionales del error (p. ej. versión actual en un 412). */
  readonly detail?: TDetail;

  constructor(init: {
    status: number;
    code: AdapterErrorCode;
    message: string;
    retryAfterSeconds?: number;
    field?: string;
    detail?: TDetail;
    /** `correlationId` del servidor; si falta se genera uno local. */
    traceId?: string;
  }) {
    super(init.message);
    this.name = 'AdapterError';
    this.status = init.status;
    this.code = init.code;
    this.traceId = init.traceId ?? createTraceId();
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.field = init.field;
    this.detail = init.detail;
  }
}

export function isAdapterError(error: unknown): error is AdapterError {
  return error instanceof AdapterError;
}

/** Sobrescribe código o mensaje según el estado HTTP (p. ej. 404 → `ASSET_NOT_FOUND`). */
export type ErrorOverrides = Partial<Record<number, { code?: AdapterErrorCode; message?: string }>>;

/**
 * Traduce cualquier error de `apiFetch*` a `AdapterError`, conservando estado, código de
 * negocio RFC 9457, `Retry-After` y el `correlationId` del servidor como `traceId`.
 * Los `AbortError` y los `AdapterError` se devuelven sin envolver.
 */
export function toAdapterError(error: unknown, overrides: ErrorOverrides = {}): unknown {
  if (isAdapterError(error) || isAbortError(error)) return error;
  if (isDeferredFeatureError(error)) {
    return new AdapterError({ status: 501, code: 'FEATURE_DEFERRED', message: error.message, traceId: error.traceId });
  }
  const n = normalizeApiError(error);
  const o = overrides[n.status];
  const businessCode = n.code !== codeForStatus(n.status) ? n.code : undefined;
  return new AdapterError({
    status: n.status,
    code: businessCode ?? o?.code ?? n.code,
    message: o?.message && !businessCode ? o.message : n.message,
    retryAfterSeconds: n.retryAfterSeconds,
    field: n.field,
    traceId: n.traceId
  });
}

/** Error controlado para funcionalidades fuera del MVP o sin endpoint aprobado (PD-R05). */
export function deferredAdapterError(
  rf: string,
  release: 'R2' | 'R3' | 'PENDIENTE_ESPECIFICACION',
  feature?: string
): AdapterError<{ rf: string; release: string }> {
  const d = new DeferredFeatureError(rf, release, feature);
  return new AdapterError({
    status: 501,
    code: 'FEATURE_DEFERRED',
    message: d.message,
    traceId: 'deferred',
    detail: { rf, release }
  });
}

export function createTraceId(): string {
  return `trc-${randomHex(6)}-${randomHex(4)}`;
}

/** UUID v4 para `Idempotency-Key` (uno por intento lógico de envío). */
export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const h = randomHex(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20)}${randomHex(6)}`;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ------------------------------ Simulación ------------------------------ */

export type SimulationFlag =
  | 'lento'
  | 'vacio'
  | 'error'
  | 'red'
  | '403'
  | '404'
  | '409'
  | '410'
  | '412'
  | '413'
  | '422'
  | '429';

export function getSimulationFlags(): Set<SimulationFlag> {
  if (typeof window === 'undefined') return new Set();
  const raw = new URLSearchParams(window.location.search).get('simular') ?? '';
  return new Set(
    raw
      .split(',')
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean) as SimulationFlag[]
  );
}

export function isSimulated(flag: SimulationFlag): boolean {
  return getSimulationFlags().has(flag);
}

export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Abortado', 'AbortError'));
    });
  });
}

/** Latencia simulada de red (más larga con `?simular=lento`). */
export function networkDelay(signal?: AbortSignal, base = 380): Promise<void> {
  return wait(isSimulated('lento') ? 1600 : base, signal);
}

/**
 * Lanza los errores transversales simulados (`red`, `error`, `403`, `404`).
 * Los códigos específicos de cada operación (409, 412, 429…) los decide cada método.
 */
export function throwSimulatedTransversal(options: { allow404?: boolean } = {}): void {
  const flags = getSimulationFlags();
  if (flags.has('red')) {
    throw new AdapterError({ status: 0, code: 'NETWORK', message: 'Sin conexión con el servidor.' });
  }
  if (flags.has('error')) {
    throw new AdapterError({
      status: 500,
      code: 'INTERNAL',
      message: 'El servidor no pudo completar la operación.'
    });
  }
  if (flags.has('403')) {
    throw new AdapterError({
      status: 403,
      code: 'FORBIDDEN',
      message: 'El recurso está fuera del ámbito de tu rol institucional.'
    });
  }
  if (options.allow404 && flags.has('404')) {
    throw new AdapterError({
      status: 404,
      code: 'ASSET_NOT_FOUND',
      message: 'El activo solicitado no existe o fue retirado.'
    });
  }
}

/** Mensaje legible para un error cualquiera (Toast / Message). */
export function describeError(error: unknown): { summary: string; detail: string; traceId?: string } {
  if (isAdapterError(error)) {
    const summary =
      error.status === 0 ? 'Sin conexión' : `Error ${error.status}`;
    return { summary, detail: error.message, traceId: error.traceId };
  }
  return { summary: 'Error inesperado', detail: 'Ocurrió un problema al procesar la solicitud.' };
}
