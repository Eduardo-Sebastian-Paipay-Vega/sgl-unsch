import { type ApiResponse, type ApiErrorResponse } from '@sgl-unsch/contracts';
import {
  CURRENT_APP_VERSION,
  emitForceUpdate,
  emitNetworkStatus,
  isVersionOutdated
} from '@/shared/system-states/system-state-bus';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export class ApiClientError extends Error {
  public readonly traceId?: string;
  public readonly retryAfterSeconds?: number;

  constructor(
    public readonly statusCode: number,
    public readonly errorDetails: ApiErrorResponse,
    options?: { traceId?: string; retryAfterSeconds?: number }
  ) {
    super(
      Array.isArray(errorDetails.message)
        ? errorDetails.message.join(', ')
        : errorDetails.message || 'Error en la petición a la API'
    );
    this.name = 'ApiClientError';
    this.traceId = options?.traceId ?? errorDetails.correlationId;
    this.retryAfterSeconds = options?.retryAfterSeconds;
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

interface RequestOptions extends RequestInit {
  idempotencyKey?: string;
  /** Evita redirección automática a /401 en cliente (útil en verificaciones silenciosas). */
  skipAuthRedirect?: boolean;
  /** Evita redirección automática a /mantenimiento o /429 en cliente. */
  skipSystemRedirect?: boolean;
  /** Redirige automáticamente a /403 (sin cerrar sesión) cuando el servidor responde 403. */
  redirectOnForbidden?: boolean;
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

export async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const {
    idempotencyKey,
    skipAuthRedirect = false,
    skipSystemRedirect = false,
    redirectOnForbidden = false,
    ...fetchInit
  } = options;

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(fetchInit.headers || {});
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-App-Version', CURRENT_APP_VERSION);

  if (idempotencyKey) {
    headers.set('Idempotency-Key', idempotencyKey);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchInit,
      headers,
      credentials: 'include'
    });
  } catch {
    if (typeof window !== 'undefined') {
      emitNetworkStatus(true);
    }
    throw new NetworkOfflineError();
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
        window.location.assign('/mantenimiento');
      }
      throw new ApiClientError(503, errorJson, { traceId });
    }

    throw new ApiClientError(response.status, errorJson, { traceId });
  }

  return response.json();
}
