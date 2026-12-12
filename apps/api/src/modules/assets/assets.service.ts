import { createHash } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
  UnprocessableEntityException
} from '@nestjs/common';
import type { Transaction } from 'kysely';
import {
  AssetAvailability,
  AssetPatrimonialStatus,
  AssetTechnicalCondition,
  UserRole,
  type AssetCategoryDto,
  type ImportRowErrorDto,
  type AssetDetailDto,
  type AssetSummaryDto,
  type PaginatedResult,
  type PublicAssetSummaryDto,
  type SupplyDto
} from '@sgl-unsch/contracts';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { toDateOnly } from '../../common/http/date-only';
import { parsePagination } from '../../common/http/pagination';
import { DatabaseService } from '../../infrastructure/database/database.service';
import type { Database } from '../../infrastructure/database/database.types';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuditWriterService } from '../integrity/application/audit-writer.service';
import { IdempotencyService } from '../integrity/application/idempotency.service';
import {
  normalizeAssetCode,
  toPublicQrProjection,
  validateAssetStateTransition,
  type AssetAxis
} from './domain/asset-state-machine';
import { collisionErrors, validateImportRows } from './domain/import-row-validation';
import { KyselyAssetsRepository } from './infrastructure/kysely-assets.repository';
import type {
  CreateAssetBodyDto,
  KardexMovementBodyDto,
  MefReconciliationBodyDto,
  PrevalidateImportBodyDto,
  TelemetryIngestBodyDto,
  UpdateAssetBodyDto,
  UpdateAssetLocationBodyDto,
  UpsertLabTypeBodyDto
} from './presentation/assets.dtos';

const IMPORT_TTL_MS = 15 * 60 * 1000;

const loteExpirado = (message: string) => new UnprocessableEntityException({ code: 'LOTE_EXPIRADO', message });

@Injectable()
export class AssetsService {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly repo: KyselyAssetsRepository,
    private readonly auditWriter: AuditWriterService,
    private readonly idempotency: IdempotencyService,
    private readonly redis: RedisService
  ) {}

  async listAssets(
    actor: AuthenticatedSessionUser,
    query: {
      q?: string;
      laboratorioId?: string;
      categoria?: string;
      condicionTecnica?: string;
      disponibilidad?: string;
      situacionPatrimonial?: string;
      page?: number;
      pageSize?: number;
    }
  ): Promise<PaginatedResult<AssetSummaryDto>> {
    const { page, pageSize } = parsePagination(query.page, query.pageSize);
    const isAdmin = actor.roles.includes(UserRole.ADMIN);

    const { items, total } = await this.repo.listAssets({
      q: query.q,
      laboratorioId: query.laboratorioId,
      allowedLabIds: isAdmin ? undefined : (actor.scope.laboratorioIds ?? []),
      categoria: query.categoria,
      condicionTecnica: query.condicionTecnica,
      disponibilidad: query.disponibilidad,
      situacionPatrimonial: query.situacionPatrimonial,
      page,
      pageSize
    });

    return {
      items: items.map((r) => ({
        id: r.id,
        codigoInstitucional: r.codigo_institucional,
        codigoPatrimonialSbn: r.codigo_patrimonial_sbn,
        categoria: r.categoria,
        marca: r.marca,
        modelo: r.modelo,
        numeroSerie: r.numero_serie,
        condicionTecnica: r.condicion_tecnica as AssetTechnicalCondition,
        disponibilidad: r.disponibilidad as AssetAvailability,
        situacionPatrimonial: r.situacion_patrimonial as AssetPatrimonialStatus,
        laboratorioId: r.laboratorio_id,
        nombreLaboratorio: r.nombre_lab,
        puestoId: r.puesto_id,
        posicionFisica: r.posicion_fisica,
        tokenPublicoQr: r.token_publico_qr,
        version: r.version,
        fechaAdquisicion: r.fecha_adquisicion ? toDateOnly(r.fecha_adquisicion) : null,
        actualizadoEn: r.actualizado_en instanceof Date ? r.actualizado_en.toISOString() : String(r.actualizado_en)
      })),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize))
    };
  }

  async getAssetById(id: string): Promise<AssetDetailDto> {
    const row = await this.repo.findAssetById(id);
    if (!row) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });
    return this.toDetailDto(row, row.nombre_lab);
  }

  async getPublicAssetByQr(token: string): Promise<PublicAssetSummaryDto> {
    const row =
      typeof this.dbService.withSystemLookup === 'function'
        ? await this.dbService.withSystemLookup(() => this.repo.findPublicByQrToken(token))
        : await this.repo.findPublicByQrToken(token);
    if (!row) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Ficha QR no encontrada' });
    return toPublicQrProjection(row);
  }

  async resolveAssetByQrToken(token: string) {
    const row =
      typeof this.dbService.withSystemLookup === 'function'
        ? await this.dbService.withSystemLookup(() => this.repo.findByQrTokenForIncident(token))
        : await this.repo.findByQrTokenForIncident(token);
    if (!row) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Ficha QR no encontrada' });
    return row;
  }

  async getAssetQrLabel(id: string) {
    const asset = await this.getAssetById(id);
    const urlPublica = `/qr/${asset.tokenPublicoQr}`;
    return {
      id: asset.id,
      codigoInstitucional: asset.codigoInstitucional,
      tokenPublicoQr: asset.tokenPublicoQr,
      urlPublica,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#fff"/><text x="10" y="64" font-size="10">${asset.codigoInstitucional}</text></svg>`
    };
  }

  async createAsset(
    actor: AuthenticatedSessionUser,
    dto: CreateAssetBodyDto,
    idempotencyKey?: string
  ): Promise<AssetDetailDto> {
    const codigo = normalizeAssetCode(dto.codigoInstitucional);
    const catOk = await this.repo.categoryExists(dto.categoria);
    if (!catOk) {
      throw new UnprocessableEntityException({
        code: 'INVALID_ASSET_CATEGORY',
        message: `Categoría de activo inválida o inactiva: ${dto.categoria}`
      });
    }

    const { body } = await this.dbService.transaction(async (trx) =>
      this.idempotency.executeDurable(
        trx,
        { key: idempotencyKey, usuarioId: actor.id, operacion: 'CREATE_ASSET', payload: { ...dto, codigo } },
        async () => {
          try {
            const created = await this.repo.insertAsset(trx, {
              ...dto,
              codigoInstitucional: codigo
            });
            await this.auditWriter.record(trx, {
              usuarioId: actor.id,
              accion: 'CREATE_ASSET',
              entidad: 'ACTIVO',
              entidadId: created.id,
              detalles: { codigoInstitucional: created.codigo_institucional, laboratorioId: created.laboratorio_id }
            });
            await this.auditWriter.recordDomainEvent(trx, {
              entidad: 'ACTIVO',
              entidadId: created.id,
              tipoEvento: 'ALTA_ACTIVO',
              estadoNuevo: created.condicion_tecnica,
              usuarioId: actor.id
            });
            return this.toDetailDto(created) as unknown as Record<string, unknown>;
          } catch (err) {
            if ((err as { code?: string }).code === '23505') {
              throw new ConflictException({
                code: 'DUPLICATE_ASSET_CODE',
                message: `Código institucional o número de serie duplicado (${codigo})`
              });
            }
            throw err;
          }
        }
      )
    );
    return body as unknown as AssetDetailDto;
  }

  async updateAsset(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    dto: UpdateAssetBodyDto
  ): Promise<AssetDetailDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findAssetByIdInTrx(trx, id);
      if (!existing) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });
      const updated = await this.repo.updateAssetOptimistic(trx, id, version, dto);
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'UPDATE_ASSET',
        entidad: 'ACTIVO',
        entidadId: id,
        detalles: { fields: Object.keys(dto) }
      });
      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: id,
        tipoEvento: 'EDICION_FICHA',
        usuarioId: actor.id,
        datos: { fields: Object.keys(dto) }
      });
      return this.toDetailDto(updated);
    });
  }

  async updateLocation(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    dto: UpdateAssetLocationBodyDto
  ): Promise<AssetDetailDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findAssetByIdInTrx(trx, id);
      if (!existing) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });
      if (existing.situacion_patrimonial === 'DE_BAJA') {
        throw new UnprocessableEntityException({
          code: 'ASSET_DECOMMISSIONED',
          message: 'Un activo DE_BAJA no puede reubicarse'
        });
      }
      const updated = await this.repo.updateAssetOptimistic(trx, id, version, {
        laboratorioId: dto.laboratorioId,
        puestoId: dto.puestoId ?? null,
        posicionFisica: dto.posicionFisica ?? null
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'UPDATE_ASSET_LOCATION',
        entidad: 'ACTIVO',
        entidadId: id,
        detalles: { laboratorioId: dto.laboratorioId, puestoId: dto.puestoId }
      });
      return this.toDetailDto(updated);
    });
  }

  async changeState(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    eje: AssetAxis,
    valor: string,
    motivo: string
  ): Promise<AssetDetailDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findAssetByIdInTrx(trx, id);
      if (!existing) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });

      const next = validateAssetStateTransition(
        {
          condicionTecnica: existing.condicion_tecnica as AssetTechnicalCondition,
          disponibilidad: existing.disponibilidad as AssetAvailability,
          situacionPatrimonial: existing.situacion_patrimonial as AssetPatrimonialStatus
        },
        eje,
        valor
      );

      const updated = await this.repo.updateAssetOptimistic(trx, id, version, {
        condicionTecnica: next.condicionTecnica,
        disponibilidad: next.disponibilidad,
        situacionPatrimonial: next.situacionPatrimonial
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'CHANGE_ASSET_STATE',
        entidad: 'ACTIVO',
        entidadId: id,
        detalles: { eje, valor, motivo }
      });
      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: id,
        tipoEvento: 'CAMBIO_ESTADO',
        estadoPrevio: existing[eje],
        estadoNuevo: valor,
        motivo,
        usuarioId: actor.id
      });
      return this.toDetailDto(updated);
    });
  }

  /** Puerto interno (`AssetStatePort`) usado por M3 Support dentro de la misma transacción. */
  async transitionTechnicalConditionInTrx(
    trx: Transaction<Database>,
    params: {
      activoId: string;
      nextCondition: AssetTechnicalCondition;
      hasSuccessfulMaintenance: boolean;
      motivo: string;
      usuarioId?: string | null;
      actorSistema?: string | null;
    }
  ): Promise<void> {
    const existing = await this.repo.findAssetByIdInTrx(trx, params.activoId);
    if (!existing) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });

    const next = validateAssetStateTransition(
      {
        condicionTecnica: existing.condicion_tecnica as AssetTechnicalCondition,
        disponibilidad: existing.disponibilidad as AssetAvailability,
        situacionPatrimonial: existing.situacion_patrimonial as AssetPatrimonialStatus
      },
      'condicion_tecnica',
      params.nextCondition,
      { hasSuccessfulMaintenance: params.hasSuccessfulMaintenance }
    );

    const updated = await this.repo.updateAssetOptimistic(trx, existing.id, existing.version, {
      condicionTecnica: next.condicionTecnica
    });
    if (!updated) throw new ConflictException({ code: 'CONCURRENT_ASSET_UPDATE', message: 'Conflicto concurrente en activo' });

    await this.auditWriter.recordDomainEvent(trx, {
      entidad: 'ACTIVO',
      entidadId: existing.id,
      tipoEvento: 'CAMBIO_ESTADO_SOPORTE',
      estadoPrevio: existing.condicion_tecnica,
      estadoNuevo: next.condicionTecnica,
      motivo: params.motivo,
      usuarioId: params.usuarioId ?? null,
      actorSistema: params.actorSistema ?? null
    });
  }

  async listCategories(): Promise<AssetCategoryDto[]> {
    const key = 'catalog:categorias_activo';
    if (this.redis.isConfigured) {
      const cached = await this.redis.getJson<AssetCategoryDto[]>(key);
      if (cached) return cached;
    }
    const rows = await this.repo.listCategories();
    const mapped: AssetCategoryDto[] = rows.map((r) => ({
      codigo: r.codigo,
      nombre: r.nombre,
      requiereSerie: r.requiere_serie,
      periodicidadDias: r.periodicidad_dias,
      estaActiva: r.esta_activa
    }));
    if (this.redis.isConfigured) {
      await this.redis.setJson(key, mapped, 60).catch(() => undefined);
    }
    return mapped;
  }

  async listLabTypes() {
    return this.repo.listLabTypesAndSchemas();
  }

  async upsertLabType(actor: AuthenticatedSessionUser, dto: UpsertLabTypeBodyDto) {
    return this.dbService.transaction(async (trx) => {
      const created = await this.repo.upsertLabTypeSchema(trx, {
        codigo: dto.codigo,
        nombre: dto.nombre,
        esquema: dto.esquema,
        creadoPorId: actor.id
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'UPSERT_LAB_TYPE_SCHEMA',
        entidad: 'TIPO_LABORATORIO',
        detalles: { codigo: dto.codigo, versionEsquema: created.version_esquema }
      });
      return created;
    });
  }

  getImportTemplateCsv(): { filename: string; content: string } {
    return {
      filename: 'plantilla_activos_sgl_unsch.csv',
      content: 'codigoInstitucional,categoria,marca,modelo,numeroSerie,posicionFisica\nUNSCH-LAB-001,COMPUTADORA,Lenovo,ThinkCentre M70q,SN123456,Mesa 1\n'
    };
  }

  /**
   * RF-041 paso 2–3: valida cada fila sin escribir en `activos`. Si alguna fila falla responde 422 con
   * el detalle por fila y no guarda el lote (EX-01, RN-ACT-57). Solo un lote sin errores obtiene hash.
   */
  async prevalidateImport(actor: AuthenticatedSessionUser, dto: PrevalidateImportBodyDto) {
    const filas = dto.filas.map((f) => ({ ...f, codigoInstitucional: normalizeAssetCode(f.codigoInstitucional ?? '') }));
    const hashLote = createHash('sha256')
      .update(JSON.stringify({ lab: dto.laboratorioId, filas: dto.filas, ts: Date.now() }))
      .digest('hex');
    const expiraEn = new Date(Date.now() + IMPORT_TTL_MS);

    return this.dbService.transaction(async (trx) => {
      const categorias = await this.repo.activeCategoryCodes(
        trx,
        [...new Set(filas.map((f) => (f.categoria ?? '').trim().toUpperCase()).filter(Boolean))]
      );
      const errores = validateImportRows(filas, categorias);
      const colisiones = await this.repo.findImportCollisions(trx, filas);
      errores.push(...collisionErrors(filas, colisiones));
      this.assertNoImportErrors(errores, filas.length);

      const batch = await this.repo.insertImportBatch(trx, {
        hashLote,
        laboratorioId: dto.laboratorioId,
        usuarioId: actor.id,
        nombreArchivo: dto.nombreArchivo,
        totalFilas: filas.length,
        filasValidadas: filas,
        expiraEn
      });
      return {
        hashLote: batch.hash_lote,
        totalFilas: batch.total_filas,
        expiraEn: batch.expira_en instanceof Date ? batch.expira_en.toISOString() : String(batch.expira_en)
      };
    });
  }

  /** 422 con el informe por fila, ordenado por fila y columna (RF-041, SAL-03). */
  private assertNoImportErrors(errores: ImportRowErrorDto[], totalFilas: number): void {
    if (errores.length === 0) return;
    errores.sort((a, b) => a.fila - b.fila || a.columna.localeCompare(b.columna));
    throw new UnprocessableEntityException({
      code: 'IMPORT_ROW_ERRORS',
      message: `El lote tiene ${errores.length} error(es) en sus filas y no se importó ningún activo.`,
      totalFilas,
      errores
    });
  }

  async confirmImport(actor: AuthenticatedSessionUser, hashLote: string, idempotencyKey?: string) {
    const { body } = await this.dbService.transaction(async (trx) =>
      this.idempotency.executeDurable(
        trx,
        { key: idempotencyKey, usuarioId: actor.id, operacion: 'CONFIRM_BULK_IMPORT', payload: { hashLote } },
        async () => {
          const batch = await this.repo.findImportBatchByHash(trx, hashLote);
          // RF-041 EX-02: un hash inexistente o vencido se trata igual (422 LOTE_EXPIRADO) y exige prevalidar de nuevo.
          if (!batch) throw loteExpirado('El lote no existe o ya venció; vuelve a prevalidar el archivo');
          if (batch.estado === 'CONFIRMADO' && batch.resultado) {
            return batch.resultado;
          }
          if (new Date(batch.expira_en).getTime() < Date.now()) {
            throw loteExpirado('El lote de prevalidación expiró (> 15 min, RN-ACT-58); vuelve a prevalidar el archivo');
          }
          const rows = batch.filas_validadas as unknown as CreateAssetBodyDto[];
          // RN-ACT-62: otro usuario pudo registrar un código, SBN o serie después de la prevalidación.
          const colisiones = await this.repo.findImportCollisions(trx, rows);
          this.assertNoImportErrors(collisionErrors(rows, colisiones), rows.length);
          const createdIds: string[] = [];
          for (const f of rows) {
            const created = await this.repo.insertAsset(trx, {
              ...f,
              laboratorioId: batch.laboratorio_id,
              loteImportacionId: batch.id
            });
            createdIds.push(created.id);
          }
          const resultado = { activosCreados: createdIds.length, ids: createdIds };
          await this.repo.markImportBatchConfirmed(trx, batch.id, resultado);
          await this.auditWriter.record(trx, {
            usuarioId: actor.id,
            accion: 'CONFIRM_BULK_IMPORT',
            entidad: 'LOTE_IMPORTACION',
            entidadId: batch.id,
            detalles: resultado
          });
          return resultado;
        }
      )
    );
    return body;
  }

  async ingestTelemetry(laboratorioId: string, dto: TelemetryIngestBodyDto) {
    return this.dbService.transaction(async (trx) => {
      const reading = await this.repo.insertTelemetry(trx, {
        activoId: dto.activoId ?? null,
        laboratorioId,
        biosSerial: dto.biosSerial,
        hardwareSpecs: dto.hardwareSpecs,
        redSpecs: dto.redSpecs,
        sistemaOperativo: dto.sistemaOperativo
      });
      return { id: reading.id, recibidoEn: reading.recibido_en };
    });
  }

  async listStationsByLab(labId: string) {
    return this.repo.listStationsByLab(labId);
  }

  async listTelemetryByStation(assetId: string) {
    return this.repo.listTelemetryByAsset(assetId);
  }

  async listMefReconciliations(labId?: string) {
    return this.repo.listMefReconciliations(labId);
  }

  async runMefReconciliation(actor: AuthenticatedSessionUser, dto: MefReconciliationBodyDto, idempotencyKey?: string) {
    const { body } = await this.dbService.transaction(async (trx) =>
      this.idempotency.executeDurable(
        trx,
        { key: idempotencyKey, usuarioId: actor.id, operacion: 'MEF_RECONCILIATION', payload: dto },
        async () => {
          const estado = dto.suscribir ? 'SUSCRITA' : 'BORRADOR';
          const resultado = { totalCodigosSbn: dto.codigosSbn.length, ejercicioFiscal: dto.ejercicioFiscal };
          const hashActa = dto.suscribir
            ? createHash('sha256').update(JSON.stringify(resultado)).digest('hex')
            : null;
          const created = await this.repo.createMefReconciliation(trx, {
            ejercicioFiscal: dto.ejercicioFiscal,
            laboratorioId: dto.laboratorioId ?? null,
            estado,
            resultado,
            hashActa,
            creadoPorId: actor.id
          });
          await this.auditWriter.record(trx, {
            usuarioId: actor.id,
            accion: 'MEF_RECONCILIATION',
            entidad: 'CONCILIACION_MEF',
            entidadId: created.id,
            detalles: { estado, ejercicioFiscal: dto.ejercicioFiscal }
          });
          return created as unknown as Record<string, unknown>;
        }
      )
    );
    return body;
  }

  async listSupplies(labId?: string): Promise<SupplyDto[]> {
    const rows = await this.repo.listSupplies(labId);
    return rows.map((r) => ({
      id: r.id,
      laboratorioId: r.laboratorio_id,
      codigo: r.codigo,
      nombre: r.nombre,
      unidadMedida: r.unidad_medida,
      stockMinimo: Number(r.stock_minimo),
      saldoTotal: Number(r.saldo_total),
      version: r.version
    }));
  }

  async listKardex(labId?: string) {
    return this.repo.listKardexMovements(labId);
  }

  async recordKardexMovement(actor: AuthenticatedSessionUser, dto: KardexMovementBodyDto) {
    return this.dbService.transaction(async (trx) => this.recordKardexInTrx(trx, actor.id, dto));
  }

  /** Puerto interno (`KardexStockPort`) usado por M6 Academic en despacho de insumos (RF-079). */
  async recordKardexInTrx(trx: Transaction<Database>, usuarioId: string, dto: KardexMovementBodyDto) {
    if (dto.tipoMovimiento === 'INGRESO' || dto.tipoMovimiento === 'DEVOLUCION') {
      const lot = await this.repo.findOrCreateLot(
        trx,
        dto.insumoId,
        dto.loteCodigo ?? 'LOTE-GENERAL',
        dto.fechaVencimiento ?? null
      );
      const nextSaldo = Number(lot.saldo) + dto.cantidad;
      const updated = await this.repo.updateLotBalance(trx, lot.id, nextSaldo, lot.version);
      if (!updated) throw new ConflictException({ code: 'CONCURRENT_LOT_UPDATE', message: 'Conflicto en lote' });
      const mov = await this.repo.insertKardexMovement(trx, {
        loteId: lot.id,
        tipoMovimiento: dto.tipoMovimiento,
        cantidad: dto.cantidad,
        saldoResultante: nextSaldo,
        referenciaSesionId: dto.referenciaSesionId ?? null,
        motivo: dto.motivo ?? null,
        usuarioId
      });
      await this.auditWriter.record(trx, {
        usuarioId,
        accion: 'KARDEX_MOVEMENT',
        entidad: 'KARDEX',
        entidadId: mov.id,
        detalles: { tipo: dto.tipoMovimiento, cantidad: dto.cantidad }
      });
      return mov;
    }

    const lots = await this.repo.findLotsForPepsUpdate(trx, dto.insumoId);
    const totalAvailable = lots.reduce((acc, l) => acc + Number(l.saldo), 0);
    if (totalAvailable < dto.cantidad) {
      throw new UnprocessableEntityException({
        code: 'INSUFFICIENT_LOT_BALANCE',
        message: `Saldo insuficiente en lotes PEPS (disponible: ${totalAvailable}, solicitado: ${dto.cantidad})`
      });
    }

    let remaining = dto.cantidad;
    const movements = [];
    for (const lot of lots) {
      if (remaining <= 0) break;
      const lotSaldo = Number(lot.saldo);
      const take = Math.min(lotSaldo, remaining);
      const nextSaldo = lotSaldo - take;
      const updated = await this.repo.updateLotBalance(trx, lot.id, nextSaldo, lot.version);
      if (!updated) throw new ConflictException({ code: 'CONCURRENT_LOT_UPDATE', message: 'Conflicto en lote PEPS' });
      const mov = await this.repo.insertKardexMovement(trx, {
        loteId: lot.id,
        tipoMovimiento: dto.tipoMovimiento,
        cantidad: take,
        saldoResultante: nextSaldo,
        referenciaSesionId: dto.referenciaSesionId ?? null,
        motivo: dto.motivo ?? 'Despacho PEPS',
        usuarioId
      });
      movements.push(mov);
      remaining -= take;
    }

    await this.auditWriter.record(trx, {
      usuarioId,
      accion: 'KARDEX_MOVEMENT_PEPS',
      entidad: 'KARDEX',
      entidadId: dto.insumoId,
      detalles: { tipo: dto.tipoMovimiento, cantidad: dto.cantidad, lotesAfectados: movements.length }
    });
    return movements[0];
  }

  private toDetailDto(
    row: {
      id: string;
      codigo_institucional: string;
      codigo_patrimonial_sbn: string | null;
      categoria: string;
      marca: string;
      modelo: string;
      numero_serie: string | null;
      condicion_tecnica: string;
      disponibilidad: string;
      situacion_patrimonial: string;
      laboratorio_id: string;
      puesto_id: string | null;
      responsable_custodio_id: string | null;
      posicion_fisica: string | null;
      token_publico_qr: string;
      esquema_atributos_id: string | null;
      especificaciones_tecnicas: Record<string, unknown>;
      fecha_adquisicion: string | Date | null;
      version: number;
      actualizado_en: Date | string;
    },
    nombreLaboratorio?: string
  ): AssetDetailDto {
    return {
      id: row.id,
      codigoInstitucional: row.codigo_institucional,
      codigoPatrimonialSbn: row.codigo_patrimonial_sbn,
      categoria: row.categoria,
      marca: row.marca,
      modelo: row.modelo,
      numeroSerie: row.numero_serie,
      condicionTecnica: row.condicion_tecnica as AssetTechnicalCondition,
      disponibilidad: row.disponibilidad as AssetAvailability,
      situacionPatrimonial: row.situacion_patrimonial as AssetPatrimonialStatus,
      laboratorioId: row.laboratorio_id,
      nombreLaboratorio,
      puestoId: row.puesto_id,
      posicionFisica: row.posicion_fisica,
      tokenPublicoQr: row.token_publico_qr,
      responsableCustodioId: row.responsable_custodio_id,
      esquemaAtributosId: row.esquema_atributos_id,
      especificacionesTecnicas: row.especificaciones_tecnicas,
      version: row.version,
      fechaAdquisicion: row.fecha_adquisicion ? toDateOnly(row.fecha_adquisicion) : null,
      actualizadoEn: row.actualizado_en instanceof Date ? row.actualizado_en.toISOString() : String(row.actualizado_en)
    };
  }
}
