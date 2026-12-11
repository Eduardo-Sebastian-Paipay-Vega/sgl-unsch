import { describe, expect, it } from 'vitest';
import type { LandingMediaManifest } from '@sgl-unsch/contracts';
import { landingMediaOrigin, resolveLandingImages } from './media';

const entry = (slot: string, src: string) => ({
  slot,
  src,
  width: 1600,
  height: 1000,
  bytes: 80_000,
  originalBytes: 900_000,
  originalMime: 'image/png',
  updatedAt: '2026-12-11T10:00:00.000Z'
});

describe('resolveLandingImages (imágenes del landing con respaldo)', () => {
  it('sin manifiesto usa las imágenes empaquetadas', () => {
    const images = resolveLandingImages(null, '');
    expect(images.hero).toEqual({ src: '/brand/laboratorio-hero.webp', managed: false });
    expect(images.logo.src).toBe('/brand/unsch-labs.png');
    expect(images['patron-andino'].src).toBe('/brand/patron-andino-tile.webp');
  });

  it('aplica los reemplazos válidos del manifiesto con el origen de la API', () => {
    const manifest = {
      version: 1,
      updatedAt: '2026-12-11T10:00:00.000Z',
      slots: { 'captura-soporte': entry('captura-soporte', '/api/v1/public/landing-media/captura-soporte/0123456789abcdef.webp') }
    } as LandingMediaManifest;
    const images = resolveLandingImages(manifest, 'http://localhost:3001');
    expect(images['captura-soporte']).toEqual({
      src: 'http://localhost:3001/api/v1/public/landing-media/captura-soporte/0123456789abcdef.webp',
      managed: true,
      width: 1600,
      height: 1000
    });
    expect(images['captura-inventario'].managed).toBe(false);
  });

  it('ignora slots desconocidos y rutas fuera del prefijo público', () => {
    const manifest = {
      version: 1,
      updatedAt: '',
      slots: {
        hero: entry('hero', 'https://evil.example/x.webp'),
        favicon: entry('favicon', '/api/v1/public/landing-media/favicon/0123456789abcdef.webp')
      }
    } as unknown as LandingMediaManifest;
    const images = resolveLandingImages(manifest, '');
    expect(images.hero.managed).toBe(false);
    expect(Object.keys(images)).not.toContain('favicon');
  });

  it('origen: absoluto si NEXT_PUBLIC_API_URL es una URL; en otro caso, el del entorno', () => {
    expect(landingMediaOrigin('https://api.example.pe/api/v1')).toBe('https://api.example.pe');
    expect(landingMediaOrigin('/api/v1')).toBe(process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001');
  });
});
