import { withHyperdriveTenantTx, type SqlClientLike, type SqlPoolLike } from '../../../shared/hyperdrive-db';
import { dueBucket } from './rules';
import type { NotificationMessage } from './types';

const MAX_PER_TENANT = 500;

interface WarrantyRow { id: string; laboratorio_id: string; activo_codigo: string; proveedor: string; numero_contrato: string; fecha_fin: string; dias: number }
interface CalibrationRow { id: string; laboratorio_id: string; activo_codigo: string; proxima: string; dias: number }
interface StockRow { id: string; laboratorio_id: string; codigo: string; nombre: string; stock_actual: number; stock_minimo: number; unidad: string; semana: string }

/** Consultas del barrido diario (D-EM-02). Se ejecutan dentro de la transacción RLS del tenant. */
export async function scanTenant(client: SqlClientLike, tenantId: string): Promise<NotificationMessage[]> {
  const out: NotificationMessage[] = [];

  const w = await client.query<WarrantyRow>(
    `SELECT g.id, a.laboratorio_id, a.codigo_patrimonial_unsch AS activo_codigo, g.proveedor, g.numero_contrato,
            to_char(g.fecha_fin, 'YYYY-MM-DD') AS fecha_fin, (g.fecha_fin - CURRENT_DATE)::int AS dias
     FROM garantias_contratos g JOIN activos a ON a.id = g.activo_id
     WHERE g.estado = 'VIGENTE' AND (g.fecha_fin - CURRENT_DATE) BETWEEN -30 AND 30
     ORDER BY g.fecha_fin LIMIT ${MAX_PER_TENANT}`
  );
  for (const r of w.rows) {
    const bucket = dueBucket(r.dias);
    if (bucket === null) continue;
    out.push({
      id: `warranty:${r.id}:${bucket}`, kind: 'WARRANTY_EXPIRING', tenantId, audience: { laboratorioId: r.laboratorio_id },
      data: { activoCodigo: r.activo_codigo, proveedor: r.proveedor, numeroContrato: r.numero_contrato, fechaFin: r.fecha_fin, diasRestantes: r.dias }
    });
  }

  const c = await client.query<CalibrationRow>(
    `SELECT id, laboratorio_id, activo_codigo, proxima, dias FROM (
       SELECT DISTINCT ON (c.activo_id) c.id, a.laboratorio_id, a.codigo_patrimonial_unsch AS activo_codigo,
              to_char(c.proxima_calibracion, 'YYYY-MM-DD') AS proxima, (c.proxima_calibracion - CURRENT_DATE)::int AS dias
       FROM calibraciones_metrologia c JOIN activos a ON a.id = c.activo_id
       ORDER BY c.activo_id, c.fecha_calibracion DESC, c.creado_en DESC
     ) x WHERE dias BETWEEN -30 AND 30 ORDER BY dias LIMIT ${MAX_PER_TENANT}`
  );
  for (const r of c.rows) {
    const bucket = dueBucket(r.dias);
    if (bucket === null) continue;
    out.push({
      id: `calibration:${r.id}:${bucket}`, kind: 'CALIBRATION_DUE', tenantId, audience: { laboratorioId: r.laboratorio_id },
      data: { activoCodigo: r.activo_codigo, proximaCalibracion: r.proxima, diasRestantes: r.dias }
    });
  }

  const s = await client.query<StockRow>(
    `SELECT id, laboratorio_id, codigo, nombre, stock_actual, stock_minimo, unidad, to_char(CURRENT_DATE, 'IYYY-"W"IW') AS semana
     FROM repuestos_almacen WHERE stock_actual <= stock_minimo ORDER BY codigo LIMIT ${MAX_PER_TENANT}`
  );
  for (const r of s.rows) {
    out.push({
      id: `stock:${r.id}:${r.semana}`, kind: 'STOCK_LOW', tenantId, audience: { laboratorioId: r.laboratorio_id },
      data: { codigo: r.codigo, nombre: r.nombre, stockActual: r.stock_actual, stockMinimo: r.stock_minimo, unidad: r.unidad }
    });
  }
  return out;
}

/** Recorre los tenants activos y devuelve los avisos pendientes de encolar. */
export async function scanAllTenants(pool: SqlPoolLike): Promise<NotificationMessage[]> {
  const tenants = await pool.query<{ id: string }>('SELECT id FROM tenants');
  const all: NotificationMessage[] = [];
  for (const t of tenants.rows) {
    all.push(...(await withHyperdriveTenantTx(pool, t.id, (client) => scanTenant(client, t.id))));
  }
  return all;
}

export async function resolveRecipients(client: SqlClientLike, laboratorioId: string): Promise<Array<{ email: string; nombre: string }>> {
  const res = await client.query<{ email: string; nombre_completo: string }>(
    `SELECT DISTINCT u.email, u.nombre_completo
     FROM laboratorios l
     JOIN escuelas e ON e.id = l.escuela_id
     JOIN usuario_roles ur ON ((ur.laboratorio_id = l.id) OR (ur.facultad_id = e.facultad_id))
     JOIN roles r ON r.id = ur.rol_id
     JOIN usuarios u ON u.id = ur.usuario_id
     WHERE l.id = $1 AND u.estado_cuenta = 'ACTIVO'
       AND ((r.codigo_rol = 'RESPONSABLE_LAB' AND ur.laboratorio_id = l.id)
         OR (r.codigo_rol = 'RESPONSABLE_FACULTAD' AND ur.facultad_id = e.facultad_id))`,
    [laboratorioId]
  );
  return res.rows.map((r) => ({ email: r.email.toLowerCase(), nombre: r.nombre_completo }));
}
