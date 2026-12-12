#!/usr/bin/env node
// Lighthouse móvil reproducible (P8). No se ejecuta en CI ni desde el repositorio por defecto:
// requiere Chrome/Chromium instalado y red hacia el sitio medido.
// Uso:
//   node scripts/lighthouse-movil.mjs --url https://paipay.org/ [--corridas 5] [--salida lighthouse-out]
// Perfil fijo (Moto G Power emulado, 4G lento simulado, CPU x4), igual que el predeterminado de
// Lighthouse 12; la versión se fija para que las corridas sean comparables entre sí.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { extraerMetricas, resumirCorridas, valorar } from './lib/lighthouse.mjs';

const LIGHTHOUSE = 'lighthouse@12.8.2';

function argumentos(argv) {
  const out = { corridas: 5, salida: 'lighthouse-out', url: '' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--url') out.url = argv[++i] ?? '';
    else if (argv[i] === '--corridas') out.corridas = Number(argv[++i]);
    else if (argv[i] === '--salida') out.salida = argv[++i] ?? out.salida;
    else throw new Error(`Argumento desconocido: ${argv[i]}`);
  }
  return out;
}

const args = argumentos(process.argv.slice(2));
if (!/^https?:\/\//.test(args.url)) {
  console.error('Uso: node scripts/lighthouse-movil.mjs --url https://... [--corridas 5] [--salida lighthouse-out]');
  process.exit(2);
}
if (!Number.isInteger(args.corridas) || args.corridas < 1 || args.corridas > 15) throw new Error('--corridas debe ser un entero entre 1 y 15');

fs.mkdirSync(args.salida, { recursive: true });
const corridas = [];
for (let i = 1; i <= args.corridas; i++) {
  const archivo = path.join(args.salida, `corrida-${i}.json`);
  const r = spawnSync(
    'npx',
    [
      '--yes', LIGHTHOUSE, args.url,
      '--form-factor=mobile', '--throttling-method=simulate',
      '--only-categories=performance', '--output=json', `--output-path=${archivo}`,
      '--chrome-flags=--headless=new --no-sandbox', '--quiet'
    ],
    { stdio: 'inherit', shell: process.platform === 'win32' }
  );
  if (r.status !== 0) throw new Error(`Lighthouse fallo en la corrida ${i} (codigo ${r.status}).`);
  corridas.push(extraerMetricas(JSON.parse(fs.readFileSync(archivo, 'utf8'))));
}

const resumen = { url: args.url, fecha: new Date().toISOString(), lighthouse: LIGHTHOUSE, ...resumirCorridas(corridas) };
resumen.valoracion = valorar(resumen.mediana);
fs.writeFileSync(path.join(args.salida, 'resumen.json'), `${JSON.stringify(resumen, null, 2)}\n`);
console.log(JSON.stringify(resumen, null, 2));
