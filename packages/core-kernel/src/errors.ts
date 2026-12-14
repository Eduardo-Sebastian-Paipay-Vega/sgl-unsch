/** Jerarquía de errores de dominio (ADR-006). Se mapean a Problem Details en `problem.ts`. */
export class DomainError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Readonly<Record<string, unknown>> | undefined;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends DomainError {
  readonly errors: readonly string[];
  constructor(errors: readonly string[], code = '') {
    super(400, code, 'La petición contiene datos inválidos');
    this.errors = errors;
  }
}
export class UnauthorizedError extends DomainError {
  constructor(code = 'AUTH_SESSION_REQUIRED', message = 'Sesión institucional requerida') {
    super(401, code, message);
  }
}
export class ForbiddenError extends DomainError {
  constructor(code = 'OPERATION_NOT_ALLOWED_FOR_ROLE', message = 'Rol sin permisos para esta operación') {
    super(403, code, message);
  }
}
export class NotFoundError extends DomainError {
  constructor(code = '', message = 'Not Found') {
    super(404, code, message);
  }
}
export class ConflictError extends DomainError {
  constructor(code = '', message = 'Conflict') {
    super(409, code, message);
  }
}
export class PreconditionFailedError extends DomainError {
  constructor(code = 'VERSION_CONFLICT', message = 'La versión del recurso no coincide con If-Match') {
    super(412, code, message);
  }
}
export class UnprocessableError extends DomainError {
  constructor(code = 'BUSINESS_RULE_VIOLATION', message = 'La operación incumple una regla de negocio') {
    super(422, code, message);
  }
}
