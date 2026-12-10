import type { IncomingMessage, ServerResponse } from 'node:http';
import { correlationIdOf, resolveCorrelationId } from '../../src/common/http/correlation-id';
import { safeUrl } from '../../src/common/http/safe-url';

describe('safeUrl', () => {
  it('quita la query string y oculta el token del QR público', () => {
    expect(safeUrl('/api/v1/activos?q=PC-05&page=2')).toBe('/api/v1/activos');
    expect(safeUrl('/api/v1/public/qr/abc123secret')).toBe('/api/v1/public/qr/[OCULTO]');
    expect(safeUrl('/api/v1/public/qr/abc/ficha?x=1')).toBe('/api/v1/public/qr/[OCULTO]/ficha');
    expect(safeUrl(undefined)).toBe('');
  });
});

function fakeResponse() {
  const headers: Record<string, string> = {};
  return {
    headers,
    res: { setHeader: (name: string, value: string) => (headers[name] = value) } as unknown as ServerResponse
  };
}
const request = (headers: Record<string, string | string[]>) => ({ headers }) as unknown as IncomingMessage;

describe('correlation id', () => {
  it('reutiliza el identificador seguro que envía el cliente y lo repite', () => {
    const { res, headers } = fakeResponse();
    expect(resolveCorrelationId(request({ 'x-correlation-id': 'web-123' }), res)).toBe('web-123');
    expect(headers['X-Correlation-Id']).toBe('web-123');
  });

  it('acepta X-Request-Id como alternativa', () => {
    expect(resolveCorrelationId(request({ 'x-request-id': ['req-1', 'req-2'] }), fakeResponse().res)).toBe('req-1');
  });

  it('genera uno nuevo si falta o no es seguro', () => {
    const uuid = /^[0-9a-f-]{36}$/;
    expect(resolveCorrelationId(request({}), fakeResponse().res)).toMatch(uuid);
    expect(resolveCorrelationId(request({ 'x-correlation-id': 'a\nb<script>' }), fakeResponse().res)).toMatch(uuid);
    expect(resolveCorrelationId(request({ 'x-correlation-id': 'a'.repeat(200) }), fakeResponse().res)).toMatch(uuid);
  });

  it('lee el id asignado por pino-http o, si no, la cabecera', () => {
    expect(correlationIdOf(Object.assign(request({}), { id: 'pino-1' }))).toBe('pino-1');
    expect(correlationIdOf(request({ 'x-correlation-id': 'h-1' }))).toBe('h-1');
  });
});
