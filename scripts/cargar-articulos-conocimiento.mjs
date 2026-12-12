#!/usr/bin/env node
/**
 * SGL-UNSCH — Cargador revisable de artículos de la Base de Conocimientos (RF-073).
 *
 * Fuente: `database/seeds/conocimiento/articulos_piloto.json`. Cada artículo lleva `estado_revision`
 * (BORRADOR | APROBADO), `revisado_por` y `fecha_revision`. RN-MNT-27 exige que un técnico de nivel superior
 * apruebe cada artículo antes de publicarlo; el sistema aún no lo implementa, así que el cargador lo aplica:
 * solo inserta los APROBADOS (los BORRADOR se listan y se omiten).
 *
 * Uso (desde la raíz):
 *   node --env-file=.env scripts/cargar-articulos-conocimiento.mjs --listar        # sin base de datos
 *   node --env-file=.env scripts/cargar-articulos-conocimiento.mjs                 # ensayo: inserta y revierte
 *   node --env-file=.env scripts/cargar-articulos-conocimiento.mjs --apply         # confirma
 *   opciones: --archivo ruta.json  --permitir-remoto
 *
 * Seguridad: igual que cargar-piloto.mjs (ensayo por defecto, se niega a ejecutar contra una base no local
 * sin --permitir-remoto, no imprime DATABASE_URL). Idempotente por título. NO se ejecuta en producción sin
 * autorización del líder.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { arg, insertarArticulos, iniciarTransaccionTenant, resolverAutorAdmin, validarArticulos, verificarDestino } from './cargar-piloto.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ARCHIVO_POR_DEFECTO = path.join(rootDir, 'database', 'seeds', 'conocimiento', 'articulos_piloto.json');
export const ESTADOS_REVISION = ['BORRADOR', 'APROBADO'];

/** Lee el JSON y normaliza a la forma que usa el cargador (con `_fila` = posición 1-based). */
export function leerArticulosSeed(file = ARCHIVO_POR_DEFECTO) {
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(doc.articulos)) throw new Error('El archivo debe tener la propiedad «articulos» (arreglo).');
  return doc.articulos.map((a, i) => ({ ...a, _fila: i + 1 }));
}

/** Errores de validación: reglas RF-073 más las del flujo de revisión. */
export function validarSeed(articulos, archivo = 'articulos_piloto.json') {
  const errores = validarArticulos(articulos, archivo);
  for (const a of articulos) {
    if (!ESTADOS_REVISION.includes(a.estado_revision)) errores.push(`${archivo} #${a._fila}: estado_revision debe ser ${ESTADOS_REVISION.join(' | ')}`);
    if (a.estado_revision === 'APROBADO' && (!a.revisado_por || !/^\d{4}-\d{2}-\d{2}$/.test(a.fecha_revision ?? ''))) {
      errores.push(`${archivo} #${a._fila}: un artículo APROBADO requiere revisado_por y fecha_revision (AAAA-MM-DD) (RN-MNT-27)`);
    }
  }
  return errores;
}

export function separarPorEstado(articulos) {
  return {
    aprobados: articulos.filter((a) => a.estado_revision === 'APROBADO'),
    borradores: articulos.filter((a) => a.estado_revision !== 'APROBADO')
  };
}

/** Inserta (o ensaya) los artículos APROBADOS sobre un cliente `pg` conectado. */
export async function cargarArticulos(client, articulos, { apply = false } = {}) {
  const { aprobados, borradores } = separarPorEstado(articulos);
  try {
    await iniciarTransaccionTenant(client);
    const insertados = aprobados.length ? await insertarArticulos(client, aprobados, await resolverAutorAdmin(client)) : 0;
    await client.query(apply ? 'COMMIT' : 'ROLLBACK');
    return { insertados, omitidosBorrador: borradores.length, aprobados: aprobados.length };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

async function main() {
  const articulos = leerArticulosSeed(path.resolve(arg('--archivo') ?? ARCHIVO_POR_DEFECTO));
  const errores = validarSeed(articulos);
  if (errores.length) {
    console.error(`✗ ${errores.length} error(es):\n  - ${errores.join('\n  - ')}`);
    process.exit(1);
  }
  const { aprobados, borradores } = separarPorEstado(articulos);
  console.log(`${articulos.length} artículo(s): ${aprobados.length} APROBADO(s), ${borradores.length} BORRADOR (se omiten hasta su revisión).`);
  if (process.argv.includes('--listar')) {
    for (const a of articulos) console.log(`  #${a._fila} [${a.estado_revision}] ${a.categoria_falla} · ${a.titulo}`);
    return;
  }
  const apply = process.argv.includes('--apply');
  verificarDestino(process.env.DATABASE_URL, { permitirRemoto: process.argv.includes('--permitir-remoto') });
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const r = await cargarArticulos(client, articulos, { apply });
    console.log(apply ? '✓ Carga APLICADA:' : '· ENSAYO (todo revertido). Se habría cargado:', JSON.stringify(r));
    if (!apply) console.log('  Repita con --apply para confirmar.');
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
