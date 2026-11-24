import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export const CORRELATION_HEADER = 'x-correlation-id';
const MAX_LENGTH = 128;
const SAFE_ID = /^[A-Za-z0-9._:-]+$/;

/**
 * Devuelve el identificador de correlación de la petición: el que envía el cliente en
 * `X-Correlation-Id` o `X-Request-Id`, si es seguro, o uno nuevo. Lo repite en la respuesta.
 * Lo usa pino-http como `req.id`, así que aparece en cada línea de log y en los errores.
 */
export function resolveCorrelationId(req: IncomingMessage, res: ServerResponse): string {
  const incoming = firstHeader(req.headers[CORRELATION_HEADER]) ?? firstHeader(req.headers['x-request-id']);
  const id = incoming && incoming.length <= MAX_LENGTH && SAFE_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader('X-Correlation-Id', id);
  return id;
}

/** Identificador ya asignado a la petición (por pino-http) o el de la cabecera. */
export function correlationIdOf(req: IncomingMessage & { id?: unknown }): string | undefined {
  if (typeof req.id === 'string') return req.id;
  return firstHeader(req.headers[CORRELATION_HEADER]);
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
