import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  apiFetch,
  apiFetchWithMeta,
  ForbiddenError,
  NetworkOfflineError,
  RequestTimeoutError,
  setCsrfToken
} from './client';

function mockFetch(response: Response | Error) {
  const fn = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

const problem = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json', ...headers }
  });

afterEach(() => vi.unstubAllGlobals());

describe('apiFetch', () => {
  it('envía la versión de la app, la clave de idempotencia y las credenciales', async () => {
    const fetchMock = mockFetch(new Response(JSON.stringify({ success: true, data: 1, timestamp: 't' })));
    const result = await apiFetch<number>('activos', { method: 'POST', idempotencyKey: 'k-1' });
    expect(result.data).toBe(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/activos$/);
    const headers = init.headers as Headers;
    expect(headers.get('Idempotency-Key')).toBe('k-1');
    expect(headers.get('X-App-Version')).toBeTruthy();
    expect(init.credentials).toBe('include');
  });

  it('lee un error Problem Details (RFC 9457) de la API', async () => {
    mockFetch(
      problem(409, {
        type: 'about:blank',
        title: 'Conflict',
        status: 409,
        detail: 'El activo no está operativo',
        instance: '/api/v1/preventivos/1/iniciar',
        code: 'ASSET_NOT_OPERATIVE',
        statusCode: 409,
        message: 'El activo no está operativo',
        path: '/api/v1/preventivos/1/iniciar',
        timestamp: '2026-11-24T00:00:00Z',
        correlationId: 'corr-9'
      })
    );
    const error = await apiFetch('/preventivos/1/iniciar', { method: 'POST' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({ statusCode: 409, message: 'El activo no está operativo', traceId: 'corr-9' });
    expect((error as ApiClientError).errorDetails.code).toBe('ASSET_NOT_OPERATIVE');
  });

  it('une los errores de validación en el mensaje', async () => {
    mockFetch(problem(400, { statusCode: 400, message: ['a es obligatorio', 'b es inválido'], path: '/x', timestamp: 't' }));
    await expect(apiFetch('/x')).rejects.toThrow('a es obligatorio, b es inválido');
  });

  it('un 403 lanza ForbiddenError sin cerrar la sesión', async () => {
    mockFetch(problem(403, { statusCode: 403, message: 'Su rol no permite esta operación', path: '/x', timestamp: 't' }));
    await expect(apiFetch('/x')).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('usa el correlation id de la cabecera si el cuerpo no es JSON', async () => {
    mockFetch(new Response('<html>502</html>', { status: 502, headers: { 'X-Correlation-Id': 'gw-1' } }));
    const error = await apiFetch('/x', { skipSystemRedirect: true }).catch((e: unknown) => e);
    expect(error).toMatchObject({ statusCode: 502, traceId: 'gw-1' });
  });

  it('sin red lanza NetworkOfflineError', async () => {
    mockFetch(new TypeError('Failed to fetch'));
    await expect(apiFetch('/x')).rejects.toBeInstanceOf(NetworkOfflineError);
  });
});

describe('apiFetch · seguridad y concurrencia (P04-1)', () => {
  afterEach(() => {
    document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    setCsrfToken(null);
  });

  const ok = (data: unknown, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify({ success: true, data, timestamp: 't' }), { headers });

  it('TEST-SEC-01: envía X-CSRF-Token desde la cookie sgl_csrf en métodos no seguros', async () => {
    document.cookie = 'sgl_csrf=tok-123; path=/';
    const fetchMock = mockFetch(ok(1));
    await apiFetch('/activos', { method: 'POST', body: '{}' });
    const headers = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('tok-123');
  });

  it('no envía X-CSRF-Token en GET', async () => {
    document.cookie = 'sgl_csrf=tok-123; path=/';
    const fetchMock = mockFetch(ok(1));
    await apiFetch('/activos');
    const headers = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBeNull();
  });

  it('usa el token del login como respaldo si no hay cookie legible', async () => {
    setCsrfToken('mem-1');
    const fetchMock = mockFetch(ok(1));
    await apiFetch('/activos/1', { method: 'PATCH', body: '{}' });
    const headers = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(headers.get('X-CSRF-Token')).toBe('mem-1');
  });

  it('genera X-Correlation-Id y formatea If-Match como ETag', async () => {
    const fetchMock = mockFetch(ok(1));
    await apiFetch('/activos/1', { method: 'PATCH', body: '{}', ifMatch: 3 });
    const headers = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(headers.get('X-Correlation-Id')).toBeTruthy();
    expect(headers.get('If-Match')).toBe('"3"');
  });

  it('no fuerza Content-Type con FormData', async () => {
    const fetchMock = mockFetch(ok(1));
    const form = new FormData();
    form.append('archivo', new Blob(['a']), 'a.csv');
    await apiFetch('/activos/importar/prevalidar', { method: 'POST', body: form });
    const headers = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(headers.get('Content-Type')).toBeNull();
  });

  it('apiFetchWithMeta devuelve data, ETag y correlation id', async () => {
    mockFetch(ok({ id: 'a' }, { ETag: '"7"', 'X-Correlation-Id': 'c-7' }));
    const result = await apiFetchWithMeta<{ id: string }>('/activos/a');
    expect(result).toMatchObject({ data: { id: 'a' }, etag: '"7"', correlationId: 'c-7', status: 200 });
  });

  it('acepta respuestas 204 sin cuerpo', async () => {
    mockFetch(new Response(null, { status: 204 }));
    const result = await apiFetch('/x', { method: 'DELETE' });
    expect(result.data).toBeUndefined();
  });

  it('BE-003: corta la petición al vencer el timeout', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () => reject(new DOMException('Abortado', 'AbortError')));
          })
      )
    );
    await expect(apiFetch('/lento', { timeoutMs: 20 })).rejects.toBeInstanceOf(RequestTimeoutError);
  });

  it('maneja de forma idéntica errores RFC 9457 con type about:blank y con URI de dominio', async () => {
    for (const type of ['about:blank', 'https://sgl-unsch.edu.pe/errors/operation_not_allowed']) {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify({
              type,
              title: 'Forbidden',
              status: 403,
              detail: 'Rol sin permisos',
              instance: '/api/v1/activos',
              code: 'OPERATION_NOT_ALLOWED_FOR_ROLE',
              statusCode: 403,
              message: 'Rol sin permisos',
              path: '/api/v1/activos',
              timestamp: '2026-12-14T12:00:00.000Z',
              correlationId: 'corr-rfc-1'
            }),
            { status: 403, headers: { 'Content-Type': 'application/problem+json' } }
          )
        )
      );

      const err = await apiFetch('/activos').catch((e: unknown) => e);
      expect(err).toMatchObject({
        statusCode: 403,
        code: 'OPERATION_NOT_ALLOWED_FOR_ROLE',
        traceId: 'corr-rfc-1',
        message: 'Rol sin permisos'
      });
    }
  });
});
