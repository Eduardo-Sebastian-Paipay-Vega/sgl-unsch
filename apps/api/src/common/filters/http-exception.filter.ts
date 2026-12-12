import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';
import type { ProblemDetails } from '@sgl-unsch/contracts';
import { correlationIdOf } from '../http/correlation-id';
import { safeUrl } from '../http/safe-url';

/**
 * Convierte toda excepción en Problem Details (RFC 9457) con `application/problem+json`.
 * Los errores 5xx no exponen el mensaje interno: se registran con su traza y el cliente
 * recibe un texto genérico y el identificador de correlación para reportarlo.
 *
 * Una excepción puede fijar `code` (código de negocio de la ficha RF, por ejemplo
 * `ROLE_NOT_ALLOWED_FOR_STAGE`) y `type` en su cuerpo: `new ConflictException({ code, message })`.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const problem = toProblemDetails(exception, safeUrl(request.originalUrl ?? request.url), correlationIdOf(request));

    if (problem.status >= 500) {
      this.logger.error(
        `${request.method} ${problem.instance} → ${problem.status} [${problem.correlationId ?? 'sin-id'}]`,
        exception instanceof Error ? exception.stack : String(exception)
      );
    }

    response.status(problem.status).type('application/problem+json').json(problem);
  }
}

export function toProblemDetails(exception: unknown, instance: string, correlationId?: string): ProblemDetails {
  const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
  const title = STATUS_CODES[status] ?? 'Error';
  const body = exception instanceof HttpException ? exception.getResponse() : undefined;

  let detail = status >= 500 ? 'Error interno del servidor' : title;
  let errors: string[] | undefined;
  let code: string | undefined;
  let type = 'about:blank';
  let errores: ProblemDetails['errores'];
  let totalFilas: number | undefined;

  if (typeof body === 'string') {
    detail = body;
  } else if (body && typeof body === 'object') {
    const fields = body as Record<string, unknown>;
    if (Array.isArray(fields.message)) {
      errors = fields.message.map(String);
      detail = 'La petición contiene datos inválidos';
    } else if (typeof fields.message === 'string') {
      detail = fields.message;
    }
    if (typeof fields.code === 'string') code = fields.code;
    if (typeof fields.type === 'string') type = fields.type;
    // Solo un 422 de importación (RF-041) puede adjuntar el detalle por fila.
    if (status === HttpStatus.UNPROCESSABLE_ENTITY && Array.isArray(fields.errores)) {
      errores = (fields.errores as ProblemDetails['errores'])!.slice(0, 500);
      if (typeof fields.totalFilas === 'number') totalFilas = fields.totalFilas;
    }
  }

  // Un 5xx inesperado nunca filtra el mensaje interno al cliente.
  if (status >= 500 && !(exception instanceof HttpException)) detail = 'Error interno del servidor';

  return {
    type,
    title,
    status,
    detail,
    instance,
    ...(code ? { code } : {}),
    ...(errors ? { errors } : {}),
    ...(errores ? { errores } : {}),
    ...(totalFilas !== undefined ? { totalFilas } : {}),
    statusCode: status,
    message: errors ?? detail,
    path: instance,
    timestamp: new Date().toISOString(),
    ...(correlationId ? { correlationId } : {})
  };
}
