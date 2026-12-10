/**
 * SGL-UNSCH — Aplicador de migraciones SQL para PostgreSQL 16.
 *
 * Uso:
 *   pnpm db:migrate         aplica en orden las migraciones pendientes de database/migrations/
 *   pnpm db:migrate:check   solo informa (sin DATABASE_URL lista los archivos; con ella, los pendientes)
 *
 * Convención (database/README.md): cada archivo NNN_nombre.sql abre y cierra su propia
 * transacción y se registra en schema_migrations con su nombre sin la extensión.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const migrationsDir = path.join(rootDir, 'database', 'migrations');
const checkOnly = process.argv.includes('--check');
const FILE_PATTERN = /^\d{3}_[a-z0-9_]+\.sql$/;
// Clave arbitraria y fija para que dos ejecuciones simultáneas no apliquen la misma migración.
const LOCK_KEY = 488_2026;

// Carga el .env de la raíz si existe; no pisa variables ya definidas en el entorno.
const envFile = path.join(rootDir, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

function fail(message) {
  console.error(`[ERROR] ${message}`);
  process.exit(1);
}

if (!fs.existsSync(migrationsDir)) fail(`No existe el directorio ${migrationsDir}`);

const sqlFiles = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
const invalid = sqlFiles.filter((f) => !FILE_PATTERN.test(f));
if (invalid.length > 0) {
  fail(`Nombres de migración no válidos (formato NNN_nombre.sql en minúsculas): ${invalid.join(', ')}`);
}
const migrations = sqlFiles.map((file) => ({ file, version: file.slice(0, -4) }));

console.log(`Migraciones en database/migrations: ${migrations.length}`);

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  if (checkOnly) {
    for (const m of migrations) console.log(`  ${m.file}`);
    console.log('DATABASE_URL no está definida: no se consultó qué migraciones están pendientes.');
    process.exit(0);
  }
  fail('DATABASE_URL no está definida. Defínala en el entorno o en el .env de la raíz.');
}

const client = new pg.Client({ connectionString: dbUrl });
try {
  await client.connect();
} catch (error) {
  fail(`No se pudo conectar a ${dbUrl.replace(/:[^:@/]*@/, ':****@')}: ${error.message}`);
}

let exitCode = 0;
try {
  await client.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(64) PRIMARY KEY,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`);

  const { rows } = await client.query('SELECT version FROM schema_migrations');
  const applied = new Set(rows.map((r) => r.version));
  const pending = migrations.filter((m) => !applied.has(m.version));

  console.log(`Aplicadas: ${migrations.length - pending.length} · Pendientes: ${pending.length}`);

  if (checkOnly) {
    for (const m of pending) console.log(`  [PENDIENTE] ${m.file}`);
  } else {
    for (const m of pending) {
      // Se quita el BOM que dejan algunos editores de Windows: PostgreSQL no lo acepta.
      const sql = fs.readFileSync(path.join(migrationsDir, m.file), 'utf8').replace(/^﻿/, '');
      try {
        await client.query(sql);
      } catch (error) {
        // Si el archivo dejó una transacción abierta, se descarta para no dejar la sesión inutilizable.
        await client.query('ROLLBACK').catch(() => {});
        const where = error.position ? ` (posición ${error.position})` : '';
        throw new Error(`${m.file}${where}: ${error.message}`);
      }
      await client.query(
        'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
        [m.version]
      );
      console.log(`  [APLICADA] ${m.file}`);
    }
  }
} catch (error) {
  console.error(`[ERROR] ${error.message}`);
  exitCode = 1;
} finally {
  await client.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => {});
  await client.end();
}
process.exit(exitCode);
