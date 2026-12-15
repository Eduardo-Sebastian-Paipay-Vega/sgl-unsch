import { type ApiResponse, type ApiErrorResponse } from '@sgl-unsch/contracts';
import {
  CURRENT_APP_VERSION,
  emitForceUpdate,
  emitNetworkStatus,
  isVersionOutdated
} from '@/shared/system-states/system-state-bus';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production' ? '/api/v1' : 'http://localhost:3001/api/v1');

export class ApiClientError extends Error {
  public readonly traceId?: string;
  public readonly retryAfterSeconds?: number;
  public readonly code?: string;

  constructor(
    public readonly statusCode: number,
    public readonly errorDetails: ApiErrorResponse,
    options?: { traceId?: string; retryAfterSeconds?: number }
  ) {
    const resolvedMessage =
      errorDetails.detail ||
      (Array.isArray(errorDetails.message)
        ? errorDetails.message.join(', ')
        : errorDetails.message) ||
      errorDetails.title ||
      'Error en la petición a la API';

    super(resolvedMessage);
    this.name = 'ApiClientError';
    this.traceId = options?.traceId ?? errorDetails.correlationId;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.code = errorDetails.code;
  }
}

export class ForbiddenError extends ApiClientError {
  constructor(errorDetails: ApiErrorResponse, traceId?: string) {
    super(403, errorDetails, { traceId });
    this.name = 'ForbiddenError';
  }
}

export class RateLimitError extends ApiClientError {
  constructor(
    retryAfterSeconds: number,
    errorDetails: ApiErrorResponse,
    traceId?: string
  ) {
    super(429, errorDetails, { traceId, retryAfterSeconds });
    this.name = 'RateLimitError';
  }
}

export class NetworkOfflineError extends Error {
  constructor(message = 'Sin conexión de red con el servidor') {
    super(message);
    this.name = 'NetworkOfflineError';
  }
}

/** El servidor no respondió dentro del plazo (`timeoutMs`); BE-003. */
export class RequestTimeoutError extends Error {
  constructor(public readonly timeoutMs: number) {
    super(`El servidor no respondió en ${Math.round(timeoutMs / 1000)} s`);
    this.name = 'RequestTimeoutError';
  }
}

export interface RequestOptions extends RequestInit {
  idempotencyKey?: string;
  /** Versión conocida del recurso para `If-Match` (valor del `ETag` o entero `version`). */
  ifMatch?: string | number | null;
  /** Tiempo máximo de espera en ms (por defecto 20 s). */
  timeoutMs?: number;
  /** Evita redirección automática a /401 en cliente (útil en verificaciones silenciosas). */
  skipAuthRedirect?: boolean;
  /** Evita redirección automática a /mantenimiento o /429 en cliente. */
  skipSystemRedirect?: boolean;
  /** Redirige automáticamente a /403 (sin cerrar sesión) cuando el servidor responde 403. */
  redirectOnForbidden?: boolean;
}

/** Respuesta desenvuelta con los metadatos HTTP que necesitan la concurrencia optimista y la trazabilidad. */
export interface ApiResult<T> {
  data: T;
  etag: string | null;
  correlationId: string | null;
  status: number;
}

export const DEFAULT_TIMEOUT_MS = 20_000;
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_COOKIE_NAME = 'sgl_csrf';

/** Token CSRF recibido en el cuerpo de `POST /auth/login`; respaldo si la cookie no es legible. */
let csrfTokenFallback: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfTokenFallback = token;
}

/**
 * Lee la cookie `sgl_csrf` (no HttpOnly, patrón *double submit*, RN-SEG-21).
 * La cookie de sesión `sgl_sid` es HttpOnly y nunca se lee desde el cliente.
 */
export function readCsrfToken(): string | null {
  if (typeof document !== 'undefined' && typeof document.cookie === 'string') {
    for (const part of document.cookie.split(';')) {
      const idx = part.indexOf('=');
      if (idx <= 0) continue;
      if (part.slice(0, idx).trim() !== CSRF_COOKIE_NAME) continue;
      const raw = part.slice(idx + 1).trim();
      if (!raw) break;
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return csrfTokenFallback;
}

export function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatIfMatch(value: string | number): string {
  const raw = String(value).trim();
  return raw.startsWith('"') || raw.startsWith('W/') ? raw : `"${raw}"`;
}

/** Combina la señal del llamador con un timeout sin depender de `AbortSignal.any`. */
function withTimeout(signal: AbortSignal | null | undefined, timeoutMs: number) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    dispose: () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  };
}

function parseRetryAfter(headerValue: string | null): number {
  if (!headerValue) return 30;
  const asSeconds = Number.parseInt(headerValue, 10);
  if (Number.isFinite(asSeconds) && asSeconds > 0) {
    return asSeconds;
  }
  const asDate = Date.parse(headerValue);
  if (!Number.isNaN(asDate)) {
    const diff = Math.ceil((asDate - Date.now()) / 1000);
    return diff > 0 ? diff : 30;
  }
  return 30;
}

async function request(endpoint: string, options: RequestOptions): Promise<Response> {
  const {
    idempotencyKey,
    ifMatch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    skipAuthRedirect = false,
    skipSystemRedirect = false,
    redirectOnForbidden = false,
    ...fetchInit
  } = options;

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const method = (fetchInit.method ?? 'GET').toUpperCase();

  const headers = new Headers(fetchInit.headers || {});
  const isFormData = typeof FormData !== 'undefined' && fetchInit.body instanceof FormData;
  // Con FormData el navegador fija el boundary del multipart: no se fuerza Content-Type.
  if (!headers.has('Content-Type') && !isFormData) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-App-Version', CURRENT_APP_VERSION);
  if (!headers.has('X-Correlation-Id')) {
    headers.set('X-Correlation-Id', createCorrelationId());
  }
  if (!SAFE_METHODS.has(method)) {
    const csrf = readCsrfToken();
    if (csrf) headers.set('X-CSRF-Token', csrf);
  }
  if (ifMatch !== undefined && ifMatch !== null && ifMatch !== '') {
    headers.set('If-Match', formatIfMatch(ifMatch));
  }
  if (idempotencyKey) {
    headers.set('Idempotency-Key', idempotencyKey);
  }

  const timeout = withTimeout(fetchInit.signal, timeoutMs);
  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchInit,
      method,
      headers,
      signal: timeout.signal,
      credentials: 'include'
    });
  } catch (error) {
    if (timeout.didTimeout()) {
      throw new RequestTimeoutError(timeoutMs);
    }
    if (fetchInit.signal?.aborted) {
      throw error;
    }
    if (typeof window !== 'undefined') {
      emitNetworkStatus(true);
    }
    throw new NetworkOfflineError();
  } finally {
    timeout.dispose();
  }

  if (typeof window !== 'undefined') {
    emitNetworkStatus(false);

    // Detección de actualización obligatoria (Force Update)
    const minAppVersion = response.headers.get('X-Min-App-Version');
    if (
      minAppVersion &&
      isVersionOutdated(CURRENT_APP_VERSION, minAppVersion)
    ) {
      emitForceUpdate(minAppVersion);
    }
  }

  if (!response.ok) {
    const headerTraceId =
      response.headers.get('x-correlation-id') ||
      response.headers.get('x-request-id') ||
      undefined;

    let errorJson: ApiErrorResponse;
    try {
      errorJson = await response.json();
    } catch {
      errorJson = {
        statusCode: response.status,
        timestamp: new Date().toISOString(),
        path: endpoint,
        error: response.statusText,
        message: 'No fue posible procesar la respuesta de error del servidor',
        correlationId: headerTraceId
      };
    }

    const traceId = errorJson.correlationId || headerTraceId;
    const isBrowser = typeof window !== 'undefined';

    if (response.status === 401) {
      if (isBrowser && !skipAuthRedirect && !window.location.pathname.startsWith('/401')) {
        const returnUrl = `${window.location.pathname}${window.location.search}`;
        window.location.assign(`/401?returnUrl=${encodeURIComponent(returnUrl)}`);
      }
      throw new ApiClientError(401, errorJson, { traceId });
    }

    if (response.status === 403) {
      // Regla: 403 nunca cierra la sesión del usuario.
      if (isBrowser && redirectOnForbidden && !window.location.pathname.startsWith('/403')) {
        window.location.assign('/403');
      }
      throw new ForbiddenError(errorJson, traceId);
    }

    if (response.status === 429) {
      const retryAfterSeconds = parseRetryAfter(
        response.headers.get('Retry-After')
      );
      if (isBrowser && !skipSystemRedirect && !window.location.pathname.startsWith('/429')) {
        window.location.assign(`/429?retryAfter=${retryAfterSeconds}`);
      }
      throw new RateLimitError(retryAfterSeconds, errorJson, traceId);
    }

    if (response.status === 503) {
      if (isBrowser && !skipSystemRedirect && !window.location.pathname.startsWith('/mantenimiento')) {
        const params = new URLSearchParams();
        if (traceId) {
          params.set('traceId', traceId);
        }
        const retryAfterHeader = response.headers.get('Retry-After');
        if (retryAfterHeader) {
          params.set('eta', retryAfterHeader);
        }
        const query = params.toString();
        window.location.assign(query ? `/mantenimiento?${query}` : '/mantenimiento');
      }
      throw new ApiClientError(503, errorJson, { traceId });
    }

    throw new ApiClientError(response.status, errorJson, { traceId });
  }

  return response;
}

async function readJson<T>(response: Response): Promise<ApiResponse<T>> {
  const text = response.status === 204 ? '' : await response.text();
  if (!text) {
    return { success: true, data: undefined as T, timestamp: new Date().toISOString() };
  }
  return JSON.parse(text) as ApiResponse<T>;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  return readJson<T>(await request(endpoint, options));
}

/** Igual que `apiFetch`, pero devuelve `data` desenvuelto junto con `ETag` y correlation id. */
export async function apiFetchWithMeta<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResult<T>> {
  const response = await request(endpoint, options);
  const body = await readJson<T>(response);
  return {
    data: body.data,
    etag: response.headers.get('ETag'),
    correlationId: response.headers.get('X-Correlation-Id'),
    status: response.status
  };
}

/** Descarga binaria (plantillas, actas). No desenvuelve `ApiResponse`. */
export async function apiFetchBlob(
  endpoint: string,
  options: RequestOptions = {}
): Promise<{ blob: Blob; filename: string | null }> {
  const response = await request(endpoint, options);
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return { blob: await response.blob(), filename: match ? decodeURIComponent(match[1]) : null };
}

/** Construye una query string omitiendo valores vacíos. */
export function toQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
