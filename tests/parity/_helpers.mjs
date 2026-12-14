/** Utilidades de las pruebas de paridad: empaquetan fuentes TS (esbuild de wrangler) y las importan en Node. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const rootRequire = createRequire(path.join(root, 'package.json'));
const wranglerDir = fs.realpathSync(path.join(root, 'node_modules', 'wrangler'));
const esbuild = createRequire(path.join(wranglerDir, 'package.json'))('esbuild');

const pgStub = path.join(path.dirname(fileURLToPath(import.meta.url)), '_pg-stub.mjs');
const alias = {
  pg: pgStub,
  '@sgl-unsch/core-kernel': path.join(root, 'packages/core-kernel/src/index.ts'),
  '@sgl-unsch/integrity-core': path.join(root, 'packages/integrity-core/src/index.ts'),
  '@sgl-unsch/contracts': path.join(root, 'packages/contracts/src/index.ts')
};

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sgl-parity-'));
let counter = 0;

export async function bundleImport(entry, { format = 'esm', external = ['pg'], platform = 'neutral', absWorkingDir = root, stdin, realPg = false, minify = false, write = true, outfile: outOverride, conditions } = {}) {
  const outfile = outOverride ?? path.join(outDir, `b${counter++}.${format === 'cjs' ? 'cjs' : 'mjs'}`);
  const effectiveAlias = realPg ? Object.fromEntries(Object.entries(alias).filter(([k]) => k !== 'pg')) : alias;
  const result = await esbuild.build({
    ...(stdin ? { stdin } : { entryPoints: [path.isAbsolute(entry) ? entry : path.join(root, entry)] }),
    bundle: true,
    outfile,
    format,
    platform,
    mainFields: ['module', 'main'],
    conditions: conditions ?? ['workerd', 'worker', 'import', 'module'],
    alias: effectiveAlias,
    minify,
    metafile: true,
    external,
    absWorkingDir,
    logLevel: 'silent',
    target: 'es2022'
  });
  if (write === 'build-only') return { outfile, result };
  return import(pathToFileURL(outfile).href);
}

export { esbuild };

export { rootRequire };
