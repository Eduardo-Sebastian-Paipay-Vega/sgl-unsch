import {
  LANDING_MEDIA_COLLECTIONS,
  getLandingMediaCollection,
  parseLandingMediaManifest
} from '@sgl-unsch/contracts';

const HASH = '0123456789abcdef';

const image = (prefix: string, extra: Record<string, unknown> = {}) => ({
  src: `/api/v1/public/landing-media/${prefix}/${HASH}.webp`,
  width: 1600,
  height: 1000,
  bytes: 80_000,
  originalBytes: 900_000,
  originalMime: 'image/png',
  updatedAt: '2026-12-11T10:00:00.000Z',
  ...extra
});

const item = (id: string, extra: Record<string, unknown> = {}) =>
  image('capturas-escritorio', { id, alt: `Captura ${id}`, pie: `Pie ${id}`, area: 'soporte', ...extra });

describe('parseLandingMediaManifest (manifiesto de imágenes del portal)', () => {
  it.each([null, undefined, 'texto', 42, [], {}, { version: 3, slots: {} }])(
    'devuelve un manifiesto v2 vacío ante contenido ilegible (%p)',
    (raw) => {
      expect(parseLandingMediaManifest(raw)).toEqual({
        version: 2,
        revision: 0,
        updatedAt: new Date(0).toISOString(),
        slots: {},
        collections: {}
      });
    }
  );

  it('migra el v1 vacío que hoy publica producción', () => {
    const migrated = parseLandingMediaManifest({ version: 1, updatedAt: '1970-01-01T00:00:00.000Z', slots: {} });
    expect(migrated).toMatchObject({ version: 2, revision: 0, slots: {}, collections: {} });
  });

  it('migra cada slot v1 a su colección o slot fijo, con el texto de la imagen que sustituía', () => {
    const migrated = parseLandingMediaManifest({
      version: 1,
      updatedAt: '2026-12-11T10:00:00.000Z',
      slots: {
        hero: image('hero', { slot: 'hero' }),
        logo: image('logo', { slot: 'logo', updatedBy: 'admin@unsch.edu.pe' }),
        'patron-andino': image('patron-andino', { slot: 'patron-andino' }),
        'captura-analitica': image('captura-analitica', { slot: 'captura-analitica' }),
        'captura-inventario': image('captura-inventario', { slot: 'captura-inventario' }),
        'captura-movil-incidencias': image('captura-movil-incidencias', { slot: 'captura-movil-incidencias' })
      }
    });

    expect(migrated.updatedAt).toBe('2026-12-11T10:00:00.000Z');
    expect(migrated.slots.logo).toMatchObject({ slot: 'logo', updatedBy: 'admin@unsch.edu.pe' });
    expect(migrated.slots['patron-andino']?.src).toBe(`/api/v1/public/landing-media/patron-andino/${HASH}.webp`);

    expect(migrated.collections.hero).toEqual([
      expect.objectContaining({ id: 'legacy-hero', alt: 'Laboratorio de la UNSCH', src: image('hero').src })
    ]);

    const escritorio = getLandingMediaCollection('capturas-escritorio');
    // El orden sigue el de las pestañas (inventario antes que analítica), no el de las claves del JSON.
    expect(migrated.collections['capturas-escritorio']).toEqual([
      expect.objectContaining({ id: 'legacy-captura-inventario', area: 'inventario', alt: escritorio.defaults[0]?.alt, pie: escritorio.defaults[0]?.pie }),
      expect.objectContaining({ id: 'legacy-captura-analitica', area: 'analitica', pie: escritorio.defaults[3]?.pie })
    ]);
    expect(migrated.collections['capturas-movil']).toEqual([
      expect.objectContaining({ id: 'legacy-captura-movil-incidencias', area: 'soporte' })
    ]);
  });

  it('v1: descarta rutas fuera del prefijo público y slots desconocidos', () => {
    const migrated = parseLandingMediaManifest({
      version: 1,
      slots: {
        hero: image('hero', { src: 'https://evil.example/x.webp' }),
        favicon: image('favicon'),
        'captura-soporte': image('captura-soporte', { width: 0 })
      }
    });
    expect(migrated.collections).toEqual({});
    expect(migrated.slots).toEqual({});
  });

  it('v2: conserva revisión, orden y metadatos válidos', () => {
    const parsed = parseLandingMediaManifest({
      version: 2,
      revision: 7,
      updatedAt: '2026-12-11T12:00:00.000Z',
      slots: { logo: image('logo') },
      collections: {
        'capturas-escritorio': [item('b', { ruta: 'sgl.unsch.edu.pe/incidencias' }), item('a', { area: 'inventario' })],
        hero: [image('hero', { id: 'h1', alt: 'Portada', area: 'soporte', ruta: 'x' })]
      }
    });
    expect(parsed.revision).toBe(7);
    expect(parsed.slots.logo?.slot).toBe('logo');
    expect(parsed.collections['capturas-escritorio']?.map((i) => i.id)).toEqual(['b', 'a']);
    expect(parsed.collections['capturas-escritorio']?.[0]?.ruta).toBe('sgl.unsch.edu.pe/incidencias');
    // La portada no admite ruta; el área opcional se conserva si es válida.
    expect(parsed.collections.hero?.[0]).toMatchObject({ id: 'h1', area: 'soporte' });
    expect(parsed.collections.hero?.[0]?.ruta).toBeUndefined();
  });

  it('v2: descarta items sin alt, sin área exigida, con área desconocida, con id inválido o repetido', () => {
    const parsed = parseLandingMediaManifest({
      version: 2,
      revision: 1,
      collections: {
        'capturas-escritorio': [
          item('ok'),
          item('sin-alt', { alt: '   ' }),
          item('sin-area', { area: undefined }),
          item('area-rara', { area: 'finanzas' }),
          item('id inválido'),
          item('ok', { pie: 'duplicado' }),
          item('fuera', { src: '/brand/modulos/soporte.webp' })
        ],
        desconocida: [item('x')]
      }
    });
    expect(parsed.collections['capturas-escritorio']).toEqual([expect.objectContaining({ id: 'ok', pie: 'Pie ok' })]);
    expect(Object.keys(parsed.collections)).toEqual(['capturas-escritorio']);
  });

  it('v2: recorta textos largos y limita la colección a su máximo', () => {
    const hero = getLandingMediaCollection('hero');
    const many = Array.from({ length: hero.maxItems + 3 }, (_, i) => image('hero', { id: `h${i}`, alt: 'a'.repeat(400) }));
    const parsed = parseLandingMediaManifest({ version: 2, revision: 2, collections: { hero: many } });
    expect(parsed.collections.hero).toHaveLength(hero.maxItems);
    expect(parsed.collections.hero?.[0]?.alt).toHaveLength(160);
  });

  it('cada colección tiene al menos una imagen por defecto con alt, y área cuando la exige', () => {
    for (const collection of LANDING_MEDIA_COLLECTIONS) {
      expect(collection.defaults.length).toBeGreaterThan(0);
      expect(collection.defaults.length).toBeLessThanOrEqual(collection.maxItems);
      for (const fallback of collection.defaults) {
        expect(fallback.alt.trim()).not.toBe('');
        if (collection.requiresArea) expect(fallback.area).toBeDefined();
        if (collection.requiresCaption) expect(fallback.pie).toBeDefined();
      }
    }
  });
});
