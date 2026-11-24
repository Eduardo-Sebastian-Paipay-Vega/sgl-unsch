import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import type { DependencyStatus } from '@sgl-unsch/contracts';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';
import type { Database } from './database.types';

/**
 * Acceso a PostgreSQL con Kysely (constructor de consultas tipado, sin ORM; ADR-003).
 * La conexión es perezosa: el pool no abre conexiones hasta la primera consulta, así que la
 * API arranca aunque la base no esté disponible.
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly kysely: Kysely<Database> | null;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    if (!config.DATABASE_URL) {
      this.kysely = null;
      return;
    }
    const pool = new Pool({
      connectionString: config.DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 2_000,
      idleTimeoutMillis: 30_000
    });
    pool.on('error', (error) => this.logger.error(`Error en el pool de PostgreSQL: ${error.message}`));
    this.kysely = new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
  }

  get isConfigured(): boolean {
    return this.kysely !== null;
  }

  /** Instancia de Kysely; lanza si DATABASE_URL no está configurada. */
  get db(): Kysely<Database> {
    if (!this.kysely) throw new Error('DATABASE_URL no está configurada');
    return this.kysely;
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
