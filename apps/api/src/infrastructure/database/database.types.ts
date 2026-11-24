/**
 * Tipos de las tablas para Kysely. Reflejan las migraciones SQL de database/migrations,
 * que son la fuente de verdad (ADR-003). Se amplían tabla por tabla a medida que cada
 * módulo las usa (F4).
 */
export interface SchemaMigrationsTable {
  version: string;
  applied_at: Date;
}

export interface Database {
  schema_migrations: SchemaMigrationsTable;
}
