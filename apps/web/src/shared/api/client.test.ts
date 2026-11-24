import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiFetch, ForbiddenError, NetworkOfflineError } from './client';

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
