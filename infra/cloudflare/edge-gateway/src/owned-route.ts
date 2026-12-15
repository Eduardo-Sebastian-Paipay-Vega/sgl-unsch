import { compileRouteTable, canaryTarget, decideRoute, RouteBreaker, type Decision, type KvLike, type Owner } from './route-ownership';
import { ROUTE_TABLE } from './route-table.generated';
import { runShadow, type FetcherLike, type ShadowMetrics } from './shadow';

export { clearOwnershipCache } from './route-ownership';

export interface OwnedRouteEnv {
  ROUTE_OWNERSHIP?: KvLike;
  /** `1` activa la resolución por tabla; ausente ⇒ enrutamiento heredado por prefijo (sin cambios de tráfico). */
  ROUTE_OWNERSHIP_ENABLED?: string;
  /** `1` fuerza todo a NestJS (reversión de emergencia sin tocar KV). */
  FORCE_NEST?: string;
}

export interface OwnedRouteDeps {
  services: Partial<Record<Owner, FetcherLike | undefined>>;
  origin: (req: Request) => Promise<Response> | undefined;
  metrics?: ShadowMetrics;
  waitUntil?: (p: Promise<unknown>) => void;
  stickyKey?: (req: Request) => string;
}

export interface OwnedRouteResult {
  /** `undefined` ⇒ continuar con el flujo heredado hacia NestJS. */
  response: Response | undefined;
  decision: Decision;
  servedBy: 'worker' | 'nest' | 'canary';
}

const table = compileRouteTable(ROUTE_TABLE);
export const breaker = new RouteBreaker();
const SAFE = new Set(['GET', 'HEAD']);

function cookie(req: Request, name: string): string {
  for (const part of (req.headers.get('cookie') ?? '').split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
}

export function ownershipEnabled(env: OwnedRouteEnv): boolean {
  return env.ROUTE_OWNERSHIP_ENABLED === '1' || env.ROUTE_OWNERSHIP_ENABLED === 'true';
}

export function tagResponse(res: Response, servedBy: string, mode: string): Response {
  if (res.status === 101) return res;
  const out = new Response(res.body, res);
  out.headers.set('X-Served-By', servedBy);
  out.headers.set('X-Route-Mode', mode);
  return out;
}

export async function resolveOwnedRoute(request: Request, env: OwnedRouteEnv, deps: OwnedRouteDeps): Promise<OwnedRouteResult> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const decision = await decideRoute({
    kv: env.ROUTE_OWNERSHIP,
    table,
    method,
    pathname: url.pathname,
    forceNest: env.FORCE_NEST === '1',
    isOpen: breaker.isOpen
  });
  const nest = (): OwnedRouteResult => ({ response: undefined, decision, servedBy: 'nest' });
  if (decision.mode === 'nest' || decision.owner === 'nest' || !decision.entry || !decision.key) return nest();

  const svc = deps.services[decision.owner];
  const key = decision.key;
  // G-05: nunca clonar cuerpos grandes antes de invocar al Worker; para GET/HEAD se reconstruye la petición sin cuerpo solo si hay fallback.
  const callWorker = async (): Promise<Response> => {
    const res = await svc!.fetch(request);
    if (res.status === 404 && res.headers.get('x-strangler-unhandled') === '1' && SAFE.has(method)) {
      const retryReq = new Request(request.url, { method, headers: request.headers });
      const o = deps.origin(retryReq);
      if (o) return o;
    }
    return res;
  };

  if (decision.mode === 'worker') {
    if (!svc) return nest();
    return { response: await callWorker(), decision, servedBy: 'worker' };
  }

  if (decision.mode === 'canary') {
    if (!svc) return nest();
    const sticky = (deps.stickyKey ?? ((r: Request) => cookie(r, 'sgl_sid') || r.headers.get('cf-connecting-ip') || ''))(request);
    if (canaryTarget(decision.entry.canaryPercent ?? 0, sticky || key) === 'nest') return nest();
    try {
      const res = await callWorker();
      if (res.status >= 500 && SAFE.has(method)) {
        breaker.recordFailure(key);
        deps.metrics?.emit('fallback_total', { ruta: key, motivo: `status_${res.status}` });
        return nest();
      }
      if (res.status >= 500) breaker.recordFailure(key);
      else breaker.recordSuccess(key);
      return { response: res, decision, servedBy: 'canary' };
    } catch {
      breaker.recordFailure(key);
      deps.metrics?.emit('fallback_total', { ruta: key, motivo: 'exception' });
      // D5: solo se reintenta en NestJS si la petición es segura (sin cuerpo ni efectos); si no, error controlado.
      if (SAFE.has(method)) return nest();
      return {
        response: new Response(JSON.stringify({ type: 'about:blank', title: 'Bad Gateway', status: 502, detail: 'Error interno del servidor', statusCode: 502 }), {
          status: 502,
          headers: { 'Content-Type': 'application/problem+json' }
        }),
        decision,
        servedBy: 'canary'
      };
    }
  }

  // shadow: solo GET/HEAD idempotentes. La respuesta al usuario es SIEMPRE la de NestJS.
  if (decision.mode === 'shadow') {
    if (!svc || !SAFE.has(method) || decision.entry.idempotent !== true) return nest();
    const nestRes = deps.origin(request.clone() as unknown as Request);
    if (!nestRes) return nest();
    const res = await nestRes;
    const shadowCopy = res.clone();
    const p = runShadow({
      key,
      request,
      nestResponse: shadowCopy,
      worker: svc,
      metrics: deps.metrics,
      normalize: decision.entry.unordered ? { unordered: decision.entry.unordered } : undefined
    });
    deps.waitUntil?.(p);
    return { response: res, decision, servedBy: 'nest' };
  }
  return nest();
}
