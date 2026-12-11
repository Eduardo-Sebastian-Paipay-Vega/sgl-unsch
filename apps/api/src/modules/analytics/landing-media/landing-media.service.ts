import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  PayloadTooLargeException,
  UnsupportedMediaTypeException
} from '@nestjs/common';
import {
  LANDING_MEDIA_MAX_UPLOAD_BYTES,
  LANDING_MEDIA_PUBLIC_PATH,
  LANDING_MEDIA_SLOTS,
  getLandingMediaSlot,
  isLandingMediaSlotId,
  type LandingMediaEntry,
  type LandingMediaManifest,
  type LandingMediaSlotId,
  type LandingMediaSlotStatusDto,
  type LandingMediaUploadResultDto
} from '@sgl-unsch/contracts';
import { AuditWriterService } from '../../integrity/application/audit-writer.service';
import { detectImageMime, optimizeToWebp } from './landing-media.image';
import {
  LANDING_MEDIA_MANIFEST_KEY,
  LANDING_MEDIA_R2_PREFIX,
  LANDING_MEDIA_STORE,
  type LandingMediaStore
} from './landing-media.store';

export interface LandingMediaActor {
  id?: string;
  email?: string;
  ip?: string;
  userAgent?: string;
}

/** Nombre de archivo público inmutable: `<hash>.webp`. */
const PUBLIC_FILE_RE = /^[a-f0-9]{16}\.webp$/;

export function emptyManifest(): LandingMediaManifest {
  return { version: 1, updatedAt: new Date(0).toISOString(), slots: {} };
}

/**
 * Gestión de las imágenes del portal público (SCR-001): conversión a WebP, publicación en R2 y manifiesto.
 * Solo el ADMIN escribe; el landing lee el manifiesto y las imágenes por el edge-gateway, sin pasar por aquí.
 */
@Injectable()
export class LandingMediaService {
  private readonly logger = new Logger(LandingMediaService.name);

  constructor(
    @Inject(LANDING_MEDIA_STORE) private readonly store: LandingMediaStore,
    @Optional() private readonly audit?: AuditWriterService
  ) {}

  async readManifest(): Promise<LandingMediaManifest> {
    const raw = await this.store.get(LANDING_MEDIA_MANIFEST_KEY);
    if (!raw) return emptyManifest();
    try {
      const parsed = JSON.parse(raw.toString('utf8')) as LandingMediaManifest;
      if (parsed?.version !== 1 || typeof parsed.slots !== 'object' || parsed.slots === null) return emptyManifest();
      return parsed;
    } catch {
      this.logger.warn('Manifiesto del landing ilegible: se ignora y se usan las imágenes por defecto');
      return emptyManifest();
    }
  }

  async listSlots(): Promise<LandingMediaSlotStatusDto[]> {
    const manifest = await this.readManifest();
    return LANDING_MEDIA_SLOTS.map((slot) => ({ ...slot, current: manifest.slots[slot.id] ?? null }));
  }

  async replace(
    slotId: string,
    file: { buffer: Buffer; size: number } | undefined,
    actor: LandingMediaActor
  ): Promise<LandingMediaUploadResultDto> {
    const slot = this.requireSlot(slotId);
    if (!file?.buffer?.length) {
      throw new BadRequestException({ code: 'LANDING_MEDIA_FILE_REQUIRED', message: 'Adjunte una imagen en el campo «archivo»' });
    }
    if (file.buffer.length > LANDING_MEDIA_MAX_UPLOAD_BYTES) {
      throw new PayloadTooLargeException({
        code: 'PAYLOAD_TOO_LARGE',
        message: `La imagen supera el máximo de ${LANDING_MEDIA_MAX_UPLOAD_BYTES / (1024 * 1024)} MB`
      });
    }
    const mime = detectImageMime(file.buffer);
    if (!mime) {
      throw new UnsupportedMediaTypeException({
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'El archivo no es una imagen JPEG, PNG, WebP ni AVIF válida'
      });
    }

    let optimized: Awaited<ReturnType<typeof optimizeToWebp>>;
    try {
      optimized = await optimizeToWebp(file.buffer, slot);
    } catch (err) {
      this.logger.warn(`No se pudo procesar la imagen del slot ${slot.id}: ${(err as Error).message}`);
      throw new UnsupportedMediaTypeException({
        code: 'IMAGE_DECODE_FAILED',
        message: 'La imagen está dañada o es demasiado grande para procesarla'
      });
    }

    const fileName = `${optimized.hash}.webp`;
    await this.store.put(`${LANDING_MEDIA_R2_PREFIX}/${slot.id}/${fileName}`, optimized.data, 'image/webp');

    const entry: LandingMediaEntry = {
      slot: slot.id,
      src: `${LANDING_MEDIA_PUBLIC_PATH}/${slot.id}/${fileName}`,
      width: optimized.width,
      height: optimized.height,
      bytes: optimized.data.byteLength,
      originalBytes: file.buffer.length,
      originalMime: mime,
      updatedAt: new Date().toISOString(),
      updatedBy: actor.email
    };
    await this.writeSlot(slot.id, entry);
    await this.recordAudit('LANDING_IMAGEN_REEMPLAZADA', slot.id, actor, {
      src: entry.src,
      bytes: entry.bytes,
      originalBytes: entry.originalBytes,
      width: entry.width,
      height: entry.height
    });

    const savingsPercent =
      entry.originalBytes > 0 ? Math.round((1 - entry.bytes / entry.originalBytes) * 1000) / 10 : 0;
    return { entry, originalBytes: entry.originalBytes, optimizedBytes: entry.bytes, savingsPercent };
  }

  /** Quita el reemplazo: el landing vuelve a la imagen empaquetada con la web. */
  async restore(slotId: string, actor: LandingMediaActor): Promise<LandingMediaSlotStatusDto> {
    const slot = this.requireSlot(slotId);
    await this.writeSlot(slot.id, null);
    await this.recordAudit('LANDING_IMAGEN_RESTAURADA', slot.id, actor, {});
    return { ...slot, current: null };
  }

  /** Lectura de objetos públicos (solo en desarrollo local: en Cloudflare los sirve el edge-gateway). */
  async readPublicObject(slotId: string, fileName: string): Promise<Buffer> {
    if (!isLandingMediaSlotId(slotId) || !PUBLIC_FILE_RE.test(fileName)) {
      throw new NotFoundException({ code: 'LANDING_MEDIA_NOT_FOUND', message: 'Imagen no encontrada' });
    }
    const obj = await this.store.get(`${LANDING_MEDIA_R2_PREFIX}/${slotId}/${fileName}`);
    if (!obj) throw new NotFoundException({ code: 'LANDING_MEDIA_NOT_FOUND', message: 'Imagen no encontrada' });
    return obj;
  }

  private requireSlot(slotId: string) {
    if (!isLandingMediaSlotId(slotId)) {
      throw new NotFoundException({ code: 'LANDING_MEDIA_SLOT_NOT_FOUND', message: `No existe la imagen «${slotId}» del landing` });
    }
    return getLandingMediaSlot(slotId);
  }

  private async writeSlot(slotId: LandingMediaSlotId, entry: LandingMediaEntry | null): Promise<void> {
    const manifest = await this.readManifest();
    if (entry) manifest.slots[slotId] = entry;
    else delete manifest.slots[slotId];
    manifest.updatedAt = new Date().toISOString();
    await this.store.put(LANDING_MEDIA_MANIFEST_KEY, Buffer.from(JSON.stringify(manifest), 'utf8'), 'application/json');
  }

  private async recordAudit(accion: string, slotId: string, actor: LandingMediaActor, detalles: Record<string, unknown>) {
    if (!this.audit) return;
    await this.audit.recordSecurityBestEffort({
      usuarioId: actor.id ?? null,
      accion,
      entidad: 'LANDING_IMAGEN',
      detalles: { slot: slotId, ...detalles },
      direccionIp: actor.ip ?? '0.0.0.0',
      agenteUsuario: actor.userAgent ?? null
    });
  }
}
