import {
  UserRole,
  type AssetAvailability,
  type AssetPatrimonialStatus,
  type AssetTechnicalCondition,
  type PublicAssetSummaryDto
} from '@sgl-unsch/contracts';
import {
  authorizeRequest,
  DomainWorkerError,
  handleWorkerError,
  okJson,
  parseIfMatchVersion,
  problemJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { resolveHyperdrivePool, withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';
import { getOrLoadCatalog, type KvNamespaceLike } from '../../../shared/kv-catalog-cache';
import { validateWorkerAssetTransition, type WorkerAssetAxis } from './state-machine';

export interface AssetsWorkerEnv {
  DEFAULT_TENANT_ID: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  CONFIG_KV?: KvNamespaceLike;
  SESSION_DO: SessionDoNamespaceLike;
}

export function toClosedPublicQrDto(row: Record<string, unknown>): PublicAssetSummaryDto {
  return {
    codigoInstitucional: String(row.codigo_institucional ?? ''),
    categoria: String(row.categoria ?? ''),
    marca: String(row.marca ?? ''),
    modelo: String(row.modelo ?? ''),
    condicionTecnica: row.condicion_tecnica as AssetTechnicalCondition,
    disponibilidad: row.disponibilidad as AssetAvailability,
    nombreLaboratorio: String(row.nombre_lab ?? ''),
    pabellon: String(row.pabellon ?? '')
  };
}

async function sha256Hex(raw: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(request: Request, env: AssetsWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
    const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);

    try {
      // 1. Ficha pública segura vía QR (RF-047, RN-ACT-32..34)
      const qrMatch = url.pathname.match(/^\/api\/v1\/public\/activos\/qr\/([^/]+)$/);
      if (request.method === 'GET' && qrMatch) {
        if (!pool) {
          throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        }
        const token = decodeURIComponent(qrMatch[1]!);
        const row = await withHyperdriveTenantTx(pool, env.DEFAULT_TENANT_ID, async (client) => {
          const res = await client.query(
            `SELECT a.codigo_institucional, a.categoria, a.marca, a.modelo, a.condicion_tecnica, a.disponibilidad, l.nombre_lab, l.pabellon
             FROM activos a
             INNER JOIN laboratorios l ON l.id = a.laboratorio_id
             WHERE a.token_publico_qr = $1`,
            [token]
          );
          return res.rows[0];
        });
        if (!row) {
          throw new DomainWorkerError(404, 'ASSET_NOT_FOUND', 'Ficha QR no encontrada');
        }
        return okJson(toClosedPublicQrDto(row));
      }

      // 2. Catálogo de categorías cacheado en Workers KV (IMP-18, TTL <= 60s)
      if (request.method === 'GET' && url.pathname === '/api/v1/catalogos/categorias') {
        const actor = await authorizeRequest(request, env, {
          roles: [
            UserRole.ADMIN,
            UserRole.RESPONSABLE_FACULTAD,
            UserRole.RESPONSABLE_LAB,
            UserRole.TECNICO,
            UserRole.DOCENTE,
            UserRole.ESTUDIANTE
          ]
        });
        const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive no configurado');
        const res = await getOrLoadCatalog(env.CONFIG_KV, actor.tenantId, 'categorias_activo', async () => {
          return withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
            const q = await client.query(
              'SELECT codigo, nombre, requiere_serie, periodicidad_dias, esta_activa FROM categorias_activo ORDER BY codigo ASC'
            );
            return q.rows;
          });
        });
        return okJson(res.data, 200, { 'X-Cache-Source': res.source });
      }

      // 3. Ingesta de telemetría máquina (RF-056)
      if (request.method === 'POST' && url.pathname === '/api/v1/telemetria/lecturas') {
        const rawToken = request.headers.get('x-telemetry-token');
        if (!rawToken) {
          throw new DomainWorkerError(401, 'MACHINE_TOKEN_REQUIRED', 'Se requiere la cabecera X-Telemetry-Token');
        }
        if (!pool) {
          throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        }
        const hash = await sha256Hex(rawToken);
        const result = await withHyperdriveTenantTx(pool, env.DEFAULT_TENANT_ID, async (client) => {
          const tok = await client.query<{ id: string; laboratorio_id: string; revocado_en: unknown }>(
            'SELECT id, laboratorio_id, revocado_en FROM tokens_ingesta WHERE hash_token = $1',
            [hash]
          );
          const row = tok.rows[0];
          if (!row || row.revocado_en !== null) {
            throw new DomainWorkerError(401, 'MACHINE_TOKEN_INVALID', 'Token de ingesta inválido o revocado');
          }
          const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          await client.query(
            `INSERT INTO telemetria_lecturas (laboratorio_id, activo_id, bios_serial, hardware_specs, red_specs, sistema_operativo)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              row.laboratorio_id,
              typeof payload.activoId === 'string' ? payload.activoId : null,
              String(payload.biosSerial ?? 'UNKNOWN'),
              JSON.stringify(payload.hardwareSpecs ?? payload.metricas ?? {}),
              JSON.stringify(payload.redSpecs ?? {}),
              String(payload.sistemaOperativo ?? 'UNKNOWN')
            ]
          );
          return { accepted: true, laboratorioId: row.laboratorio_id };
        });
        // D2(a): alias DEPRECADO de `POST /api/v1/telemetria/ingesta` (contrato de NestJS). Se conserva hasta que la
        // auditoría de consumidores (M0-08) confirme que ningún agente IoT lo usa; después se elimina.
        return okJson(result, 202, {
          Deprecation: 'true',
          Link: '</api/v1/telemetria/ingesta>; rel="successor-version"'
        });
      }

      // 4. Transición de estado de activo con If-Match y Outbox (INV-ACT-01..07)
      const stateMatch = url.pathname.match(/^\/api\/v1\/activos\/([^/]+)\/estado$/);
      if (request.method === 'PATCH' && stateMatch) {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
        });
        const expectedVersion = parseIfMatchVersion(request);
        const body = (await request.json().catch(() => null)) as {
          eje?: WorkerAssetAxis;
          nuevoEstado?: string;
          motivo?: string;
          hasSuccessfulMaintenance?: boolean;
        } | null;
        if (!body?.eje || !body?.nuevoEstado) {
          throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'eje y nuevoEstado son obligatorios');
        }
        if (!pool) {
          throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        }
        const assetId = stateMatch[1]!;

        const updated = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
          const curRes = await client.query<{
            id: string;
            condicion_tecnica: AssetTechnicalCondition;
            disponibilidad: AssetAvailability;
            situacion_patrimonial: AssetPatrimonialStatus;
            version: number;
          }>('SELECT id, condicion_tecnica, disponibilidad, situacion_patrimonial, version FROM activos WHERE id = $1', [
            assetId
          ]);
          const current = curRes.rows[0];
          if (!current) {
            throw new DomainWorkerError(404, 'ASSET_NOT_FOUND', 'Activo no encontrado');
          }
          if (current.version !== expectedVersion) {
            throw new DomainWorkerError(412, 'PRECONDITION_FAILED', 'Conflicto de versión If-Match');
          }

          const next = validateWorkerAssetTransition(
            {
              condicionTecnica: current.condicion_tecnica,
              disponibilidad: current.disponibilidad,
              situacionPatrimonial: current.situacion_patrimonial
            },
            body.eje!,
            body.nuevoEstado!,
            { hasSuccessfulMaintenance: body.hasSuccessfulMaintenance }
          );

          const upd = await client.query(
            `UPDATE activos
             SET condicion_tecnica = $1, disponibilidad = $2, situacion_patrimonial = $3, version = version + 1
             WHERE id = $4 AND version = $5
             RETURNING id, condicion_tecnica, disponibilidad, situacion_patrimonial, version`,
            [next.condicionTecnica, next.disponibilidad, next.situacionPatrimonial, assetId, expectedVersion]
          );
          if (upd.rows.length === 0) {
            throw new DomainWorkerError(412, 'PRECONDITION_FAILED', 'Conflicto concurrente de versión');
          }

          const evt = await client.query<{ id: string }>(
            `INSERT INTO eventos_dominio (tenant_id, entidad, entidad_id, tipo_evento, estado_nuevo, motivo, usuario_id)
             VALUES ($1, 'ACTIVO', $2, 'CAMBIO_ESTADO_ACTIVO', $3, $4, $5)
             RETURNING id`,
            [actor.tenantId, assetId, body.nuevoEstado, body.motivo ?? null, actor.id]
          );
          if (evt.rows[0]?.id) {
            await client.query(
              `INSERT INTO outbox_despacho (evento_id, tenant_id, topico, estado)
               VALUES ($1, $2, 'sgl.activo.cambio_estado_activo', 'PENDIENTE')`,
              [evt.rows[0].id, actor.tenantId]
            );
          }
          return upd.rows[0];
        });

        return okJson(updated);
      }

      if (request.method === 'GET' && url.pathname === '/api/v1/catalogos/marcas') {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
        });
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (c) =>
          c.query('SELECT id, codigo, nombre FROM catalogo_marcas WHERE esta_activo = true ORDER BY nombre ASC').then((r) => r.rows)
        );
        return okJson(rows);
      }

      if (request.method === 'GET' && url.pathname === '/api/v1/catalogos/modelos') {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
        });
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (c) =>
          c.query('SELECT id, marca_id, categoria, nombre FROM catalogo_modelos WHERE esta_activo = true ORDER BY nombre ASC').then((r) => r.rows)
        );
        return okJson(rows);
      }

      if (
        request.method === 'GET' &&
        [
          '/api/v1/traslados',
          '/api/v1/bajas',
          '/api/v1/prestamos',
          '/api/v1/garantias',
          '/api/v1/software/licencias',
          '/api/v1/inventario/jornadas',
          '/api/v1/topologia/dependencias',
          '/api/v1/gestion-ambiental/residuos',
          '/api/v1/muestras/custodia'
        ].includes(url.pathname)
      ) {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
        });
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const tableMap: Record<string, string> = {
          '/api/v1/traslados': 'traslados_activos',
          '/api/v1/bajas': 'bajas_patrimoniales',
          '/api/v1/prestamos': 'prestamos_activos',
          '/api/v1/garantias': 'garantias_contratos',
          '/api/v1/software/licencias': 'licencias_software',
          '/api/v1/inventario/jornadas': 'jornadas_inventario',
          '/api/v1/topologia/dependencias': 'topologia_dependencias',
          '/api/v1/gestion-ambiental/residuos': 'residuos_peligrosos',
          '/api/v1/muestras/custodia': 'muestras_custodia'
        };
        const tbl = tableMap[url.pathname]!;
        const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (c) =>
          c.query(`SELECT * FROM ${tbl} ORDER BY creado_en DESC LIMIT 100`).then((r) => r.rows)
        );
        return okJson(rows);
      }

      return problemJson(404, 'NOT_FOUND', 'Ruta no encontrada en assets-worker', url.pathname, correlationId, {
        'X-Strangler-Unhandled': '1'
      });
    } catch (err) {
      return handleWorkerError(err, url.pathname, correlationId);
    }
  }
};
