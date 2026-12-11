import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  PayloadTooLargeException,
  PreconditionFailedException,
  UnsupportedMediaTypeException
} from '@nestjs/common';
import {
  LANDING_MEDIA_ALT_MAX,
  LANDING_MEDIA_CAPTION_MAX,
  LANDING_MEDIA_COLLECTIONS,
  LANDING_MEDIA_LEGACY_SLOT_TARGETS,
  LANDING_MEDIA_MAX_UPLOAD_BYTES,
  LANDING_MEDIA_PATH_MAX,
  LANDING_MEDIA_PUBLIC_PATH,
  LANDING_MEDIA_SLOTS,
  emptyLandingMediaManifest,
  getLandingMediaCollection,
  getLandingMediaSlot,
  isLandingMediaArea,
  isLandingMediaCollectionId,
  isLandingMediaSlotId,
  parseLandingMediaManifest,
  type CreateLandingMediaItemDto,
  type LandingMediaCollectionDefinition,
  type LandingMediaCollectionId,
  type LandingMediaCollectionStatusDto,
  type LandingMediaEntry,
  type LandingMediaItem,
  type LandingMediaItemUploadResultDto,
  type LandingMediaManifestV2,
  type LandingMediaSlotId,
  type LandingMediaSlotStatusDto,
  type LandingMediaUploadResultDto,
  type UpdateLandingMediaItemDto
} from '@sgl-unsch/contracts';
import { AuditWriterService } from '../../integrity/application/audit-writer.service';
import { detectImageMime, optimizeToWebp, type ImageBox, type OptimizedImage } from './landing-media.image';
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

export interface UploadedImageFile {
  buffer: Buffer;
  size: number;
}

/** Nombre de archivo público inmutable: `<hash>.webp`. */
const PUBLIC_FILE_RE = /^[a-f0-9]{16}\.webp$/;

export function emptyManifest(): LandingMediaManifestV2 {
  return emptyLandingMediaManifest();
}

/** Valida y convierte el archivo subido; compartido por slots y colecciones. */
interface ProcessedUpload {
  optimized: OptimizedImage;
  mime: string;
  originalBytes: number;
}

/**
 * Gestión de las imágenes del portal público (SCR-001): conversión a WebP, publicación en R2 y manifiesto.
 * Solo el ADMIN escribe; el landing lee el manifiesto y las imágenes por el edge-gateway, sin pasar por aquí.
 *
 * El manifiesto es v2 (slots fijos + colecciones). Las escrituras se serializan dentro del proceso y las de colección
 * exigen `If-Match` con la `revision` vigente: si otro ADMIN cambió algo entre tanto, responden 412.
 */
@Injectable()
export class LandingMediaService {
  private readonly logger = new Logger(LandingMediaService.name);
  /** Cola de escrituras del manifiesto: leer → modificar → escribir nunca se intercala en un mismo proceso. */
  private writeChain: Promise<unknown> = Promise.resolve();

  constructor(
    @Inject(LANDING_MEDIA_STORE) private readonly store: LandingMediaStore,
    @Optional() private readonly audit?: AuditWriterService
  ) {}

  // ── Lectura ────────────────────────────────────────────────────────────────

  /** Manifiesto vigente en v2; migra al leer uno v1 y nunca lanza ante un contenido ilegible. */
  async readManifest(): Promise<LandingMediaManifestV2> {
    const raw = await this.store.get(LANDING_MEDIA_MANIFEST_KEY);
    if (!raw) return emptyManifest();
    try {
      return parseLandingMediaManifest(JSON.parse(raw.toString('utf8')));
    } catch {
      this.logger.warn('Manifiesto del landing ilegible: se ignora y se usan las imágenes por defecto');
      return emptyManifest();
    }
  }

  async listCollections(): Promise<LandingMediaCollectionStatusDto[]> {
    const manifest = await this.readManifest();
    return LANDING_MEDIA_COLLECTIONS.map((definition) => this.collectionStatus(definition, manifest));
  }

  /** Slots únicos (y, por compatibilidad con la pantalla actual, los slots v1 que ahora viven en colecciones). */
  async listSlots(): Promise<LandingMediaSlotStatusDto[]> {
    const manifest = await this.readManifest();
    return LANDING_MEDIA_SLOTS.map((slot) => ({ ...slot, current: this.currentForSlot(manifest, slot.id) }));
  }

  // ── Colecciones ────────────────────────────────────────────────────────────

  async addItem(
    collectionId: string,
    file: UploadedImageFile | undefined,
    meta: CreateLandingMediaItemDto,
    ifMatchRevision: number,
    actor: LandingMediaActor
  ): Promise<LandingMediaItemUploadResultDto> {
    const definition = this.requireCollection(collectionId);
    const fields = this.validateMeta(definition, meta, true);
    const upload = await this.processUpload(file, definition);
    // Falla rápido si la pantalla ya está desactualizada o la colección llena, antes de publicar el archivo.
    const current = await this.readManifest();
    this.assertRevision(current, ifMatchRevision);
    this.assertCapacity(definition, current.collections[definition.id]?.length ?? 0);

    const fileName = `${upload.optimized.hash}.webp`;
    await this.store.put(`${LANDING_MEDIA_R2_PREFIX}/${definition.id}/${fileName}`, upload.optimized.data, 'image/webp');
    const item = this.buildItem(randomUUID(), definition.id, fileName, upload, fields, actor);

    const { manifest } = await this.mutate(ifMatchRevision, (m) => {
      const items = (m.collections[definition.id] ??= []);
      this.assertCapacity(definition, items.length);
      items.push(item);
    });
    await this.recordCollectionAudit('LANDING_ITEM_CREADO', definition.id, actor, {
      itemId: item.id,
      src: item.src,
      bytes: item.bytes,
      originalBytes: item.originalBytes,
      area: item.area
    });
    return this.uploadResult(definition, manifest, item);
  }

  /** Cambia el archivo de un item conservando su posición y sus textos. */
  async replaceItemFile(
    collectionId: string,
    itemId: string,
    file: UploadedImageFile | undefined,
    ifMatchRevision: number,
    actor: LandingMediaActor
  ): Promise<LandingMediaItemUploadResultDto> {
    const definition = this.requireCollection(collectionId);
    const upload = await this.processUpload(file, definition);
    const current = await this.readManifest();
    this.assertRevision(current, ifMatchRevision);
    this.requireItem(current, definition.id, itemId);

    const fileName = `${upload.optimized.hash}.webp`;
    await this.store.put(`${LANDING_MEDIA_R2_PREFIX}/${definition.id}/${fileName}`, upload.optimized.data, 'image/webp');

    const { manifest, value: item } = await this.mutate(ifMatchRevision, (m) => {
      const items = m.collections[definition.id] ?? [];
      const index = items.findIndex((i) => i.id === itemId);
      const previous = items[index];
      if (!previous) throw this.itemNotFound(itemId);
      const replaced: LandingMediaItem = {
        ...this.buildItem(previous.id, definition.id, fileName, upload, {}, actor),
        alt: previous.alt,
        ...(previous.pie ? { pie: previous.pie } : {}),
        ...(previous.area ? { area: previous.area } : {}),
        ...(previous.ruta ? { ruta: previous.ruta } : {})
      };
      items[index] = replaced;
      return replaced;
    });
    await this.recordCollectionAudit('LANDING_ITEM_ARCHIVO_REEMPLAZADO', definition.id, actor, {
      itemId,
      src: item.src,
      bytes: item.bytes,
      originalBytes: item.originalBytes
    });
    return this.uploadResult(definition, manifest, item);
  }

  async updateItem(
    collectionId: string,
    itemId: string,
    meta: UpdateLandingMediaItemDto,
    ifMatchRevision: number,
    actor: LandingMediaActor
  ): Promise<LandingMediaCollectionStatusDto> {
    const definition = this.requireCollection(collectionId);
    const { manifest } = await this.mutate(ifMatchRevision, (m) => {
      const items = m.collections[definition.id] ?? [];
      const index = items.findIndex((i) => i.id === itemId);
      const previous = items[index];
      if (!previous) throw this.itemNotFound(itemId);
      // Los campos ausentes se conservan; `pie`/`ruta` vacíos los borran (si la colección no los exige).
      const merged = this.validateMeta(
        definition,
        {
          alt: meta.alt ?? previous.alt,
          pie: meta.pie ?? previous.pie,
          area: meta.area ?? previous.area,
          ruta: meta.ruta ?? previous.ruta
        },
        true
      );
      const { pie: _pie, area: _area, ruta: _ruta, ...base } = previous;
      items[index] = {
        ...base,
        alt: merged.alt,
        ...(merged.pie ? { pie: merged.pie } : {}),
        ...(merged.area ? { area: merged.area } : {}),
        ...(merged.ruta ? { ruta: merged.ruta } : {}),
        updatedAt: new Date().toISOString(),
        ...(this.actorLabel(actor) ? { updatedBy: this.actorLabel(actor) } : {})
      };
    });
    await this.recordCollectionAudit('LANDING_ITEM_ACTUALIZADO', definition.id, actor, {
      itemId,
      campos: Object.keys(meta).filter((k) => (meta as Record<string, unknown>)[k] !== undefined)
    });
    return this.collectionStatus(definition, manifest);
  }

  /** `ids` debe contener exactamente los items de la colección, sin repetir ni faltar ninguno. */
  async reorder(
    collectionId: string,
    ids: string[],
    ifMatchRevision: number,
    actor: LandingMediaActor
  ): Promise<LandingMediaCollectionStatusDto> {
    const definition = this.requireCollection(collectionId);
    const { manifest } = await this.mutate(ifMatchRevision, (m) => {
      const items = m.collections[definition.id] ?? [];
      const byId = new Map(items.map((i) => [i.id, i]));
      const unique = new Set(ids);
      if (ids.length !== items.length || unique.size !== ids.length || ids.some((id) => !byId.has(id))) {
        throw new BadRequestException({
          code: 'LANDING_MEDIA_INVALID_ORDER',
          message: 'El orden debe incluir cada imagen de la colección exactamente una vez'
        });
      }
      m.collections[definition.id] = ids.map((id) => byId.get(id) as LandingMediaItem);
    });
    await this.recordCollectionAudit('LANDING_ITEMS_REORDENADOS', definition.id, actor, { ids });
    return this.collectionStatus(definition, manifest);
  }

  async removeItem(
    collectionId: string,
    itemId: string,
    ifMatchRevision: number,
    actor: LandingMediaActor
  ): Promise<LandingMediaCollectionStatusDto> {
    const definition = this.requireCollection(collectionId);
    const { manifest, value: removed } = await this.mutate(ifMatchRevision, (m) => {
      const items = m.collections[definition.id] ?? [];
      const index = items.findIndex((i) => i.id === itemId);
      if (index < 0) throw this.itemNotFound(itemId);
      const [gone] = items.splice(index, 1);
      if (!items.length) delete m.collections[definition.id];
      return gone;
    });
    // El objeto de R2 se conserva: páginas abiertas y cachés pueden seguir pidiéndolo (purga diferida pendiente, A6).
    await this.recordCollectionAudit('LANDING_ITEM_ELIMINADO', definition.id, actor, { itemId, src: removed?.src });
    return this.collectionStatus(definition, manifest);
  }

  // ── Slots (patrón andino y logotipo; el resto se atiende por compatibilidad hasta F4) ──────────────────────────

  async replace(slotId: string, file: UploadedImageFile | undefined, actor: LandingMediaActor): Promise<LandingMediaUploadResultDto> {
    const slot = this.requireSlot(slotId);
    const upload = await this.processUpload(file, slot);

    const fileName = `${upload.optimized.hash}.webp`;
    await this.store.put(`${LANDING_MEDIA_R2_PREFIX}/${slot.id}/${fileName}`, upload.optimized.data, 'image/webp');

    const entry: LandingMediaEntry = {
      slot: slot.id,
      src: `${LANDING_MEDIA_PUBLIC_PATH}/${slot.id}/${fileName}`,
      width: upload.optimized.width,
      height: upload.optimized.height,
      bytes: upload.optimized.data.byteLength,
      originalBytes: upload.originalBytes,
      originalMime: upload.mime,
      updatedAt: new Date().toISOString(),
      updatedBy: actor.email
    };
    await this.mutate(undefined, (m) => this.applyLegacySlot(m, slot.id, entry));
    await this.recordAudit('LANDING_IMAGEN_REEMPLAZADA', slot.id, actor, {
      src: entry.src,
      bytes: entry.bytes,
      originalBytes: entry.originalBytes,
      width: entry.width,
      height: entry.height
    });
    return { entry, ...this.savings(entry.bytes, entry.originalBytes) };
  }

  /** Quita el reemplazo: el landing vuelve a la imagen empaquetada con la web. */
  async restore(slotId: string, actor: LandingMediaActor): Promise<LandingMediaSlotStatusDto> {
    const slot = this.requireSlot(slotId);
    await this.mutate(undefined, (m) => this.applyLegacySlot(m, slot.id, null));
    await this.recordAudit('LANDING_IMAGEN_RESTAURADA', slot.id, actor, {});
    return { ...slot, current: null };
  }

  /** Lectura de objetos públicos (solo en desarrollo local: en Cloudflare los sirve el edge-gateway). */
  async readPublicObject(prefix: string, fileName: string): Promise<Buffer> {
    if (!(isLandingMediaCollectionId(prefix) || isLandingMediaSlotId(prefix)) || !PUBLIC_FILE_RE.test(fileName)) {
      throw new NotFoundException({ code: 'LANDING_MEDIA_NOT_FOUND', message: 'Imagen no encontrada' });
    }
    const obj = await this.store.get(`${LANDING_MEDIA_R2_PREFIX}/${prefix}/${fileName}`);
    if (!obj) throw new NotFoundException({ code: 'LANDING_MEDIA_NOT_FOUND', message: 'Imagen no encontrada' });
    return obj;
  }

  // ── Internos ───────────────────────────────────────────────────────────────

  private requireSlot(slotId: string) {
    if (!isLandingMediaSlotId(slotId)) {
      throw new NotFoundException({ code: 'LANDING_MEDIA_SLOT_NOT_FOUND', message: `No existe la imagen «${slotId}» del landing` });
    }
    return getLandingMediaSlot(slotId);
  }

  private requireCollection(collectionId: string): LandingMediaCollectionDefinition {
    if (!isLandingMediaCollectionId(collectionId)) {
      throw new NotFoundException({
        code: 'LANDING_MEDIA_COLLECTION_NOT_FOUND',
        message: `No existe la colección «${collectionId}» del landing`
      });
    }
    return getLandingMediaCollection(collectionId);
  }

  private requireItem(manifest: LandingMediaManifestV2, collectionId: LandingMediaCollectionId, itemId: string) {
    const item = manifest.collections[collectionId]?.find((i) => i.id === itemId);
    if (!item) throw this.itemNotFound(itemId);
    return item;
  }

  private itemNotFound(itemId: string) {
    return new NotFoundException({ code: 'LANDING_MEDIA_ITEM_NOT_FOUND', message: `No existe la imagen «${itemId}» en la colección` });
  }

  private assertRevision(manifest: LandingMediaManifestV2, expected: number | undefined) {
    if (expected !== undefined && manifest.revision !== expected) {
      throw new PreconditionFailedException({
        code: 'LANDING_MEDIA_CONFLICT',
        message: 'Otro administrador cambió las imágenes del portal. Recargue la sección e inténtelo de nuevo.',
        revision: manifest.revision
      });
    }
  }

  private assertCapacity(definition: LandingMediaCollectionDefinition, count: number) {
    if (count >= definition.maxItems) {
      throw new ConflictException({
        code: 'LANDING_MEDIA_COLLECTION_FULL',
        message: `«${definition.label}» admite como máximo ${definition.maxItems} imágenes`
      });
    }
  }

  /** Valida y normaliza los textos de un item contra las reglas de su colección. Lanza 400 con el primer error. */
  private validateMeta(
    definition: LandingMediaCollectionDefinition,
    meta: { alt?: string; pie?: string; area?: string; ruta?: string },
    requireAlt: boolean
  ): { alt: string; pie?: string; area?: ReturnType<typeof asArea>; ruta?: string } {
    const invalid = (message: string) => new BadRequestException({ code: 'LANDING_MEDIA_INVALID_FIELDS', message });
    const alt = (meta.alt ?? '').trim();
    if (requireAlt && !alt) throw invalid('El texto alternativo (alt) es obligatorio');
    if (alt.length > LANDING_MEDIA_ALT_MAX) throw invalid(`El texto alternativo admite hasta ${LANDING_MEDIA_ALT_MAX} caracteres`);

    const pie = (meta.pie ?? '').trim();
    if (definition.requiresCaption && !pie) throw invalid('El pie de imagen es obligatorio en esta colección');
    if (pie.length > LANDING_MEDIA_CAPTION_MAX) throw invalid(`El pie de imagen admite hasta ${LANDING_MEDIA_CAPTION_MAX} caracteres`);

    const areaRaw = (meta.area ?? '').trim();
    if (areaRaw && !isLandingMediaArea(areaRaw)) throw invalid('El área no es válida');
    if (definition.requiresArea && !areaRaw) throw invalid('El área es obligatoria en esta colección');

    const ruta = (meta.ruta ?? '').trim();
    if (ruta && !definition.allowsPath) throw invalid('Esta colección no admite ruta simulada');
    if (ruta.length > LANDING_MEDIA_PATH_MAX) throw invalid(`La ruta admite hasta ${LANDING_MEDIA_PATH_MAX} caracteres`);

    return {
      alt,
      ...(pie ? { pie } : {}),
      ...(areaRaw ? { area: asArea(areaRaw) } : {}),
      ...(ruta ? { ruta } : {})
    };
  }

  private async processUpload(file: UploadedImageFile | undefined, box: ImageBox & { id?: string }): Promise<ProcessedUpload> {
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
    try {
      return { optimized: await optimizeToWebp(file.buffer, box), mime, originalBytes: file.buffer.length };
    } catch (err) {
      this.logger.warn(`No se pudo procesar la imagen de ${box.id ?? 'la colección'}: ${(err as Error).message}`);
      throw new UnsupportedMediaTypeException({
        code: 'IMAGE_DECODE_FAILED',
        message: 'La imagen está dañada o es demasiado grande para procesarla'
      });
    }
  }

  private buildItem(
    id: string,
    prefix: string,
    fileName: string,
    upload: ProcessedUpload,
    fields: { alt?: string; pie?: string; area?: LandingMediaItem['area']; ruta?: string },
    actor: LandingMediaActor
  ): LandingMediaItem {
    const updatedBy = this.actorLabel(actor);
    return {
      id,
      src: `${LANDING_MEDIA_PUBLIC_PATH}/${prefix}/${fileName}`,
      width: upload.optimized.width,
      height: upload.optimized.height,
      bytes: upload.optimized.data.byteLength,
      originalBytes: upload.originalBytes,
      originalMime: upload.mime,
      alt: fields.alt ?? '',
      ...(fields.pie ? { pie: fields.pie } : {}),
      ...(fields.area ? { area: fields.area } : {}),
      ...(fields.ruta ? { ruta: fields.ruta } : {}),
      updatedAt: new Date().toISOString(),
      ...(updatedBy ? { updatedBy } : {})
    };
  }

  private actorLabel(actor: LandingMediaActor): string | undefined {
    return actor.email;
  }

  private savings(bytes: number, originalBytes: number) {
    const savingsPercent = originalBytes > 0 ? Math.round((1 - bytes / originalBytes) * 1000) / 10 : 0;
    return { originalBytes, optimizedBytes: bytes, savingsPercent };
  }

  private collectionStatus(definition: LandingMediaCollectionDefinition, manifest: LandingMediaManifestV2): LandingMediaCollectionStatusDto {
    return { ...definition, items: manifest.collections[definition.id] ?? [], revision: manifest.revision };
  }

  private uploadResult(
    definition: LandingMediaCollectionDefinition,
    manifest: LandingMediaManifestV2,
    item: LandingMediaItem
  ): LandingMediaItemUploadResultDto {
    return { item, collection: this.collectionStatus(definition, manifest), ...this.savings(item.bytes, item.originalBytes) };
  }

  /**
   * Escribe el manifiesto: serializa las escrituras, relee el vigente, comprueba `If-Match` (si se pide), aplica el
   * cambio, sube `revision` y lo guarda. Si `change` lanza, no se guarda nada.
   */
  private mutate<T = void>(
    expectedRevision: number | undefined,
    change: (manifest: LandingMediaManifestV2) => T
  ): Promise<{ manifest: LandingMediaManifestV2; value: T }> {
    const run = async () => {
      const manifest = await this.readManifest();
      this.assertRevision(manifest, expectedRevision);
      const value = change(manifest);
      manifest.revision += 1;
      manifest.updatedAt = new Date().toISOString();
      await this.store.put(LANDING_MEDIA_MANIFEST_KEY, Buffer.from(JSON.stringify(manifest), 'utf8'), 'application/json');
      return { manifest, value };
    };
    const result = this.writeChain.then(run, run);
    this.writeChain = result.catch(() => undefined);
    return result;
  }

  /** Imagen vigente de un slot: la entrada fija, o el item `legacy-<slot>` de su colección. */
  private currentForSlot(manifest: LandingMediaManifestV2, slotId: LandingMediaSlotId): LandingMediaEntry | null {
    const target = LANDING_MEDIA_LEGACY_SLOT_TARGETS[slotId];
    if (!target) return null;
    if ('slot' in target) return manifest.slots[target.slot] ?? null;
    const item = manifest.collections[target.collection]?.find((i) => i.id === `legacy-${slotId}`);
    if (!item) return null;
    return {
      slot: slotId,
      src: item.src,
      width: item.width,
      height: item.height,
      bytes: item.bytes,
      originalBytes: item.originalBytes,
      originalMime: item.originalMime,
      updatedAt: item.updatedAt,
      ...(item.updatedBy ? { updatedBy: item.updatedBy } : {})
    };
  }

  /** Aplica un reemplazo (o `null` para restaurar) por slot sobre el manifiesto v2. */
  private applyLegacySlot(manifest: LandingMediaManifestV2, slotId: LandingMediaSlotId, entry: LandingMediaEntry | null) {
    const target = LANDING_MEDIA_LEGACY_SLOT_TARGETS[slotId];
    if (!target) return;
    if ('slot' in target) {
      if (entry) manifest.slots[target.slot] = entry;
      else delete manifest.slots[target.slot];
      return;
    }
    const definition = getLandingMediaCollection(target.collection);
    const items = manifest.collections[target.collection] ?? [];
    const legacyId = `legacy-${slotId}`;
    const index = items.findIndex((i) => i.id === legacyId);
    if (!entry) {
      if (index >= 0) items.splice(index, 1);
    } else {
      const fallback = definition.defaults[target.defaultIndex];
      const item: LandingMediaItem = {
        id: legacyId,
        src: entry.src,
        width: entry.width,
        height: entry.height,
        bytes: entry.bytes,
        originalBytes: entry.originalBytes,
        originalMime: entry.originalMime,
        alt: fallback?.alt ?? definition.label,
        ...(fallback?.pie ? { pie: fallback.pie } : {}),
        ...(fallback?.area ? { area: fallback.area } : {}),
        updatedAt: entry.updatedAt,
        ...(entry.updatedBy ? { updatedBy: entry.updatedBy } : {})
      };
      if (index >= 0) items[index] = item;
      else {
        this.assertCapacity(definition, items.length);
        if (target.defaultIndex === 0) items.unshift(item);
        else items.push(item);
      }
    }
    if (items.length) manifest.collections[target.collection] = items;
    else delete manifest.collections[target.collection];
  }

  private async recordAudit(accion: string, slotId: string, actor: LandingMediaActor, detalles: Record<string, unknown>) {
    await this.writeAudit(accion, { slot: slotId, ...detalles }, actor);
  }

  private async recordCollectionAudit(accion: string, collectionId: string, actor: LandingMediaActor, detalles: Record<string, unknown>) {
    await this.writeAudit(accion, { coleccion: collectionId, ...detalles }, actor);
  }

  private async writeAudit(accion: string, detalles: Record<string, unknown>, actor: LandingMediaActor) {
    if (!this.audit) return;
    await this.audit.recordSecurityBestEffort({
      usuarioId: actor.id ?? null,
      accion,
      entidad: 'LANDING_IMAGEN',
      detalles,
      direccionIp: actor.ip ?? '0.0.0.0',
      agenteUsuario: actor.userAgent ?? null
    });
  }
}

/** Estrecha un texto ya validado con `isLandingMediaArea` al tipo de área. */
function asArea(value: string) {
  return value as Extract<LandingMediaItem['area'], string>;
}
