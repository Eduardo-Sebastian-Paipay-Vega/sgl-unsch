/**
 * Verificador de compatibilidad de `apps/web` para despliegue en Cloudflare Workers / vinext (IMP-19).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webSrc = path.join(root, 'apps', 'web', 'src');
const webApp = path.join(webSrc, 'app');

const INCOMPATIBLE_NODE_IMPORTS = [
  /from\s+['"](node:)?(fs|child_process|net|tls|dgram|cluster|worker_threads)['"]/,
  /require\(\s*['"](node:)?(fs|child_process|net|tls|dgram|cluster|worker_threads)['"]\s*\)/
];

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

const files = walk(webSrc);
const incompatible = [];
let nextImageCount = 0;
let pageCount = 0;

for (const f of files) {
  if (path.basename(f) === 'page.tsx') pageCount++;
  const content = fs.readFileSync(f, 'utf8');
  if (content.includes("from 'next/image'") || content.includes('from "next/image"')) {
    nextImageCount++;
  }
  for (const re of INCOMPATIBLE_NODE_IMPORTS) {
    if (re.test(content)) {
      incompatible.push(path.relative(root, f));
    }
  }
}

const hasMiddleware = fs.existsSync(path.join(webSrc, 'middleware.ts'));
if (!hasMiddleware) {
  console.error('✗ Falta apps/web/src/middleware.ts');
  process.exit(1);
}
if (pageCount < 45) {
  console.error(`✗ Se esperaban al menos 45 páginas page.tsx y hay ${pageCount}`);
  process.exit(1);
}
if (incompatible.length > 0) {
  console.error(`✗ Imports incompatibles con workerd en: ${incompatible.join(', ')}`);
  process.exit(1);
}

console.log(
  `✓ apps/web compatible con Cloudflare Workers/vinext: ${pageCount} páginas, middleware.ts presente, 0 imports Node bloqueantes (usos de next/image: ${nextImageCount} — configurar images.unoptimized o Cloudflare Images al empaquetar).`
);
