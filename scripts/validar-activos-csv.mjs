#!/usr/bin/env node
/**
 * SGL-UNSCH — Verificación previa (sin base de datos) del CSV para «Importar Lote» (RF-041).
 *
 * Desde el 11-dic-2026 el servidor también valida cada fila (422 IMPORT_ROW_ERRORS); este script reproduce esas reglas
 * (mismos códigos de error) para corregir el archivo antes de subirlo. Ejemplos en docs/deployment/ejemplos-importar-lote/.
 *
 * Uso: node scripts/validar-activos-csv.mjs ruta/activos.csv
 * Código de salida 0 = sin errores; 1 = hay errores.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseCsv } from './cargar-piloto.mjs';

const CATEGORIAS = ['COMPUTADORA', 'LAPTOP', 'SERVIDOR', 'MONITOR', 'PROYECTOR', 'SWITCH', 'ROUTER', 'ACCESS_POINT', 'IMPRESORA', 'UPS', 'IOT', 'PERIFERICO'];
const COLUMNAS = {
  codigoinstitucional: 'codigoInstitucional', codigopatrimonialsbn: 'codigoPatrimonialSbn', categoria: 'categoria',
  marca: 'marca', modelo: 'modelo', numeroserie: 'numeroSerie', posicionfisica: 'posicionFisica', fechaadquisicion: 'fechaAdquisicion'
};
/** Espejo de `normalizeSerial` (apps/api .../import-row-validation.ts) y de `fn_normalizar_serie` (RN-ACT-63). */
export function normalizarSerie(serie) {
  if (serie === null || serie === undefined) return null;
  const sinSeparadores = serie.replace(/[\s/-]/g, '').toUpperCase();
  if (['', 'SN', 'NA', 'SINSERIE'].includes(sinSeparadores)) return null;
  return serie.replace(/[\s-]/g, '').toUpperCase();
}

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valor;
}

/**
 * Valida las filas parseadas (la primera es la cabecera). Devuelve `errores` (texto para personas) y `detalle`
 * (`{ fila, columna, codigo, mensaje }`, mismos códigos que el servidor: `IMPORT_ERROR` de import-row-validation.ts).
 * `fila` cuenta la cabecera como 1.
 */
export function validarFilas(rows) {
  const [header = [], ...data] = rows;
  const detalle = [];
  const keys = header.map((h) => COLUMNAS[h.toLowerCase().replace(/[_\s]/g, '')] ?? null);
  for (const req of ['codigoInstitucional', 'categoria', 'marca', 'modelo']) {
    if (!keys.includes(req)) detalle.push({ fila: 1, columna: req, codigo: 'COLUMNA_FALTANTE', mensaje: `Falta la columna obligatoria ${req}` });
  }
  const codigos = new Map();
  const series = new Map();
  const sbns = new Map();
  data.forEach((cells, idx) => {
    const fila = idx + 2;
    const f = {};
    keys.forEach((k, i) => { if (k) f[k] = (cells[i] ?? '').trim(); });
    const e = (columna, codigo, mensaje) => detalle.push({ fila, columna, codigo, mensaje });
    const codigo = (f.codigoInstitucional ?? '').toUpperCase();
    if (!codigo) e('codigoInstitucional', 'CODIGO_VACIO', 'El código institucional es obligatorio.');
    else if (!/^[A-Z0-9][A-Z0-9-]{2,49}$/.test(codigo)) e('codigoInstitucional', 'CODIGO_FORMATO', `El código «${codigo}» no es válido: usa 3 a 50 letras mayúsculas, números o guiones, sin espacios.`);
    else if (codigos.has(codigo)) e('codigoInstitucional', 'CODIGO_DUPLICADO_ARCHIVO', `El código «${codigo}» ya aparece en la fila ${codigos.get(codigo)}.`);
    else codigos.set(codigo, fila);
    const categoria = (f.categoria ?? '').toUpperCase();
    if (!categoria) e('categoria', 'CATEGORIA_VACIA', 'La categoría es obligatoria.');
    else if (!CATEGORIAS.includes(categoria)) e('categoria', 'CATEGORIA_INVALIDA', `La categoría «${categoria}» no existe (${CATEGORIAS.join(', ')}).`);
    if (!f.marca) e('marca', 'MARCA_VACIA', 'La marca es obligatoria.');
    if (!f.modelo) e('modelo', 'MODELO_VACIO', 'El modelo es obligatorio.');
    if (f.codigoPatrimonialSbn) {
      if (!/^[0-9]{12}$/.test(f.codigoPatrimonialSbn)) e('codigoPatrimonialSbn', 'SBN_FORMATO', 'El código patrimonial SBN debe tener exactamente 12 dígitos.');
      else if (sbns.has(f.codigoPatrimonialSbn)) e('codigoPatrimonialSbn', 'SBN_DUPLICADO_ARCHIVO', `El código SBN «${f.codigoPatrimonialSbn}» ya aparece en la fila ${sbns.get(f.codigoPatrimonialSbn)}.`);
      else sbns.set(f.codigoPatrimonialSbn, fila);
    }
    const serie = normalizarSerie(f.numeroSerie);
    if (serie && f.marca) {
      const clave = `${f.marca.toUpperCase()}\u0000${serie}`;
      if (series.has(clave)) e('numeroSerie', 'SERIE_DUPLICADA_ARCHIVO', `La serie «${f.numeroSerie}» de la marca ${f.marca} ya aparece en la fila ${series.get(clave)}.`);
      else series.set(clave, fila);
    }
    if (f.fechaAdquisicion && !fechaValida(f.fechaAdquisicion)) e('fechaAdquisicion', 'FECHA_INVALIDA', 'La fecha de adquisición debe tener el formato AAAA-MM-DD y ser una fecha real.');
  });
  if (data.length === 0) detalle.push({ fila: 1, columna: '', codigo: 'ARCHIVO_VACIO', mensaje: 'El archivo no tiene filas de datos' });
  const errores = detalle.map((d) => (d.fila === 1 && !d.columna ? d.mensaje : `fila ${d.fila}: ${d.mensaje}`));
  return { filas: data.length, errores, detalle };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('Uso: node scripts/validar-activos-csv.mjs ruta/activos.csv');
    process.exit(2);
  }
  const { filas, errores } = validarFilas(parseCsv(fs.readFileSync(file, 'utf8')));
  if (errores.length) {
    console.error(`✗ ${errores.length} error(es) en ${filas} fila(s):\n  - ${errores.join('\n  - ')}`);
    process.exit(1);
  }
  console.log(`✓ ${filas} fila(s) válidas. Recuerde: los códigos y series tampoco deben existir ya en la base.`);
}
