// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { extractTenantSubdomain, isPublicPath, middleware } from './middleware';

function req(path: string, cookie?: string, headers?: Record<string, string>) {
  return new NextRequest(new URL(path, 'http://localhost:3000'), {
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(headers ?? {})
    }
  });
}

describe('middleware · guard de sesión (P04-2)', () => {
  it.each(['/', '/login', '/qr/abc', '/401', '/403', '/429', '/mantenimiento', '/error/500', '/estados-sistema'])(
    'TEST-SEC-02: %s es pública',
    (path) => {
      expect(isPublicPath(path)).toBe(true);
      const res = middleware(req(path));
      expect(res.headers.get('location')).toBeNull();
    }
  );

  it.each(['/inicio', '/activos', '/activos/123/editar', '/incidencias', '/usuarios', '/inventario-movil', '/practicas'])(
    'TEST-SEC-03: %s sin cookie redirige a /login con returnUrl',
    (path) => {
      const res = middleware(req(`${path}?x=1`));
      const location = res.headers.get('location');
      expect(location).toContain('/login?returnUrl=');
      expect(decodeURIComponent(location!.split('returnUrl=')[1]!)).toBe(`${path}?x=1`);
    }
  );

  it('con cookie sgl_sid deja pasar la ruta interna', () => {
    const res = middleware(req('/activos', 'sgl_sid=abc'));
    expect(res.headers.get('location')).toBeNull();
  });

  it('no confunde prefijos: /login-x no es pública', () => {
    expect(isPublicPath('/loginx')).toBe(false);
    expect(isPublicPath('/qr')).toBe(false);
  });

  it('extrae subdominios por carrera y facultad propagando x-tenant-subdomain', () => {
    expect(extractTenantSubdomain('sistemas.lab.unsch.edu.pe')).toBe('sistemas');
    expect(extractTenantSubdomain('civil.laboratorios.unsch.edu.pe')).toBe('civil');
    expect(extractTenantSubdomain('sistemas.lab.unsch')).toBe('sistemas');
    expect(extractTenantSubdomain('fimgc.localhost:3000')).toBe('fimgc');
    expect(extractTenantSubdomain('localhost:3000')).toBeNull();
    expect(extractTenantSubdomain('lab.unsch.edu.pe')).toBeNull();

    const publicRes = middleware(req('/', undefined, { host: 'sistemas.lab.unsch.edu.pe' }));
    expect(publicRes.headers.get('x-tenant-subdomain')).toBe('sistemas');

    const appRes = middleware(req('/activos', 'sgl_sid=abc', { 'x-forwarded-host': 'civil.lab.unsch.edu.pe' }));
    expect(appRes.headers.get('x-tenant-subdomain')).toBe('civil');
    expect(appRes.headers.get('location')).toBeNull();
  });
});
