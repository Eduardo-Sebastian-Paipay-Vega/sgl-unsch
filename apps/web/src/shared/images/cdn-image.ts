/**
 * Transformación de imágenes en el borde con Cloudflare Images (CHG-0010, C-05), vía `/cdn-cgi/image/<opciones>/<origen>`.
 * APAGADO por defecto: con `NEXT_PUBLIC_CF_IMAGES_ENABLED` distinto de `true` se devuelve la URL original sin cambios
 * (el portal ya publica WebP a su tamaño de uso, ver `next.config.ts`). Solo transforma rutas del mismo origen
 * o de los hosts de `NEXT_PUBLIC_CF_IMAGES_ALLOWED_HOSTS`; nunca URLs de terceros arbitrarios.
 */
export interface CdnImageOptions {
  width?: number;
  height?: number;
  /** 1–100; por defecto 80. */
  quality?: number;
  format?: 'auto' | 'webp' | 'avif' | 'jpeg' | 'png';
  fit?: 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad';
}

export interface CdnImageConfig {
  enabled: boolean;
  allowedHosts: readonly string[];
}

export function readCdnImageConfig(env: Record<string, string | undefined> = process.env): CdnImageConfig {
  return {
    enabled: env.NEXT_PUBLIC_CF_IMAGES_ENABLED === 'true',
    allowedHosts: (env.NEXT_PUBLIC_CF_IMAGES_ALLOWED_HOSTS ?? '')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
  };
}

const clampInt = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

export function cdnImageUrl(src: string, options: CdnImageOptions = {}, config: CdnImageConfig = readCdnImageConfig()): string {
  if (!config.enabled || !src || src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('//')) return src;
  if (src.startsWith('/cdn-cgi/')) return src;

  const isAbsolute = /^https?:\/\//i.test(src);
  if (isAbsolute) {
    let host: string;
    try {
      host = new URL(src).hostname.toLowerCase();
    } catch {
      return src;
    }
    if (!config.allowedHosts.includes(host)) return src;
  } else if (!src.startsWith('/')) {
    return src;
  }

  const parts: string[] = [];
  if (options.width) parts.push(`width=${clampInt(options.width, 1, 4096)}`);
  if (options.height) parts.push(`height=${clampInt(options.height, 1, 4096)}`);
  if (options.fit) parts.push(`fit=${options.fit}`);
  parts.push(`quality=${clampInt(options.quality ?? 80, 1, 100)}`);
  parts.push(`format=${options.format ?? 'auto'}`);

  return `/cdn-cgi/image/${parts.join(',')}/${isAbsolute ? src : src.slice(1)}`;
}

/** `srcset` con un descriptor por ancho; vacío si la función está apagada (el navegador usa `src`). */
export function cdnImageSrcSet(
  src: string,
  widths: readonly number[],
  options: Omit<CdnImageOptions, 'width'> = {},
  config: CdnImageConfig = readCdnImageConfig()
): string {
  if (!config.enabled) return '';
  return widths.map((w) => `${cdnImageUrl(src, { ...options, width: w }, config)} ${w}w`).join(', ');
}
