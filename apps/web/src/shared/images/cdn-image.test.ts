import { describe, expect, it } from 'vitest';
import { cdnImageSrcSet, cdnImageUrl, readCdnImageConfig } from './cdn-image';

const on = { enabled: true, allowedHosts: ['paipay.org'] };
const off = { enabled: false, allowedHosts: [] };

describe('cdnImageUrl (C-05)', () => {
  it('está apagado por defecto y devuelve la URL original', () => {
    expect(readCdnImageConfig({}).enabled).toBe(false);
    expect(cdnImageUrl('/brand/a.webp', { width: 400 }, off)).toBe('/brand/a.webp');
    expect(cdnImageSrcSet('/brand/a.webp', [400, 800], {}, off)).toBe('');
  });

  it('transforma rutas del mismo origen', () => {
    expect(cdnImageUrl('/brand/a.webp', { width: 400 }, on)).toBe('/cdn-cgi/image/width=400,quality=80,format=auto/brand/a.webp');
  });

  it('solo transforma hosts permitidos y limita los valores', () => {
    expect(cdnImageUrl('https://paipay.org/x.jpg', { width: 99999, quality: 500 }, on)).toBe(
      '/cdn-cgi/image/width=4096,quality=100,format=auto/https://paipay.org/x.jpg'
    );
    expect(cdnImageUrl('https://evil.example/x.jpg', { width: 100 }, on)).toBe('https://evil.example/x.jpg');
    expect(cdnImageUrl('data:image/png;base64,AA', {}, on)).toBe('data:image/png;base64,AA');
    expect(cdnImageUrl('//evil.example/x.jpg', {}, on)).toBe('//evil.example/x.jpg');
  });

  it('lee la configuración del entorno', () => {
    expect(readCdnImageConfig({ NEXT_PUBLIC_CF_IMAGES_ENABLED: 'true', NEXT_PUBLIC_CF_IMAGES_ALLOWED_HOSTS: 'A.com, b.com' })).toEqual({
      enabled: true,
      allowedHosts: ['a.com', 'b.com']
    });
  });

  it('genera srcset por ancho', () => {
    expect(cdnImageSrcSet('/a.webp', [320, 640], {}, on)).toBe(
      '/cdn-cgi/image/width=320,quality=80,format=auto/a.webp 320w, /cdn-cgi/image/width=640,quality=80,format=auto/a.webp 640w'
    );
  });
});
