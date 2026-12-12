#!/usr/bin/env node
/**
 * SGL-UNSCH — Verificación previa (sin base de datos) del CSV para «Importar Lote» (RF-041).
 *
 * La prevalidación del servidor hoy solo comprueba la forma del JSON; los errores de datos
 * (categoría inexistente, código duplicado, SBN mal formado) aparecen recién al confirmar y revierten
 * todo el lote. Este script los detecta antes, con las mismas reglas de la BD y del asistente web.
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
const SERIE_NULA = ['S/N', 'N/A', 'SN', 'NA', '-'];

export function validarFilas(rows) {
  const [header, ...data] = rows;
  const errores = [];
  const keys = header.map((h) => COLUMNAS[h.toLowerCase().replace(/[_\s]/g, '')] ?? null);
  for (const req of ['codigoInstitucional', 'categoria', 'marca', 'modelo']) {
    if (!keys.includes(req)) errores.push(`Falta la columna obligatoria ${req}`);
  }
  const codigos = new Map();
  const series = new Map();
  const sbns = new Map();
  data.forEach((cells, idx) => {
    const fila = idx + 2;
    const f = {};
    keys.forEach((k, i) => { if (k) f[k] = (cells[i] ?? '').trim(); });
    const e = (m) => errores.push(`fila ${fila}: ${m}`);
    const codigo = (f.codigoInstitucional ?? '').toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{2,49}$/.test(codigo)) e(`codigoInstitucional «${f.codigoInstitucional}» inválido (A-Z, 0-9 y guion; 3 a 50 caracteres)`);
    else if (codigos.has(codigo)) e(`codigoInstitucional ${codigo} repetido (primera vez en fila ${codigos.get(codigo)})`);
    else codigos.set(codigo, fila);
    if (!CATEGORIAS.includes((f.categoria ?? '').toUpperCase())) e(`categoria «${f.categoria}» no existe (${CATEGORIAS.join(', ')})`);
    if (!f.marca) e('marca vacía');
    if (!f.modelo) e('modelo vacío');
    const serie = f.numeroSerie && !SERIE_NULA.includes(f.numeroSerie.toUpperCase()) ? f.numeroSerie : '';
    if (serie) {
      if (series.has(serie.toLowerCase())) e(`numeroSerie ${serie} repetido (primera vez en fila ${series.get(serie.toLowerCase())})`);
      else series.set(serie.toLowerCase(), fila);
    }
    if (f.codigoPatrimonialSbn) {
      if (!/^[0-9]{12}$/.test(f.codigoPatrimonialSbn)) e('codigoPatrimonialSbn debe tener exactamente 12 dígitos');
      else if (sbns.has(f.codigoPatrimonialSbn)) e(`codigoPatrimonialSbn ${f.codigoPatrimonialSbn} repetido`);
      else sbns.set(f.codigoPatrimonialSbn, fila);
    }
    if (f.fechaAdquisicion && !(/^\d{4}-\d{2}-\d{2}$/.test(f.fechaAdquisicion) && !Number.isNaN(Date.parse(f.fechaAdquisicion)))) e('fechaAdquisicion debe ser AAAA-MM-DD');
  });
  if (data.length === 0) errores.push('El archivo no tiene filas de datos');
  return { filas: data.length, errores };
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
