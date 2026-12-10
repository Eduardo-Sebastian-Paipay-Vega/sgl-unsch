import type { Request, Response } from 'express';

export const SESSION_COOKIE_NAME = 'sgl_sid';
export const CSRF_COOKIE_NAME = 'sgl_csrf';

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function getCookie(req: Pick<Request, 'headers'>, name: string): string | undefined {
  return parseCookies(req.headers.cookie)[name];
}

export function setAuthCookies(
  res: Response,
  sid: string,
  csrfToken: string,
  options: { secure: boolean; maxAgeSeconds: number }
): void {
  const secureFlag = options.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(sid)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${options.maxAgeSeconds}${secureFlag}`,
    `${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}; Path=/; SameSite=Strict; Max-Age=${options.maxAgeSeconds}${secureFlag}`
  ]);
}

export function clearAuthCookies(res: Response, secure: boolean): void {
  const secureFlag = secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', [
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureFlag}`,
    `${CSRF_COOKIE_NAME}=; Path=/; SameSite=Strict; Max-Age=0${secureFlag}`
  ]);
}
