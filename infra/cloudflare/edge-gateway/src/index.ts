import { extractTenantSubdomain } from '../../shared/subdomain';
import { withEdgeObservability, type AnalyticsEngineDatasetLike } from '../../shared/observability';
import { LabRoomDO, type WebSocketLike } from './durable-objects/lab-room-do';
import { SessionDO, type StoredSession } from './durable-objects/session-do';
import { handleR2StorageRequest, type R2BucketLike } from './r2-handler';
import { eventToNotification, parseNotificationMessage } from '../../workers/notifications/src/rules';
import { handleLandingMediaRequest, LANDING_MEDIA_PATH_PREFIX } from './landing-media-handler';
import { runLandingPurge, type PurgeBucket } from './landing-media-purge';
import { ownershipEnabled, resolveOwnedRoute, tagResponse, type OwnedRouteEnv } from './owned-route';
import { ROUTE_CATALOG, type CatalogOwner } from './route-table.generated';

export { LabRoomDO, SessionDO };
export { clearOwnershipCache } from './owned-route';

interface DoNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(req: Request): Promise<Response> };
}

interface FetcherLike {
  fetch<CfHostMetadata = unknown, Cf = CfProperties<CfHostMetadata>>(
    req: Request<CfHostMetadata, Cf>
  ): Promise<Response>;
}

export interface Env extends OwnedRouteEnv {
  DEFAULT_TENANT_ID: string;
  ALLOWED_JIT_DOMAIN: string;
  ORIGIN_API_URL?: string;
  ORIGIN_API_SERVICE?: FetcherLike;
  EDGE_INTERNAL_SECRET?: string;
  R2_SIGNING_SECRET?: string;
  SESSION_DO: DoNamespaceLike;
  LAB_ROOM_DO: DoNamespaceLike;
  EVIDENCE_R2?: R2BucketLike & Partial<PurgeBucket>;
  /** `apply` borra los huérfanos del landing; por defecto solo registra (dry-run). */
  LANDING_PURGE_MODE?: string;
  LANDING_PURGE_MIN_AGE_DAYS?: string;
  CONFIG_KV?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
  DOMAIN_EVENTS_QUEUE: {
    send(msg: unknown): Promise<void>;
    sendBatch?(msgs: Array<{ body: unknown }>): Promise<void>;
  };
  /** Cola de avisos por correo (CHG-0008). Opcional: sin ella los avisos se ignoran. */
  NOTIFICATIONS_QUEUE?: { send(msg: unknown): Promise<void> };
  INTEGRITY_SVC?: FetcherLike;
  IDENTITY_SVC?: FetcherLike;
  ASSETS_SVC?: FetcherLike;
  SUPPORT_SVC?: FetcherLike;
  ANALYTICS_SVC?: FetcherLike;
  ACADEMIC_SVC?: FetcherLike;
  ANALYTICS_ENGINE?: AnalyticsEngineDatasetLike;
  ON_5XX_ALERT?: (alert: Record<string, unknown>) => void | Promise<void>;
}

interface CompiledCatalogEntry {
  method: string;
  key: string;
  owner: CatalogOwner;
  workerImplemented: boolean;
  regex: RegExp;
  literals: number;
}

const CATALOG_ENTRIES: CompiledCatalogEntry[] = [
  ...ROUTE_CATALOG,
  ['POST', '/api/v1/telemetria/lecturas', 'assets', true] as const
]
  .map(([method, pattern, owner, workerImplemented]) => {
    const source = pattern
      .split('/')
      .map((seg) => (/^\{.+\}$/.test(seg) ? '[^/]+' : seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      .join('/');
    return {
      method: method.toUpperCase(),
      key: `${method.toUpperCase()} ${pattern}`,
      owner,
      workerImplemented,
      regex: new RegExp(`^${source}/?$`),
      literals: pattern.split('/').filter((s) => s && !/^\{.+\}$/.test(s)).length
    };
  })
  .sort((a, b) => b.literals - a.literals);

export function resolveCatalogEntry(pathname: string, method: string): CompiledCatalogEntry | undefined {
  const m = method.toUpperCase();
  return CATALOG_ENTRIES.find((item) => item.method === m && item.regex.test(pathname));
}

function serviceForOwner(owner: CatalogOwner, env: Env): FetcherLike | undefined {
  switch (owner) {
    case 'identity':
      return env.IDENTITY_SVC;
    case 'assets':
      return env.ASSETS_SVC;
    case 'support':
      return env.SUPPORT_SVC;
    case 'analytics':
      return env.ANALYTICS_SVC;
    case 'integrity':
      return env.INTEGRITY_SVC;
    case 'academic':
      return env.ACADEMIC_SVC;
    default:
      return undefined;
  }
}

export function resolveDomainService(pathname: string, method: string, env: Env): FetcherLike | undefined {
  const entry = resolveCatalogEntry(pathname, method);
  if (!entry || entry.owner === 'edge') return undefined;
  return serviceForOwner(entry.owner, env);
}

interface QueueMessage {
  id: string;
  body: {
    eventId: string;
    tenantId: string;
    laboratorioId?: string;
    type: string;
    payload: unknown;
  };
  ack(): void;
  retry(): void;
}

function getCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function closeWebSocketWithCode(code: number, reason: string): Response {
  const pair = new (globalThis as unknown as {
    WebSocketPair: new () => [WebSocketLike, WebSocketLike];
  }).WebSocketPair();
  const [client, server] = [pair[0], pair[1]];
  server.close(code, reason);
  return new Response(null, { status: 101, webSocket: client } as ResponseInit & { webSocket: unknown });
}

function isAuthorizedInternal(request: Request, env: Env): boolean {
  const expected = env.EDGE_INTERNAL_SECRET;
  const provided = request.headers.get('x-edge-secret');
  return Boolean(expected && provided && expected === provided);
}

async function forwardToOrigin<CfHostMetadata, Cf>(targetUrl: string, req: Request<CfHostMetadata, Cf>): Promise<Response> {
  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  // G-05: reenviar cuerpo en streaming sin bufferizar todo en memoria ni clonar.
  return fetch(targetUrl, {
    method,
    headers: req.headers,
    body: hasBody ? req.body : undefined,
    redirect: 'manual',
    ...(hasBody ? { duplex: 'half' } : {})
  } as RequestInit);
}

function withGatewayMeta(
  res: Response,
  meta: { servedBy: string; mode: string; routeKey?: string; fallback?: boolean }
): Response {
  const tagged = tagResponse(res, meta.servedBy, meta.mode);
  if (tagged.status === 101) return tagged;
  if (meta.routeKey) tagged.headers.set('X-Internal-Route-Key', meta.routeKey);
  if (meta.fallback) tagged.headers.set('X-Internal-Fallback', '1');
  return tagged;
}

const SAFE_READ_METHODS = new Set(['GET', 'HEAD']);

const worker = {
  async fetch(incomingRequest: Request, env: Env, execCtx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const response = await withEdgeObservability('edge-gateway', incomingRequest, env, async (observedRequest) => {
      const url = new URL(observedRequest.url);
      const method = observedRequest.method.toUpperCase();
      const catalogEntry = resolveCatalogEntry(url.pathname, method);
      const routeKey = catalogEntry?.key ?? `${method} ${url.pathname}`;

      const rawHost = observedRequest.headers.get('x-forwarded-host') ?? observedRequest.headers.get('host') ?? url.hostname;
      const subdomain = extractTenantSubdomain(rawHost, observedRequest.headers.get('x-tenant-subdomain'));
      let request = observedRequest;
      if (subdomain && !observedRequest.headers.get('x-tenant-subdomain')) {
        const headers = new Headers(observedRequest.headers);
        headers.set('x-tenant-subdomain', subdomain);
        if (!headers.has('x-forwarded-host')) {
          headers.set('x-forwarded-host', rawHost);
        }
        request = new Request(observedRequest, { headers });
      }

    // 1. Sonda de liveness en el Edge (RF-040)
    if (request.method === 'GET' && url.pathname === '/health/live') {
      return withGatewayMeta(
        Response.json({
          status: 'ok',
          runtime: 'cloudflare-worker',
          timestamp: new Date().toISOString()
        }),
        { servedBy: 'edge', mode: 'worker', routeKey }
      );
    }

    // 2. Puerta interna hacia SessionDO (autenticada con X-Edge-Secret, IMP-08)
    const sessionDoMatch = url.pathname.match(/^\/internal\/session-do\/([^/]+)(\/.*)$/);
    if (sessionDoMatch) {
      if (!isAuthorizedInternal(request, env)) {
        return Response.json({ success: false, error: 'Unauthorized internal call' }, { status: 401 });
      }
      const doName = decodeURIComponent(sessionDoMatch[1]!);
      const subPath = sessionDoMatch[2]!;
      const stub = env.SESSION_DO.get(env.SESSION_DO.idFromName(doName));
      return stub.fetch(new Request(`https://session-do${subPath}${url.search}`, request));
    }

    // 3. Ingesta interna desde OutboxDispatcherService -> Cloudflare Queues (IMP-09)
    if (request.method === 'POST' && url.pathname === '/internal/queues/ingest') {
      if (!isAuthorizedInternal(request, env)) {
        return Response.json({ success: false, error: 'Unauthorized internal call' }, { status: 401 });
      }
      const body = (await request.json().catch(() => null)) as { events?: unknown[] } | null;
      const events = body?.events ?? [];
      if (events.length === 0) {
        return Response.json({ success: true, accepted: 0 });
      }
      if (env.DOMAIN_EVENTS_QUEUE.sendBatch) {
        await env.DOMAIN_EVENTS_QUEUE.sendBatch(events.map((e) => ({ body: e })));
      } else {
        for (const e of events) {
          await env.DOMAIN_EVENTS_QUEUE.send(e);
        }
      }
      return Response.json({ success: true, accepted: events.length }, { status: 202 });
    }

    // 3b. Ingesta interna de correos de recuperación de contraseña desde la API (CHG-0008, C-01)
    if (request.method === 'POST' && url.pathname === '/internal/notifications/ingest') {
      if (!isAuthorizedInternal(request, env)) {
        return Response.json({ success: false, error: 'Unauthorized internal call' }, { status: 401 });
      }
      if (!env.NOTIFICATIONS_QUEUE) {
        return Response.json({ success: false, code: 'NOTIFICATIONS_NOT_CONFIGURED' }, { status: 503 });
      }
      const body = await request.json().catch(() => null);
      const message = parseNotificationMessage(body);
      // La API solo puede originar recuperaciones de contraseña; el resto de avisos nace en el Worker de avisos.
      if (!message || message.kind !== 'PASSWORD_RESET' || !message.to) {
        return Response.json({ success: false, code: 'NOTIFICATION_INVALID' }, { status: 400 });
      }
      await env.NOTIFICATIONS_QUEUE.send(message);
      return Response.json({ success: true }, { status: 202 });
    }

    // 4. Almacenamiento Cloudflare R2 con URLs firmadas (IMP-10, RNF-SEG-04)
    if (url.pathname.startsWith('/api/v1/storage/r2/')) {
      return handleR2StorageRequest(request, env);
    }

    // 4a. Imágenes públicas del landing desde R2, sin pasar por el Container (lectura anónima, solo `public/landing/`)
    if (url.pathname.startsWith(LANDING_MEDIA_PATH_PREFIX)) {
      return withGatewayMeta(await handleLandingMediaRequest(request, env), {
        servedBy: 'edge',
        mode: 'worker',
        routeKey
      });
    }

    // 4a'. Tabla de propiedad `ROUTE_OWNERSHIP` (M1-05). Desactivada por defecto: sin la bandera se conserva el
    // enrutamiento del catálogo estático y ningún despliegue mueve tráfico. Con la bandera, cualquier fallo ⇒ `nest`.
    if (ownershipEnabled(env)) {
      const owned = await resolveOwnedRoute(request, env, {
        services: {
          identity: env.IDENTITY_SVC,
          assets: env.ASSETS_SVC,
          support: env.SUPPORT_SVC,
          analytics: env.ANALYTICS_SVC,
          integrity: env.INTEGRITY_SVC,
          academic: env.ACADEMIC_SVC
        },
        origin: (r) =>
          env.ORIGIN_API_SERVICE
            ? env.ORIGIN_API_SERVICE.fetch(r)
            : env.ORIGIN_API_URL
              ? forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, r)
              : undefined,
        metrics: {
          emit: (name, tags, value) =>
            env.ANALYTICS_ENGINE?.writeDataPoint({ indexes: [name], blobs: [tags.ruta ?? '', tags.motivo ?? tags.tipo ?? ''], doubles: [value ?? 1] })
        },
        waitUntil: execCtx ? (p) => execCtx.waitUntil(p) : undefined
      });
      if (owned.response) {
        return withGatewayMeta(owned.response, {
          servedBy: owned.servedBy,
          mode: owned.decision.mode,
          routeKey: owned.decision.key ?? routeKey
        });
      }
      if (env.ORIGIN_API_SERVICE) {
        return withGatewayMeta(await env.ORIGIN_API_SERVICE.fetch(request), {
          servedBy: owned.servedBy,
          mode: owned.decision.mode,
          routeKey: owned.decision.key ?? routeKey,
          fallback: owned.decision.mode !== 'nest'
        });
      }
      if (env.ORIGIN_API_URL) {
        return withGatewayMeta(await forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, request), {
          servedBy: owned.servedBy,
          mode: owned.decision.mode,
          routeKey: owned.decision.key ?? routeKey,
          fallback: owned.decision.mode !== 'nest'
        });
      }
      return withGatewayMeta(
        Response.json({ success: false, code: 'ORIGIN_API_NOT_CONFIGURED', error: 'El origen NestJS no está configurado' }, { status: 503 }),
        { servedBy: 'nest', mode: owned.decision.mode, routeKey: owned.decision.key ?? routeKey }
      );
    }

    // 4b. Strangler Fig sobre catálogo método+patrón (G-01..G-05): decide destino antes de leer el cuerpo y sin `request.clone()`.
    const hasOrigin = Boolean(env.ORIGIN_API_SERVICE || env.ORIGIN_API_URL);
    const domainSvc = catalogEntry && catalogEntry.owner !== 'edge' ? serviceForOwner(catalogEntry.owner, env) : undefined;
    const shouldInvokeWorker = Boolean(
      domainSvc && (catalogEntry?.workerImplemented || !hasOrigin)
    );
    if (shouldInvokeWorker && domainSvc) {
      const workerRes = await domainSvc.fetch(request);
      if (workerRes.status === 404 && workerRes.headers.get('x-strangler-unhandled') === '1') {
        if (hasOrigin && SAFE_READ_METHODS.has(method)) {
          const retryReq = new Request(request.url, { method, headers: request.headers });
          const originRes = env.ORIGIN_API_SERVICE
            ? await env.ORIGIN_API_SERVICE.fetch(retryReq)
            : await forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, retryReq);
          return withGatewayMeta(originRes, { servedBy: 'nest', mode: 'worker', routeKey, fallback: true });
        }
        if (!hasOrigin) {
          return withGatewayMeta(
            Response.json(
              { success: false, code: 'ORIGIN_API_NOT_CONFIGURED', error: 'La ruta requiere el origen NestJS, que no está configurado' },
              { status: 503 }
            ),
            { servedBy: 'nest', mode: 'worker', routeKey }
          );
        }
      }
      return withGatewayMeta(workerRes, { servedBy: 'worker', mode: 'worker', routeKey });
    }

    // 7. WebSocket en vivo por laboratorio: ruta canónica `/ws/v1/laboratorios/{id}` (IMP-11, RF-036)
    const wsMatch =
      url.pathname.match(/^\/ws\/v1\/laboratorios\/([^/]+)$/) ??
      url.pathname.match(/^\/api\/v1\/realtime\/labs\/([^/]+)$/);
    if (wsMatch && request.headers.get('Upgrade') === 'websocket') {
      const labId = wsMatch[1]!;
      const sid = getCookieValue(request.headers.get('cookie'), 'sgl_sid');
      if (!sid) {
        return closeWebSocketWithCode(4401, 'Token inválido o expirado');
      }

      const sessionStub = env.SESSION_DO.get(env.SESSION_DO.idFromName(`sess:${sid}`));
      const sessionRes = await sessionStub.fetch(new Request('https://session-do/session', { method: 'GET' }));
      if (!sessionRes.ok) {
        return closeWebSocketWithCode(4401, 'Token inválido o expirado');
      }

      const { session } = (await sessionRes.json()) as { active: boolean; session?: StoredSession };
      if (!session) {
        return closeWebSocketWithCode(4401, 'Token inválido o expirado');
      }

      const roles = session.user.roles ?? [];
      const labIds = session.user.scope?.laboratorioIds ?? [];
      if (!roles.includes('ADMIN') && !labIds.includes(labId)) {
        return closeWebSocketWithCode(4403, 'Laboratorio fuera de ámbito');
      }

      const tenantId = session.user.scope?.tenantId || env.DEFAULT_TENANT_ID;
      const roomKey = `tenant:${tenantId}:lab:${labId}`;
      const roomStub = env.LAB_ROOM_DO.get(env.LAB_ROOM_DO.idFromName(roomKey));
      return roomStub.fetch(request);
    }

    // 8. Proxy transparente al origen NestJS durante la transición de Fase 1–3
    if (env.ORIGIN_API_SERVICE) {
      return withGatewayMeta(await env.ORIGIN_API_SERVICE.fetch(request), { servedBy: 'nest', mode: 'nest', routeKey });
    }
    if (env.ORIGIN_API_URL) {
      return withGatewayMeta(await forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, request), {
        servedBy: 'nest',
        mode: 'nest',
        routeKey
      });
    }

    return withGatewayMeta(
      Response.json({ success: false, code: 'ORIGIN_API_NOT_CONFIGURED', error: 'El origen NestJS no está configurado' }, { status: 503 }),
      { servedBy: 'nest', mode: 'nest', routeKey }
    );
    });
    return response;
  },

  /** Consumidor idempotente de Cloudflare Queues (entrega at-least-once, IMP-09). */
  /** Cron diario: purga diferida de imágenes huérfanas del landing (A6). */
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const bucket = env.EVIDENCE_R2 as PurgeBucket | undefined;
    if (!bucket?.list || !bucket.delete) return;
    await runLandingPurge({ ...env, EVIDENCE_R2: bucket });
  },

  async queue(batch: { messages: QueueMessage[] }, env: Env): Promise<void> {
    for (const msg of batch.messages) {
      try {
        const { eventId, tenantId, laboratorioId, type, payload } = msg.body;
        const idempKey = `processed_evt:${eventId}`;
        if (env.CONFIG_KV) {
          const already = await env.CONFIG_KV.get(idempKey);
          if (already) {
            msg.ack();
            continue;
          }
        }

        if (laboratorioId) {
          const roomKey = `tenant:${tenantId || env.DEFAULT_TENANT_ID}:lab:${laboratorioId}`;
          const stub = env.LAB_ROOM_DO.get(env.LAB_ROOM_DO.idFromName(roomKey));
          await stub.fetch(
            new Request('https://internal/broadcast', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ eventId, type, payload })
            })
          );
        }

        const notification = eventToNotification(msg.body);
        if (notification && env.NOTIFICATIONS_QUEUE) {
          await env.NOTIFICATIONS_QUEUE.send(notification);
        }

        if (env.CONFIG_KV) {
          await env.CONFIG_KV.put(idempKey, '1', { expirationTtl: 86_400 });
        }
        msg.ack();
      } catch {
        msg.retry();
      }
    }
  }
};

export default worker;
