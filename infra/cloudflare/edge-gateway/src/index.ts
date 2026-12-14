import { extractTenantSubdomain } from '../../shared/subdomain';
import { withEdgeObservability, type AnalyticsEngineDatasetLike } from '../../shared/observability';
import { LabRoomDO, type WebSocketLike } from './durable-objects/lab-room-do';
import { SessionDO, type StoredSession } from './durable-objects/session-do';
import { handleR2StorageRequest, type R2BucketLike } from './r2-handler';
import { eventToNotification, parseNotificationMessage } from '../../workers/notifications/src/rules';
import { handleLandingMediaRequest, LANDING_MEDIA_PATH_PREFIX } from './landing-media-handler';
import { runLandingPurge, type PurgeBucket } from './landing-media-purge';
import { ownershipEnabled, resolveOwnedRoute, tagResponse, type OwnedRouteEnv } from './owned-route';

export { LabRoomDO, SessionDO };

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

export function resolveDomainService(pathname: string, method: string, env: Env): FetcherLike | undefined {
  // Reglas específicas primero para evitar colisiones de prefijos
  if (pathname.startsWith('/api/v1/auditoria/consistencia')) {
    return env.ANALYTICS_SVC;
  }
  if (/^\/api\/v1\/laboratorios\/[^/]+\/layout$/.test(pathname)) {
    return env.ANALYTICS_SVC;
  }
  if (
    /^\/api\/v1\/laboratorios\/[^/]+\/estaciones$/.test(pathname) ||
    pathname === '/api/v1/laboratorios/muestras/custodia'
  ) {
    return env.ASSETS_SVC;
  }
  if (pathname.startsWith('/api/v1/prestamos/kits')) {
    return env.SUPPORT_SVC;
  }

  if (
    pathname === '/health/ready' ||
    pathname === '/api/v1/health' ||
    pathname.startsWith('/api/v1/auditoria') ||
    pathname.startsWith('/api/v1/integrity/')
  ) {
    return env.INTEGRITY_SVC;
  }
  if (
    pathname.startsWith('/api/v1/auth/') ||
    pathname.startsWith('/api/v1/usuarios') ||
    pathname.startsWith('/api/v1/facultades') ||
    pathname.startsWith('/api/v1/escuelas') ||
    pathname.startsWith('/api/v1/laboratorios') ||
    pathname.startsWith('/api/v1/integracion/academica/')
  ) {
    return env.IDENTITY_SVC;
  }
  if (
    (method === 'GET' && pathname.startsWith('/api/v1/public/activos/qr/')) ||
    pathname.startsWith('/api/v1/activos') ||
    pathname.startsWith('/api/v1/catalogos/') ||
    pathname.startsWith('/api/v1/telemetria/') ||
    pathname.startsWith('/api/v1/configuracion/') ||
    pathname.startsWith('/api/v1/patrimonio/') ||
    pathname.startsWith('/api/v1/materiales/') ||
    pathname.startsWith('/api/v1/estaciones/') ||
    pathname.startsWith('/api/v1/traslados') ||
    pathname.startsWith('/api/v1/bajas') ||
    pathname.startsWith('/api/v1/prestamos') ||
    pathname.startsWith('/api/v1/garantias') ||
    pathname.startsWith('/api/v1/software/') ||
    pathname.startsWith('/api/v1/inventario/') ||
    pathname.startsWith('/api/v1/topologia/') ||
    pathname.startsWith('/api/v1/gestion-ambiental/') ||
    pathname.startsWith('/api/v1/muestras/')
  ) {
    return env.ASSETS_SVC;
  }
  if (
    (method === 'POST' && pathname.startsWith('/api/v1/public/activos/qr/') && pathname.endsWith('/incidencias')) ||
    pathname.startsWith('/api/v1/incidencias') ||
    pathname.startsWith('/api/v1/mantenimientos') ||
    pathname.startsWith('/api/v1/evidencias') ||
    pathname.startsWith('/api/v1/sst/') ||
    pathname.startsWith('/api/v1/metrologia/') ||
    pathname.startsWith('/api/v1/instrumentos/') ||
    pathname.startsWith('/api/v1/mantenimiento/') ||
    pathname.startsWith('/api/v1/conocimiento/')
  ) {
    return env.SUPPORT_SVC;
  }
  if (
    pathname.startsWith('/api/v1/analytics/') ||
    pathname.startsWith('/api/v1/analitica/') ||
    pathname.startsWith('/api/v1/dashboard/') ||
    pathname.startsWith('/api/v1/reportes/') ||
    pathname.startsWith('/api/v1/exportacion/') ||
    pathname.startsWith('/api/v1/calidad/') ||
    pathname.startsWith('/api/v1/iot/')
  ) {
    return env.ANALYTICS_SVC;
  }
  if (
    pathname.startsWith('/api/v1/academico/') ||
    pathname.startsWith('/api/v1/open-lab/') ||
    pathname.startsWith('/api/v1/estudiantes/open-lab/') ||
    pathname.startsWith('/api/v1/investigacion/')
  ) {
    return env.ACADEMIC_SVC;
  }
  return undefined;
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
  const body = hasBody ? await req.arrayBuffer() : undefined;
  return fetch(targetUrl, {
    method,
    headers: req.headers,
    body: body && body.byteLength > 0 ? body : undefined,
    redirect: 'manual'
  });
}

const worker = {
  async fetch(incomingRequest: Request, env: Env, execCtx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    // Etiquetas de trazabilidad (`X-Served-By`, `X-Route-Mode`) solo cuando la tabla de propiedad está activa.
    let routeTag: { servedBy: string; mode: string } | undefined;
    const response = await withEdgeObservability('edge-gateway', incomingRequest, env, async (observedRequest) => {
      const url = new URL(observedRequest.url);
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
      return Response.json({
        status: 'ok',
        runtime: 'cloudflare-worker',
        timestamp: new Date().toISOString()
      });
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
      return handleLandingMediaRequest(request, env);
    }

    // 4a'. Tabla de propiedad `ROUTE_OWNERSHIP` (M1-05). Desactivada por defecto: sin la bandera se conserva el
    // enrutamiento heredado por prefijo y ningún despliegue mueve tráfico. Con la bandera, cualquier fallo ⇒ `nest`.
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
      routeTag = { servedBy: owned.servedBy, mode: owned.decision.mode };
      if (owned.response) return owned.response;
    }

    // 4b. Strangler Fig: delega a Workers de dominio vía Service Bindings si están conectados (IMP-14..17)
    const domainSvc = ownershipEnabled(env) ? undefined : resolveDomainService(url.pathname, request.method.toUpperCase(), env);
    if (domainSvc) {
      const fallbackClone = env.ORIGIN_API_URL || env.ORIGIN_API_SERVICE ? request.clone() : null;
      const workerRes = await domainSvc.fetch(request);
      if (workerRes.status === 404 && workerRes.headers.get('x-strangler-unhandled') === '1' && fallbackClone) {
        if (env.ORIGIN_API_SERVICE) return env.ORIGIN_API_SERVICE.fetch(fallbackClone);
        if (env.ORIGIN_API_URL) return forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, fallbackClone);
      }
      if (workerRes.status === 404 && workerRes.headers.get('x-strangler-unhandled') === '1') {
        return Response.json({ success: false, code: 'ORIGIN_API_NOT_CONFIGURED', error: 'La ruta requiere el origen NestJS, que no está configurado' }, { status: 503 });
      }
      return workerRes;
    }

    // 5. Reporte anónimo y directo de avería vía QR público (P-02, RF-047 / RF-059)
    if (
      request.method === 'POST' &&
      ((url.pathname.startsWith('/api/v1/public/activos/qr/') && url.pathname.endsWith('/incidencias')) ||
        (url.pathname.startsWith('/api/v1/public/qr/') && url.pathname.endsWith('/incidencias')))
    ) {
      const body = (await request.clone().json().catch(() => null)) as {
        tituloFalla?: string;
        descripcion?: string;
      } | null;
      if (!body?.tituloFalla || !body?.descripcion) {
        return Response.json(
          { success: false, error: 'Se requiere tituloFalla y descripcion para el reporte anónimo' },
          { status: 400 }
        );
      }
      if (env.ORIGIN_API_SERVICE) return env.ORIGIN_API_SERVICE.fetch(request);
      if (env.ORIGIN_API_URL) {
        return forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, request);
      }
      return Response.json({ success: false, code: 'ORIGIN_API_NOT_CONFIGURED', error: 'El reporte requiere una API configurada' }, { status: 503 });
    }

    // 6. Auto-registro automático (JIT) para docentes y estudiantes @unsch.edu.pe (P-03)
    if (request.method === 'POST' && url.pathname === '/api/v1/auth/jit') {
      const body = (await request.clone().json().catch(() => null)) as {
        email?: string;
        rolSolicitado?: string;
      } | null;
      const email = body?.email?.trim().toLowerCase() ?? '';
      const allowedSuffix = `@${env.ALLOWED_JIT_DOMAIN.toLowerCase()}`;
      if (!email.endsWith(allowedSuffix)) {
        return Response.json(
          { success: false, error: `Solo se permite auto-registro con correo ${allowedSuffix}` },
          { status: 403 }
        );
      }
      if (body?.rolSolicitado !== 'DOCENTE' && body?.rolSolicitado !== 'ESTUDIANTE') {
        return Response.json(
          { success: false, error: 'El auto-registro JIT solo admite roles DOCENTE o ESTUDIANTE' },
          { status: 400 }
        );
      }
      if (env.ORIGIN_API_SERVICE) return env.ORIGIN_API_SERVICE.fetch(request);
      if (env.ORIGIN_API_URL) {
        return forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, request);
      }
      return Response.json({ success: false, code: 'ORIGIN_API_NOT_CONFIGURED', error: 'El registro JIT requiere el origen NestJS' }, { status: 503 });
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
    if (env.ORIGIN_API_SERVICE) return env.ORIGIN_API_SERVICE.fetch(request);
    if (env.ORIGIN_API_URL) {
      return forwardToOrigin(`${env.ORIGIN_API_URL}${url.pathname}${url.search}`, request);
    }

    return Response.json({ success: false, code: 'ORIGIN_API_NOT_CONFIGURED', error: 'El origen NestJS no está configurado' }, { status: 503 });
    });
    return routeTag ? tagResponse(response, routeTag.servedBy, routeTag.mode) : response;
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
