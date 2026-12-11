import { createHash } from 'node:crypto';
import sharp from 'sharp';
import type { LandingMediaSlotDefinition } from '@sgl-unsch/contracts';

/** Lo único que la conversión necesita de un slot o de una colección: su caja máxima y la calidad. */
export type ImageBox = Pick<LandingMediaSlotDefinition, 'maxWidth' | 'maxHeight' | 'quality'>;

export type DetectedImageMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';

/** Límite de píxeles al decodificar (≈ 8K × 6K): corta imágenes «bomba» antes de reservar memoria. */
export const MAX_INPUT_PIXELS = 50_000_000;

/**
 * Tipo MIME real por la firma de bytes (magic numbers); ignora la extensión y el Content-Type del cliente.
 * Devuelve null si no es JPEG, PNG, WebP ni AVIF.
 */
export function detectImageMime(buf: Buffer): DetectedImageMime | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12);
    if (brand === 'avif' || brand === 'avis') return 'image/avif';
  }
  return null;
}

export interface OptimizedImage {
  data: Buffer;
  width: number;
  height: number;
  /** Primeros 16 hex del SHA-256 del WebP: nombre por contenido para caché inmutable. */
  hash: string;
}

/**
 * Convierte a WebP con la calidad del slot y reduce la imagen para que quepa en su caja máxima
 * (nunca la amplía). Aplica la orientación EXIF y descarta los metadatos (EXIF/GPS) del original.
 * Las imágenes animadas se reducen a su primer fotograma.
 */
export async function optimizeToWebp(input: Buffer, slot: ImageBox): Promise<OptimizedImage> {
  const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, animated: false })
    .rotate()
    .resize({ width: slot.maxWidth, height: slot.maxHeight, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: slot.quality, alphaQuality: 100, effort: 5, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 16);
  return { data, width: info.width, height: info.height, hash };
}
