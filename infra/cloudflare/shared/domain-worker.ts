import { Hono, type Context } from 'hono';
import {
  DomainError,
  PROBLEM_CONTENT_TYPE,
  createRequestContext,
  deriveTenantScope,
  resolveCorrelationId,
  toProblemDetails,
  type RequestContext
} from '@sgl-unsch/core-kernel';
import type { UserRole } from '@sgl-unsch/contracts';
import { authorizeRequest, type SessionDoNamespaceLike } from './http-kernel';
import { resolveHyperdrivePool, type HyperdriveBinding, type SqlPoolLike } from './hyperdrive-db';

export interface DomainWorkerEnvBase {
  DEFAULT_TENANT_ID: string;
  SESSION_DO: SessionDoNamespaceLike;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  APP_VERSION?: string;
}

export interface DomainVariables {
  correlationId: string;
  requestContext?: RequestContext;
}

export type DomainApp<Env extends object> = Hono<{ Bindings: Env; Variables: DomainVariables }>;
export type DomainContext<Env extends object> = Context<{ Bindings: Env; Variables: DomainVariables }>;

/**
 * Cabeceras de seguridad equivalentes a `helmet()` de apps/api (valores por defecto de helmet + la CSP y la
 * política CORP configuradas en `app.setup.ts`). La prueba `tests/parity/security-headers.test.mjs` las compara
 * con la salida real de `helmet`.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action 'self';frame-ancestors 'none';img-src 'self' data:;object-src 'none';script-src 'self' 'unsafe-inline';script-src-attr 'none';style-src 'self' 'unsafe-inline';upgrade-insecure-requests;connect-src 'self'",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-site',
  'Origin-Agent-Cluster': '?1',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-DNS-Prefetch-Control': 'off',
  'X-Download-Options': 'noopen',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'X-XSS-Protection': '0'
};

/** Convierte cualquier excepción (incluidas `DomainWorkerError` y errores con `status`+`code`) a `DomainError`. */
export function asDomainError(err: unknown): unknown {
  if (err instanceof DomainError) return err;
  if (typeof err === 'object' && err !== null && 'status' in err && 'code' in err) {
    const e = err as { status: unknown; code: unknown; message?: unknown };
    if (typeof e.status === 'number' && typeof e.code === 'string') {
      return new DomainError(e.status, e.code, typeof e.message === 'string' ? e.message : 'Error de dominio');
    }
  }
  return err;
}

export function problemResponse(err: unknown, instance: string, correlationId: string, extra?: Record<string, string>): Response {
  const problem = toProblemDetails(asDomainError(err), instance, correlationId);
  return new Response(JSON.stringify(problem), {
    status: problem.status,
    headers: { 'Content-Type': PROBLEM_CONTENT_TYPE, ...extra }
  });
}

/** Middleware de autorización: valida sesión/CSRF/rol y deja el `RequestContext` en `c.var.requestContext`. */
export function requireRoles<Env extends DomainWorkerEnvBase>(roles: UserRole[]) {
  return async (c: DomainContext<Env>, next: () => Promise<void>) => {
    const actor = await authorizeRequest(c.req.raw, c.env, { roles });
    const tenant = deriveTenantScope(
      { roles: actor.roles, tenantId: actor.scope.tenantId, tenantTipo: actor.scope.tenantTipo, allowedTenantIds: actor.scope.allowedTenantIds },
      c.env.DEFAULT_TENANT_ID
    );
    c.set(
      'requestContext',
      createRequestContext({
        correlationId: c.get('correlationId'),
        tenantId: tenant.tenantId,
        userId: actor.id,
        roles: actor.roles,
        labIds: actor.scope.laboratorioIds ?? [],
        facultadIds: actor.scope.facultadIds ?? [],
        allowedTenantIds: tenant.allowedTenantIds,
        scopeMode: tenant.scopeMode,
        authMode: 'session'
      })
    );
    await next();
  };
}

export interface DomainWorkerOptions<Env extends DomainWorkerEnvBase> {
  name: string;
  routes: (app: DomainApp<Env>) => void;
  scheduled?: (event: unknown, env: Env, ctx: ExecutionContext) => Promise<void>;
}

const workerStartedAt = Date.now();

/**
 * Fábrica de Workers de dominio (M1-03/M1-04): correlación, `X-Served-By`, `X-Route-Mode`, cabeceras de
 * seguridad, errores Problem Details idénticos a NestJS y `404` + `X-Strangler-Unhandled` para rutas no migradas.
 */
export function createDomainWorker<Env extends DomainWorkerEnvBase>(options: DomainWorkerOptions<Env>) {
  const app: DomainApp<Env> = new Hono();

  app.use('*', async (c, next) => {
    const correlationId = resolveCorrelationId(c.req.raw.headers);
    c.set('correlationId', correlationId);
    await next();
    c.res.headers.set('X-Correlation-Id', correlationId);
    c.res.headers.set('X-Served-By', 'worker');
    c.res.headers.set('X-Route-Mode', c.req.header('x-route-mode') ?? 'worker');
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) c.res.headers.set(k, v);
  });

  options.routes(app);

  // Sondas base por Worker (E0-07): si el módulo ya definió `/health/live` o `/health/ready` en `options.routes`, prevalecen las suyas.
  app.get('/health/live', (c) =>
    c.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.max(0, Math.floor((Date.now() - workerStartedAt) / 1000))
    })
  );
  app.get('/health/ready', async (c) => {
    const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
    let database: 'up' | 'down' | 'not_configured' = 'not_configured';
    if (pool) {
      try {
        await pool.query('SELECT 1');
        database = 'up';
      } catch {
        database = 'down';
      }
    }
    const sessionStore = c.env.SESSION_DO ? 'up' : 'not_configured';
    const ok = database === 'up' && sessionStore === 'up';
    return c.json(
      {
        status: ok ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.max(0, Math.floor((Date.now() - workerStartedAt) / 1000)),
        version: c.env.APP_VERSION ?? '1.0.0',
        services: { database, redis: 'not_configured', sessionStore }
      },
      ok ? 200 : 503
    );
  });

  app.notFound((c) =>
    problemResponse(new DomainError(404, 'NOT_FOUND', `Ruta no encontrada en ${options.name}-worker`), new URL(c.req.url).pathname, c.get('correlationId'), {
      'X-Strangler-Unhandled': '1'
    })
  );

  app.onError((err, c) => {
    const res = problemResponse(err, new URL(c.req.url).pathname, c.get('correlationId'));
    // Como `HttpExceptionFilter` de NestJS: el 5xx se registra con su traza; el cliente solo recibe el texto genérico.
    if (res.status >= 500) console.error(`${c.req.method} ${new URL(c.req.url).pathname} → ${res.status} [${c.get('correlationId')}]`, err instanceof Error ? (err.stack ?? err.message) : String(err));
    return res;
  });

  const handler: ExportedHandler<Env> = {
    fetch: (request, env, ctx) => app.fetch(request, env, ctx)
  };
  if (options.scheduled) {
    const scheduled = options.scheduled;
    handler.scheduled = async (event, env, ctx) => {
      await scheduled(event, env, ctx);
    };
  }
  return handler;
}
