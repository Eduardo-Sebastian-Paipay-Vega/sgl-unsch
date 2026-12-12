import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException
} from '@nestjs/common';
import {
  CompiledQuery,
  Kysely,
  PostgresDialect,
  Transaction,
  sql,
  type DatabaseConnection,
  type Dialect,
  type Driver,
  type TransactionSettings
} from 'kysely';
import { Pool } from 'pg';
import type { DependencyStatus } from '@sgl-unsch/contracts';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';
import type { Database } from './database.types';
import {
  DEFAULT_TENANT_ID,
  getTenantContext,
  runWithTenantContext,
  type TenantExecutionContext,
  type TenantScopeMode
} from './tenant-context';

/**
 * Acceso a PostgreSQL con Kysely (constructor de consultas tipado, sin ORM; ADR-003).
 * Envuelve el driver PostgreSQL para propagar automáticamente `app.tenant_id`,
 * `app.allowed_tenant_ids`, `app.tenant_scope_mode` y `app.tenant_bypass` en cada préstamo
 * del pool de conexiones, asegurando el aislamiento jerárquico con `FORCE ROW LEVEL SECURITY`.
 */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RESET_TENANT_GUCS_SQL =
  "SELECT set_config('app.tenant_id', '', false), set_config('app.allowed_tenant_ids', '', false), set_config('app.tenant_scope_mode', '', false), set_config('app.tenant_bypass', '', false)";

const APPLY_TENANT_GUCS_SQL =
  "SELECT set_config('app.tenant_id', $1, false), set_config('app.allowed_tenant_ids', $2, false), set_config('app.tenant_scope_mode', $3, false), set_config('app.tenant_bypass', $4, false)";

class TenantAwareDriver implements Driver {
  private readonly dirtyConnections = new WeakSet<DatabaseConnection>();

  constructor(private readonly inner: Driver) {}

  init(): Promise<void> {
    return this.inner.init();
  }

  async acquireConnection(): Promise<DatabaseConnection> {
    const conn = await this.inner.acquireConnection();
    const ctx = getTenantContext();
    if (ctx) {
      const allowed =
        ctx.allowedTenantIds && ctx.allowedTenantIds.length > 0 ? ctx.allowedTenantIds.join(',') : ctx.tenantId;
      await conn.executeQuery(
        CompiledQuery.raw(APPLY_TENANT_GUCS_SQL, [ctx.tenantId, allowed, ctx.scopeMode, ctx.bypass ? '1' : '0'])
      );
      this.dirtyConnections.add(conn);
    } else if (this.dirtyConnections.has(conn)) {
      await conn.executeQuery(CompiledQuery.raw(RESET_TENANT_GUCS_SQL, []));
      this.dirtyConnections.delete(conn);
    }
    return conn;
  }

  beginTransaction(connection: DatabaseConnection, settings: TransactionSettings): Promise<void> {
    return this.inner.beginTransaction(connection, settings);
  }

  commitTransaction(connection: DatabaseConnection): Promise<void> {
    return this.inner.commitTransaction(connection);
  }

  rollbackTransaction(connection: DatabaseConnection): Promise<void> {
    return this.inner.rollbackTransaction(connection);
  }

  async releaseConnection(connection: DatabaseConnection): Promise<void> {
    if (this.dirtyConnections.has(connection)) {
      try {
        await connection.executeQuery(CompiledQuery.raw(RESET_TENANT_GUCS_SQL, []));
      } catch {
        // Conexión ya cerrada o degradada: evitar masking de errores de negocio al liberar al pool.
      } finally {
        this.dirtyConnections.delete(connection);
      }
    }
    await this.inner.releaseConnection(connection);
  }

  destroy(): Promise<void> {
    return this.inner.destroy();
  }
}

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly kysely: Kysely<Database> | null;
  private readonly pool: Pool | null;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    if (!config.DATABASE_URL) {
      this.kysely = null;
      this.pool = null;
      return;
    }
    const pool = new Pool({
      connectionString: config.DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 2_000,
      idleTimeoutMillis: 30_000
    });
    this.pool = pool;
    pool.on('error', (error) => this.logger.error(`Error en el pool de PostgreSQL: ${error.message}`));

    const baseDialect = new PostgresDialect({ pool });
    const tenantDialect: Dialect = {
      createAdapter: () => baseDialect.createAdapter(),
      createDriver: () => new TenantAwareDriver(baseDialect.createDriver()),
      createIntrospector: (db) => baseDialect.createIntrospector(db),
      createQueryCompiler: () => baseDialect.createQueryCompiler()
    };

    this.kysely = new Kysely<Database>({ dialect: tenantDialect });
  }

  /** Conexiones del pool (T-05): solo contadores, sin consultas ni parámetros de conexión. */
  poolStats(): { total: number; idle: number; waiting: number; max: number } | null {
    if (!this.pool) return null;
    return { total: this.pool.totalCount, idle: this.pool.idleCount, waiting: this.pool.waitingCount, max: 10 };
  }

  get isConfigured(): boolean {
    return this.kysely !== null;
  }

  /** Instancia de Kysely; lanza ServiceUnavailableException (503) si DATABASE_URL no está configurada. */
  get db(): Kysely<Database> {
    if (!this.kysely) {
      throw new ServiceUnavailableException({
        code: 'DATABASE_NOT_CONFIGURED',
        message: 'DATABASE_URL no está configurada'
      });
    }
    return this.kysely;
  }

  /** Ejecuta una función dentro de un contexto AsyncLocalStorage explícito para RLS jerárquico. */
  runWithTenantContext<T>(ctx: TenantExecutionContext, fn: () => Promise<T>): Promise<T> {
    if (ctx.tenantId && !UUID_PATTERN.test(ctx.tenantId)) {
      throw new BadRequestException({ code: 'INVALID_TENANT_ID', message: 'Identificador de tenant inválido' });
    }
    return runWithTenantContext(ctx, fn);
  }

  /**
   * Ejecuta consultas transversales de sistema (login por email, resolución QR pública, tokens de
   * máquina, resolución de subdominio y Outbox dispatcher) habilitando `app.tenant_bypass = '1'`
   * exclusivamente dentro de este bloque bajo `FORCE ROW LEVEL SECURITY`.
   */
  withSystemLookup<T>(fn: () => Promise<T>): Promise<T> {
    return runWithTenantContext(
      {
        tenantId: DEFAULT_TENANT_ID,
        allowedTenantIds: [DEFAULT_TENANT_ID],
        scopeMode: 'TENANT',
        bypass: true
      },
      fn
    );
  }

  /** Ejecuta un bloque atómico dentro de una transacción PostgreSQL, propagando GUCs RLS si aplica. */
  async transaction<T>(
    fn: (trx: Transaction<Database>) => Promise<T>,
    options?: { tenantId?: string; allowedTenantIds?: string[]; scopeMode?: TenantScopeMode }
  ): Promise<T> {
    if (options?.tenantId && !UUID_PATTERN.test(options.tenantId)) {
      throw new BadRequestException({ code: 'INVALID_TENANT_ID', message: 'Identificador de tenant inválido' });
    }

    const activeCtx = getTenantContext();
    let txCtx: TenantExecutionContext | undefined = activeCtx;

    if (options?.tenantId) {
      const sameTenant = activeCtx && activeCtx.tenantId === options.tenantId;
      txCtx = {
        tenantId: options.tenantId,
        allowedTenantIds:
          options.allowedTenantIds ??
          (sameTenant ? (activeCtx.allowedTenantIds ?? [options.tenantId]) : [options.tenantId]),
        scopeMode: options.scopeMode ?? (sameTenant ? activeCtx.scopeMode : 'TENANT'),
        bypass: sameTenant ? activeCtx.bypass : false,
        subdomain: activeCtx?.subdomain
      };
    }

    const executeTx = () =>
      this.db.transaction().execute(async (trx) => {
        if (options?.tenantId) {
          await sql`select set_config('app.tenant_id', ${options.tenantId}, true)`.execute(trx);
          if (txCtx) {
            const allowed =
              txCtx.allowedTenantIds && txCtx.allowedTenantIds.length > 0
                ? txCtx.allowedTenantIds.join(',')
                : txCtx.tenantId;
            await sql`select set_config('app.allowed_tenant_ids', ${allowed}, true), set_config('app.tenant_scope_mode', ${txCtx.scopeMode}, true), set_config('app.tenant_bypass', ${txCtx.bypass ? '1' : '0'}, true)`.execute(
              trx
            );
          }
        }
        return fn(trx);
      });

    return txCtx ? runWithTenantContext(txCtx, executeTx) : executeTx();
  }

  /** Ejecuta una transacción acotada al `tenantId` (o jerarquía) para aislamiento RLS. */
  async withTenant<T>(
    tenantId: string | undefined,
    fn: (trx: Transaction<Database>) => Promise<T>,
    options?: { allowedTenantIds?: string[]; scopeMode?: TenantScopeMode }
  ): Promise<T> {
    return this.transaction(fn, { tenantId, ...options });
  }

  async ping(): Promise<DependencyStatus> {
    if (!this.kysely) return 'not_configured';
    try {
      await sql`select 1`.execute(this.kysely);
      return 'up';
    } catch (error) {
      this.logger.warn(`PostgreSQL no responde: ${(error as Error).message}`);
      return 'down';
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.kysely?.destroy();
  }
}
