import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import type { AppConfig } from '../../src/config/env.schema';
import { TurnstileVerifierService } from '../../src/modules/identity/infrastructure/turnstile-verifier.service';

function build(overrides: Partial<AppConfig>): TurnstileVerifierService {
  return new TurnstileVerifierService({ NODE_ENV: 'development', ...overrides } as AppConfig);
}

function mockSiteverify(body: unknown, ok = true): jest.Mock {
  const fn = jest.fn().mockResolvedValue({ ok, status: ok ? 200 : 502, json: () => Promise.resolve(body) });
  global.fetch = fn as unknown as typeof fetch;
  return fn;
}

const ENABLED = { TURNSTILE_SECRET: 'secret-test', TURNSTILE_HOSTNAMES: 'staging.paipay.org, *.paipay.org' };

describe('TurnstileVerifierService', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('se omite en desarrollo sin secreto y no llama a Cloudflare', async () => {
    const fetchMock = mockSiteverify({ success: true });
    await expect(build({}).verify(undefined, 'login')).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('falla cerrado en producción si falta configuración', async () => {
    await expect(build({ NODE_ENV: 'production' }).verify('tok', 'login')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('exige token cuando está habilitado', async () => {
    await expect(build(ENABLED).verify(undefined, 'login')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(build(ENABLED).verify('x'.repeat(2049), 'login')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('acepta token válido con acción y hostname exactos, y envía remoteip', async () => {
    const fetchMock = mockSiteverify({ success: true, action: 'login', hostname: 'staging.paipay.org' });
    await expect(build(ENABLED).verify('tok', 'login', '203.0.113.7')).resolves.toBeUndefined();
    const body = (fetchMock.mock.calls[0] as [string, { body: URLSearchParams }])[1].body;
    expect(body.get('secret')).toBe('secret-test');
    expect(body.get('response')).toBe('tok');
    expect(body.get('remoteip')).toBe('203.0.113.7');
  });

  it('acepta un subdominio de carrera con comodín de un nivel', async () => {
    mockSiteverify({ success: true, action: 'login', hostname: 'sistemas.paipay.org' });
    await expect(build(ENABLED).verify('tok', 'login')).resolves.toBeUndefined();
  });

  it.each([
    ['success false', { success: false, action: 'login', hostname: 'staging.paipay.org' }],
    ['acción distinta', { success: true, action: 'signup', hostname: 'staging.paipay.org' }],
    ['hostname ajeno', { success: true, action: 'login', hostname: 'paipay.org.evil.com' }],
    ['comodín de dos niveles', { success: true, action: 'login', hostname: 'a.b.paipay.org' }],
    ['sin hostname', { success: true, action: 'login' }]
  ])('rechaza %s', async (_caso, body) => {
    mockSiteverify(body);
    await expect(build(ENABLED).verify('tok', 'login')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('responde 503 si Siteverify no está disponible', async () => {
    mockSiteverify({}, false);
    await expect(build(ENABLED).verify('tok', 'login')).rejects.toBeInstanceOf(ServiceUnavailableException);
    global.fetch = jest.fn().mockRejectedValue(new Error('network')) as unknown as typeof fetch;
    await expect(build(ENABLED).verify('tok', 'login')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
