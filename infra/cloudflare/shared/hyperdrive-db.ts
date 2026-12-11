import { Pool } from 'pg';

/**
 * Adaptador compartido de PostgreSQL 16 vía Cloudflare Hyperdrive (IMP-13).
 * Limita el pool a 5 conexiones por isolate V8 y propaga `app.tenant_id` en cada transacción RLS.
 */

export interface HyperdriveBinding {
  connectionString: string;
}

export interface SqlQueryResult<R = Record<string, unknown>> {
  rows: R[];
  rowCount?: number | null;
}

export interface SqlClientLike {
  query<R = Record<string, unknown>>(text: string, values?: unknown[]): Promise<SqlQueryResult<R>>;
  release?: () => void;
}

export interface SqlPoolLike {
  connect(): Promise<SqlClientLike>;
  query<R = Record<string, unknown>>(text: string, values?: unknown[]): Promise<SqlQueryResult<R>>;
  end(): Promise<void>;
}

export const HYPERDRIVE_POOL_LIMITS = {
  max: 5,
  connectionTimeoutMillis: 2_000,
  idleTimeoutMillis: 10_000
} as const;

/**
 * Crea un pool pg nuevo por petición sobre la cadena de Hyperdrive.
 *
 * Workers no permite reutilizar objetos de E/S (sockets) entre peticiones: un pool guardado a nivel
 * de isolate respondía bien la primera vez y dejaba colgada la siguiente ("Worker's code had hung").
 * Hyperdrive ya mantiene el pool real hacia Postgres, así que abrir conexiones por petición es barato.
 */
export function resolveHyperdrivePool(
  binding: HyperdriveBinding | undefined,
  injected?: SqlPoolLike
): SqlPoolLike | undefined {
  if (injected) return injected;
  if (!binding?.connectionString) return undefined;
  return createHyperdrivePool(binding, Pool as unknown as new (cfg: Record<string, unknown>) => SqlPoolLike);
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class InvalidTenantError extends Error {
  readonly status = 400;
  readonly code = 'INVALID_TENANT_ID';
  constructor(message = 'Identificador de tenant inválido') {
    super(message);
  }
}

export function createHyperdrivePool(
  binding: HyperdriveBinding,
  poolCtor: new (cfg: Record<string, unknown>) => SqlPoolLike
): SqlPoolLike {
  return new poolCtor({
    connectionString: binding.connectionString,
    ...HYPERDRIVE_POOL_LIMITS
  });
}

export async function withHyperdriveTenantTx<T>(
  pool: SqlPoolLike,
  tenantId: string,
  fn: (client: SqlClientLike) => Promise<T>,
  options?: { allowedTenantIds?: string[]; scopeMode?: 'TENANT' | 'HIERARCHY' | 'GLOBAL' }
): Promise<T> {
  if (!UUID_PATTERN.test(tenantId)) {
    throw new InvalidTenantError();
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    if (options?.allowedTenantIds || options?.scopeMode) {
      const allowed = (options.allowedTenantIds && options.allowedTenantIds.length > 0
        ? options.allowedTenantIds
        : [tenantId]
      ).join(',');
      await client.query(
        "SELECT set_config('app.allowed_tenant_ids', $1, true), set_config('app.tenant_scope_mode', $2, true)",
        [allowed, options.scopeMode ?? 'TENANT']
      );
    }
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release?.();
  }
}
