/**
 * Utilidades de prueba para adaptadores: simulan `fetch` con `vi.stubGlobal`, sin dependencias nuevas.
 * Solo se importan desde archivos `*.test.ts(x)`.
 */
import { vi } from 'vitest';

export interface MockRoute {
  method?: string;
  /** Texto contenido en la URL o expresión regular sobre la ruta completa. */
  path: string | RegExp;
  status?: number;
  /** Cuerpo `data` (se envuelve en `ApiResponse`) salvo que `raw` sea true. */
  body?: unknown;
  raw?: boolean;
  headers?: Record<string, string>;
}

export interface RecordedCall {
  url: string;
  method: string;
  headers: Headers;
  body: unknown;
}

function matches(route: MockRoute, url: string, method: string): boolean {
  if ((route.method ?? 'GET').toUpperCase() !== method) return false;
  const path = url.replace(/^https?:\/\/[^/]+/, '');
  return typeof route.path === 'string' ? path.split('?')[0].endsWith(route.path) || path.includes(route.path) : route.path.test(path);
}

/**
 * Registra respuestas por ruta. Las peticiones sin ruta registrada responden 404 RFC 9457.
 * Devuelve las llamadas registradas para verificar URL, verbo, cabeceras y cuerpo.
 */
export function mockApi(routes: MockRoute[]) {
  const calls: RecordedCall[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init.method ?? 'GET').toUpperCase();
    const headers = new Headers(init.headers);
    let body: unknown = init.body;
    if (typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = init.body;
      }
    }
    calls.push({ url, method, headers, body });
    const route = routes.find((r) => matches(r, url, method));
    if (!route) {
      return problemResponse(404, 'NOT_FOUND', `Sin ruta simulada para ${method} ${url}`);
    }
    const status = route.status ?? 200;
    if (status >= 400) {
      const payload = (route.body ?? {}) as Record<string, unknown>;
      return problemResponse(status, String(payload.code ?? 'ERROR'), String(payload.detail ?? 'Error'), {
        ...route.headers
      }, payload);
    }
    const payload = route.raw ? route.body : { success: true, data: route.body, timestamp: '2026-12-01T00:00:00Z' };
    return new Response(status === 204 ? null : JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json', ...route.headers }
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

export function problemResponse(
  status: number,
  code: string,
  detail: string,
  headers: Record<string, string> = {},
  extra: Record<string, unknown> = {}
): Response {
  return new Response(
    JSON.stringify({
      type: 'about:blank',
      title: 'Error',
      status,
      detail,
      instance: '/api/v1/test',
      code,
      statusCode: status,
      message: detail,
      path: '/api/v1/test',
      timestamp: '2026-12-01T00:00:00Z',
      correlationId: 'corr-test',
      ...extra
    }),
    { status, headers: { 'Content-Type': 'application/problem+json', ...headers } }
  );
}

/** Fija la cookie CSRF legible por el cliente en jsdom. */
export function setCsrfCookie(token = 'csrf-test'): void {
  document.cookie = `sgl_csrf=${token}; path=/`;
}
