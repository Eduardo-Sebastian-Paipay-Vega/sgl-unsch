import { UserRole, type TenantType } from '@sgl-unsch/contracts';

export { extractTenantSubdomain } from './subdomain';

export class DomainWorkerError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

export interface SessionDoNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(req: Request): Promise<Response> };
}

export interface ActorContext {
  id: string;
  email: string;
  nombreCompleto?: string;
  roles: UserRole[];
  tenantId: string;
  scope: {
    tenantId?: string;
    tenantTipo?: TenantType;
    subdominio?: string | null;
    allowedTenantIds?: string[];
    facultadIds?: string[];
    escuelaIds?: string[];
    laboratorioIds?: string[];
  };
  csrfToken: string;
  correlationId: string;
}

const HTTP_TITLES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  412: 'Precondition Failed',
  422: 'Unprocessable Entity',
  428: 'Precondition Required',
  503: 'Service Unavailable'
};

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function problemJson(
  status: number,
  code: string,
  detail: string,
  instance: string,
  correlationId?: string,
  extraHeaders?: Record<string, string>
): Response {
  const payload = {
    type: `https://sgl-unsch.edu.pe/errors/${code.toLowerCase()}`,
    title: HTTP_TITLES[status] ?? 'Error',
    status,
    detail,
    instance,
    code,
    statusCode: status,
    message: detail,
    path: instance,
    timestamp: new Date().toISOString(),
    ...(correlationId ? { correlationId } : {})
  };
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/problem+json; charset=utf-8',
      ...(correlationId ? { 'X-Correlation-Id': correlationId } : {}),
      ...extraHeaders
    }
  });
}

export function okJson<T>(data: T, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      timestamp: new Date().toISOString()
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...extraHeaders
      }
    }
  );
}

export function parseIfMatchVersion(request: Request): number {
  const raw = request.headers.get('if-match')?.trim();
  if (!raw) {
    throw new DomainWorkerError(428, 'PRECONDITION_REQUIRED', 'Cabecera If-Match requerida para concurrencia optimista');
  }
  const normalized = raw.replace(/^W\//i, '').replace(/^"+|"+$/g, '');
  const version = Number(normalized);
  if (!Number.isInteger(version) || version < 1) {
    throw new DomainWorkerError(400, 'INVALID_IF_MATCH', 'Cabecera If-Match debe contener una versión entera válida');
  }
  return version;
}

export async function authorizeRequest(
  request: Request,
  env: { DEFAULT_TENANT_ID: string; SESSION_DO: SessionDoNamespaceLike },
  options: { roles: UserRole[]; requireLabId?: string; requireFacultadId?: string }
): Promise<ActorContext> {
  const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
  const sid = extractCookie(request.headers.get('cookie'), 'sgl_sid');
  if (!sid) {
    throw new DomainWorkerError(401, 'AUTH_SESSION_REQUIRED', 'Sesión institucional requerida');
  }

  const stub = env.SESSION_DO.get(env.SESSION_DO.idFromName(`sess:${sid}`));
  const sessionRes = await stub.fetch(new Request('https://session-do/session', { method: 'GET' }));
  if (!sessionRes.ok) {
    throw new DomainWorkerError(401, 'AUTH_SESSION_EXPIRED', 'La sesión expiró o fue revocada');
  }

  const body = (await sessionRes.json()) as {
    active: boolean;
    session?: {
      user: {
        id: string;
        email: string;
        nombreCompleto?: string;
        roles: UserRole[];
        scope?: { tenantId?: string; facultadIds?: string[]; laboratorioIds?: string[] };
      };
      csrfToken: string;
    };
  };
  if (!body.active || !body.session) {
    throw new DomainWorkerError(401, 'AUTH_SESSION_EXPIRED', 'La sesión expiró o fue revocada');
  }

  const { user, csrfToken } = body.session;
  if (!SAFE_METHODS.has(request.method.toUpperCase())) {
    const providedCsrf = request.headers.get('x-csrf-token') ?? '';
    if (!providedCsrf || !timingSafeStringEqual(csrfToken, providedCsrf)) {
      throw new DomainWorkerError(403, 'CSRF_TOKEN_INVALID', 'Cabecera X-CSRF-Token requerida o inválida');
    }
  }

  const roles = user.roles ?? [];
  if (options.roles.length > 0 && !roles.some((r) => options.roles.includes(r))) {
    throw new DomainWorkerError(403, 'OPERATION_NOT_ALLOWED_FOR_ROLE', 'Rol sin permisos para esta operación');
  }

  const scope = user.scope ?? {};
  const isAdmin = roles.includes(UserRole.ADMIN);
  if (!isAdmin) {
    if (options.requireLabId && !(scope.laboratorioIds ?? []).includes(options.requireLabId)) {
      throw new DomainWorkerError(403, 'OUT_OF_SCOPE', 'Laboratorio fuera del ámbito autorizado');
    }
    if (options.requireFacultadId && !(scope.facultadIds ?? []).includes(options.requireFacultadId)) {
      throw new DomainWorkerError(403, 'OUT_OF_SCOPE', 'Facultad fuera del ámbito autorizado');
    }
  }

  return {
    id: user.id,
    email: user.email,
    nombreCompleto: user.nombreCompleto,
    roles,
    tenantId: scope.tenantId || env.DEFAULT_TENANT_ID,
    scope,
    csrfToken,
    correlationId
  };
}

export function handleWorkerError(err: unknown, pathname: string, correlationId?: string): Response {
  if (err instanceof DomainWorkerError) {
    return problemJson(err.status, err.code, err.message, pathname, correlationId);
  }
  if (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    'code' in err &&
    typeof (err as { status: unknown }).status === 'number'
  ) {
    const e = err as { status: number; code: string; message?: string };
    return problemJson(e.status, e.code, e.message ?? 'Error de dominio', pathname, correlationId);
  }
  const msg = err instanceof Error ? err.message : 'Error interno del Worker';
  return problemJson(500, 'INTERNAL_WORKER_ERROR', msg, pathname, correlationId);
}

function extractCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
