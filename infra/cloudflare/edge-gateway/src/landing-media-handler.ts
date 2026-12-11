/**
 * Lectura pública de las imágenes gestionadas del landing (`/`), directamente desde R2 y sin despertar el
 * Container NestJS. Solo expone el prefijo `public/landing/` del bucket; las escrituras las hace NestJS (ADMIN)
 * por la ruta firmada `/api/v1/storage/r2/*`.
 *
 * - `GET /api/v1/public/landing-media/manifest.json` → caché corta (30 s): el reemplazo aparece sin redeploy.
 * - `GET /api/v1/public/landing-media/<slot>/<hash>.webp` → caché inmutable de un año: el nombre cambia con el
 *   contenido, así que reemplazar una imagen nunca sirve la versión vieja.
 */

export const LANDING_MEDIA_PATH_PREFIX = '/api/v1/public/landing-media/';
const R2_PREFIX = 'public/landing/';
const IMAGE_PATH_RE = /^[a-z0-9-]{1,40}\/[a-f0-9]{16}\.webp$/;

export const MANIFEST_CACHE_CONTROL = 'public, max-age=30, s-maxage=30';
export const IMAGE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export interface LandingMediaBucket {
  get(key: string): Promise<{ body: ReadableStream<Uint8Array>; httpEtag?: string } | null>;
}

export interface EdgeCacheLike {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export interface LandingMediaEnv {
  EVIDENCE_R2?: LandingMediaBucket;
}

/** Ruta relativa válida dentro del prefijo público, o null. */
export function resolveLandingMediaKey(pathname: string): { key: string; kind: 'manifest' | 'image' } | null {
  if (!pathname.startsWith(LANDING_MEDIA_PATH_PREFIX)) return null;
  const rest = pathname.slice(LANDING_MEDIA_PATH_PREFIX.length);
  if (rest === 'manifest.json') return { key: `${R2_PREFIX}manifest.json`, kind: 'manifest' };
  if (IMAGE_PATH_RE.test(rest)) return { key: `${R2_PREFIX}${rest}`, kind: 'image' };
  return null;
}

function emptyManifest(): Response {
  return new Response(JSON.stringify({ version: 1, updatedAt: new Date(0).toISOString(), slots: {} }), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': MANIFEST_CACHE_CONTROL }
  });
}

export async function handleLandingMediaRequest(
  request: Request,
  env: LandingMediaEnv,
  cache: EdgeCacheLike | undefined = (globalThis as { caches?: { default?: EdgeCacheLike } }).caches?.default
): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return Response.json({ success: false, error: 'Método no permitido' }, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const target = resolveLandingMediaKey(new URL(request.url).pathname);
  if (!target) return Response.json({ success: false, error: 'Recurso no encontrado' }, { status: 404 });

  const cacheKey = new Request(new URL(request.url).origin + new URL(request.url).pathname, { method: 'GET' });
  const cached = cache ? await cache.match(cacheKey).catch(() => undefined) : undefined;
  if (cached) return method === 'HEAD' ? new Response(null, cached) : cached;

  if (!env.EVIDENCE_R2) {
    // Sin bucket el landing sigue funcionando con sus imágenes empaquetadas.
    return target.kind === 'manifest'
      ? emptyManifest()
      : Response.json({ success: false, error: 'Bucket no configurado' }, { status: 503 });
  }

  const obj = await env.EVIDENCE_R2.get(target.key);
  if (!obj) {
    return target.kind === 'manifest'
      ? emptyManifest()
      : Response.json({ success: false, error: 'Imagen no encontrada' }, { status: 404 });
  }

  const headers = new Headers({
    'Content-Type': target.kind === 'manifest' ? 'application/json; charset=utf-8' : 'image/webp',
    'Cache-Control': target.kind === 'manifest' ? MANIFEST_CACHE_CONTROL : IMAGE_CACHE_CONTROL,
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': '*'
  });
  if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
  const response = new Response(obj.body, { status: 200, headers });
  if (cache) {
    await cache.put(cacheKey, response.clone()).catch(() => undefined);
  }
  return method === 'HEAD' ? new Response(null, response) : response;
}
