import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  PreconditionFailedException,
  UnsupportedMediaTypeException
} from '@nestjs/common';
import sharp from 'sharp';
import { LANDING_MEDIA_COLLECTIONS, UserRole, getLandingMediaCollection } from '@sgl-unsch/contracts';
import { ROLES_KEY } from '../../src/common/guards/dynamic-rbac.guard';
import { parseIfMatchRevision } from '../../src/common/http/etag';
import { LandingMediaService } from '../../src/modules/analytics/landing-media/landing-media.service';
import { LANDING_MEDIA_MANIFEST_KEY, type LandingMediaStore } from '../../src/modules/analytics/landing-media/landing-media.store';
import { LandingMediaCollectionsAdminController } from '../../src/modules/analytics/presentation/landing-media.controller';
import { ReorderLandingMediaItemsBodyDto } from '../../src/modules/analytics/presentation/landing-media.dtos';

class MemoryStore implements LandingMediaStore {
  readonly objects = new Map<string, Buffer>();
  async get(key: string) {
    return this.objects.get(key) ?? null;
  }
  async put(key: string, body: Buffer) {
    this.objects.set(key, body);
  }
  manifest() {
    return JSON.parse(this.objects.get(LANDING_MEDIA_MANIFEST_KEY)!.toString('utf8'));
  }
}

/** PNG sólido; colores distintos dan hashes (nombres de archivo) distintos. */
async function img(r = 79, width = 40, height = 30): Promise<{ buffer: Buffer; size: number }> {
  const buffer = await sharp({ create: { width, height, channels: 3, background: { r, g: 0, b: 11 } } }).png().toBuffer();
  return { buffer, size: buffer.length };
}

const admin = { id: '11111111-1111-4111-8111-111111111111', email: 'admin@unsch.edu.pe', ip: '127.0.0.1' };
const shot = (extra: Record<string, unknown> = {}) => ({
  alt: 'Inventario general de activos',
  pie: 'Bienes y equipos con trazabilidad.',
  area: 'inventario' as const,
  ...extra
});

// Con las 19 suites en paralelo, sharp puede tardar más que el límite por defecto (5 s).
jest.setTimeout(30_000);

describe('Colecciones de imágenes del portal (F2 carruseles)', () => {
  describe('agregar', () => {
    it('convierte a WebP, publica bajo el prefijo de la colección y sube la revisión', async () => {
      const store = new MemoryStore();
      const service = new LandingMediaService(store);
      const file = await img(1, 1800, 1080);
      const result = await service.addItem('capturas-escritorio', file, shot({ ruta: 'sgl.unsch.edu.pe/activos' }), 0, admin);

      expect(result.item).toMatchObject({
        alt: 'Inventario general de activos',
        pie: 'Bienes y equipos con trazabilidad.',
        area: 'inventario',
        ruta: 'sgl.unsch.edu.pe/activos',
        width: 1600,
        height: 960,
        originalMime: 'image/png',
        updatedBy: admin.email
      });
      expect(result.item.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(result.item.src).toMatch(/^\/api\/v1\/public\/landing-media\/capturas-escritorio\/[a-f0-9]{16}\.webp$/);
      expect(result.savingsPercent).toBeGreaterThan(0);
      expect(result.collection.revision).toBe(1);
      expect(result.collection.items).toEqual([result.item]);

      const fileName = result.item.src.split('/').pop()!;
      expect(store.objects.has(`public/landing/capturas-escritorio/${fileName}`)).toBe(true);
      expect(store.manifest()).toMatchObject({ version: 2, revision: 1, collections: { 'capturas-escritorio': [{ id: result.item.id }] } });
      // Se lee de vuelta por la ruta pública.
      await expect(service.readPublicObject('capturas-escritorio', fileName)).resolves.toBeInstanceOf(Buffer);
    });

    it('respeta el orden de llegada y la portada no exige área ni pie', async () => {
      const service = new LandingMediaService(new MemoryStore());
      const a = await service.addItem('hero', await img(10), { alt: 'Fachada' }, 0, admin);
      const b = await service.addItem('hero', await img(20), { alt: 'Laboratorio' }, 1, admin);
      expect(b.collection.items.map((i) => i.alt)).toEqual(['Fachada', 'Laboratorio']);
      expect(a.item.area).toBeUndefined();
      expect(b.collection.revision).toBe(2);
    });

    it('valida los textos según la colección y no publica nada si algo falla', async () => {
      const store = new MemoryStore();
      const service = new LandingMediaService(store);
      const ok = await img();
      const add = (col: string, meta: Record<string, unknown>, file: typeof ok | null = ok) =>
        service.addItem(col, file ?? undefined, meta as never, 0, admin);

      await expect(add('capturas-escritorio', shot({ alt: '   ' }))).rejects.toBeInstanceOf(BadRequestException);
      await expect(add('capturas-escritorio', shot({ pie: undefined }))).rejects.toThrow(/pie/i);
      await expect(add('capturas-escritorio', shot({ area: undefined }))).rejects.toThrow(/área/i);
      await expect(add('capturas-escritorio', shot({ area: 'finanzas' }))).rejects.toThrow(/área/i);
      await expect(add('capturas-escritorio', shot({ pie: 'x'.repeat(91) }))).rejects.toThrow(/pie/i);
      await expect(add('capturas-movil', shot({ ruta: 'sgl.unsch.edu.pe' }))).rejects.toThrow(/ruta/i);
      await expect(add('capturas-escritorio', shot(), null)).rejects.toThrow(/archivo/);
      await expect(add('capturas-escritorio', shot(), { buffer: Buffer.from('%PDF-1.7 no es imagen'), size: 21 })).rejects.toBeInstanceOf(
        UnsupportedMediaTypeException
      );
      await expect(add('inexistente', shot())).rejects.toBeInstanceOf(NotFoundException);
      expect(store.objects.size).toBe(0);
    });

    it('rechaza una colección llena (409) sin subir el archivo', async () => {
      const store = new MemoryStore();
      const service = new LandingMediaService(store);
      const max = getLandingMediaCollection('capturas-movil').maxItems;
      for (let i = 0; i < max; i += 1) await service.addItem('capturas-movil', await img(i), shot(), i, admin);
      const before = store.objects.size;
      await expect(service.addItem('capturas-movil', await img(200), shot(), max, admin)).rejects.toBeInstanceOf(ConflictException);
      expect(store.objects.size).toBe(before);
    });
  });

  describe('concurrencia (If-Match)', () => {
    it('una revisión vencida responde 412 LANDING_MEDIA_CONFLICT y no cambia nada', async () => {
      const store = new MemoryStore();
      const service = new LandingMediaService(store);
      await service.addItem('hero', await img(1), { alt: 'Uno' }, 0, admin);

      const stale = service.addItem('hero', await img(2), { alt: 'Dos' }, 0, admin);
      await expect(stale).rejects.toBeInstanceOf(PreconditionFailedException);
      await expect(stale).rejects.toMatchObject({ response: { code: 'LANDING_MEDIA_CONFLICT', revision: 1 } });
      expect(store.manifest().collections.hero).toHaveLength(1);
      expect(store.manifest().revision).toBe(1);
    });

    it('dos escrituras simultáneas con la misma revisión: gana una y la otra recibe 412', async () => {
      const service = new LandingMediaService(new MemoryStore());
      const { item } = await service.addItem('hero', await img(1), { alt: 'Uno' }, 0, admin);
      const results = await Promise.allSettled([
        service.updateItem('hero', item.id, { alt: 'Desde A' }, 1, admin),
        service.updateItem('hero', item.id, { alt: 'Desde B' }, 1, admin)
      ]);
      expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
      const rejected = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
      expect(rejected.reason).toBeInstanceOf(PreconditionFailedException);
      expect((await service.listCollections()).find((c) => c.id === 'hero')?.revision).toBe(2);
    });
  });

  describe('editar, reemplazar archivo, reordenar y eliminar', () => {
    async function seeded() {
      const store = new MemoryStore();
      const service = new LandingMediaService(store);
      const a = await service.addItem('capturas-escritorio', await img(1), shot({ ruta: 'sgl.unsch.edu.pe/activos' }), 0, admin);
      const b = await service.addItem('capturas-escritorio', await img(2), shot({ alt: 'Soporte', pie: 'Incidencias', area: 'soporte' }), 1, admin);
      const c = await service.addItem('capturas-escritorio', await img(3), shot({ alt: 'Labs', pie: 'Espacios', area: 'laboratorios' }), 2, admin);
      return { store, service, ids: [a.item.id, b.item.id, c.item.id] as const };
    }

    it('edita solo lo enviado, conserva el resto y permite borrar la ruta con una cadena vacía', async () => {
      const { service, ids } = await seeded();
      const updated = await service.updateItem('capturas-escritorio', ids[0], { pie: 'Nuevo pie', ruta: '' }, 3, admin);
      expect(updated.revision).toBe(4);
      expect(updated.items[0]).toMatchObject({ alt: 'Inventario general de activos', pie: 'Nuevo pie', area: 'inventario' });
      expect(updated.items[0]?.ruta).toBeUndefined();
      expect(updated.items.map((i) => i.id)).toEqual([...ids]);
    });

    it('no deja vaciar un campo obligatorio y responde 404 si el item no existe', async () => {
      const { service, ids } = await seeded();
      await expect(service.updateItem('capturas-escritorio', ids[0], { pie: '' }, 3, admin)).rejects.toThrow(/pie/i);
      await expect(service.updateItem('capturas-escritorio', ids[0], { alt: ' ' }, 3, admin)).rejects.toThrow(/alt/i);
      await expect(service.updateItem('capturas-escritorio', 'no-existe', { alt: 'x' }, 3, admin)).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.removeItem('capturas-escritorio', 'no-existe', 3, admin)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('reemplaza el archivo conservando id, posición y textos', async () => {
      const { service, ids, store } = await seeded();
      const before = (await service.listCollections()).find((c) => c.id === 'capturas-escritorio')!.items[1]!;
      const result = await service.replaceItemFile('capturas-escritorio', ids[1], await img(99, 500, 300), 3, admin);
      expect(result.item).toMatchObject({ id: ids[1], alt: 'Soporte', pie: 'Incidencias', area: 'soporte', width: 500, height: 300 });
      expect(result.item.src).not.toBe(before.src);
      expect(result.collection.items.map((i) => i.id)).toEqual([...ids]);
      expect(store.objects.has(`public/landing/capturas-escritorio/${result.item.src.split('/').pop()}`)).toBe(true);
      await expect(service.replaceItemFile('capturas-escritorio', 'no-existe', await img(5), 4, admin)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('reordena con una permutación exacta y rechaza faltantes, repetidos y ajenos', async () => {
      const { service, ids } = await seeded();
      const reordered = await service.reorder('capturas-escritorio', [ids[2], ids[0], ids[1]], 3, admin);
      expect(reordered.items.map((i) => i.id)).toEqual([ids[2], ids[0], ids[1]]);
      expect(reordered.revision).toBe(4);

      for (const bad of [[ids[0], ids[1]], [ids[0], ids[0], ids[1]], [ids[0], ids[1], 'ajeno'], [ids[0], ids[1], ids[2], ids[2]]]) {
        await expect(service.reorder('capturas-escritorio', bad, 4, admin)).rejects.toMatchObject({
          response: { code: 'LANDING_MEDIA_INVALID_ORDER' }
        });
      }
    });

    it('elimina del manifiesto, conserva el objeto de R2 y quita la colección cuando queda vacía', async () => {
      const { service, ids, store } = await seeded();
      const objectsBefore = store.objects.size;
      let status = await service.removeItem('capturas-escritorio', ids[1], 3, admin);
      expect(status.items.map((i) => i.id)).toEqual([ids[0], ids[2]]);
      status = await service.removeItem('capturas-escritorio', ids[0], 4, admin);
      status = await service.removeItem('capturas-escritorio', ids[2], 5, admin);
      expect(status.items).toEqual([]);
      expect(status.revision).toBe(6);
      expect(store.manifest().collections['capturas-escritorio']).toBeUndefined();
      expect(store.objects.size).toBe(objectsBefore);
    });
  });

  describe('compatibilidad con el manifiesto v1 y los endpoints por slot', () => {
    const v1 = (slots: Record<string, unknown>) =>
      Buffer.from(JSON.stringify({ version: 1, updatedAt: '2026-12-11T10:00:00.000Z', slots }), 'utf8');
    const v1Entry = (slot: string) => ({
      slot,
      src: `/api/v1/public/landing-media/${slot}/0123456789abcdef.webp`,
      width: 1600,
      height: 1000,
      bytes: 1000,
      originalBytes: 5000,
      originalMime: 'image/png',
      updatedAt: '2026-12-11T10:00:00.000Z'
    });

    it('lee un manifiesto v1 como colecciones y lo persiste como v2 en la primera escritura', async () => {
      const store = new MemoryStore();
      store.objects.set(LANDING_MEDIA_MANIFEST_KEY, v1({ hero: v1Entry('hero'), 'captura-soporte': v1Entry('captura-soporte') }));
      const service = new LandingMediaService(store);

      const collections = await service.listCollections();
      expect(collections.find((c) => c.id === 'hero')?.items.map((i) => i.id)).toEqual(['legacy-hero']);
      expect(collections.find((c) => c.id === 'capturas-escritorio')?.items[0]).toMatchObject({ id: 'legacy-captura-soporte', area: 'soporte' });
      expect(collections.every((c) => c.revision === 0)).toBe(true);
      // Aún no se escribió nada: el almacén conserva el v1 original.
      expect(store.manifest().version).toBe(1);

      await service.addItem('hero', await img(7), { alt: 'Nueva portada' }, 0, admin);
      expect(store.manifest()).toMatchObject({ version: 2, revision: 1 });
      expect(store.manifest().collections.hero.map((i: { id: string }) => i.id)).toEqual(['legacy-hero', expect.any(String)]);
      expect(store.manifest().collections['capturas-escritorio'][0].id).toBe('legacy-captura-soporte');
    });

    it('replace/restore por slot siguen funcionando para la pantalla actual (slots fijos y de captura)', async () => {
      const service = new LandingMediaService(new MemoryStore());
      const logo = await service.replace('logo', await img(5), admin);
      const hero = await service.replace('hero', await img(6), admin);
      const listed = await service.listSlots();
      expect(listed.find((s) => s.id === 'logo')?.current?.src).toBe(logo.entry.src);
      expect(listed.find((s) => s.id === 'hero')?.current?.src).toBe(hero.entry.src);
      const manifest = await service.readManifest();
      expect(manifest.slots.logo?.src).toBe(logo.entry.src);
      expect(manifest.collections.hero?.[0]).toMatchObject({ id: 'legacy-hero', src: hero.entry.src });

      // Reemplazar de nuevo el mismo slot sustituye el item, no lo duplica.
      await service.replace('hero', await img(8), admin);
      expect((await service.readManifest()).collections.hero).toHaveLength(1);

      await service.restore('hero', admin);
      await service.restore('logo', admin);
      const after = await service.readManifest();
      expect(after.collections.hero).toBeUndefined();
      expect(after.slots.logo).toBeUndefined();
      expect(after.revision).toBe(5);
    });

    it('el slot legado no desplaza a las imágenes nuevas de la portada (la portada v1 queda primera)', async () => {
      const service = new LandingMediaService(new MemoryStore());
      await service.addItem('hero', await img(1), { alt: 'Otra' }, 0, admin);
      await service.replace('hero', await img(2), admin);
      expect((await service.readManifest()).collections.hero?.map((i) => i.id)).toEqual(['legacy-hero', expect.any(String)]);
    });

    it('lee objetos públicos con prefijo de colección o de slot, y rechaza el resto', async () => {
      const service = new LandingMediaService(new MemoryStore());
      const { item } = await service.addItem('hero', await img(1), { alt: 'Uno' }, 0, admin);
      const fileName = item.src.split('/').pop()!;
      await expect(service.readPublicObject('hero', fileName)).resolves.toBeInstanceOf(Buffer);
      await expect(service.readPublicObject('capturas-movil', fileName)).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.readPublicObject('otra-cosa', fileName)).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.readPublicObject('hero', '../manifest.json')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('auditoría', () => {
    it('registra cada operación con la colección y el item', async () => {
      const audit = { recordSecurityBestEffort: jest.fn().mockResolvedValue(undefined) };
      const service = new LandingMediaService(new MemoryStore(), audit as never);
      const { item } = await service.addItem('capturas-movil', await img(1), shot({ area: 'soporte' }), 0, admin);
      await service.updateItem('capturas-movil', item.id, { pie: 'Otro' }, 1, admin);
      await service.replaceItemFile('capturas-movil', item.id, await img(2), 2, admin);
      await service.reorder('capturas-movil', [item.id], 3, admin);
      await service.removeItem('capturas-movil', item.id, 4, admin);

      const calls = audit.recordSecurityBestEffort.mock.calls.map(([input]) => input);
      expect(calls.map((c) => c.accion)).toEqual([
        'LANDING_ITEM_CREADO',
        'LANDING_ITEM_ACTUALIZADO',
        'LANDING_ITEM_ARCHIVO_REEMPLAZADO',
        'LANDING_ITEMS_REORDENADOS',
        'LANDING_ITEM_ELIMINADO'
      ]);
      expect(calls.every((c) => c.entidad === 'LANDING_IMAGEN' && c.usuarioId === admin.id)).toBe(true);
      expect(calls[0].detalles).toMatchObject({ coleccion: 'capturas-movil', itemId: item.id, area: 'soporte' });
    });

    it('una operación rechazada no deja rastro de auditoría', async () => {
      const audit = { recordSecurityBestEffort: jest.fn().mockResolvedValue(undefined) };
      const service = new LandingMediaService(new MemoryStore(), audit as never);
      await expect(service.addItem('hero', await img(1), { alt: 'x' }, 5, admin)).rejects.toBeInstanceOf(PreconditionFailedException);
      expect(audit.recordSecurityBestEffort).not.toHaveBeenCalled();
    });
  });

  describe('API HTTP', () => {
    it('todas las operaciones de colección son solo ADMIN', () => {
      const handlers = ['list', 'addItem', 'replaceItemFile', 'updateItem', 'reorder', 'removeItem'] as const;
      for (const handler of handlers) {
        expect(Reflect.getMetadata(ROLES_KEY, LandingMediaCollectionsAdminController.prototype[handler])).toEqual([UserRole.ADMIN]);
      }
    });

    it('If-Match: obligatorio (400), entero ≥ 0 (412) y admite comillas y validador débil', () => {
      expect(parseIfMatchRevision('0')).toBe(0);
      expect(parseIfMatchRevision('"12"')).toBe(12);
      expect(parseIfMatchRevision('W/"3"')).toBe(3);
      expect(() => parseIfMatchRevision(undefined)).toThrow(BadRequestException);
      expect(() => parseIfMatchRevision('  ')).toThrow(BadRequestException);
      for (const bad of ['-1', 'abc', '1.5', '99999999999', '1,2']) {
        expect(() => parseIfMatchRevision(bad)).toThrow(PreconditionFailedException);
      }
    });

    it('el DTO de orden acota la lista (1 a 32 ids de texto)', async () => {
      const { validate } = await import('class-validator');
      const dto = (ids: unknown) => Object.assign(new ReorderLandingMediaItemsBodyDto(), { ids });
      expect(await validate(dto(['a', 'b']))).toHaveLength(0);
      expect(await validate(dto([]))).not.toHaveLength(0);
      expect(await validate(dto(Array.from({ length: 33 }, (_, i) => String(i))))).not.toHaveLength(0);
      expect(await validate(dto([1, 2]))).not.toHaveLength(0);
    });
  });

  it('cada colección declarada se puede alimentar y consultar', async () => {
    const service = new LandingMediaService(new MemoryStore());
    expect((await service.listCollections()).map((c) => c.id)).toEqual(LANDING_MEDIA_COLLECTIONS.map((c) => c.id));
  });
});
