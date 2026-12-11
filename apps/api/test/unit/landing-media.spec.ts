import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NotFoundException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import sharp from 'sharp';
import { IS_PUBLIC_KEY } from '../../src/common/decorators/public.decorator';
import { ROLES_KEY } from '../../src/common/guards/dynamic-rbac.guard';
import { UserRole, getLandingMediaSlot } from '@sgl-unsch/contracts';
import { detectImageMime, optimizeToWebp } from '../../src/modules/analytics/landing-media/landing-media.image';
import { LandingMediaService } from '../../src/modules/analytics/landing-media/landing-media.service';
import {
  LANDING_MEDIA_MANIFEST_KEY,
  LocalDiskLandingMediaStore,
  SignedR2LandingMediaStore,
  type LandingMediaStore
} from '../../src/modules/analytics/landing-media/landing-media.store';
import {
  LandingMediaAdminController,
  LandingMediaPublicController
} from '../../src/modules/analytics/presentation/landing-media.controller';
import type { R2StorageService } from '../../src/infrastructure/storage/r2-storage.service';

class MemoryStore implements LandingMediaStore {
  readonly objects = new Map<string, Buffer>();
  async get(key: string) {
    return this.objects.get(key) ?? null;
  }
  async put(key: string, body: Buffer) {
    this.objects.set(key, body);
  }
}

function png(width: number, height: number, alpha = false): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: alpha ? 4 : 3, background: { r: 79, g: 0, b: 11, alpha: alpha ? 0.5 : 1 } }
  })
    .png()
    .toBuffer();
}

const admin = { id: '11111111-1111-4111-8111-111111111111', email: 'admin@unsch.edu.pe', ip: '127.0.0.1' };

// Con todas las suites en paralelo, sharp puede tardar más que el límite por defecto (5 s).
jest.setTimeout(30_000);

describe('Imágenes del landing (SCR-001)', () => {
  it('detecta el tipo real por la firma de bytes', async () => {
    expect(detectImageMime(await png(4, 4))).toBe('image/png');
    expect(detectImageMime(await sharp(await png(4, 4)).jpeg().toBuffer())).toBe('image/jpeg');
    expect(detectImageMime(await sharp(await png(4, 4)).webp().toBuffer())).toBe('image/webp');
    expect(detectImageMime(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeNull();
    expect(detectImageMime(Buffer.from('GIF89a......'))).toBeNull();
  });

  it('convierte a WebP y reduce a la caja máxima del slot sin ampliar', async () => {
    const hero = getLandingMediaSlot('hero');
    const big = await optimizeToWebp(await png(4000, 2250), hero);
    expect(detectImageMime(big.data)).toBe('image/webp');
    expect(big.width).toBe(1920);
    expect(big.height).toBe(1080);
    expect(big.hash).toMatch(/^[a-f0-9]{16}$/);

    const small = await optimizeToWebp(await png(300, 200), hero);
    expect([small.width, small.height]).toEqual([300, 200]);

    const logo = await optimizeToWebp(await png(1200, 400, true), getLandingMediaSlot('logo'));
    expect(logo.width).toBe(800);
    expect((await sharp(logo.data).metadata()).hasAlpha).toBe(true);
  });

  it('reemplaza un slot fijo: publica el WebP con nombre por contenido y actualiza el manifiesto', async () => {
    const store = new MemoryStore();
    const service = new LandingMediaService(store);
    const original = await png(3000, 1200);
    const result = await service.replace('patron-andino', { buffer: original, size: original.length }, admin);

    expect(result.entry.src).toMatch(/^\/api\/v1\/public\/landing-media\/patron-andino\/[a-f0-9]{16}\.webp$/);
    expect(result.entry).toMatchObject({ width: 2560, height: 1024, originalMime: 'image/png', updatedBy: admin.email });
    expect(result.originalBytes).toBe(original.length);
    expect(result.optimizedBytes).toBe(result.entry.bytes);

    const fileName = result.entry.src.split('/').pop()!;
    expect(store.objects.has(`public/landing/patron-andino/${fileName}`)).toBe(true);
    const manifest = JSON.parse(store.objects.get(LANDING_MEDIA_MANIFEST_KEY)!.toString('utf8'));
    expect(manifest.version).toBe(2);
    expect(manifest.slots['patron-andino']).toMatchObject({ src: result.entry.src });

    const listed = await service.listSlots();
    expect(listed.map((s) => s.id)).toEqual(['patron-andino', 'logo']);
    expect(listed.find((s) => s.id === 'patron-andino')?.current?.src).toBe(result.entry.src);
    expect(listed.find((s) => s.id === 'logo')?.current).toBeNull();

    expect((await service.readPublicObject('patron-andino', fileName)).equals(store.objects.get(`public/landing/patron-andino/${fileName}`)!)).toBe(true);

    await service.restore('patron-andino', admin);
    expect((await service.readManifest()).slots['patron-andino']).toBeUndefined();
  });

  it('los slots de portada y capturas ya no se gestionan por slot: son 404 (usar colecciones)', async () => {
    const service = new LandingMediaService(new MemoryStore());
    const img = await png(10, 10);
    for (const slot of ['hero', 'captura-inventario', 'captura-movil-incidencias']) {
      await expect(service.replace(slot, { buffer: img, size: img.length }, admin)).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.restore(slot, admin)).rejects.toBeInstanceOf(NotFoundException);
    }
  });

  it('rechaza archivos que no son imágenes, slots desconocidos y rutas públicas fuera del patrón', async () => {
    const service = new LandingMediaService(new MemoryStore());
    const fake = Buffer.from('%PDF-1.7 no es una imagen');
    await expect(service.replace('logo', { buffer: fake, size: fake.length }, admin)).rejects.toBeInstanceOf(
      UnsupportedMediaTypeException
    );
    const truncated = (await png(10, 10)).subarray(0, 40);
    await expect(service.replace('logo', { buffer: truncated, size: truncated.length }, admin)).rejects.toBeInstanceOf(
      UnsupportedMediaTypeException
    );
    const img = await png(10, 10);
    await expect(service.replace('favicon', { buffer: img, size: img.length }, admin)).rejects.toBeInstanceOf(
      NotFoundException
    );
    await expect(service.replace('logo', undefined, admin)).rejects.toThrow(/archivo/);
    const huge = Buffer.alloc(10 * 1024 * 1024 + 1);
    await expect(service.replace('logo', { buffer: huge, size: huge.length }, admin)).rejects.toBeInstanceOf(
      PayloadTooLargeException
    );
    await expect(service.readPublicObject('hero', '../manifest.json')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('ignora un manifiesto corrupto (el landing vuelve a las imágenes por defecto)', async () => {
    const store = new MemoryStore();
    store.objects.set(LANDING_MEDIA_MANIFEST_KEY, Buffer.from('{no-json'));
    expect((await new LandingMediaService(store).readManifest()).slots).toEqual({});
  });

  it('registra la auditoría del reemplazo y de la restauración', async () => {
    const audit = { recordSecurityBestEffort: jest.fn().mockResolvedValue(undefined) };
    const service = new LandingMediaService(new MemoryStore(), audit as never);
    const img = await png(20, 20);
    await service.replace('logo', { buffer: img, size: img.length }, admin);
    await service.restore('logo', admin);
    expect(audit.recordSecurityBestEffort.mock.calls.map(([input]) => input.accion)).toEqual([
      'LANDING_IMAGEN_REEMPLAZADA',
      'LANDING_IMAGEN_RESTAURADA'
    ]);
    expect(audit.recordSecurityBestEffort.mock.calls[0][0]).toMatchObject({ entidad: 'LANDING_IMAGEN', usuarioId: admin.id });
  });

  it('solo ADMIN administra; la lectura del manifiesto e imágenes es pública', () => {
    for (const handler of ['list', 'replace', 'restore'] as const) {
      expect(Reflect.getMetadata(ROLES_KEY, LandingMediaAdminController.prototype[handler])).toEqual([UserRole.ADMIN]);
    }
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, LandingMediaAdminController)).toBeUndefined();
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, LandingMediaPublicController)).toBe(true);
  });

  it('el almacén R2 firma GET/PUT hacia el edge-gateway', async () => {
    const r2 = {
      createInternalSignedUrl: jest.fn((method: string, key: string) => `https://edge/api/v1/storage/r2/${key}?m=${method}`)
    } as unknown as R2StorageService;
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    const store = new SignedR2LandingMediaStore(r2, fetchMock as unknown as typeof fetch);

    await store.put('public/landing/hero/a.webp', Buffer.from('x'), 'image/webp');
    expect(r2.createInternalSignedUrl).toHaveBeenCalledWith('PUT', 'public/landing/hero/a.webp', 'image/webp', 1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'PUT', headers: { 'Content-Type': 'image/webp' } });
    expect((await store.get(LANDING_MEDIA_MANIFEST_KEY))?.toString()).toBe('{}');
    expect(await store.get('public/landing/x')).toBeNull();
    await expect(store.get('public/landing/y')).rejects.toThrow(/403/);
  });

  it('el almacén en disco (desarrollo) no sale de su carpeta', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'landing-media-'));
    try {
      const store = new LocalDiskLandingMediaStore(dir);
      await store.put('public/landing/hero/a.webp', Buffer.from('ok'));
      expect((await store.get('public/landing/hero/a.webp'))?.toString()).toBe('ok');
      expect(await store.get('public/landing/none.webp')).toBeNull();
      await expect(store.get('../fuera.txt')).rejects.toThrow(/fuera/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
