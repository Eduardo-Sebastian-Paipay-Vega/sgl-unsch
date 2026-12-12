/**
 * Pruebas automáticas (node:test, sin base de datos real) de la carga piloto:
 *   - scripts/cargar-piloto.mjs        (parser CSV, validación, ensayo y --apply con un cliente `pg` simulado)
 *   - scripts/cargar-articulos-conocimiento.mjs y la semilla database/seeds/conocimiento/articulos_piloto.json
 *   - scripts/validar-activos-csv.mjs  con los CSV de docs/deployment/ejemplos-importar-lote/
 *
 * El «Postgres» es un doble en memoria (FakeDb) con transacciones (snapshot/rollback) e idempotencia por
 * `WHERE NOT EXISTS`. NUNCA abre conexiones reales ni usa credenciales. Las pruebas de CLI usan URLs ficticias.
 *
 * Uso: node --test scripts/test-piloto.mjs   (o `pnpm test:piloto`)
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  cargarPiloto, escribirCredenciales, generarPassword, leerCsv, leerPlantillas, parseCsv, validarPlantillas, verificarDestino
} from './cargar-piloto.mjs';
import { ARCHIVO_POR_DEFECTO, cargarArticulos, leerArticulosSeed, separarPorEstado, validarSeed } from './cargar-articulos-conocimiento.mjs';
import { validarFilas } from './validar-activos-csv.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plantillas = path.join(root, 'docs', 'deployment', 'plantillas-piloto');
const ejemplos = path.join(root, 'docs', 'deployment', 'ejemplos-importar-lote');
// Valor ficticio armado por partes para no parecer un secreto en el código fuente.
const SECRETO = ['Falso', 'Secreto', '123'].join('');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sgl-piloto-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

/** Doble en memoria de las tablas que toca el cargador. */
class FakeDb {
  constructor({ conAdmin = true, tenantOk = true } = {}) {
    this.n = 0;
    this.tenantOk = tenantOk;
    this.state = { facultades: [], escuelas: [], labs: [], roles: [], usuarios: [], usuarioRoles: [], ambitos: [], responsables: [], articulos: [] };
    for (const r of ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']) this.state.roles.push({ id: this.id(), codigo: r });
    this.state.facultades.push({ id: this.id(), codigo: 'FIMGC' }); // viene del seed 01_catalogo_institucional.sql
    if (conAdmin) {
      const admin = { id: this.id(), email: 'admin@unsch.edu.pe' };
      this.state.usuarios.push(admin);
      this.state.usuarioRoles.push({ usuario: admin.id, rol: this.state.roles[0].id });
    }
    this.log = [];
    this.snapshot = null;
  }

  id() { return `id-${++this.n}`; }

  async query(sql, params = []) {
    const q = sql.replace(/\s+/g, ' ').trim();
    this.log.push(q.split(' ').slice(0, 3).join(' '));
    const s = this.state;
    const rows = (r) => ({ rows: r, rowCount: r.length });
    const ins = (arr, row, existe) => { if (existe) return { rows: [], rowCount: 0 }; arr.push(row); return { rows: [row], rowCount: 1 }; };
    if (q === 'BEGIN') { this.snapshot = structuredClone(s); return rows([]); }
    if (q === 'COMMIT') { this.snapshot = null; return rows([]); }
    if (q === 'ROLLBACK') { if (this.snapshot) this.state = this.snapshot; this.snapshot = null; return rows([]); }
    if (q.startsWith('SELECT set_config')) return rows([{ set_config: params[0] }]);
    if (q.startsWith('SELECT tipo_tenant')) return rows(this.tenantOk ? [{ tipo_tenant: 'INSTITUCION' }] : []);
    if (q.startsWith('INSERT INTO facultades')) return ins(s.facultades, { id: this.id(), codigo: params[1], nombre: params[2] }, s.facultades.some((f) => f.codigo === params[1]));
    if (q.startsWith('SELECT id FROM facultades')) return rows(s.facultades.filter((f) => f.codigo === params[1]));
    if (q.startsWith('INSERT INTO escuelas')) return ins(s.escuelas, { id: this.id(), facultad: params[1], codigo: params[2] }, s.escuelas.some((e) => e.codigo === params[2]));
    if (q.startsWith('SELECT id FROM escuelas')) return rows(s.escuelas.filter((e) => e.codigo === params[1]));
    if (q.startsWith('INSERT INTO laboratorios')) return ins(s.labs, { id: this.id(), escuela: params[1], codigo: params[2], tipoAmbiente: params[7], capacidad: params[6] }, s.labs.some((l) => l.codigo === params[2]));
    if (q.startsWith('SELECT id FROM laboratorios')) return rows(s.labs.filter((l) => l.codigo === params[1]));
    if (q.startsWith('SELECT id FROM roles')) return rows(s.roles.filter((r) => r.codigo === params[0]));
    if (q.startsWith('SELECT id FROM usuarios WHERE email')) return rows(s.usuarios.filter((u) => u.email === params[0]));
    if (q.startsWith('INSERT INTO usuarios')) {
      if (s.usuarios.some((u) => u.email === params[1])) throw new Error('duplicate key usuarios_email');
      const u = { id: this.id(), email: params[1], hash: params[2], nombre: params[3] };
      s.usuarios.push(u);
      return rows([{ id: u.id }]);
    }
    if (q.startsWith('INSERT INTO usuario_roles')) return ins(s.usuarioRoles, { usuario: params[0], rol: params[1] }, s.usuarioRoles.some((x) => x.usuario === params[0] && x.rol === params[1]));
    if (q.startsWith('INSERT INTO ambitos_usuario')) {
      const campo = q.includes('(usuario_id, facultad_id)') ? 'facultad' : 'laboratorio';
      return ins(s.ambitos, { usuario: params[0], [campo]: params[1] }, s.ambitos.some((a) => a.usuario === params[0] && a[campo] === params[1]));
    }
    if (q.startsWith('INSERT INTO laboratorio_responsables')) {
      const activo = s.responsables.filter((r) => r.lab === params[0]);
      return ins(s.responsables, { lab: params[0], usuario: params[1], doc: params[2], principal: activo.every((r) => !r.principal) }, activo.some((r) => r.usuario === params[1]));
    }
    if (q.startsWith('SELECT u.id FROM usuarios u')) {
      const admin = s.roles.find((r) => r.codigo === 'ADMIN');
      return rows(s.usuarioRoles.filter((x) => x.rol === admin.id).map((x) => ({ id: x.usuario })).slice(0, 1));
    }
    if (q.startsWith('INSERT INTO articulos_conocimiento')) return ins(s.articulos, { titulo: params[1], categoria: params[2], autor: params[5] }, s.articulos.some((a) => a.titulo === params[1]));
    throw new Error(`FakeDb: SQL no previsto: ${q.slice(0, 80)}`);
  }
}

const datosPlantillas = () => leerPlantillas(plantillas);
const vacio = (db) => Object.entries(db.state).every(([k, v]) => ['roles', 'facultades', 'usuarios', 'usuarioRoles'].includes(k) || v.length === 0);

/* ------------------------------ parser y lectura ------------------------------ */

test('parseCsv: BOM, separador ; , comillas con coma/salto/comilla doble', () => {
  assert.deepEqual(parseCsv('\uFEFFa;b;c\r\n1;"x;y";3\r\n'), [['a', 'b', 'c'], ['1', 'x;y', '3']]);
  assert.deepEqual(parseCsv('a,b\n"un ""texto"" con\nsalto",2\n\n'), [['a', 'b'], ['un "texto" con\nsalto', '2']]);
  assert.deepEqual(parseCsv(''), []);
});

test('leerCsv ignora comentarios # y archivos inexistentes; numera las filas contando cabecera y comentarios', () => {
  const f = path.join(tmp, 'c.csv');
  fs.writeFileSync(f, 'Codigo,Nombre\n# comentario\nA1,Uno\nA2,Dos\n');
  const filas = leerCsv(f);
  assert.deepEqual(filas.map((x) => [x._fila, x.codigo, x.nombre]), [[3, "A1", "Uno"], [4, "A2", "Dos"]]);
  assert.deepEqual(leerCsv(path.join(tmp, 'no-existe.csv')), []);
});

test('generarPassword: ≥ 12 caracteres con mayúscula, minúscula y dígito, y no se repite', () => {
  const a = generarPassword();
  assert.match(a, /[A-Z]/); assert.match(a, /[a-z]/); assert.match(a, /\d/);
  assert.ok(a.length >= 12);
  assert.notEqual(a, generarPassword());
});

/* ------------------------------ validación ------------------------------ */

test('las plantillas versionadas pasan la validación', () => {
  assert.deepEqual(validarPlantillas(datosPlantillas()), []);
});

test('validarPlantillas detecta cada tipo de defecto', () => {
  const d = datosPlantillas();
  const malos = {
    facultades: [{ _fila: 2, codigo_oficial: 'X', nombre: 'ab' }],
    escuelas: [{ _fila: 2, facultad_codigo: '', codigo_oficial: 'E', nombre: 'n' }],
    labs: [{ ...d.labs[0], _fila: 2, tipo_ambiente: 'SALON', tipo_laboratorio: 'MAGIA', capacidad_puestos: '-3', pabellon: '' }],
    usuarios: [
      { ...d.usuarios[0], _fila: 2, email: 'persona@gmail.com', rol: 'ADMIN' },
      { ...d.usuarios[1], _fila: 3, rol: 'RESPONSABLE_FACULTAD', facultad_codigos: '' },
      { ...d.usuarios[2], _fila: 4, laboratorio_codigos: '' }
    ],
    articulos: [
      { _fila: 2, titulo: 'corto', categoria_falla: 'FUEGO', sintomas: '', solucion_pasos: 'x' },
      { _fila: 3, titulo: 'Titulo valido repetido', categoria_falla: 'RED', sintomas: 's', solucion_pasos: 'La contraseña: 1234' },
      { _fila: 4, titulo: 'TITULO VALIDO REPETIDO', categoria_falla: 'RED', sintomas: 's', solucion_pasos: 'ok' }
    ]
  };
  const e = validarPlantillas(malos).join('\n');
  for (const fragmento of [
    'facultades.csv fila 2', 'escuelas.csv fila 2', 'tipo_ambiente debe ser', 'tipo_laboratorio debe ser', 'capacidad_puestos', 'faltan campos obligatorios',
    'email debe ser @unsch.edu.pe', 'catálogo cerrado', 'RESPONSABLE_FACULTAD requiere facultad_codigos', 'TECNICO requiere laboratorio_codigos',
    'más de 10 caracteres', 'categoria_falla debe ser', 'sintomas y solucion_pasos son obligatorios', 'contraseñas ni tokens', 'titulo repetido'
  ]) assert.ok(e.includes(fragmento), `falta el error «${fragmento}» en:\n${e}`);
});

test('el rol ADMIN o DOCENTE no puede cargarse desde usuarios_piloto.csv', () => {
  const d = datosPlantillas();
  for (const rol of ['ADMIN', 'DOCENTE', 'ESTUDIANTE', 'SUPERUSUARIO']) {
    assert.ok(validarPlantillas({ usuarios: [{ ...d.usuarios[0], rol }] }).some((m) => m.includes('catálogo cerrado')), rol);
  }
});

/* ------------------------------ destino seguro ------------------------------ */

test('verificarDestino: local permitido; remoto (Neon) se niega sin --permitir-remoto y no filtra la URL', () => {
  for (const url of ['postgres://localhost:5432/db', 'postgres://127.0.0.1/db', 'postgres://[::1]:5432/db']) assert.ok(verificarDestino(url));
  const remota = `postgres://sgl:${SECRETO}@ep-ejemplo-123.us-east-2.aws.neon.tech/sgl?sslmode=require`;
  assert.throws(() => verificarDestino(remota), (e) => /no es local/.test(e.message) && !e.message.includes(SECRETO) && !e.message.includes('neon.tech'));
  assert.equal(verificarDestino(remota, { permitirRemoto: true }), 'ep-ejemplo-123.us-east-2.aws.neon.tech');
  assert.throws(() => verificarDestino(undefined), /DATABASE_URL no está definida/);
  assert.throws(() => verificarDestino('esto no es una url'), (e) => /no es una URL válida/.test(e.message) && !e.message.includes('esto no es'));
});

/* ------------------------------ ensayo y --apply (cliente simulado) ------------------------------ */

test('ensayo: calcula el resumen, genera credenciales en memoria y REVIERTE todo', async () => {
  const db = new FakeDb();
  const d = datosPlantillas();
  const antes = structuredClone(db.state);
  const { resumen, credenciales } = await cargarPiloto(db, d, { apply: false });
  assert.deepEqual(resumen, {
    facultades: d.facultades.length, escuelas: d.escuelas.length, laboratorios: d.labs.length, usuarios: d.usuarios.length,
    ambitos: 1 + 2 * 2, custodios: 2, articulos: d.articulos.length
  });
  assert.equal(credenciales.length, d.usuarios.length);
  assert.deepEqual(db.state, antes, 'el estado debe quedar idéntico tras el ensayo');
  assert.ok(db.log.includes('ROLLBACK') && !db.log.includes('COMMIT'));
});

test('--apply: confirma, guarda hash scrypt (nunca la contraseña) y designa custodio principal', async () => {
  const db = new FakeDb();
  const d = datosPlantillas();
  const { resumen, credenciales } = await cargarPiloto(db, d, { apply: true });
  assert.ok(db.log.includes('COMMIT'));
  assert.equal(resumen.usuarios, 3);
  assert.equal(db.state.labs.length, 2);
  assert.equal(db.state.articulos.length, 13);
  const adminId = db.state.usuarios.find((u) => u.email === 'admin@unsch.edu.pe').id;
  assert.ok(db.state.articulos.every((a) => a.autor === adminId), 'autor = primer ADMIN');
  for (const c of credenciales) {
    const u = db.state.usuarios.find((x) => x.email === c.email);
    assert.match(u.hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    assert.ok(!u.hash.includes(c.password));
  }
  assert.equal(db.state.responsables.length, 2); // dos laboratorios para el RESPONSABLE_LAB con designación
  assert.ok(db.state.responsables.every((r) => r.principal && r.doc === 'RD-0000-2026-EJEMPLO'));
  const roles = db.state.usuarioRoles.filter((x) => x.usuario !== adminId).map((x) => db.state.roles.find((r) => r.id === x.rol).codigo).sort();
  assert.deepEqual(roles, ['RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']);
});

test('--apply es idempotente: la segunda corrida no inserta nada ni genera credenciales', async () => {
  const db = new FakeDb();
  const d = datosPlantillas();
  await cargarPiloto(db, d, { apply: true });
  const fotografia = structuredClone(db.state);
  const { resumen, credenciales } = await cargarPiloto(db, d, { apply: true });
  assert.deepEqual(Object.values(resumen), Object.values(resumen).map(() => 0));
  assert.deepEqual(credenciales, []);
  assert.deepEqual(db.state, fotografia);
});

test('una referencia inexistente aborta y deja la base intacta (rollback)', async () => {
  for (const [dato, mensaje] of [
    [{ escuelas: [{ _fila: 2, facultad_codigo: 'NOEXISTE', codigo_oficial: 'ZZ', nombre: 'Escuela Z' }] }, /facultad NOEXISTE no existe/],
    [{ labs: [{ ...datosPlantillas().labs[0], escuela_codigo: 'NOEXISTE' }] }, /escuela NOEXISTE no existe/],
    [{ usuarios: [{ ...datosPlantillas().usuarios[0], facultad_codigos: 'NOEXISTE' }] }, /facultad NOEXISTE no existe/],
    [{ usuarios: [{ ...datosPlantillas().usuarios[2], laboratorio_codigos: 'LAB-NO' }] }, /laboratorio LAB-NO no existe/]
  ]) {
    const db = new FakeDb();
    const antes = structuredClone(db.state);
    await assert.rejects(cargarPiloto(db, dato, { apply: true }), mensaje);
    assert.deepEqual(db.state, antes);
    assert.ok(!db.log.includes('COMMIT'));
  }
});

test('falla sin tenant institucional o sin ADMIN para los artículos, sin confirmar nada', async () => {
  const sinTenant = new FakeDb({ tenantOk: false });
  await assert.rejects(cargarPiloto(sinTenant, datosPlantillas(), { apply: true }), /tenant institucional/);
  const sinAdmin = new FakeDb({ conAdmin: false });
  const antes = structuredClone(sinAdmin.state);
  await assert.rejects(cargarPiloto(sinAdmin, { articulos: datosPlantillas().articulos }, { apply: true }), /usuario ADMIN/);
  assert.deepEqual(sinAdmin.state, antes);
});

test('escribirCredenciales escribe cabecera, escapa comas y no incluye otros datos', () => {
  const f = path.join(tmp, 'cred.csv');
  escribirCredenciales([{ email: 'a@unsch.edu.pe', rol: 'TECNICO', password: 'p,"q' }], f);
  assert.equal(fs.readFileSync(f, 'utf8'), 'email,rol,password_temporal\na@unsch.edu.pe,TECNICO,"p,""q"\n');
});

/* ------------------------------ CLI (sin conectar jamás) ------------------------------ */

const cli = (args, env) =>
  spawnSync(process.execPath, [path.join(root, 'scripts', 'cargar-piloto.mjs'), ...args], {
    encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH, ...env }
  });

test('CLI: --apply sin --dir, destino remoto y CSV defectuosos se rechazan antes de conectar y sin filtrar credenciales', () => {
  const remota = `postgres://sgl:${SECRETO}@ep-ejemplo.neon.tech/sgl`;
  const sinDir = cli(['--apply'], { DATABASE_URL: 'postgres://localhost:1/x' });
  assert.equal(sinDir.status, 1);
  assert.match(sinDir.stderr, /--apply exige --dir/);

  const remoto = cli([], { DATABASE_URL: remota });
  assert.equal(remoto.status, 1);
  assert.match(remoto.stderr, /no es local/);
  assert.ok(!(remoto.stdout + remoto.stderr).includes(SECRETO));

  const dir = path.join(tmp, 'malo');
  fs.cpSync(plantillas, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'usuarios_piloto.csv'), 'email,nombre_completo,dni,codigo_universitario,rol,facultad_codigos,laboratorio_codigos,documento_designacion\nx@gmail.com,Pepe Mal,,,ADMIN,,,\n');
  const malo = cli(['--dir', dir], { DATABASE_URL: 'postgres://localhost:1/x' });
  assert.equal(malo.status, 1);
  assert.match(malo.stderr, /error\(es\) en los CSV/);
  assert.match(malo.stderr, /email debe ser @unsch\.edu\.pe/);
  assert.ok(!malo.stderr.includes('ECONNREFUSED'), 'no debe intentar conectar si los CSV son inválidos');
});

/* ------------------------------ semilla y cargador de artículos ------------------------------ */

test('semilla de conocimiento: válida, sin secretos, una sola categoría por artículo y alineada con la plantilla CSV', () => {
  const seed = leerArticulosSeed();
  assert.deepEqual(validarSeed(seed), []);
  assert.equal(seed.length, 13);
  const csv = leerCsv(path.join(plantillas, 'articulos_conocimiento.csv'));
  assert.deepEqual(seed.map((a) => a.titulo), csv.map((a) => a.titulo), 'articulos_piloto.json y articulos_conocimiento.csv deben coincidir');
  assert.deepEqual(seed.map((a) => a.solucion_pasos), csv.map((a) => a.solucion_pasos));
  assert.ok(path.relative(root, ARCHIVO_POR_DEFECTO).startsWith('database'));
});

test('validarSeed exige revisión completa para APROBADO y estado válido', () => {
  const base = { _fila: 1, titulo: 'Titulo suficientemente largo', categoria_falla: 'RED', sintomas: 's', solucion_pasos: 'p' };
  assert.deepEqual(validarSeed([{ ...base, estado_revision: 'BORRADOR' }]), []);
  assert.deepEqual(validarSeed([{ ...base, estado_revision: 'APROBADO', revisado_por: 'Ing. Revisor', fecha_revision: '2026-12-11' }]), []);
  assert.match(validarSeed([{ ...base, estado_revision: 'APROBADO' }]).join(), /RN-MNT-27/);
  assert.match(validarSeed([{ ...base, estado_revision: 'PUBLICADO' }]).join(), /estado_revision debe ser/);
});

test('cargarArticulos: omite BORRADOR, inserta APROBADO solo con --apply y es idempotente', async () => {
  const seed = leerArticulosSeed().map((a) => ({ ...a }));
  const db = new FakeDb();
  const soloBorradores = await cargarArticulos(db, seed, { apply: true });
  assert.deepEqual(soloBorradores, { insertados: 0, omitidosBorrador: 13, aprobados: 0 });
  assert.equal(db.state.articulos.length, 0);

  seed[0] = { ...seed[0], estado_revision: 'APROBADO', revisado_por: 'Ing. Revisor', fecha_revision: '2026-12-11' };
  seed[1] = { ...seed[1], estado_revision: 'APROBADO', revisado_por: 'Ing. Revisor', fecha_revision: '2026-12-11' };
  assert.equal(separarPorEstado(seed).aprobados.length, 2);

  const ensayo = await cargarArticulos(db, seed, { apply: false });
  assert.deepEqual(ensayo, { insertados: 2, omitidosBorrador: 11, aprobados: 2 });
  assert.equal(db.state.articulos.length, 0, 'el ensayo revierte');

  assert.equal((await cargarArticulos(db, seed, { apply: true })).insertados, 2);
  assert.equal(db.state.articulos.length, 2);
  assert.equal((await cargarArticulos(db, seed, { apply: true })).insertados, 0);
  assert.equal(db.state.articulos.length, 2);
});

test('CLI cargar-articulos-conocimiento: --listar no necesita base de datos y el remoto se rechaza', () => {
  const script = path.join(root, 'scripts', 'cargar-articulos-conocimiento.mjs');
  const listar = spawnSync(process.execPath, [script, '--listar'], { encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH } });
  assert.equal(listar.status, 0, listar.stderr);
  assert.match(listar.stdout, /13 artículo\(s\): 0 APROBADO\(s\), 13 BORRADOR/);
  const remoto = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH, DATABASE_URL: `postgres://u:${SECRETO}@x.neon.tech/db` } });
  assert.equal(remoto.status, 1);
  assert.ok(!(remoto.stdout + remoto.stderr).includes(SECRETO));
});

/* ------------------------------ CSV de ejemplo de Importar Lote (RF-041) ------------------------------ */

test('CSV de ejemplo válidos no producen errores', () => {
  for (const f of ['activos_validos.csv', 'activos_validos_punto_y_coma.csv']) {
    const r = validarFilas(parseCsv(fs.readFileSync(path.join(ejemplos, f), 'utf8')));
    assert.deepEqual(r.errores, [], f);
    assert.ok(r.filas > 0);
  }
});

test('activos_defectuosos.csv produce exactamente los errores documentados (fila, columna, código)', () => {
  const esperado = JSON.parse(fs.readFileSync(path.join(ejemplos, 'activos_defectuosos.esperado.json'), 'utf8')).errores;
  const { detalle } = validarFilas(parseCsv(fs.readFileSync(path.join(ejemplos, 'activos_defectuosos.csv'), 'utf8')));
  assert.deepEqual(detalle.map(({ fila, columna, codigo }) => ({ fila, columna, codigo })), esperado);
});

test('validarFilas: cabecera incompleta, archivo vacío y series nulas repetidas', () => {
  assert.match(validarFilas(parseCsv('codigoInstitucional,categoria\nABC-001,LAPTOP')).errores.join(), /Falta la columna obligatoria marca/);
  assert.match(validarFilas(parseCsv('codigoInstitucional,categoria,marca,modelo')).errores.join(), /no tiene filas de datos/);
  const nulas = 'codigoInstitucional,categoria,marca,modelo,numeroSerie\nABC-001,LAPTOP,HP,X,S/N\nABC-002,LAPTOP,HP,X,sin serie\nABC-003,LAPTOP,HP,X,N/A';
  assert.deepEqual(validarFilas(parseCsv(nulas)).errores, []);
  const distintaMarca = 'codigoInstitucional,categoria,marca,modelo,numeroSerie\nABC-001,LAPTOP,HP,X,A-1\nABC-002,LAPTOP,Dell,X,a1';
  assert.deepEqual(validarFilas(parseCsv(distintaMarca)).errores, [], 'la misma serie en otra marca no es duplicado (uq_activos_marca_serie)');
});

test('CLI validar-activos-csv: código 0 con CSV válido, 1 con defectuoso, 2 sin argumento', () => {
  const run = (...a) => spawnSync(process.execPath, [path.join(root, 'scripts', 'validar-activos-csv.mjs'), ...a], { encoding: 'utf8', timeout: 20000 });
  assert.equal(run(path.join(ejemplos, 'activos_validos.csv')).status, 0);
  assert.equal(run(path.join(ejemplos, 'activos_defectuosos.csv')).status, 1);
  assert.equal(run().status, 2);
});
