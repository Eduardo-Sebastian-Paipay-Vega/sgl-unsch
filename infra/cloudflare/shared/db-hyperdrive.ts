import { Kysely, PostgresDialect } from 'kysely';
import {
  InvalidTenantError,
  SET_RLS_CONTEXT_SQL,
  rlsParams,
  type DbPort,
  type RequestContext,
  type TransactionContext,
  type TransactionOptions
} from '@sgl-unsch/core-kernel';
import { createHyperdrivePool, type HyperdriveBinding, type SqlClientLike, type SqlPoolLike } from './hyperdrive-db';
import { Pool } from 'pg';

/**
 * Adaptador de `DbPort` sobre Hyperdrive (M1-02). Cada transacción:
 *   BEGIN → [SET LOCAL statement_timeout] → set_config(4 GUC RLS, true) → fn(tx) → COMMIT.
 * No expone `query` fuera de la transacción (AR-07). Se abre un pool `pg` por petición (ver `hyperdrive-db.ts`).
 */
const DB_HANDLE = Symbol.for('sgl.tx.kysely');

export { InvalidTenantError };

/** Kysely ligado a la transacción abierta; solo para repositorios de infraestructura. */
export function kyselyOf<DB>(tx: TransactionContext): Kysely<DB> {
  const db = (tx as unknown as Record<symbol, Kysely<DB> | undefined>)[DB_HANDLE];
  if (!db) throw new Error('TransactionContext no proviene de HyperdriveDbPort');
  return db;
}

function bind(client: SqlClientLike): Kysely<unknown> {
  const pool = {
    connect: async () => ({
      query: (text: string, values?: unknown[]) => client.query(text, values),
      release: () => undefined
    }),
    end: async () => undefined
  };
  return new Kysely<unknown>({ dialect: new PostgresDialect({ pool: pool as never }) });
}

export class HyperdriveDbPort implements DbPort {
  private readonly poolFactory: () => SqlPoolLike | undefined;
  private readonly ownsPool: boolean;

  /** `ownsPool`: el puerto crea un pool por transacción y lo cierra al terminar (patrón por petición de Hyperdrive). */
  constructor(poolFactory: () => SqlPoolLike | undefined, options?: { ownsPool?: boolean }) {
    this.poolFactory = poolFactory;
    this.ownsPool = options?.ownsPool ?? false;
  }

  static fromBinding(binding: HyperdriveBinding | undefined, injected?: SqlPoolLike): HyperdriveDbPort {
    return new HyperdriveDbPort(
      () => {
        if (injected) return injected;
        if (!binding?.connectionString) return undefined;
        return createHyperdrivePool(binding, Pool as unknown as new (cfg: Record<string, unknown>) => SqlPoolLike);
      },
      { ownsPool: !injected }
    );
  }

  async withTransaction<T>(ctx: RequestContext, fn: (tx: TransactionContext) => Promise<T>, options?: TransactionOptions): Promise<T> {
    const params = rlsParams(ctx); // valida el UUID antes de abrir conexión
    const pool = this.poolFactory();
    if (!pool) throw Object.assign(new Error('DATABASE_NOT_CONFIGURED'), { status: 503, code: 'DATABASE_NOT_CONFIGURED' });
    const client = await pool.connect();
    try {
      await client.query(options?.readOnly ? 'BEGIN READ ONLY' : 'BEGIN');
      if (options?.timeoutMs) {
        await client.query(`SET LOCAL statement_timeout = ${Math.max(1, Math.floor(options.timeoutMs))}`);
      }
      await client.query(SET_RLS_CONTEXT_SQL, params);
      const tx = { [DB_HANDLE]: bind(client) } as unknown as TransactionContext;
      const result = await fn(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release?.();
      if (this.ownsPool) await pool.end().catch(() => undefined);
    }
  }
}
