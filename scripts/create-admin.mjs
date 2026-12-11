#!/usr/bin/env node
/**
 * Crea o actualiza el superadministrador inicial (rol ADMIN, ámbito global en el tenant
 * institucional por defecto). Idempotente: si el correo ya existe, actualiza su contraseña,
 * lo reactiva y le asegura el rol ADMIN.
 *
 * Variables (se leen del entorno; usar `node --env-file=.env.production ...`):
 *   DATABASE_URL            conexión con permisos de escritura (rol propietario en Neon)
 *   ADMIN_INICIAL_EMAIL     correo del administrador
 *   ADMIN_INICIAL_PASSWORD  contraseña (mín. 12 caracteres, con mayúsculas, minúsculas y números)
 *   ADMIN_INICIAL_NOMBRE    opcional, por defecto «Administrador del sistema»
 *   ADMIN_INICIAL_DNI       opcional, por defecto 00000000
 *
 * Nunca imprime la contraseña ni la cadena de conexión.
 */
import { randomBytes, scrypt as scryptCb } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';

const scrypt = promisify(scryptCb);
const DEFAULT_TENANT_ID = '00000000-0000-4000-8000-000000000001';

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const dbUrl = process.env.DATABASE_URL;
const email = (process.env.ADMIN_INICIAL_EMAIL ?? '').trim().toLowerCase();
const password = process.env.ADMIN_INICIAL_PASSWORD ?? '';
const nombre = (process.env.ADMIN_INICIAL_NOMBRE ?? 'Administrador del sistema').trim();
const dni = (process.env.ADMIN_INICIAL_DNI ?? '00000000').trim();

if (!dbUrl) fail('DATABASE_URL no está definida.');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('ADMIN_INICIAL_EMAIL no es un correo válido.');
if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
  fail('ADMIN_INICIAL_PASSWORD debe tener al menos 12 caracteres, con mayúsculas, minúsculas y números.');
}

// Mismo formato que apps/api/src/common/security/password-hasher.ts.
const salt = randomBytes(16).toString('hex');
const derived = await scrypt(password, salt, 64);
const passwordHash = `scrypt$${salt}$${derived.toString('hex')}`;

const client = new pg.Client({ connectionString: dbUrl });
await client.connect();
try {
  await client.query('BEGIN');
  // Fija el tenant institucional para que las políticas RLS (FORCE) admitan la escritura.
  await client.query("SELECT set_config('app.tenant_id', $1, true)", [DEFAULT_TENANT_ID]);
  const tenant = await client.query('SELECT tipo_tenant FROM tenants WHERE id = $1', [DEFAULT_TENANT_ID]);
  if (tenant.rows[0]?.tipo_tenant !== 'INSTITUCION') fail('No existe el tenant institucional por defecto: ¿migraciones aplicadas?');

  const { rows } = await client.query(
    `INSERT INTO usuarios (email, password_hash, nombre_completo, dni, estado_cuenta, tenant_id)
     VALUES ($1, $2, $3, $4, 'ACTIVO', $5)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, estado_cuenta = 'ACTIVO', actualizado_en = CURRENT_TIMESTAMP
     RETURNING id, (xmax = 0) AS creado`,
    [email, passwordHash, nombre, dni, DEFAULT_TENANT_ID]
  );
  const { id, creado } = rows[0];
  await client.query(
    `INSERT INTO usuario_roles (usuario_id, rol_id)
     SELECT $1, id FROM roles WHERE codigo_rol = 'ADMIN'
     ON CONFLICT DO NOTHING`,
    [id]
  );
  await client.query('COMMIT');
  console.log(`✓ Superadministrador ${creado ? 'creado' : 'actualizado'}: ${email} (rol ADMIN, ámbito global).`);
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined);
  fail(`No se pudo crear el administrador: ${error.message}`);
} finally {
  await client.end();
}
