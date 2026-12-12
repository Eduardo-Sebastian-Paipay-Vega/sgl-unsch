import { describe, expect, it } from 'vitest';
import { landingMediaOrigin, resolveLandingMedia } from './media';

describe('landingMediaOrigin', () => {
  it('origen: absoluto si NEXT_PUBLIC_API_URL es una URL; en otro caso, el del entorno', () => {
    expect(landingMediaOrigin('https://api.example.pe/api/v1')).toBe('https://api.example.pe');
    expect(landingMediaOrigin('/api/v1')).toBe(process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001');
  });

  it('un manifiesto v1 ya no se migra: el portal usa sus imágenes por defecto', () => {
    const media = resolveLandingMedia(
      { version: 1, updatedAt: '2026-12-11T10:00:00.000Z', slots: { hero: { src: '/api/v1/public/landing-media/hero/0123456789abcdef.webp' } } },
      ''
    );
    expect(media.collections.hero[0]).toEqual(expect.objectContaining({ key: 'default-0', managed: false }));
    expect(media.slots.logo.src).toBe('/brand/unsch-labs.png');
    expect(media.slots['patron-andino'].src).toBe('/brand/patron-andino-tile.webp');
  });
});

const HASH = '0123456789abcdef';
const item = (id: string, prefix: string, extra: Record<string, unknown> = {}) => ({
  id,
  src: `/api/v1/public/landing-media/${prefix}/${HASH}.webp`,
  width: 1600,
  height: 1000,
  bytes: 80_000,
  originalBytes: 900_000,
  originalMime: 'image/png',
  alt: `Imagen ${id}`,
  updatedAt: '2026-12-11T10:00:00.000Z',
  ...extra
});

describe('resolveLandingMedia (colecciones del portal con respaldo)', () => {
  it('sin manifiesto: cada colección trae sus imágenes por defecto y los slots fijos los empaquetados', () => {
    const media = resolveLandingMedia(null, '');
    expect(media.slots.logo).toEqual({ src: '/brand/unsch-labs.png', managed: false });
    expect(media.slots['patron-andino'].src).toBe('/brand/patron-andino-tile.webp');
    expect(media.collections.hero).toEqual([
      { key: 'default-0', managed: false, src: '/brand/laboratorio-hero.webp', alt: 'Laboratorio de la UNSCH' }
    ]);
    expect(media.collections['capturas-escritorio'].map((s) => s.area)).toEqual(['inventario', 'soporte', 'laboratorios', 'analitica']);
    expect(media.collections['capturas-escritorio'].every((s) => s.pie)).toBe(true);
    expect(media.collections['capturas-movil']).toHaveLength(1);
  });

  it('manifiesto v2: usa los items en su orden, con origen, pie, área y ruta', () => {
    const media = resolveLandingMedia(
      {
        version: 2,
        revision: 3,
        updatedAt: '2026-12-11T10:00:00.000Z',
        slots: {},
        collections: {
          hero: [item('h2', 'hero'), item('h1', 'hero')],
          'capturas-escritorio': [item('c1', 'capturas-escritorio', { area: 'laboratorios', pie: 'Directorio', ruta: 'sgl.unsch.edu.pe/labs' })]
        }
      },
      'https://paipay.org'
    );
    expect(media.collections.hero.map((h) => h.key)).toEqual(['h2', 'h1']);
    expect(media.collections.hero[0]).toMatchObject({ src: `https://paipay.org/api/v1/public/landing-media/hero/${HASH}.webp`, managed: true });
    expect(media.collections['capturas-escritorio']).toEqual([
      {
        key: 'c1',
        src: `https://paipay.org/api/v1/public/landing-media/capturas-escritorio/${HASH}.webp`,
        managed: true,
        width: 1600,
        height: 1000,
        alt: 'Imagen c1',
        pie: 'Directorio',
        area: 'laboratorios',
        ruta: 'sgl.unsch.edu.pe/labs'
      }
    ]);
    // Colección sin items en el manifiesto → respaldo.
    expect(media.collections['capturas-movil'][0]?.managed).toBe(false);
  });

  it('descarta items manipulados (ruta externa) y vuelve al respaldo si no queda ninguno', () => {
    const media = resolveLandingMedia(
      { version: 2, revision: 1, collections: { hero: [item('x', 'hero', { src: 'https://evil.example/x.webp' })] } },
      ''
    );
    expect(media.collections.hero).toEqual([expect.objectContaining({ key: 'default-0', managed: false })]);
  });
});
