import { NextResponse, type NextRequest } from 'next/server';

/**
 * Guard de navegación (P04-2) y propagación de subdominio multi-tenant por carrera/facultad.
 *
 * Las rutas internas de `(dashboard)` y `(terminal)` exigen la cookie de sesión `sgl_sid`;
 * sin ella se redirige a `/login?returnUrl=…`. Además extrae subdominios como
 * `sistemas.lab.unsch.edu.pe` o `sistemas.localhost` en `x-tenant-subdomain`.
 */
const SESSION_COOKIE = 'sgl_sid';
const DNS_LABEL_PATTERN = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'edge', 'lab', 'labs', 'laboratorios', 'sgl', 'unsch']);
const IPV4_PATTERN = /^\d+\.\d+\.\d+\.\d+$/;

function sanitizeSubdomain(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized || RESERVED_SUBDOMAINS.has(normalized)) return null;
  return DNS_LABEL_PATTERN.test(normalized) ? normalized : null;
}

export function extractTenantSubdomain(
  hostHeader: string | null | undefined,
  explicitHeader?: string | null
): string | null {
  const fromExplicit = sanitizeSubdomain(explicitHeader);
  if (fromExplicit) return fromExplicit;
  if (!hostHeader) return null;

  const hostWithoutPort = hostHeader.split(',')[0]!.trim().toLowerCase().replace(/^\[|\]$/g, '').split(':')[0] ?? '';
  if (!hostWithoutPort || hostWithoutPort === 'localhost' || IPV4_PATTERN.test(hostWithoutPort) || hostWithoutPort === '::1') {
    return null;
  }

  const labels = hostWithoutPort.split('.').filter(Boolean);
  if (labels.length === 2 && labels[1] === 'localhost') {
    return sanitizeSubdomain(labels[0]);
  }
  if (labels.length >= 3) {
    if (labels.slice(1).join('.') === 'unsch.edu.pe' && RESERVED_SUBDOMAINS.has(labels[0]!)) {
      return null;
    }
    return sanitizeSubdomain(labels[0]);
  }
  return null;
}

/** Rutas públicas o de sistema que nunca exigen sesión (evita bucles 401 ↔ /login). */
const PUBLIC_PREFIXES = [
  '/login',
  '/recuperar-contrasena',
  '/restablecer-contrasena',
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

export function isPublicPath(pathname: string): boolean {
  if (pathname === '/') return true;
  return PUBLIC_PREFIXES.some((prefix) =>
    prefix.endsWith('/') ? pathname.startsWith(prefix) : pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function nextWithSubdomain(request: NextRequest, subdomain: string | null): NextResponse {
  if (!subdomain) {
    return NextResponse.next();
  }
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-tenant-subdomain', subdomain);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('x-tenant-subdomain', subdomain);
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const subdomain = extractTenantSubdomain(
    request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host,
    request.headers.get('x-tenant-subdomain')
  );

  if (isPublicPath(pathname)) {
    return nextWithSubdomain(request, subdomain);
  }
  if (request.cookies.get(SESSION_COOKIE)?.value) {
    return nextWithSubdomain(request, subdomain);
  }
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = '/login';
  loginUrl.search = `?returnUrl=${encodeURIComponent(`${pathname}${search}`)}`;
  const redirectRes = NextResponse.redirect(loginUrl);
  if (subdomain) {
    redirectRes.headers.set('x-tenant-subdomain', subdomain);
  }
  return redirectRes;
}

export const config = {
  // Excluye API interna de Next, estáticos y archivos con extensión.
  matcher: ['/((?!api/|_next/|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.[a-zA-Z0-9]+$).*)']
};
