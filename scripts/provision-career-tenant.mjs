#!/usr/bin/env node
/**
 * SGL-UNSCH — Aprovisionamiento Multi-Tenant Jerárquico (UNSCH -> Facultad -> Carrera).
 *
 * Crea de forma idempotente un mini-ecosistema aislado por Facultad o Carrera con su propio
 * `tenant_id`, subdominio (`<subdominio>.lab.unsch.edu.pe`), catálogo base y administrador local.
 *
 * Ejemplos de uso:
 *   node scripts/provision-career-tenant.mjs --seed-demo-hierarchy
 *   pnpm tenant:provision --tipo CARRERA --slug sistemas --subdominio sistemas --parent fimgc \
 *     --codigo-oficial EPIS --nombre "Escuela Profesional de Ingeniería de Sistemas" \
 *     --admin-email admin.sistemas@unsch.edu.pe
 */
import { randomBytes, scrypt as scryptCb } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import pg from 'pg';

const scrypt = promisify(scryptCb);
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(rootDir, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const ROOT_UNSCH_ID = '00000000-0000-4000-8000-000000000001';

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${Buffer.from(derived).toString('hex')}`;
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
}

async function provisionTenant(client, opts) {
  const slug = String(opts.slug).trim().toLowerCase();
  const subdominio = String(opts.subdominio ?? slug).trim().toLowerCase();
  const tipo = String(opts.tipo ?? 'CARRERA').trim().toUpperCase();
  const nombre = String(opts.nombre).trim();
  const parentSlug = opts.parentSlug ? String(opts.parentSlug).trim().toLowerCase() : 'unsch';
  const codigoOficial = String(opts.codigoOficial ?? slug).trim().toUpperCase();

  await client.query('BEGIN');
  try {
    await client.query("SELECT set_config('app.tenant_bypass', '1', true)");

    let parentId = null;
    if (tipo !== 'INSTITUCION') {
      const parentRes = await client.query(
        `SELECT id, nombre, tipo_tenant FROM tenants WHERE lower(slug) = $1 LIMIT 1`,
        [parentSlug]
      );
      if (parentRes.rowCount === 0) {
        throw new Error(`No existe el tenant padre con slug "${parentSlug}". Aprovíselo primero.`);
      }
      parentId = parentRes.rows[0].id;
    }

    const upsertTenant = await client.query(
      `INSERT INTO tenants (
         slug, nombre, tipo_tenant, parent_tenant_id, subdominio, dominio_institucional, esta_activo, configuracion
       )
       VALUES ($1, $2, $3, $4, $5, 'unsch.edu.pe', true, $6::jsonb)
       ON CONFLICT (slug) DO UPDATE SET
         nombre = EXCLUDED.nombre,
         tipo_tenant = EXCLUDED.tipo_tenant,
         parent_tenant_id = EXCLUDED.parent_tenant_id,
         subdominio = EXCLUDED.subdominio,
         esta_activo = true
       RETURNING id, slug, nombre, tipo_tenant, parent_tenant_id, subdominio`,
      [
        slug,
        nombre,
        tipo,
        parentId,
        subdominio,
        JSON.stringify({ portalUrl: `https://${subdominio}.lab.unsch.edu.pe` })
      ]
    );
    const tenant = upsertTenant.rows[0];

    // A partir de aquí operamos estrictamente dentro del nuevo tenant bajo FORCE RLS.
    await client.query(
      "SELECT set_config('app.tenant_bypass', '0', true), set_config('app.tenant_id', $1, true), set_config('app.allowed_tenant_ids', $1, true), set_config('app.tenant_scope_mode', 'TENANT', true)",
      [tenant.id]
    );

    const facCodigo = opts.facultadCodigo
      ? String(opts.facultadCodigo).trim().toUpperCase()
      : tipo === 'FACULTAD'
        ? codigoOficial
        : `${parentSlug.toUpperCase()}-${codigoOficial}`.slice(0, 20);
    const facNombre = opts.facultadNombre ?? nombre;

    const facRes = await client.query(
      `INSERT INTO facultades (tenant_id, codigo_oficial, nombre, esta_activa)
       VALUES ($1, $2, $3, true)
       ON CONFLICT (tenant_id, codigo_oficial) DO UPDATE SET nombre = EXCLUDED.nombre
       RETURNING id`,
      [tenant.id, facCodigo, facNombre]
    );
    const facultadId = facRes.rows[0].id;

    let escuelaId = null;
    if (tipo === 'CARRERA') {
      const escRes = await client.query(
        `INSERT INTO escuelas (tenant_id, facultad_id, codigo_oficial, nombre, esta_activa)
         VALUES ($1, $2, $3, $4, true)
         ON CONFLICT (tenant_id, codigo_oficial) DO UPDATE SET nombre = EXCLUDED.nombre
         RETURNING id`,
        [tenant.id, facultadId, codigoOficial, nombre]
      );
      escuelaId = escRes.rows[0].id;
    }

    await client.query("SELECT set_config('app.tenant_bypass', '1', true)");
    await client.query(
      `UPDATE tenants SET facultad_id = $1, escuela_id = $2 WHERE id = $3`,
      [facultadId, escuelaId, tenant.id]
    );
    await client.query(
      "SELECT set_config('app.tenant_bypass', '0', true), set_config('app.tenant_id', $1, true)",
      [tenant.id]
    );

    let adminEmail = null;
    if (opts.adminEmail) {
      adminEmail = String(opts.adminEmail).trim().toLowerCase();
      const rawPassword = opts.adminPassword ?? randomBytes(12).toString('base64url');
      const passHash = await hashPassword(rawPassword);
      const userRes = await client.query(
        `INSERT INTO usuarios (tenant_id, email, password_hash, nombre_completo, codigo_universitario, estado_cuenta)
         VALUES ($1, $2, $3, $4, $5, 'ACTIVO')
         ON CONFLICT (email) DO UPDATE SET
           tenant_id = EXCLUDED.tenant_id,
           password_hash = EXCLUDED.password_hash,
           nombre_completo = EXCLUDED.nombre_completo,
           estado_cuenta = 'ACTIVO'
         RETURNING id`,
        [tenant.id, adminEmail, passHash, opts.adminName ?? `Administrador ${codigoOficial}`, `ADM-${codigoOficial}`]
      );
      const adminUserId = userRes.rows[0].id;
      const roleRow = await client.query(`SELECT id FROM roles WHERE codigo_rol = 'ADMIN' LIMIT 1`);
      if (roleRow.rowCount === 0) {
        throw new Error('No existe el rol ADMIN en tabla roles');
      }
      await client.query(
        `INSERT INTO usuario_roles (tenant_id, usuario_id, rol_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (usuario_id, rol_id) DO NOTHING`,
        [tenant.id, adminUserId, roleRow.rows[0].id]
      );
    }

    await client.query('COMMIT');
    return { tenant, facultadId, escuelaId, adminEmail };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  }
}

async function seedDemoHierarchy(client) {
  const defaultDemoPass = process.env.SGL_DEMO_ADMIN_PASSWORD ?? 'AdminSgl2026!';

  await client.query(
    `UPDATE tenants
     SET tipo_tenant = 'INSTITUCION', parent_tenant_id = NULL, subdominio = 'unsch'
     WHERE id = $1`,
    [ROOT_UNSCH_ID]
  );

  const specs = [
    {
      tipo: 'FACULTAD',
      slug: 'fimgc',
      subdominio: 'fimgc',
      parentSlug: 'unsch',
      codigoOficial: 'FIMGC',
      nombre: 'Facultad de Ingeniería de Minas, Geología y Civil',
      adminEmail: 'admin.fimgc@unsch.edu.pe',
      adminName: 'Administrador FIMGC',
      adminPassword: defaultDemoPass
    },
    {
      tipo: 'CARRERA',
      slug: 'sistemas',
      subdominio: 'sistemas',
      parentSlug: 'fimgc',
      codigoOficial: 'EPIS',
      nombre: 'Escuela Profesional de Ingeniería de Sistemas',
      facultadCodigo: 'FIMGC',
      facultadNombre: 'Facultad de Ingeniería de Minas, Geología y Civil',
      adminEmail: 'admin.sistemas@unsch.edu.pe',
      adminName: 'Administrador Sistemas (EPIS)',
      adminPassword: defaultDemoPass
    },
    {
      tipo: 'CARRERA',
      slug: 'civil',
      subdominio: 'civil',
      parentSlug: 'fimgc',
      codigoOficial: 'EPIC',
      nombre: 'Escuela Profesional de Ingeniería Civil',
      facultadCodigo: 'FIMGC',
      facultadNombre: 'Facultad de Ingeniería de Minas, Geología y Civil',
      adminEmail: 'admin.civil@unsch.edu.pe',
      adminName: 'Administrador Civil (EPIC)',
      adminPassword: defaultDemoPass
    },
    {
      tipo: 'FACULTAD',
      slug: 'fcsa',
      subdominio: 'fcsa',
      parentSlug: 'unsch',
      codigoOficial: 'FDCP',
      nombre: 'Facultad de Derecho y Ciencias Políticas',
      adminEmail: 'admin.fcsa@unsch.edu.pe',
      adminName: 'Administrador FDCP',
      adminPassword: defaultDemoPass
    },
    {
      tipo: 'CARRERA',
      slug: 'derecho',
      subdominio: 'derecho',
      parentSlug: 'fcsa',
      codigoOficial: 'EPD',
      nombre: 'Escuela Profesional de Derecho',
      facultadCodigo: 'FDCP',
      facultadNombre: 'Facultad de Derecho y Ciencias Políticas',
      adminEmail: 'admin.derecho@unsch.edu.pe',
      adminName: 'Administrador Derecho (EPD)',
      adminPassword: defaultDemoPass
    }
  ];

  const provisioned = [];
  for (const spec of specs) {
    provisioned.push(await provisionTenant(client, spec));
  }
  return provisioned;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error('DATABASE_URL no está definida');

  const client = new pg.Client({ connectionString: dbUrl });
  await client.connect();
  try {
    if (args['seed-demo-hierarchy']) {
      const results = await seedDemoHierarchy(client);
      console.log('✓ Jerarquía multi-tenant UNSCH -> Facultad -> Carrera aprovisionada:');
      for (const r of results) {
        console.log(
          `  - [${r.tenant.tipo_tenant}] ${r.tenant.slug} (${r.tenant.subdominio}.lab.unsch.edu.pe) -> tenantId=${r.tenant.id}, admin=${r.adminEmail}`
        );
      }
      return;
    }

    if (!args.slug || !args.nombre) {
      console.error(
        'Uso:\n' +
          '  node scripts/provision-career-tenant.mjs --seed-demo-hierarchy\n' +
          '  node scripts/provision-career-tenant.mjs --tipo CARRERA --slug <slug> --subdominio <sub> --parent <parent-slug> --codigo-oficial <COD> --nombre "<Nombre>" [--admin-email <correo@unsch.edu.pe>]'
      );
      process.exit(1);
    }

    const res = await provisionTenant(client, {
      tipo: args.tipo ?? 'CARRERA',
      slug: args.slug,
      subdominio: args.subdominio ?? args.slug,
      parentSlug: args.parent ?? 'unsch',
      codigoOficial: args['codigo-oficial'] ?? args.slug,
      nombre: args.nombre,
      adminEmail: args['admin-email'],
      adminPassword: args['admin-password'] ?? process.env.PROVISION_ADMIN_PASSWORD,
      adminName: args['admin-name']
    });
    console.log('✓ Tenant aprovisionado:', JSON.stringify(res));
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('✗ Error aprovisionando tenant:', err.message ?? err);
  process.exit(1);
});
