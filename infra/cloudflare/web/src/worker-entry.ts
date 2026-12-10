/**
 * Punto de entrada Cloudflare Workers / vinext para `apps/web` (IMP-19).
 * Replica exactamente el contrato de `apps/web/src/middleware.ts` y `next.config.ts`.
 */

import { extractTenantSubdomain } from '../../shared/subdomain';

export interface WebWorkerEnv {
  ASSETS: { fetch(req: Request): Promise<Response> };
  API_GATEWAY: { fetch(req: Request): Promise<Response> };
  ORIGIN_WEB_URL?: string;
  VINEXT_SSR?: { fetch(req: Request): Promise<Response> };
}

const SESSION_COOKIE = 'sgl_sid';

const PUBLIC_PREFIXES = [
  '/login',
  '/qr/',
  '/400',
  '/401',
  '/403',
  '/404',
  '/429',
  '/500',
  '/502',
  '/503',
  '/504',
  '/error',
  '/estados-sistema',
  '/mantenimiento',
  '/offline'
];

export function isPublicWebPath(pathname: string): boolean {
  if (pathname === '/') return true;
  return PUBLIC_PREFIXES.some((prefix) =>
    prefix.endsWith('/') ? pathname.startsWith(prefix) : pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function hasSessionCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.split(';').some((part) => {
    const [k, ...v] = part.trim().split('=');
    return k === SESSION_COOKIE && v.join('=').length > 0;
  });
}

function isStaticOrInternalAsset(pathname: string): boolean {
  if (pathname === '/favicon.ico' || pathname === '/robots.txt' || pathname === '/sitemap.xml') {
    return true;
  }
  return /\.[a-zA-Z0-9]+$/.test(pathname);
}

async function proxyWebOrigin(request: Request, origin: string): Promise<Response> {
  const source = new URL(request.url);
  const target = new URL(origin);
  target.pathname = source.pathname;
  target.search = source.search;
  const headers = new Headers(request.headers);
  headers.set('x-forwarded-host', source.host);
  headers.set('x-forwarded-proto', source.protocol.slice(0, -1));
  return fetch(new Request(target, { method: request.method, headers, body: request.body, redirect: 'manual' }));
}

export default {
  async fetch(incomingRequest: Request, env: WebWorkerEnv): Promise<Response> {
    const url = new URL(incomingRequest.url);
    const { pathname, search } = url;
    const rawHost = incomingRequest.headers.get('x-forwarded-host') ?? incomingRequest.headers.get('host') ?? url.hostname;
    const subdomain = extractTenantSubdomain(rawHost, incomingRequest.headers.get('x-tenant-subdomain'));
    let request = incomingRequest;
    if (subdomain && !incomingRequest.headers.get('x-tenant-subdomain')) {
      const headers = new Headers(incomingRequest.headers);
      headers.set('x-tenant-subdomain', subdomain);
      request = new Request(incomingRequest, { headers });
    }

    // 1. Tráfico API, WebSocket y Health -> Edge Gateway Worker
    if (pathname.startsWith('/api/v1/') || pathname.startsWith('/ws/v1/') || pathname.startsWith('/health/')) {
      return env.API_GATEWAY.fetch(request);
    }

    // 2. Rewrites de sistema definidos en next.config.ts
    if (pathname === '/500') {
      const target = new URL(request.url);
      target.pathname = '/error/500';
      const rewritten = new Request(target.toString(), request);
      if (env.VINEXT_SSR) return env.VINEXT_SSR.fetch(rewritten);
      if (!env.ORIGIN_WEB_URL) return Response.json({ success: false, code: 'ORIGIN_WEB_NOT_CONFIGURED' }, { status: 503 });
      return proxyWebOrigin(rewritten, env.ORIGIN_WEB_URL);
    }
    if (pathname === '/503') {
      const target = new URL(request.url);
      target.pathname = '/mantenimiento';
      const rewritten = new Request(target.toString(), request);
      if (env.VINEXT_SSR) return env.VINEXT_SSR.fetch(rewritten);
      if (!env.ORIGIN_WEB_URL) return Response.json({ success: false, code: 'ORIGIN_WEB_NOT_CONFIGURED' }, { status: 503 });
      return proxyWebOrigin(rewritten, env.ORIGIN_WEB_URL);
    }

    // 3. Guard de navegación equivalente a apps/web/src/middleware.ts
    if (!isStaticOrInternalAsset(pathname) && !isPublicWebPath(pathname)) {
      if (!hasSessionCookie(request.headers.get('cookie'))) {
        const loginUrl = new URL(request.url);
        loginUrl.pathname = '/login';
        loginUrl.search = `?returnUrl=${encodeURIComponent(`${pathname}${search}`)}`;
        return Response.redirect(loginUrl.toString(), 307);
      }
    }

    if (env.VINEXT_SSR) return env.VINEXT_SSR.fetch(request);
    if (pathname.startsWith('/_next/') || !isStaticOrInternalAsset(pathname)) {
      if (!env.ORIGIN_WEB_URL) {
        return Response.json({ success: false, code: 'ORIGIN_WEB_NOT_CONFIGURED', error: 'El origen Next.js no está configurado' }, { status: 503 });
      }
      return proxyWebOrigin(request, env.ORIGIN_WEB_URL);
    }
    return env.ASSETS.fetch(request);
  }
};
