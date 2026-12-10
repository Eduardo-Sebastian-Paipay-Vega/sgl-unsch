/**
 * Persistencia real de los Workflows sobre PostgreSQL vía Hyperdrive (RF-041, RF-087, IMP-12/13).
 * - `createHyperdriveChunkImporter`: inserta un bloque del CSV en `activos` dentro de una transacción RLS
 *   e idempotente por bloque (`idempotencia_operaciones`), de modo que el reintento de un paso durable
 *   no duplica filas.
 * - `createHyperdriveDossierCollector`: calcula los indicadores del dossier a partir de datos reales.
 */
import { createHash } from 'node:crypto';
import { withHyperdriveTenantTx, type SqlClientLike, type SqlPoolLike } from '../../shared/hyperdrive-db';
import type { ChunkImportMeta } from './bulk-asset-import.workflow';
import type { DossierCollector } from './accreditation-dossier.workflow';

const ASSET_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,49}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IMPORT_OPERATION = 'WORKFLOW_BULK_IMPORT_CHUNK';
const IDEMPOTENCY_TTL_HOURS = 24;

/** Columnas aceptadas, alineadas con la plantilla `plantilla_activos_sgl_unsch.csv` del API. */
const COLUMN_ALIASES: Record<string, keyof ParsedAssetRow> = {
  codigoinstitucional: 'codigoInstitucional',
  codigo: 'codigoInstitucional',
  codigopatrimonialsbn: 'codigoPatrimonialSbn',
  categoria: 'categoria',
  marca: 'marca',
  modelo: 'modelo',
  numeroserie: 'numeroSerie',
  posicionfisica: 'posicionFisica',
  fechaadquisicion: 'fechaAdquisicion'
};

export interface ParsedAssetRow {
  codigoInstitucional: string;
  codigoPatrimonialSbn: string | null;
  categoria: string;
  marca: string;
  modelo: string;
  numeroSerie: string | null;
  posicionFisica: string | null;
  fechaAdquisicion: string | null;
}

export class ChunkValidationError extends Error {
  readonly code = 'BULK_IMPORT_INVALID_ROWS';
  constructor(readonly errores: { fila: number; motivo: string }[]) {
    super(
      `BULK_IMPORT_INVALID_ROWS: ${errores
        .slice(0, 5)
        .map((e) => `fila ${e.fila}: ${e.motivo}`)
        .join('; ')}${errores.length > 5 ? ` (+${errores.length - 5})` : ''}`
    );
  }
}

/** Separa una línea CSV respetando comillas dobles (RFC 4180, sin saltos de línea embebidos). */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function normalizeHeader(cell: string): string {
  return cell
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase();
}

/** Convierte el bloque en filas tipadas; lanza `ChunkValidationError` si alguna fila es inválida. */
export function parseAssetChunk(header: string[], chunk: string[], firstRowNumber: number): ParsedAssetRow[] {
  const mapping = header.map((h) => COLUMN_ALIASES[normalizeHeader(h)]);
  for (const required of ['codigoInstitucional', 'categoria', 'marca', 'modelo'] as const) {
    if (!mapping.includes(required)) {
      throw new ChunkValidationError([{ fila: 1, motivo: `falta la columna obligatoria ${required}` }]);
    }
  }

  const errores: { fila: number; motivo: string }[] = [];
  const rows: ParsedAssetRow[] = [];
  const seen = new Set<string>();

  chunk.forEach((line, idx) => {
    const fila = firstRowNumber + idx;
    const cells = splitCsvLine(line);
    const raw: Partial<Record<keyof ParsedAssetRow, string>> = {};
    mapping.forEach((key, col) => {
      if (key) raw[key] = cells[col] ?? '';
    });

    const codigo = (raw.codigoInstitucional ?? '').trim().toUpperCase();
    const categoria = (raw.categoria ?? '').trim().toUpperCase();
    const marca = (raw.marca ?? '').trim();
    const modelo = (raw.modelo ?? '').trim();
    const fecha = (raw.fechaAdquisicion ?? '').trim();

    if (!ASSET_CODE_PATTERN.test(codigo)) {
      errores.push({ fila, motivo: 'codigoInstitucional inválido' });
      return;
    }
    if (seen.has(codigo)) {
      errores.push({ fila, motivo: `codigoInstitucional duplicado en el bloque (${codigo})` });
      return;
    }
    if (!categoria || !marca || !modelo) {
      errores.push({ fila, motivo: 'categoria, marca y modelo son obligatorios' });
      return;
    }
    if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      errores.push({ fila, motivo: 'fechaAdquisicion debe tener formato AAAA-MM-DD' });
      return;
    }
    seen.add(codigo);
    rows.push({
      codigoInstitucional: codigo,
      codigoPatrimonialSbn: raw.codigoPatrimonialSbn?.trim() || null,
      categoria,
      marca,
      modelo,
      numeroSerie: raw.numeroSerie?.trim() || null,
      posicionFisica: raw.posicionFisica?.trim() || null,
      fechaAdquisicion: fecha || null
    });
  });

  if (errores.length > 0) throw new ChunkValidationError(errores);
  return rows;
}

/** UUID determinista (formato v5) derivado de la clave de idempotencia del bloque. */
export function idempotencyKeyToUuid(key: string): string {
  const hex = createHash('sha256').update(`sgl-unsch:${key}`).digest('hex');
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function createHyperdriveChunkImporter(pool: SqlPoolLike) {
  return async (chunk: string[], meta: ChunkImportMeta): Promise<number> => {
    if (!UUID_PATTERN.test(meta.laboratorioId) || !UUID_PATTERN.test(meta.usuarioId)) {
      throw new Error('BULK_IMPORT_INVALID_IDS: laboratorioId y usuarioId deben ser UUID');
    }
    const rows = parseAssetChunk(meta.header, chunk, meta.firstRowNumber);
    const clave = idempotencyKeyToUuid(meta.idempotencyKey);
    const hashPeticion = createHash('sha256').update(chunk.join('\n')).digest('hex');

    return withHyperdriveTenantTx(pool, meta.tenantId, async (client) => {
      const reserved = await client.query(
        `INSERT INTO idempotencia_operaciones (clave, usuario_id, operacion, hash_peticion, expira_en)
         VALUES ($1, $2, $3, $4, now() + ($5 || ' hours')::interval)
         ON CONFLICT (clave) DO NOTHING
         RETURNING clave`,
        [clave, meta.usuarioId, IMPORT_OPERATION, hashPeticion, String(IDEMPOTENCY_TTL_HOURS)]
      );

      if (reserved.rows.length === 0) {
        const previous = await client.query<{ estado: string; hash_peticion: string; cuerpo_respuesta: { importedRows?: number } | null }>(
          'SELECT estado, hash_peticion, cuerpo_respuesta FROM idempotencia_operaciones WHERE clave = $1',
          [clave]
        );
        const prev = previous.rows[0];
        if (prev?.hash_peticion !== hashPeticion) {
          throw new Error('BULK_IMPORT_IDEMPOTENCY_CONFLICT: la clave del bloque ya se usó con otro contenido');
        }
        if (prev.estado === 'COMPLETADA' && typeof prev.cuerpo_respuesta?.importedRows === 'number') {
          return prev.cuerpo_respuesta.importedRows;
        }
        throw new Error('BULK_IMPORT_CHUNK_IN_PROGRESS: el bloque se está procesando en otra ejecución');
      }

      const loteId = await resolveImportBatchId(client, meta.batchId);
      for (const row of rows) {
        await client.query(
          `INSERT INTO activos (
             tenant_id, codigo_institucional, codigo_patrimonial_sbn, categoria, marca, modelo,
             numero_serie, laboratorio_id, posicion_fisica, lote_importacion_id, fecha_adquisicion
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            meta.tenantId,
            row.codigoInstitucional,
            row.codigoPatrimonialSbn,
            row.categoria,
            row.marca,
            row.modelo,
            row.numeroSerie,
            meta.laboratorioId,
            row.posicionFisica,
            loteId,
            row.fechaAdquisicion
          ]
        );
      }

      await client.query(
        `UPDATE idempotencia_operaciones
            SET estado = 'COMPLETADA', codigo_respuesta = 201, cuerpo_respuesta = $2::jsonb
          WHERE clave = $1`,
        [clave, JSON.stringify({ importedRows: rows.length, batchId: meta.batchId })]
      );
      return rows.length;
    });
  };
}

/** Vincula los activos al lote prevalidado solo si `batchId` corresponde a un `lotes_importacion` real. */
async function resolveImportBatchId(client: SqlClientLike, batchId: string): Promise<string | null> {
  if (!UUID_PATTERN.test(batchId)) return null;
  const found = await client.query<{ id: string }>('SELECT id FROM lotes_importacion WHERE id = $1', [batchId]);
  return found.rows[0]?.id ?? null;
}

function toNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function percent(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 10000) / 100 : 0;
}

async function assertSchool(client: SqlClientLike, escuelaId: string) {
  if (!UUID_PATTERN.test(escuelaId)) {
    throw new Error('DOSSIER_INVALID_ESCUELA: escuelaId debe ser UUID');
  }
  const found = await client.query<{ id: string; codigo_oficial: string; nombre: string }>(
    'SELECT id, codigo_oficial, nombre FROM escuelas WHERE id = $1',
    [escuelaId]
  );
  const escuela = found.rows[0];
  if (!escuela) throw new Error(`DOSSIER_ESCUELA_NOT_FOUND: escuela ${escuelaId} no encontrada`);
  return escuela;
}

const LABS_OF_SCHOOL = 'SELECT id FROM laboratorios WHERE escuela_id = $1';

export function createHyperdriveDossierCollector(pool: SqlPoolLike): DossierCollector {
  return {
    gatherInventory: (tenantId, escuelaId) =>
      withHyperdriveTenantTx(pool, tenantId, async (client) => {
        const escuela = await assertSchool(client, escuelaId);
        const labs = await client.query<{ total: string; activos: string; aforo: string | null }>(
          `SELECT count(*) AS total,
                  count(*) FILTER (WHERE esta_activo) AS activos,
                  coalesce(sum(capacidad_puestos), 0) AS aforo
             FROM laboratorios WHERE escuela_id = $1`,
          [escuelaId]
        );
        const assets = await client.query<{ total: string; operativos: string; en_falla: string; en_mantenimiento: string; baja_en_tramite: string }>(
          `SELECT count(*) AS total,
                  count(*) FILTER (WHERE condicion_tecnica = 'OPERATIVO') AS operativos,
                  count(*) FILTER (WHERE condicion_tecnica = 'EN_FALLA') AS en_falla,
                  count(*) FILTER (WHERE condicion_tecnica = 'EN_MANTENIMIENTO') AS en_mantenimiento,
                  count(*) FILTER (WHERE situacion_patrimonial = 'BAJA_EN_TRAMITE') AS baja_en_tramite
             FROM activos
            WHERE laboratorio_id IN (${LABS_OF_SCHOOL}) AND situacion_patrimonial <> 'DE_BAJA'`,
          [escuelaId]
        );
        const l = labs.rows[0];
        const a = assets.rows[0];
        const totalActivos = toNumber(a?.total);
        const operativos = toNumber(a?.operativos);
        return {
          escuelaCodigo: escuela.codigo_oficial,
          escuelaNombre: escuela.nombre,
          totalLaboratorios: toNumber(l?.total),
          laboratoriosOperativos: toNumber(l?.activos),
          aforoTotal: toNumber(l?.aforo),
          totalActivos,
          activosOperativos: operativos,
          activosEnFalla: toNumber(a?.en_falla),
          activosEnMantenimiento: toNumber(a?.en_mantenimiento),
          activosBajaEnTramite: toNumber(a?.baja_en_tramite),
          porcentajeOperatividad: percent(operativos, totalActivos)
        };
      }),

    gatherMaintenanceMetrology: (tenantId, escuelaId) =>
      withHyperdriveTenantTx(pool, tenantId, async (client) => {
        await assertSchool(client, escuelaId);
        const preventive = await client.query<{ total: string; completados: string; exitosos: string; vencidos: string }>(
          `SELECT count(*) AS total,
                  count(*) FILTER (WHERE estado = 'COMPLETADO') AS completados,
                  count(*) FILTER (WHERE estado = 'COMPLETADO' AND resultado = 'EXITOSO') AS exitosos,
                  count(*) FILTER (WHERE estado IN ('PROGRAMADO', 'EN_EJECUCION') AND fecha_programada < current_date) AS vencidos
             FROM ordenes_mantenimiento_preventivo
            WHERE laboratorio_id IN (${LABS_OF_SCHOOL})`,
          [escuelaId]
        );
        const corrective = await client.query<{ total: string; exitosos: string; minutos: string | null }>(
          `SELECT count(*) AS total,
                  count(*) FILTER (WHERE mc.resultado = 'EXITOSO') AS exitosos,
                  avg(mc.duracion_minutos) AS minutos
             FROM mantenimientos_correctivos mc
             JOIN activos a ON a.id = mc.activo_id
            WHERE a.laboratorio_id IN (${LABS_OF_SCHOOL})`,
          [escuelaId]
        );
        const calibrations = await client.query<{ equipos: string; vigentes: string; vencidas: string; no_conformes: string; certificados: string }>(
          `WITH ultima AS (
             SELECT DISTINCT ON (c.activo_id) c.id, c.activo_id, c.proxima_calibracion, c.resultado
               FROM calibraciones_metrologia c
               JOIN activos a ON a.id = c.activo_id
              WHERE a.laboratorio_id IN (${LABS_OF_SCHOOL})
              ORDER BY c.activo_id, c.fecha_calibracion DESC
           )
           SELECT count(*) AS equipos,
                  count(*) FILTER (WHERE proxima_calibracion >= current_date AND resultado = 'CONFORME') AS vigentes,
                  count(*) FILTER (WHERE proxima_calibracion < current_date) AS vencidas,
                  count(*) FILTER (WHERE resultado = 'NO_CONFORME') AS no_conformes,
                  (SELECT count(*) FROM certificados_metrologia cm WHERE cm.calibracion_id IN (SELECT id FROM ultima)) AS certificados
             FROM ultima`,
          [escuelaId]
        );
        const p = preventive.rows[0];
        const c = corrective.rows[0];
        const m = calibrations.rows[0];
        const equipos = toNumber(m?.equipos);
        const totalPreventivos = toNumber(p?.total);
        const completados = toNumber(p?.completados);
        return {
          preventivosProgramados: totalPreventivos,
          preventivosCompletados: completados,
          preventivosExitosos: toNumber(p?.exitosos),
          preventivosVencidos: toNumber(p?.vencidos),
          cumplimientoPreventivo: percent(completados, totalPreventivos),
          correctivosEjecutados: toNumber(c?.total),
          correctivosExitosos: toNumber(c?.exitosos),
          duracionMediaCorrectivoMin: Math.round(toNumber(c?.minutos)),
          equiposConCalibracion: equipos,
          calibracionesVigentes: toNumber(m?.vigentes),
          calibracionesVencidas: toNumber(m?.vencidas),
          calibracionesNoConformes: toNumber(m?.no_conformes),
          certificadosMetrologia: toNumber(m?.certificados),
          porcentajeCalibracionVigente: percent(toNumber(m?.vigentes), equipos)
        };
      }),

    gatherSstCompliance: (tenantId, escuelaId) =>
      withHyperdriveTenantTx(pool, tenantId, async (client) => {
        await assertSchool(client, escuelaId);
        const devices = await client.query<{ total: string; vigentes: string; observados: string; vencidos: string }>(
          `SELECT count(*) AS total,
                  count(*) FILTER (WHERE estado_operativo = 'VIGENTE') AS vigentes,
                  count(*) FILTER (WHERE estado_operativo = 'OBSERVADO') AS observados,
                  count(*) FILTER (WHERE estado_operativo = 'VENCIDO'
                                   OR (fecha_vencimiento_carga IS NOT NULL AND fecha_vencimiento_carga < current_date)) AS vencidos
             FROM dispositivos_emergencia_sst
            WHERE laboratorio_id IN (${LABS_OF_SCHOOL})`,
          [escuelaId]
        );
        const inspections = await client.query<{ total: string; conformes: string }>(
          `SELECT count(*) AS total, count(*) FILTER (WHERE i.resultado = 'CONFORME') AS conformes
             FROM inspecciones_dispositivos_sst i
             JOIN dispositivos_emergencia_sst d ON d.id = i.dispositivo_id
            WHERE d.laboratorio_id IN (${LABS_OF_SCHOOL})
              AND i.inspeccionado_en >= now() - interval '365 days'`,
          [escuelaId]
        );
        const epp = await client.query<{ total: string; conformes: string }>(
          `SELECT count(*) AS total, count(*) FILTER (WHERE conformidad_total) AS conformes
             FROM verificaciones_epp_practica
            WHERE laboratorio_id IN (${LABS_OF_SCHOOL})
              AND registrado_en >= now() - interval '365 days'`,
          [escuelaId]
        );
        const msds = await client.query<{ vigentes: string }>(
          'SELECT count(*) AS vigentes FROM hojas_seguridad_msds WHERE vigente'
        );
        const d = devices.rows[0];
        const i = inspections.rows[0];
        const e = epp.rows[0];
        const totalInspecciones = toNumber(i?.total);
        const totalEpp = toNumber(e?.total);
        return {
          dispositivosEmergencia: toNumber(d?.total),
          dispositivosVigentes: toNumber(d?.vigentes),
          dispositivosObservados: toNumber(d?.observados),
          dispositivosVencidos: toNumber(d?.vencidos),
          inspeccionesUltimoAnio: totalInspecciones,
          porcentajeInspeccionesConformes: percent(toNumber(i?.conformes), totalInspecciones),
          verificacionesEppUltimoAnio: totalEpp,
          porcentajeConformidadEpp: percent(toNumber(e?.conformes), totalEpp),
          hojasMsdsVigentes: toNumber(msds.rows[0]?.vigentes)
        };
      })
  };
}
