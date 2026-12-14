import type { ProblemDetails } from '@sgl-unsch/contracts';
import { DomainError, ValidationError } from './errors.ts';

/** Equivalente a `http.STATUS_CODES` de Node para los códigos usados por la API. */
const STATUS_TITLES: Readonly<Record<number, string>> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  412: 'Precondition Failed',
  413: 'Payload Too Large',
  415: 'Unsupported Media Type',
  422: 'Unprocessable Entity',
  428: 'Precondition Required',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  501: 'Not Implemented',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout'
};

export function statusTitle(status: number): string {
  return STATUS_TITLES[status] ?? 'Error';
}

export const PROBLEM_CONTENT_TYPE = 'application/problem+json';

/**
 * Reproduce `toProblemDetails` de `apps/api/src/common/filters/http-exception.filter.ts`:
 * un 5xx nunca expone el mensaje interno; `message` es la lista de errores si hay validación.
 */
export function toProblemDetails(exception: unknown, instance: string, correlationId?: string): ProblemDetails {
  const known = exception instanceof DomainError ? exception : undefined;
  const status = known ? known.status : 500;
  const title = statusTitle(status);

  let detail = status >= 500 ? 'Error interno del servidor' : title;
  let errors: string[] | undefined;
  let code: string | undefined;

  if (known && status < 500) {
    detail = known.message;
    code = known.code || undefined;
    if (known instanceof ValidationError) {
      errors = [...known.errors];
      detail = 'La petición contiene datos inválidos';
    }
  } else if (known) {
    code = known.code || undefined;
  }

  return {
    type: 'about:blank',
    title,
    status,
    detail,
    instance,
    ...(code ? { code } : {}),
    ...(errors ? { errors } : {}),
    statusCode: status,
    message: errors ?? detail,
    path: instance,
    timestamp: new Date().toISOString(),
    ...(correlationId ? { correlationId } : {})
  } as ProblemDetails;
}
