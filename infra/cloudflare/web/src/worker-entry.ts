/**
 * Punto de entrada Cloudflare Workers / vinext para `apps/web` (IMP-19).
 * Replica exactamente el contrato de `apps/web/src/middleware.ts` y `next.config.ts`.
 */

import { extractTenantSubdomain } from '../../shared/subdomain';

export interface WebWorkerEnv {
  ASSETS: { fetch(req: Request): Promise<Response> };
  API_GATEWAY: { fetch(req: Request): Promise<Response> };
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
  if (pathname.startsWith('/_next/') || pathname === '/favicon.ico' || pathname === '/robots.txt' || pathname === '/sitemap.xml') {
    return true;
  }
  return /\.[a-zA-Z0-9]+$/.test(pathname);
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
      return (env.VINEXT_SSR ?? env.ASSETS).fetch(new Request(target.toString(), request));
    }
    if (pathname === '/503') {
      const target = new URL(request.url);
      target.pathname = '/mantenimiento';
      return (env.VINEXT_SSR ?? env.ASSETS).fetch(new Request(target.toString(), request));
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

    return (env.VINEXT_SSR ?? env.ASSETS).fetch(request);
  }
};
