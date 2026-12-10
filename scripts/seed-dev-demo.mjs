#!/usr/bin/env node
/**
 * SGL-UNSCH — Semilla idempotente de desarrollo / UAT para PostgreSQL 16+.
 *
 * Lee DATABASE_URL desde `.env` (o entorno) y carga:
 *  1) `database/seeds/01_catalogo_institucional.sql` (roles y facultades UNSCH)
 *  2) Tipos de laboratorio, escuela EPIS, laboratorios LAB-IS-01 / LAB-IS-02, puesto PC-01
 *  3) Activo semilla UNSCH-PAT-001 (SBN 740899500001, QR `qr-unsch-demo-token-001`)
 *  4) Los 6 usuarios canónicos (P-03) con hash scrypt y sus ámbitos en `ambitos_usuario`.
 *  5) Datos de demostración (mock) de todos los módulos: `database/seeds/02_datos_demo.sql`,
 *     4 usuarios demo adicionales y los ámbitos de laboratorio de cada responsable/técnico.
 *
 * `pnpm db:seed`          → base + datos de demostración
 * `pnpm db:seed -- --base` → solo la base (sin datos de demostración)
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

const TENANT_ID = '00000000-0000-4000-8000-000000000001';
const IDS = {
  adminId: '10000000-0000-4000-8000-000000000001',
  techId: '10000000-0000-4000-8000-000000000002',
  labRespId: '10000000-0000-4000-8000-000000000003',
  facRespId: '10000000-0000-4000-8000-000000000004',
  docenteId: '10000000-0000-4000-8000-000000000005',
  estudianteId: '10000000-0000-4000-8000-000000000006',
  lab1Id: '20000000-0000-4000-8000-000000000001',
  lab2Id: '20000000-0000-4000-8000-000000000002',
  puesto1Id: '21000000-0000-4000-8000-000000000001',
  escuelaId: '30000000-0000-4000-8000-000000000001',
  assetId: '50000000-0000-4000-8000-000000000001',
  tech2Id: '10000000-0000-4000-8000-000000000007',
  labResp2Id: '10000000-0000-4000-8000-000000000008',
  labResp3Id: '10000000-0000-4000-8000-000000000009',
  docente2Id: '10000000-0000-4000-8000-00000000000a'
};

const WITH_DEMO = !process.argv.includes('--base');

/** Ámbitos de laboratorio de los usuarios sobre los laboratorios de la demo (por código de sala). */
const DEMO_LAB_SCOPES = {
  'tecnico@unsch.edu.pe': ['LAB-IS-01', 'LAB-IS-02', 'LAB-IS-03', 'DEP-IS-01'],
  'tecnico2@unsch.edu.pe': ['LAB-IS-01', 'LAB-IQ-01', 'LAB-BIO-01', 'LAB-IC-01'],
  'resplab@unsch.edu.pe': ['LAB-IS-01', 'LAB-IS-02', 'LAB-IS-03', 'DEP-IS-01'],
  'resplab2@unsch.edu.pe': ['LAB-IQ-01', 'LAB-BIO-01'],
  'resplab3@unsch.edu.pe': ['LAB-IC-01'],
  'docente@unsch.edu.pe': ['LAB-IS-01', 'LAB-IS-02', 'LAB-IS-03'],
  'docente2@unsch.edu.pe': ['LAB-IS-03', 'LAB-IQ-01', 'LAB-BIO-01'],
  'estudiante@unsch.edu.pe': ['LAB-IS-01', 'LAB-IS-02']
};

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${Buffer.from(derived).toString('hex')}`;
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error('DATABASE_URL no está definida');

  const client = new pg.Client({ connectionString: dbUrl });
  await client.connect();

  try {
    await client.query(`SELECT set_config('app.tenant_bypass', '1', false), set_config('app.tenant_id', $1, false)`, [TENANT_ID]);

    const seedSql = fs
      .readFileSync(path.join(rootDir, 'database', 'seeds', '01_catalogo_institucional.sql'), 'utf8')
      .replace(/^\uFEFF/, '');
    await client.query(seedSql);

    // Asegurar los 6 roles canónicos (P-03) tras 01_catalogo_institucional.sql
    await client.query(`
      INSERT INTO roles (codigo_rol, nombre, descripcion) VALUES
        ('DOCENTE', 'Docente Universitario', 'Auto-registro @unsch.edu.pe: reservas, prácticas e incidencias'),
        ('ESTUDIANTE', 'Estudiante Universitario', 'Auto-registro @unsch.edu.pe: Open Lab y consulta de disponibilidad')
      ON CONFLICT (codigo_rol) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion
    `);

    // Tipos de laboratorio
    await client.query(`
      INSERT INTO tipos_laboratorio (codigo, nombre) VALUES
        ('COMPUTO', 'Laboratorio de Cómputo y Redes'),
        ('QUIMICA', 'Laboratorio de Química'),
        ('BIOMEDICO', 'Laboratorio Biomédico'),
        ('FISICA', 'Laboratorio de Física'),
        ('CIVIL', 'Laboratorio de Ingeniería Civil')
      ON CONFLICT (codigo) DO NOTHING
    `);

    // Facultad FIMGC y escuela EPIS
    const facRes = await client.query(
      `SELECT id FROM facultades WHERE codigo_oficial = 'FIMGC' LIMIT 1`
    );
    const facultadId = facRes.rows[0]?.id;
    if (!facultadId) throw new Error('No se encontró facultad FIMGC tras aplicar seeds');

    await client.query(
      `INSERT INTO escuelas (id, tenant_id, facultad_id, codigo_oficial, nombre, esta_activa)
       VALUES ($1, $2, $3, 'EPIS', 'Escuela Profesional de Ingeniería de Sistemas', true)
       ON CONFLICT (tenant_id, codigo_oficial) DO NOTHING`,
      [IDS.escuelaId, TENANT_ID, facultadId]
    );
    const escRow = await client.query(`SELECT id FROM escuelas WHERE tenant_id = $1 AND codigo_oficial = 'EPIS' LIMIT 1`, [TENANT_ID]);
    const escuelaId = escRow.rows[0].id;

    // Laboratorios y puesto
    await client.query(
      `INSERT INTO laboratorios (id, tenant_id, escuela_id, codigo_sala, nombre_lab, pabellon, piso, capacidad_puestos, tipo_ambiente, tipo_laboratorio, esta_activo)
       VALUES
         ($1, $2, $3, 'LAB-IS-01', 'Laboratorio de Redes y Telemática', 'H', '2', 30, 'LABORATORIO', 'COMPUTO', true),
         ($4, $2, $3, 'LAB-IS-02', 'Laboratorio de Sistemas', 'H', '3', 25, 'LABORATORIO', 'COMPUTO', true)
       ON CONFLICT (tenant_id, codigo_sala) DO NOTHING`,
      [IDS.lab1Id, TENANT_ID, escuelaId, IDS.lab2Id]
    );
    const labRow = await client.query(`SELECT id FROM laboratorios WHERE tenant_id = $1 AND codigo_sala = 'LAB-IS-01' LIMIT 1`, [TENANT_ID]);
    const lab1Id = labRow.rows[0].id;

    await client.query(
      `INSERT INTO puestos_trabajo (id, tenant_id, laboratorio_id, codigo_puesto, etiqueta, coordenada_x_2d, coordenada_y_2d, condicion)
       VALUES ($1, $2, $3, 'PC-01', 'Estación 01', 120, 80, 'HABILITADO')
       ON CONFLICT (laboratorio_id, codigo_puesto) DO NOTHING`,
      [IDS.puesto1Id, TENANT_ID, lab1Id]
    );

    // Activo semilla UNSCH-PAT-001
    await client.query(
      `INSERT INTO activos (
         id, tenant_id, codigo_institucional, codigo_patrimonial_sbn, categoria, marca, modelo,
         numero_serie, condicion_tecnica, disponibilidad, situacion_patrimonial,
         laboratorio_id, puesto_id, token_publico_qr
       ) VALUES (
         $1, $2, 'UNSCH-PAT-001', '740899500001', 'COMPUTADORA', 'Dell', 'OptiPlex 7010',
         'SN-UNSCH-PAT-001', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO',
         $3, $4, 'qr-unsch-demo-token-001'
       )
       ON CONFLICT (tenant_id, codigo_institucional) DO NOTHING`,
      [IDS.assetId, TENANT_ID, lab1Id, IDS.puesto1Id]
    );

    // 6 usuarios canónicos
    const users = [
      { id: IDS.adminId, email: 'admin@unsch.edu.pe', pass: 'AdminSgl2026!', name: 'Administrador SGL', dni: '12345678', code: 'ADM001', role: 'ADMIN', scope: null },
      { id: IDS.techId, email: 'tecnico@unsch.edu.pe', pass: 'TechSgl2026!', name: 'Técnico Soporte', dni: '87654321', code: 'TEC001', role: 'TECNICO', scope: { lab: lab1Id } },
      { id: IDS.labRespId, email: 'resplab@unsch.edu.pe', pass: 'LabSgl2026!', name: 'Responsable Lab 1', dni: '22334455', code: 'LAB001', role: 'RESPONSABLE_LAB', scope: { lab: lab1Id } },
      { id: IDS.facRespId, email: 'respfac@unsch.edu.pe', pass: 'FacSgl2026!', name: 'Responsable Facultad 1', dni: '33445566', code: 'FAC001', role: 'RESPONSABLE_FACULTAD', scope: { fac: facultadId } },
      { id: IDS.docenteId, email: 'docente@unsch.edu.pe', pass: 'DocSgl2026!', name: 'Docente UNSCH', dni: '44556677', code: 'DOC001', role: 'DOCENTE', scope: { lab: lab1Id } },
      { id: IDS.estudianteId, email: 'estudiante@unsch.edu.pe', pass: 'EstSgl2026!', name: 'Estudiante UNSCH', dni: '55667788', code: '20210001', role: 'ESTUDIANTE', scope: { lab: lab1Id } }
    ];
    if (WITH_DEMO) {
      // Usuarios demo adicionales: sus ámbitos de laboratorio se asignan tras cargar 02_datos_demo.sql
      users.push(
        { id: IDS.tech2Id, email: 'tecnico2@unsch.edu.pe', pass: 'TechSgl2026!', name: 'Carlos Quispe Huamán', dni: '46281937', code: 'TEC002', role: 'TECNICO', scope: null },
        { id: IDS.labResp2Id, email: 'resplab2@unsch.edu.pe', pass: 'LabSgl2026!', name: 'María Gutiérrez Palomino', dni: '40917263', code: 'LAB002', role: 'RESPONSABLE_LAB', scope: null },
        { id: IDS.labResp3Id, email: 'resplab3@unsch.edu.pe', pass: 'LabSgl2026!', name: 'Jorge Cárdenas Vílchez', dni: '43570128', code: 'LAB003', role: 'RESPONSABLE_LAB', scope: null },
        { id: IDS.docente2Id, email: 'docente2@unsch.edu.pe', pass: 'DocSgl2026!', name: 'Rosa Mendoza Aronés', dni: '41785236', code: 'DOC002', role: 'DOCENTE', scope: null }
      );
    }

    for (const u of users) {
      const hash = await hashPassword(u.pass);
      await client.query(
        `INSERT INTO usuarios (id, tenant_id, email, password_hash, nombre_completo, dni, codigo_universitario, estado_cuenta)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVO')
         ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, estado_cuenta = 'ACTIVO'`,
        [u.id, TENANT_ID, u.email, hash, u.name, u.dni, u.code]
      );
      const uRow = await client.query(`SELECT id FROM usuarios WHERE email = $1`, [u.email]);
      const uid = uRow.rows[0].id;
      const rRow = await client.query(`SELECT id FROM roles WHERE codigo_rol = $1`, [u.role]);
      const rid = rRow.rows[0].id;
      await client.query(
        `INSERT INTO usuario_roles (usuario_id, rol_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [uid, rid]
      );
      if (u.scope?.fac) {
        const exists = await client.query(
          `SELECT 1 FROM ambitos_usuario WHERE usuario_id = $1 AND facultad_id = $2`,
          [uid, u.scope.fac]
        );
        if (exists.rowCount === 0) {
          await client.query(
            `INSERT INTO ambitos_usuario (usuario_id, facultad_id, laboratorio_id) VALUES ($1, $2, NULL)`,
            [uid, u.scope.fac]
          );
        }
      } else if (u.scope?.lab) {
        const exists = await client.query(
          `SELECT 1 FROM ambitos_usuario WHERE usuario_id = $1 AND laboratorio_id = $2`,
          [uid, u.scope.lab]
        );
        if (exists.rowCount === 0) {
          await client.query(
            `INSERT INTO ambitos_usuario (usuario_id, facultad_id, laboratorio_id) VALUES ($1, NULL, $2)`,
            [uid, u.scope.lab]
          );
        }
      }
    }

    if (WITH_DEMO) {
      const demoSql = fs
        .readFileSync(path.join(rootDir, 'database', 'seeds', '02_datos_demo.sql'), 'utf8')
        .replace(/^\uFEFF/, '');
      await client.query(demoSql);

      for (const [email, labCodes] of Object.entries(DEMO_LAB_SCOPES)) {
        await client.query(
          `INSERT INTO ambitos_usuario (usuario_id, laboratorio_id)
           SELECT u.id, l.id
             FROM usuarios u
             JOIN laboratorios l ON l.tenant_id = $1 AND l.codigo_sala = ANY($3::text[])
            WHERE u.email = $2
           ON CONFLICT DO NOTHING`,
          [TENANT_ID, email, labCodes]
        );
      }
    }

    const counts = await client.query(`
      SELECT
        (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public') AS tablas,
        (SELECT count(*)::int FROM usuarios) AS usuarios,
        (SELECT count(*)::int FROM roles) AS roles,
        (SELECT count(*)::int FROM laboratorios) AS laboratorios,
        (SELECT count(*)::int FROM activos) AS activos,
        (SELECT count(*)::int FROM tickets_incidencia) AS incidencias,
        (SELECT count(*)::int FROM ordenes_mantenimiento_preventivo) AS preventivos,
        (SELECT count(*)::int FROM grupos_practica) AS grupos,
        (SELECT count(*)::int FROM sesiones_practica) AS sesiones,
        (SELECT count(*)::int FROM lecturas_iot_ambiental) AS lecturas_iot
    `);
    console.log('✓ Semilla dev/UAT aplicada:', JSON.stringify(counts.rows[0]));
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('✗ Error en seed-dev-demo:', err);
  process.exit(1);
});
