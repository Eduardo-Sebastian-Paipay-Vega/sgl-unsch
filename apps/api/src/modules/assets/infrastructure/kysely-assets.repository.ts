import { Injectable } from '@nestjs/common';
import { sql, type Transaction } from 'kysely';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import type { Database } from '../../../infrastructure/database/database.types';
import {
  brandSerialKey,
  normalizeSerial,
  type ImportCollisions,
  type ImportRowInput
} from '../domain/import-row-validation';

export interface ListAssetsFilter {
  q?: string;
  laboratorioId?: string;
  allowedLabIds?: string[];
  categoria?: string;
  condicionTecnica?: string;
  disponibilidad?: string;
  situacionPatrimonial?: string;
  page: number;
  pageSize: number;
}

@Injectable()
export class KyselyAssetsRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async listAssets(filter: ListAssetsFilter) {
    let base = this.dbService.db
      .selectFrom('activos as a')
      .innerJoin('laboratorios as l', 'l.id', 'a.laboratorio_id');

    if (filter.allowedLabIds) {
      if (filter.allowedLabIds.length === 0) return { items: [], total: 0 };
      base = base.where('a.laboratorio_id', 'in', filter.allowedLabIds);
    }
    if (filter.laboratorioId) base = base.where('a.laboratorio_id', '=', filter.laboratorioId);
    if (filter.categoria) base = base.where('a.categoria', '=', filter.categoria.toUpperCase());
    if (filter.condicionTecnica) base = base.where('a.condicion_tecnica', '=', filter.condicionTecnica as 'OPERATIVO');
    if (filter.disponibilidad) base = base.where('a.disponibilidad', '=', filter.disponibilidad as 'DISPONIBLE');
    if (filter.situacionPatrimonial) {
      base = base.where('a.situacion_patrimonial', '=', filter.situacionPatrimonial as 'ACTIVO');
    }
    if (filter.q) {
      const term = `%${filter.q.trim().toLowerCase()}%`;
      base = base.where((eb) =>
        eb.or([
          eb(sql`lower(a.codigo_institucional)`, 'like', term),
          eb(sql`lower(a.marca)`, 'like', term),
          eb(sql`lower(a.modelo)`, 'like', term),
          eb(sql`lower(coalesce(a.numero_serie, ''))`, 'like', term)
        ])
      );
    }

    const offset = (filter.page - 1) * filter.pageSize;
    const [items, countRow] = await Promise.all([
      base
        .select([
          'a.id',
          'a.codigo_institucional',
          'a.codigo_patrimonial_sbn',
          'a.categoria',
          'a.marca',
          'a.modelo',
          'a.numero_serie',
          'a.condicion_tecnica',
          'a.disponibilidad',
          'a.situacion_patrimonial',
          'a.laboratorio_id',
          'l.nombre_lab',
          'a.puesto_id',
          'a.posicion_fisica',
          'a.token_publico_qr',
          'a.version',
          'a.fecha_adquisicion',
          'a.actualizado_en'
        ])
        .orderBy('a.actualizado_en', 'desc')
        .limit(filter.pageSize)
        .offset(offset)
        .execute(),
      base.select((eb) => eb.fn.countAll<string>().as('total')).executeTakeFirst()
    ]);
    return { items, total: Number(countRow?.total ?? 0) };
  }

  async findAssetById(id: string) {
    return this.dbService.db
      .selectFrom('activos as a')
      .innerJoin('laboratorios as l', 'l.id', 'a.laboratorio_id')
      .selectAll('a')
      .select(['l.nombre_lab'])
      .where('a.id', '=', id)
      .executeTakeFirst();
  }

  async findAssetByIdInTrx(trx: Transaction<Database>, id: string) {
    return trx.selectFrom('activos').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async findPublicByQrToken(token: string) {
    return this.dbService.db
      .selectFrom('activos as a')
      .innerJoin('laboratorios as l', 'l.id', 'a.laboratorio_id')
      .select([
        'a.codigo_institucional',
        'a.categoria',
        'a.marca',
        'a.modelo',
        'a.condicion_tecnica',
        'a.disponibilidad',
        'l.nombre_lab',
        'l.pabellon'
      ])
      .where('a.token_publico_qr', '=', token)
      .executeTakeFirst();
  }

  async findByQrTokenForIncident(token: string) {
    return this.dbService.db
      .selectFrom('activos')
      .select(['id', 'tenant_id', 'laboratorio_id', 'situacion_patrimonial', 'condicion_tecnica'])
      .where('token_publico_qr', '=', token)
      .executeTakeFirst();
  }

  async categoryExists(codigo: string): Promise<boolean> {
    const row = await this.dbService.db
      .selectFrom('categorias_activo')
      .select('codigo')
      .where('codigo', '=', codigo.toUpperCase())
      .where('esta_activa', '=', true)
      .executeTakeFirst();
    return Boolean(row);
  }

  /** Códigos de categoría activos entre los que pide el lote (una sola consulta por lote, RF-041). */
  async activeCategoryCodes(trx: Transaction<Database>, codigos: string[]): Promise<Set<string>> {
    if (codigos.length === 0) return new Set();
    const rows = await trx
      .selectFrom('categorias_activo')
      .select('codigo')
      .where('codigo', 'in', codigos)
      .where('esta_activa', '=', true)
      .execute();
    return new Set(rows.map((r) => r.codigo));
  }

  /**
   * Busca los códigos, SBN y series (por marca) del lote que ya existen en `activos`.
   * Se usa al prevalidar y de nuevo al confirmar dentro de la transacción (RN-ACT-62).
   */
  async findImportCollisions(trx: Transaction<Database>, rows: readonly ImportRowInput[]): Promise<ImportCollisions> {
    const codigos = [...new Set(rows.map((r) => (r.codigoInstitucional ?? '').trim().toUpperCase()).filter(Boolean))];
    const sbns = [...new Set(rows.map((r) => (r.codigoPatrimonialSbn ?? '').trim()).filter(Boolean))];
    const pares = new Map<string, { marca: string; serie: string }>();
    for (const r of rows) {
      const serie = normalizeSerial(r.numeroSerie);
      const marca = (r.marca ?? '').trim().toUpperCase();
      if (serie && marca) pares.set(brandSerialKey(marca, serie), { marca, serie });
    }

    const codigosExistentes = new Set<string>();
    const sbnsExistentes = new Set<string>();
    const seriesExistentes = new Set<string>();

    if (codigos.length > 0) {
      const found = await trx.selectFrom('activos').select('codigo_institucional').where('codigo_institucional', 'in', codigos).execute();
      found.forEach((r) => codigosExistentes.add(r.codigo_institucional));
    }
    if (sbns.length > 0) {
      const found = await trx.selectFrom('activos').select('codigo_patrimonial_sbn').where('codigo_patrimonial_sbn', 'in', sbns).execute();
      found.forEach((r) => r.codigo_patrimonial_sbn && sbnsExistentes.add(r.codigo_patrimonial_sbn.trim()));
    }
    if (pares.size > 0) {
      const series = [...new Set([...pares.values()].map((p) => p.serie))];
      const found = await trx
        .selectFrom('activos')
        .select([sql<string>`upper(btrim(marca))`.as('marca'), 'serie_normalizada'])
        .where('serie_normalizada', 'in', series)
        .execute();
      for (const r of found) {
        if (r.serie_normalizada) seriesExistentes.add(brandSerialKey(r.marca, r.serie_normalizada));
      }
    }
    return { codigos: codigosExistentes, sbns: sbnsExistentes, series: seriesExistentes };
  }

  async insertAsset(
    trx: Transaction<Database>,
    data: {
      codigoInstitucional: string;
      codigoPatrimonialSbn?: string | null;
      categoria: string;
      marca: string;
      modelo: string;
      numeroSerie?: string | null;
      laboratorioId: string;
      puestoId?: string | null;
      posicionFisica?: string | null;
      responsableCustodioId?: string | null;
      esquemaAtributosId?: string | null;
      especificacionesTecnicas?: Record<string, unknown>;
      loteImportacionId?: string | null;
      fechaAdquisicion?: string | null;
    }
  ) {
    return trx
      .insertInto('activos')
      .values({
        codigo_institucional: data.codigoInstitucional,
        codigo_patrimonial_sbn: data.codigoPatrimonialSbn ?? null,
        categoria: data.categoria.toUpperCase(),
        marca: data.marca.trim(),
        modelo: data.modelo.trim(),
        numero_serie: data.numeroSerie ?? null,
        laboratorio_id: data.laboratorioId,
        puesto_id: data.puestoId ?? null,
        posicion_fisica: data.posicionFisica ?? null,
        responsable_custodio_id: data.responsableCustodioId ?? null,
        esquema_atributos_id: data.esquemaAtributosId ?? null,
        especificaciones_tecnicas: data.especificacionesTecnicas ?? {},
        lote_importacion_id: data.loteImportacionId ?? null,
        fecha_adquisicion: data.fechaAdquisicion ?? null
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async updateAssetOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    patch: {
      marca?: string;
      modelo?: string;
      numeroSerie?: string | null;
      especificacionesTecnicas?: Record<string, unknown>;
      laboratorioId?: string;
      puestoId?: string | null;
      posicionFisica?: string | null;
      condicionTecnica?: 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO';
      disponibilidad?: 'DISPONIBLE' | 'PRESTADO' | 'EN_TRASLADO';
      situacionPatrimonial?: 'ACTIVO' | 'BAJA_EN_TRAMITE' | 'DE_BAJA';
    }
  ) {
    return trx
      .updateTable('activos')
      .set({
        ...(patch.marca !== undefined ? { marca: patch.marca } : {}),
        ...(patch.modelo !== undefined ? { modelo: patch.modelo } : {}),
        ...(patch.numeroSerie !== undefined ? { numero_serie: patch.numeroSerie } : {}),
        ...(patch.especificacionesTecnicas !== undefined
          ? { especificaciones_tecnicas: patch.especificacionesTecnicas }
          : {}),
        ...(patch.laboratorioId !== undefined ? { laboratorio_id: patch.laboratorioId } : {}),
        ...(patch.puestoId !== undefined ? { puesto_id: patch.puestoId } : {}),
        ...(patch.posicionFisica !== undefined ? { posicion_fisica: patch.posicionFisica } : {}),
        ...(patch.condicionTecnica !== undefined ? { condicion_tecnica: patch.condicionTecnica } : {}),
        ...(patch.disponibilidad !== undefined ? { disponibilidad: patch.disponibilidad } : {}),
        ...(patch.situacionPatrimonial !== undefined ? { situacion_patrimonial: patch.situacionPatrimonial } : {}),
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  async listCategories() {
    return this.dbService.db
      .selectFrom('categorias_activo')
      .selectAll()
      .where('esta_activa', '=', true)
      .orderBy('codigo', 'asc')
      .execute();
  }

  async listLabTypesAndSchemas() {
    const [types, schemas] = await Promise.all([
      this.dbService.db.selectFrom('tipos_laboratorio').selectAll().orderBy('codigo', 'asc').execute(),
      this.dbService.db.selectFrom('esquemas_atributos').selectAll().orderBy('version_esquema', 'desc').execute()
    ]);
    return { types, schemas };
  }

  async upsertLabTypeSchema(
    trx: Transaction<Database>,
    data: {
      codigo: 'COMPUTO' | 'BIOMEDICO' | 'QUIMICA' | 'FISICA' | 'CIVIL';
      nombre: string;
      esquema: Record<string, unknown>;
      creadoPorId: string;
    }
  ) {
    await trx
      .insertInto('tipos_laboratorio')
      .values({ codigo: data.codigo, nombre: data.nombre })
      .onConflict((oc) => oc.column('codigo').doUpdateSet({ nombre: data.nombre }))
      .execute();

    const latest = await trx
      .selectFrom('esquemas_atributos')
      .select('version_esquema')
      .where('tipo_laboratorio', '=', data.codigo)
      .orderBy('version_esquema', 'desc')
      .executeTakeFirst();

    return trx
      .insertInto('esquemas_atributos')
      .values({
        tipo_laboratorio: data.codigo,
        version_esquema: (latest?.version_esquema ?? 0) + 1,
        esquema: data.esquema,
        creado_por_id: data.creadoPorId
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async insertImportBatch(
    trx: Transaction<Database>,
    data: {
      hashLote: string;
      laboratorioId: string;
      usuarioId: string;
      nombreArchivo: string;
      totalFilas: number;
      filasValidadas: Record<string, unknown>[];
      expiraEn: Date;
    }
  ) {
    return trx
      .insertInto('lotes_importacion')
      .values({
        hash_lote: data.hashLote,
        laboratorio_id: data.laboratorioId,
        usuario_id: data.usuarioId,
        nombre_archivo: data.nombreArchivo,
        total_filas: data.totalFilas,
        // `pg` envía un arreglo de JS como arreglo de Postgres, no como JSON: se serializa a mano.
        filas_validadas: JSON.stringify(data.filasValidadas) as unknown as Record<string, unknown>[],
        expira_en: data.expiraEn
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async findImportBatchByHash(trx: Transaction<Database>, hashLote: string) {
    return trx.selectFrom('lotes_importacion').selectAll().where('hash_lote', '=', hashLote).executeTakeFirst();
  }

  async markImportBatchConfirmed(trx: Transaction<Database>, id: string, resultado: Record<string, unknown>) {
    return trx
      .updateTable('lotes_importacion')
      .set({ estado: 'CONFIRMADO', confirmado_en: new Date(), resultado })
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async insertTelemetry(
    trx: Transaction<Database>,
    data: {
      activoId?: string | null;
      laboratorioId: string;
      biosSerial: string;
      hardwareSpecs: Record<string, unknown>;
      redSpecs: Record<string, unknown>;
      sistemaOperativo: string;
    }
  ) {
    return trx
      .insertInto('telemetria_lecturas')
      .values({
        activo_id: data.activoId ?? null,
        laboratorio_id: data.laboratorioId,
        bios_serial: data.biosSerial,
        hardware_specs: data.hardwareSpecs,
        red_specs: data.redSpecs,
        sistema_operativo: data.sistemaOperativo
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async listStationsByLab(labId: string) {
    return this.dbService.db
      .selectFrom('puestos_trabajo as p')
      .leftJoin('activos as a', 'a.puesto_id', 'p.id')
      .select([
        'p.id',
        'p.codigo_puesto',
        'p.etiqueta',
        'p.condicion',
        'a.id as activo_id',
        'a.codigo_institucional',
        'a.condicion_tecnica'
      ])
      .where('p.laboratorio_id', '=', labId)
      .orderBy('p.codigo_puesto', 'asc')
      .execute();
  }

  async listTelemetryByAsset(assetId: string) {
    return this.dbService.db
      .selectFrom('telemetria_lecturas')
      .selectAll()
      .where('activo_id', '=', assetId)
      .orderBy('recibido_en', 'desc')
      .limit(20)
      .execute();
  }

  async listMefReconciliations(labId?: string) {
    let q = this.dbService.db.selectFrom('conciliaciones_patrimoniales').selectAll();
    if (labId) q = q.where('laboratorio_id', '=', labId);
    return q.orderBy('creado_en', 'desc').execute();
  }

  async createMefReconciliation(
    trx: Transaction<Database>,
    data: {
      ejercicioFiscal: number;
      laboratorioId?: string | null;
      estado: 'BORRADOR' | 'SUSCRITA';
      resultado: Record<string, unknown>;
      hashActa?: string | null;
      creadoPorId: string;
    }
  ) {
    return trx
      .insertInto('conciliaciones_patrimoniales')
      .values({
        ejercicio_fiscal: data.ejercicioFiscal,
        laboratorio_id: data.laboratorioId ?? null,
        estado: data.estado,
        resultado: data.resultado,
        hash_acta: data.hashActa ?? null,
        creado_por_id: data.creadoPorId,
        suscrita_en: data.estado === 'SUSCRITA' ? new Date() : null
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async listSupplies(labId?: string) {
    let q = this.dbService.db
      .selectFrom('insumos as i')
      .leftJoin('insumo_lotes as l', 'l.insumo_id', 'i.id')
      .select([
        'i.id',
        'i.laboratorio_id',
        'i.codigo',
        'i.nombre',
        'i.unidad_medida',
        'i.stock_minimo',
        'i.version',
        sql<string>`coalesce(sum(l.saldo), 0)`.as('saldo_total')
      ])
      .groupBy('i.id');
    if (labId) q = q.where('i.laboratorio_id', '=', labId);
    return q.orderBy('i.codigo', 'asc').execute();
  }

  async listKardexMovements(labId?: string) {
    let q = this.dbService.db
      .selectFrom('kardex_movimientos as km')
      .innerJoin('insumo_lotes as l', 'l.id', 'km.lote_id')
      .innerJoin('insumos as i', 'i.id', 'l.insumo_id')
      .select([
        'km.id',
        'km.lote_id',
        'i.codigo as insumo_codigo',
        'i.nombre as insumo_nombre',
        'i.laboratorio_id',
        'km.tipo_movimiento',
        'km.cantidad',
        'km.saldo_resultante',
        'km.referencia_sesion_id',
        'km.motivo',
        'km.usuario_id',
        'km.registrado_en'
      ]);
    if (labId) q = q.where('i.laboratorio_id', '=', labId);
    return q.orderBy('km.registrado_en', 'desc').limit(100).execute();
  }

  async findLotsForPepsUpdate(trx: Transaction<Database>, insumoId: string) {
    return trx
      .selectFrom('insumo_lotes')
      .selectAll()
      .where('insumo_id', '=', insumoId)
      .where('saldo', '>', 0)
      .orderBy('fecha_vencimiento', 'asc')
      .forUpdate()
      .execute();
  }

  async findOrCreateLot(
    trx: Transaction<Database>,
    insumoId: string,
    loteCodigo: string,
    fechaVencimiento?: string | null
  ) {
    const existing = await trx
      .selectFrom('insumo_lotes')
      .selectAll()
      .where('insumo_id', '=', insumoId)
      .where('lote_codigo', '=', loteCodigo)
      .forUpdate()
      .executeTakeFirst();
    if (existing) return existing;

    return trx
      .insertInto('insumo_lotes')
      .values({
        insumo_id: insumoId,
        lote_codigo: loteCodigo,
        fecha_vencimiento: fechaVencimiento ?? null,
        saldo: 0
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async updateLotBalance(trx: Transaction<Database>, lotId: string, newSaldo: number, version: number) {
    return trx
      .updateTable('insumo_lotes')
      .set({ saldo: newSaldo, version: version + 1 })
      .where('id', '=', lotId)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  async insertKardexMovement(
    trx: Transaction<Database>,
    data: {
      loteId: string;
      tipoMovimiento: 'INGRESO' | 'SALIDA' | 'DEVOLUCION' | 'AJUSTE' | 'MERMA';
      cantidad: number;
      saldoResultante: number;
      referenciaSesionId?: string | null;
      motivo?: string | null;
      usuarioId: string;
    }
  ) {
    return trx
      .insertInto('kardex_movimientos')
      .values({
        lote_id: data.loteId,
        tipo_movimiento: data.tipoMovimiento,
        cantidad: data.cantidad,
        saldo_resultante: data.saldoResultante,
        referencia_sesion_id: data.referenciaSesionId ?? null,
        motivo: data.motivo ?? null,
        usuario_id: data.usuarioId
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }
}
