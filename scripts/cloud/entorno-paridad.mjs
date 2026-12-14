#!/usr/bin/env node
/**
 * M0-06 (variante local) — Entorno de sondeo para el *spike*. El rol local `sgl_user` no tiene CREATEDB/CREATEROLE,
 * así que NO se crea una BD nueva: se crea (y solo se toca) el esquema aislado `sgl_spike` con tablas sintéticas de
 * sondeo RLS (S-4) y de reservas (S-5). No se modifica ninguna tabla de la aplicación ni se aplican migraciones.
 *
 *   node scripts/cloud/entorno-paridad.mjs            crea/reinicia el esquema sgl_spike
 *   node scripts/cloud/entorno-paridad.mjs --drop     elimina SOLO el esquema sgl_spike
 *
 * Solo opera sobre PostgreSQL local. No imprime cadenas de conexión.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const envFile = path.join(root, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

export const SPIKE_SCHEMA = 'sgl_spike';
export const TENANT_A = '0000000a-0000-4000-8000-00000000000a';
export const TENANT_B = '0000000b-0000-4000-8000-00000000000b';

export function localConnectionString() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL no definida');
  const u = new URL(url);
  if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(u.hostname)) {
    throw new Error('Este script solo opera sobre PostgreSQL local (DATABASE_URL no apunta a localhost).');
  }
  return url;
}

async function main() {
  const db = new pg.Client({ connectionString: localConnectionString() });
  await db.connect();
  if (process.argv.includes('--drop')) {
    await db.query(`DROP SCHEMA IF EXISTS ${SPIKE_SCHEMA} CASCADE`);
    console.log(`✓ esquema ${SPIKE_SCHEMA} eliminado`);
    await db.end();
    return;
  }
  await db.query(`DROP SCHEMA IF EXISTS ${SPIKE_SCHEMA} CASCADE`);
  await db.query(`CREATE SCHEMA ${SPIKE_SCHEMA}`);
  await db.query(`
    CREATE TABLE ${SPIKE_SCHEMA}.spike_rls (id serial PRIMARY KEY, tenant_id uuid NOT NULL, v text NOT NULL);
    ALTER TABLE ${SPIKE_SCHEMA}.spike_rls ENABLE ROW LEVEL SECURITY;
    ALTER TABLE ${SPIKE_SCHEMA}.spike_rls FORCE ROW LEVEL SECURITY;
    CREATE POLICY spike_rls_tenant ON ${SPIKE_SCHEMA}.spike_rls
      USING (tenant_id = COALESCE(NULLIF(current_setting('app.tenant_id', true), ''), '00000000-0000-4000-8000-000000000001')::uuid)
      WITH CHECK (tenant_id = COALESCE(NULLIF(current_setting('app.tenant_id', true), ''), '00000000-0000-4000-8000-000000000001')::uuid);
    CREATE TABLE ${SPIKE_SCHEMA}.spike_puestos (id int PRIMARY KEY, reservado_por text);
    INSERT INTO ${SPIKE_SCHEMA}.spike_puestos (id) VALUES (1);
  `);
  for (const [t, tag] of [[TENANT_A, 'A'], [TENANT_B, 'B']]) {
    // La política (WITH CHECK) exige el contexto del tenant: se siembra con set_config local por transacción.
    await db.query('BEGIN');
    await db.query("SELECT set_config('app.tenant_id', $1, true)", [t]);
    for (let i = 1; i <= 5; i++) await db.query(`INSERT INTO ${SPIKE_SCHEMA}.spike_rls (tenant_id, v) VALUES ($1,$2)`, [t, `${tag}-${i}`]);
    await db.query('COMMIT');
  }
  const who = await db.query('SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user');
  if (who.rows[0].rolsuper || who.rows[0].rolbypassrls) {
    console.warn('⚠ el rol local ignora RLS (superusuario/BYPASSRLS): las pruebas de aislamiento no serían válidas');
  }
  await db.end();
  console.log(`✓ esquema ${SPIKE_SCHEMA} listo (tenants sintéticos A y B, 5 filas cada uno)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
