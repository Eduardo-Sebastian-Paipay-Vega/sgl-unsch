#!/usr/bin/env node
/**
 * SGL-UNSCH — Carga inicial de la prueba piloto desde plantillas CSV.
 *
 * Registra, en este orden y de forma idempotente (no duplica ni pisa lo ya existente):
 *   1. facultades.csv                 → facultades
 *   2. escuelas.csv                   → escuelas profesionales
 *   3. laboratorios.csv               → laboratorios / depósitos
 *   4. usuarios_piloto.csv            → usuarios con SOLO los roles RESPONSABLE_FACULTAD,
 *                                       RESPONSABLE_LAB o TECNICO, sus ámbitos y, si traen
 *                                       `documento_designacion`, la designación de custodio (RF-006)
 *   5. articulos_conocimiento.csv     → artículos de la Base de Conocimientos (RF-073)
 *
 * Los activos NO se cargan aquí: se importan con «Importar Lote» (/activos/importar, RF-041).
 *
 * Uso (desde la raíz del repositorio):
 *   node --env-file=.env scripts/cargar-piloto.mjs                       # ensayo: valida y revierte
 *   node --env-file=.env scripts/cargar-piloto.mjs --apply               # aplica y escribe credenciales
 *   node --env-file=.env scripts/cargar-piloto.mjs --dir ruta/a/csv --salida credenciales.csv
 *
 * Seguridad:
 *   - Sin `--apply` todo se ejecuta dentro de una transacción que se REVIERTE (ensayo).
 *   - Si DATABASE_URL no apunta a localhost, se niega a ejecutar salvo `--permitir-remoto`.
 *   - Nunca imprime DATABASE_URL ni contraseñas. Las contraseñas temporales se generan al azar
 *     y solo se escriben en el archivo de credenciales (ignorado por Git); entréguelas por un
 *     canal seguro y pida el cambio en el primer ingreso.
 */
import { randomBytes, scrypt as scryptCb } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import pg from 'pg';

const scrypt = promisify(scryptCb);
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TENANT_ID = '00000000-0000-4000-8000-000000000001';
const ROLES_PILOTO = ['RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO'];
const AMBIENTES = ['LABORATORIO', 'DEPOSITO'];
const TIPOS_LAB = ['COMPUTO', 'BIOMEDICO', 'QUIMICA', 'FISICA', 'CIVIL'];
const CATEGORIAS_FALLA = ['HARDWARE', 'SOFTWARE', 'RED', 'ELECTRICA', 'INSTRUMENTAL', 'OTRA'];
const EMAIL_RE = /^[^\s@]+@unsch\.edu\.pe$/i;

/** Parser CSV con comillas dobles; separador `,` o `;` según la cabecera. */
export function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const first = clean.split(/\r?\n/, 1)[0] ?? '';
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

/** Devuelve filas como objetos; ignora las que empiezan con `#` (comentarios de la plantilla). */
export function leerCsv(file) {
  if (!fs.existsSync(file)) return [];
  const [header, ...data] = parseCsv(fs.readFileSync(file, 'utf8'));
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  // `_fila` cuenta la cabecera como 1 y también las líneas de comentario, para que coincida con lo que ve el usuario.
  return data
    .map((cells, i) => ({ cells, fila: i + 2 }))
    .filter(({ cells }) => !(cells[0] ?? '').startsWith('#'))
    .map(({ cells, fila }) => ({ _fila: fila, ...Object.fromEntries(keys.map((k, j) => [k, cells[j] ?? ''])) }));
}

export function generarPassword() {
  const base = randomBytes(12).toString('base64url').replace(/[-_]/g, 'x');
  return `${base}Aa1`; // garantiza mayúscula, minúscula y dígito
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${derived.toString('hex')}`; // mismo formato que password-hasher.ts
}

export function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Lee las cinco plantillas de un directorio (los archivos ausentes equivalen a listas vacías). */
export function leerPlantillas(dir) {
  return {
    facultades: leerCsv(path.join(dir, 'facultades.csv')),
    escuelas: leerCsv(path.join(dir, 'escuelas.csv')),
    labs: leerCsv(path.join(dir, 'laboratorios.csv')),
    usuarios: leerCsv(path.join(dir, 'usuarios_piloto.csv')),
    articulos: leerCsv(path.join(dir, 'articulos_conocimiento.csv'))
  };
}

/** Valida los artículos (RF-073 VAL-01/02). `archivo` solo se usa para el mensaje. */
export function validarArticulos(articulos, archivo = 'articulos_conocimiento.csv') {
  const errores = [];
  const err = (fila, msg) => errores.push(`${archivo} fila ${fila}: ${msg}`);
  const titulos = new Set();
  for (const a of articulos) {
    const titulo = a.titulo ?? '';
    if (titulo.length <= 10) err(a._fila, 'titulo debe tener más de 10 caracteres (RF-073 VAL-01)');
    if (titulo.length > 200) err(a._fila, 'titulo no puede superar 200 caracteres (VARCHAR(200))');
    if (titulos.has(titulo.toLowerCase())) err(a._fila, `titulo repetido en el archivo: «${titulo}»`);
    titulos.add(titulo.toLowerCase());
    if (!CATEGORIAS_FALLA.includes(a.categoria_falla)) err(a._fila, `categoria_falla debe ser ${CATEGORIAS_FALLA.join(' | ')}`);
    if (!a.sintomas || !a.solucion_pasos) err(a._fila, 'sintomas y solucion_pasos son obligatorios');
    if (/(contraseña|password|token|clave)\s*[:=]/i.test(`${a.sintomas} ${a.solucion_pasos}`)) err(a._fila, 'no incluya contraseñas ni tokens (RF-073 VAL-02)');
  }
  return errores;
}

/** Devuelve la lista de errores de validación de las plantillas (vacía si todo es correcto). */
export function validarPlantillas({ facultades = [], escuelas = [], labs = [], usuarios = [], articulos = [] }) {
  const errores = [];
  const err = (archivo, fila, msg) => errores.push(`${archivo} fila ${fila}: ${msg}`);
  for (const f of facultades) if (f.codigo_oficial.length < 2 || f.nombre.length < 3) err('facultades.csv', f._fila, 'codigo_oficial (≥2) y nombre (≥3) son obligatorios');
  for (const e of escuelas) if (!e.facultad_codigo || e.codigo_oficial.length < 2 || e.nombre.length < 3) err('escuelas.csv', e._fila, 'facultad_codigo, codigo_oficial y nombre son obligatorios');
  for (const l of labs) {
    if (!l.escuela_codigo || l.codigo_sala.length < 2 || l.nombre_lab.length < 3 || !l.pabellon || !l.piso) err('laboratorios.csv', l._fila, 'faltan campos obligatorios');
    if (!AMBIENTES.includes(l.tipo_ambiente)) err('laboratorios.csv', l._fila, `tipo_ambiente debe ser ${AMBIENTES.join(' | ')}`);
    if (l.tipo_laboratorio && !TIPOS_LAB.includes(l.tipo_laboratorio)) err('laboratorios.csv', l._fila, `tipo_laboratorio debe ser ${TIPOS_LAB.join(' | ')}`);
    if (!/^\d+$/.test(l.capacidad_puestos)) err('laboratorios.csv', l._fila, 'capacidad_puestos debe ser un entero ≥ 0');
  }
  for (const u of usuarios) {
    if (!EMAIL_RE.test(u.email)) err('usuarios_piloto.csv', u._fila, 'email debe ser @unsch.edu.pe');
    if (u.nombre_completo.length < 3) err('usuarios_piloto.csv', u._fila, 'nombre_completo obligatorio');
    if (!ROLES_PILOTO.includes(u.rol)) err('usuarios_piloto.csv', u._fila, `rol debe ser ${ROLES_PILOTO.join(' | ')} (catálogo cerrado)`);
    if (u.rol === 'RESPONSABLE_FACULTAD' && !u.facultad_codigos) err('usuarios_piloto.csv', u._fila, 'RESPONSABLE_FACULTAD requiere facultad_codigos');
    if (u.rol !== 'RESPONSABLE_FACULTAD' && !u.laboratorio_codigos) err('usuarios_piloto.csv', u._fila, `${u.rol} requiere laboratorio_codigos`);
  }
  errores.push(...validarArticulos(articulos));
  return errores;
}

/**
 * Comprueba que el destino sea local. Devuelve el host; lanza si es remoto sin `permitirRemoto`.
 * Nunca incluye la URL completa (ni credenciales) en el mensaje.
 */
export function verificarDestino(dbUrl, { permitirRemoto = false } = {}) {
  if (!dbUrl) throw new Error('DATABASE_URL no está definida (use node --env-file=.env).');
  let host;
  try {
    host = new URL(dbUrl).hostname;
  } catch {
    throw new Error('DATABASE_URL no es una URL válida.');
  }
  const esLocal = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(host);
  if (!esLocal && !permitirRemoto) {
    throw new Error('DATABASE_URL no es local. Por seguridad se niega a ejecutar; use --permitir-remoto solo si es intencional.');
  }
  return host;
}

const one = async (client, sql, params) => (await client.query(sql, params)).rows[0];

/** Inserta artículos de forma idempotente por título; devuelve cuántos se insertaron. */
export async function insertarArticulos(client, articulos, autorId) {
  let n = 0;
  for (const a of articulos) {
    const r = await client.query(
      `INSERT INTO articulos_conocimiento (tenant_id, titulo, categoria_falla, sintomas, solucion_pasos, autor_id)
       SELECT $1::uuid, $2::text, $3::text, $4::text, $5::text, $6::uuid
        WHERE NOT EXISTS (SELECT 1 FROM articulos_conocimiento WHERE tenant_id = $1 AND titulo = $2)`,
      [TENANT_ID, a.titulo, a.categoria_falla, a.sintomas, a.solucion_pasos, autorId]
    );
    n += r.rowCount;
  }
  return n;
}

/** Primer usuario ADMIN del tenant (autor de los artículos). */
export async function resolverAutorAdmin(client) {
  const autor = await one(
    client,
    `SELECT u.id FROM usuarios u JOIN usuario_roles ur ON ur.usuario_id = u.id JOIN roles r ON r.id = ur.rol_id
      WHERE r.codigo_rol = 'ADMIN' AND u.tenant_id = $1 ORDER BY u.creado_en LIMIT 1`,
    [TENANT_ID]
  );
  if (!autor) throw new Error('No hay un usuario ADMIN que figure como autor de los artículos.');
  return autor.id;
}

/** Abre la transacción y fija el tenant; verifica que exista el tenant institucional. */
export async function iniciarTransaccionTenant(client) {
  await client.query('BEGIN');
  await client.query("SELECT set_config('app.tenant_id', $1, true)", [TENANT_ID]);
  const tenant = await client.query('SELECT tipo_tenant FROM tenants WHERE id = $1', [TENANT_ID]);
  if (tenant.rows[0]?.tipo_tenant !== 'INSTITUCION') throw new Error('No existe el tenant institucional: ¿migraciones aplicadas?');
}

/**
 * Ejecuta la carga sobre un cliente `pg` ya conectado. Con `apply` confirma (COMMIT); sin él revierte (ROLLBACK).
 * Devuelve `{ resumen, credenciales }`; las contraseñas viven solo en memoria hasta que el llamador las escriba.
 */
export async function cargarPiloto(client, datos, { apply = false } = {}) {
  const { facultades = [], escuelas = [], labs = [], usuarios = [], articulos = [] } = datos;
  const resumen = { facultades: 0, escuelas: 0, laboratorios: 0, usuarios: 0, ambitos: 0, custodios: 0, articulos: 0 };
  const credenciales = [];
  try {
    await iniciarTransaccionTenant(client);
    const q = (sql, params) => one(client, sql, params);

    for (const f of facultades) {
      const r = await client.query(
        `INSERT INTO facultades (tenant_id, codigo_oficial, nombre)
         SELECT $1::uuid, $2::text, $3::text WHERE NOT EXISTS (SELECT 1 FROM facultades WHERE tenant_id = $1 AND codigo_oficial = $2)`,
        [TENANT_ID, f.codigo_oficial.toUpperCase(), f.nombre]
      );
      resumen.facultades += r.rowCount;
    }
    for (const e of escuelas) {
      const fac = await q('SELECT id FROM facultades WHERE tenant_id = $1 AND codigo_oficial = $2', [TENANT_ID, e.facultad_codigo.toUpperCase()]);
      if (!fac) throw new Error(`escuelas.csv fila ${e._fila}: facultad ${e.facultad_codigo} no existe`);
      const r = await client.query(
        `INSERT INTO escuelas (tenant_id, facultad_id, codigo_oficial, nombre)
         SELECT $1::uuid, $2::uuid, $3::text, $4::text WHERE NOT EXISTS (SELECT 1 FROM escuelas WHERE tenant_id = $1 AND codigo_oficial = $3)`,
        [TENANT_ID, fac.id, e.codigo_oficial.toUpperCase(), e.nombre]
      );
      resumen.escuelas += r.rowCount;
    }
    for (const l of labs) {
      const esc = await q('SELECT id FROM escuelas WHERE tenant_id = $1 AND codigo_oficial = $2', [TENANT_ID, l.escuela_codigo.toUpperCase()]);
      if (!esc) throw new Error(`laboratorios.csv fila ${l._fila}: escuela ${l.escuela_codigo} no existe`);
      const r = await client.query(
        `INSERT INTO laboratorios (tenant_id, escuela_id, codigo_sala, nombre_lab, pabellon, piso, capacidad_puestos,
                                   tipo_ambiente, tipo_laboratorio, es_multidisciplinario)
         SELECT $1::uuid, $2::uuid, $3::text, $4::text, $5::text, $6::text, $7::int, $8::text, $9::text, $10::boolean
          WHERE NOT EXISTS (SELECT 1 FROM laboratorios WHERE tenant_id = $1 AND codigo_sala = $3)`,
        [TENANT_ID, esc.id, l.codigo_sala.toUpperCase(), l.nombre_lab, l.pabellon, l.piso, Number(l.capacidad_puestos),
         l.tipo_ambiente, l.tipo_laboratorio || null, /^(si|sí|true|1)$/i.test(l.es_multidisciplinario)]
      );
      resumen.laboratorios += r.rowCount;
    }

    for (const u of usuarios) {
      const email = u.email.toLowerCase();
      const rol = await q('SELECT id FROM roles WHERE codigo_rol = $1', [u.rol]);
      if (!rol) throw new Error(`usuarios_piloto.csv fila ${u._fila}: el rol ${u.rol} no existe en la tabla roles`);
      let usr = await q('SELECT id FROM usuarios WHERE email = $1', [email]);
      if (!usr) {
        const password = generarPassword();
        usr = await q(
          `INSERT INTO usuarios (tenant_id, email, password_hash, nombre_completo, dni, codigo_universitario, estado_cuenta)
           VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVO') RETURNING id`,
          [TENANT_ID, email, await hashPassword(password), u.nombre_completo, u.dni || null, u.codigo_universitario || null]
        );
        credenciales.push({ email, rol: u.rol, password });
        resumen.usuarios++;
      }
      await client.query('INSERT INTO usuario_roles (usuario_id, rol_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [usr.id, rol.id]);

      for (const cod of u.facultad_codigos.split('|').map((s) => s.trim().toUpperCase()).filter(Boolean)) {
        const fac = await q('SELECT id FROM facultades WHERE tenant_id = $1 AND codigo_oficial = $2', [TENANT_ID, cod]);
        if (!fac) throw new Error(`usuarios_piloto.csv fila ${u._fila}: facultad ${cod} no existe`);
        const r = await client.query(
          `INSERT INTO ambitos_usuario (usuario_id, facultad_id) SELECT $1::uuid, $2::uuid
            WHERE NOT EXISTS (SELECT 1 FROM ambitos_usuario WHERE usuario_id = $1 AND facultad_id = $2)`,
          [usr.id, fac.id]
        );
        resumen.ambitos += r.rowCount;
      }
      for (const cod of u.laboratorio_codigos.split('|').map((s) => s.trim().toUpperCase()).filter(Boolean)) {
        const lab = await q('SELECT id FROM laboratorios WHERE tenant_id = $1 AND codigo_sala = $2', [TENANT_ID, cod]);
        if (!lab) throw new Error(`usuarios_piloto.csv fila ${u._fila}: laboratorio ${cod} no existe`);
        const r = await client.query(
          `INSERT INTO ambitos_usuario (usuario_id, laboratorio_id) SELECT $1::uuid, $2::uuid
            WHERE NOT EXISTS (SELECT 1 FROM ambitos_usuario WHERE usuario_id = $1 AND laboratorio_id = $2)`,
          [usr.id, lab.id]
        );
        resumen.ambitos += r.rowCount;
        if (u.rol === 'RESPONSABLE_LAB' && u.documento_designacion) {
          const c = await client.query(
            `INSERT INTO laboratorio_responsables (laboratorio_id, usuario_id, documento_designacion, es_principal)
             SELECT $1::uuid, $2::uuid, $3::text, NOT EXISTS (SELECT 1 FROM laboratorio_responsables WHERE laboratorio_id = $1 AND es_principal AND fecha_fin IS NULL)
              WHERE NOT EXISTS (SELECT 1 FROM laboratorio_responsables WHERE laboratorio_id = $1 AND usuario_id = $2 AND fecha_fin IS NULL)`,
            [lab.id, usr.id, u.documento_designacion]
          );
          resumen.custodios += c.rowCount;
        }
      }
    }

    if (articulos.length) resumen.articulos = await insertarArticulos(client, articulos, await resolverAutorAdmin(client));

    await client.query(apply ? 'COMMIT' : 'ROLLBACK');
    return { resumen, credenciales };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

/** Escribe las credenciales temporales (modo 0600). Devuelve la ruta. */
export function escribirCredenciales(credenciales, salida) {
  const lines = ['email,rol,password_temporal', ...credenciales.map((c) => [c.email, c.rol, c.password].map(csvEscape).join(','))];
  fs.writeFileSync(salida, `${lines.join('\n')}\n`, { mode: 0o600 });
  return salida;
}

async function main() {
  const apply = process.argv.includes('--apply');
  if (apply && !arg('--dir')) throw new Error('--apply exige --dir con la copia de las plantillas ya editada (las plantillas incluyen filas de ejemplo).');
  const dir = path.resolve(arg('--dir') ?? path.join(rootDir, 'docs', 'deployment', 'plantillas-piloto'));
  const dbUrl = process.env.DATABASE_URL;
  verificarDestino(dbUrl, { permitirRemoto: process.argv.includes('--permitir-remoto') });

  const datos = leerPlantillas(dir);
  const errores = validarPlantillas(datos);
  if (errores.length) {
    console.error(`✗ ${errores.length} error(es) en los CSV:\n  - ${errores.join('\n  - ')}`);
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: dbUrl });
  await client.connect();
  try {
    const { resumen, credenciales } = await cargarPiloto(client, datos, { apply });
    if (apply) {
      if (credenciales.length) {
        const salida = escribirCredenciales(credenciales, path.resolve(arg('--salida') ?? `credenciales-piloto-${new Date().toISOString().slice(0, 10)}.csv`));
        console.log(`✓ Credenciales temporales escritas en ${salida} (no se versiona; entréguelas por canal seguro).`);
      }
      console.log('✓ Carga APLICADA:', JSON.stringify(resumen));
    } else {
      console.log('· ENSAYO (sin cambios; todo revertido). Se habría cargado:', JSON.stringify(resumen));
      console.log('  Repita con --apply para confirmar.');
    }
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  });
}
