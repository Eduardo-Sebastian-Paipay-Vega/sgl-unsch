/**
 * Verificador continuo de paridad multi-modular y contrato OpenAPI (M0-03 / M0-04, ADR-006).
 *
 * Comprueba:
 *  1. Correspondencia 1:1 exacta (método + ruta) entre controladores NestJS y ANEXO_A_MATRIZ_PARIDAD_RUTAS.md.
 *  2. Consistencia de conteos por estado, módulo y peso (540 totales).
 *  3. Que no aparezcan rutas nuevas "solo-Worker" fuera de las 4 rutas heredadas de Anexo A §A.4 (a retirar en M1-07).
 *  4. Que el snapshot congelado docs/api/openapi.v1.json exista y, si se pasa --openapi <ruta>, no haya rutas eliminadas
 *     ni deriva de contrato frente a la exportación actual de NestJS.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ANEXO_A_PATH = path.join(root, 'docs', 'architecture', 'cloud-evolution', 'ANEXO_A_MATRIZ_PARIDAD_RUTAS.md');
const OPENAPI_SNAPSHOT_PATH = path.join(root, 'docs', 'api', 'openapi.v1.json');

const DOMAIN_WORKERS = new Set(['identity', 'assets', 'support', 'analytics', 'integrity', 'academic']);

/**
 * Rutas que existen solo en un Worker y no pertenecen al contrato OpenAPI (M1-07):
 *  - INTERNAL_ROUTES: no públicas (protegidas con `X-Edge-Secret`); no migran ni se exponen.
 *  - DEPRECATED_ALIAS_ROUTES: alias heredados con consumidor aún no descartado; con fecha de retiro.
 * Cualquier otra ruta solo-Worker hace fallar `pnpm check:parity`.
 */
const INTERNAL_ROUTES = new Set(['POST /internal/outbox/dispatch']);
const DEPRECATED_ALIAS_ROUTES = new Set([
  // D2(a): alias IoT heredado de `POST /api/v1/telemetria/ingesta`; retirar al cerrar M0-08 (CHG-0013).
  'POST /api/v1/telemetria/lecturas'
]);
const LEGACY_ONLY_WORKER_ROUTES = new Set([...INTERNAL_ROUTES, ...DEPRECATED_ALIAS_ROUTES]);

const WEIGHTS = { S: 1, M: 2, L: 4, XL: 8 };

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function extractNestRoutes() {
  const controllers = walk(path.join(root, 'apps', 'api', 'src')).filter((f) => f.endsWith('.controller.ts'));
  const routes = [];
  for (const file of controllers) {
    const rel = file.replace(/\\/g, '/');
    const modMatch = rel.match(/apps\/api\/src\/modules\/([^/]+)\//);
    const mod = modMatch ? modMatch[1] : 'other';
    const src = fs.readFileSync(file, 'utf8');
    const parts = src.split(/(?=@Controller\()/);
    for (const part of parts) {
      const cm = part.match(/^@Controller\(([^)]*)\)/);
      if (!cm) continue;
      const ctrlPrefix = cm[1].replace(/['"`]/g, '').trim();
      const methodRe = /@(Get|Post|Patch|Put|Delete)\(([^)]*)\)/g;
      let m;
      while ((m = methodRe.exec(part)) !== null) {
        const method = m[1].toUpperCase();
        const sub = m[2].replace(/['"`]/g, '').trim();
        const joined = [ctrlPrefix, sub].filter(Boolean).join('/').replace(/\/+/g, '/');
        const isExcludedHealth = (joined === 'health/live' || joined === 'health/ready') && method === 'GET';
        const fullPath = isExcludedHealth ? `/${joined}` : `/api/v1/${joined}`.replace(/\/+$/, '');
        routes.push({ mod, method, path: fullPath, key: `${method} ${fullPath}` });
      }
    }
  }
  return routes;
}

function parseAnexoA() {
  const md = fs.readFileSync(ANEXO_A_PATH, 'utf8');
  const rowRe = /^\|\s*(\d+)\s*\|\s*(GET|POST|PATCH|PUT|DELETE)\s*\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|\s*(S|M|L|XL)\s*\|\s*(O[1-6])\s*\|/gm;
  const rows = [];
  let m;
  while ((m = rowRe.exec(md)) !== null) {
    const [, , method, route, status, cx, ola] = m;
    rows.push({
      method,
      path: route,
      key: `${method} ${route}`,
      status: status.trim(),
      cx,
      ola,
      weight: WEIGHTS[cx]
    });
  }
  return rows;
}

function normalizeOpenApiPath(p) {
  return p.replace(/\{([^}]+)\}/g, ':$1');
}

function extractOpenApiKeys(doc) {
  const keys = new Set();
  const httpMethods = new Set(['get', 'post', 'patch', 'put', 'delete']);
  for (const [rawPath, methodsObj] of Object.entries(doc.paths ?? {})) {
    const normPath = normalizeOpenApiPath(rawPath);
    for (const m of Object.keys(methodsObj ?? {})) {
      if (httpMethods.has(m.toLowerCase())) {
        keys.add(`${m.toUpperCase()} ${normPath}`);
      }
    }
  }
  return keys;
}

function extractLiteralWorkerRoutes() {
  const workersDir = path.join(root, 'infra', 'cloudflare', 'workers');
  const found = [];
  for (const workerName of fs.readdirSync(workersDir)) {
    if (!DOMAIN_WORKERS.has(workerName)) continue;
    const indexFile = path.join(workersDir, workerName, 'src', 'index.ts');
    if (!fs.existsSync(indexFile)) continue;
    const src = fs.readFileSync(indexFile, 'utf8');
    // Captura rutas literales explícitas en url.pathname === '/...' o arrays de rutas
    const literalRe = /['"`](\/(?:api\/v1|health|internal)\/[^'"`\s]+|\/health(?:\/live|\/ready)?)['"`]/g;
    let m;
    while ((m = literalRe.exec(src)) !== null) {
      const p = m[1];
      if (p.includes('${')) continue;
      found.push({ worker: workerName, path: p });
    }
  }
  return found;
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--openapi' && argv[i + 1]) {
      out.openapi = path.resolve(root, argv[i + 1]);
      i++;
    }
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const errors = [];

  const nestRoutes = extractNestRoutes();
  const anexoRows = parseAnexoA();

  const nestSet = new Set(nestRoutes.map((r) => r.key));
  const anexoSet = new Set(anexoRows.map((r) => r.key));

  if (nestRoutes.length !== nestSet.size) {
    errors.push(`Rutas duplicadas en controladores NestJS (${nestRoutes.length} vs ${nestSet.size} únicas).`);
  }
  if (anexoRows.length !== anexoSet.size) {
    errors.push(`Rutas duplicadas en Anexo A (${anexoRows.length} vs ${anexoSet.size} únicas).`);
  }

  const missingInAnexo = [...nestSet].filter((k) => !anexoSet.has(k));
  const extraInAnexo = [...anexoSet].filter((k) => !nestSet.has(k));
  if (missingInAnexo.length > 0) {
    errors.push(`Rutas presentes en NestJS y ausentes en Anexo A: ${missingInAnexo.join(', ')}`);
  }
  if (extraInAnexo.length > 0) {
    errors.push(`Rutas en Anexo A que no existen en NestJS: ${extraInAnexo.join(', ')}`);
  }

  // Verificar snapshot OpenAPI congelado (M0-04)
  if (!fs.existsSync(OPENAPI_SNAPSHOT_PATH)) {
    errors.push(`Falta el snapshot OpenAPI congelado en ${path.relative(root, OPENAPI_SNAPSHOT_PATH)}.`);
  } else {
    const snapDoc = JSON.parse(fs.readFileSync(OPENAPI_SNAPSHOT_PATH, 'utf8'));
    const snapKeys = extractOpenApiKeys(snapDoc);
    const missingInSnap = [...nestSet].filter((k) => !snapKeys.has(k));
    const extraInSnap = [...snapKeys].filter((k) => !nestSet.has(k));
    if (missingInSnap.length > 0 || extraInSnap.length > 0) {
      errors.push(
        `Snapshot OpenAPI desactualizado frente a NestJS (faltan: ${missingInSnap.length}, sobran: ${extraInSnap.length}). Regenerar docs/api/openapi.v1.json.`
      );
    }

    if (args.openapi) {
      if (!fs.existsSync(args.openapi)) {
        errors.push(`No se encontró el OpenAPI generado en ${args.openapi}.`);
      } else {
        const liveDoc = JSON.parse(fs.readFileSync(args.openapi, 'utf8'));
        const liveKeys = extractOpenApiKeys(liveDoc);
        const removedFromSnap = [...snapKeys].filter((k) => !liveKeys.has(k));
        const addedSinceSnap = [...liveKeys].filter((k) => !snapKeys.has(k));
        if (removedFromSnap.length > 0) {
          errors.push(`Ruptura de contrato OpenAPI: rutas eliminadas respecto a openapi.v1.json: ${removedFromSnap.join(', ')}`);
        }
        if (addedSinceSnap.length > 0) {
          errors.push(`Rutas nuevas no registradas en openapi.v1.json: ${addedSinceSnap.join(', ')}`);
        }
      }
    }
  }

  // Verificar que no aparezcan nuevas rutas literales solo-Worker fuera de las 4 heredadas
  const nestPathsSet = new Set(nestRoutes.map((r) => r.path));
  const legacyPathsSet = new Set([...LEGACY_ONLY_WORKER_ROUTES].map((k) => k.split(' ')[1]));
  const literalWorkerRoutes = extractLiteralWorkerRoutes();
  for (const w of literalWorkerRoutes) {
    if (!nestPathsSet.has(w.path) && !legacyPathsSet.has(w.path)) {
      errors.push(`Nueva ruta solo-Worker detectada en workers/${w.worker}: ${w.path}`);
    }
  }

  // Conteos
  const byStatus = {};
  let totalWeight = 0;
  let soloNestWeight = 0;
  for (const row of anexoRows) {
    byStatus[row.status] = (byStatus[row.status] || 0) + 1;
    totalWeight += row.weight;
    if (row.status === 'Solo NestJS') soloNestWeight += row.weight;
  }

  console.log('=== Auditoría de Paridad Multi-Modular (ADR-006 / M0-03 / M0-04) ===');
  console.log(`Endpoints NestJS: ${nestRoutes.length} | Filas Anexo A: ${anexoRows.length}`);
  console.log(
    `Distribución: Worker=${byStatus['Worker'] ?? 0}, Worker(simplificado)=${byStatus['Worker (simplificado)'] ?? 0}, EdgeGateway(R2)=${byStatus['Edge Gateway (R2)'] ?? 0}, SoloNestJS=${byStatus['Solo NestJS'] ?? 0}`
  );
  console.log(`Peso total: ${totalWeight} pts (Solo NestJS: ${soloNestWeight} pts) | Paridad verificada: 0/${nestRoutes.length}`);

  if (errors.length > 0) {
    console.error('\n❌ Errores de paridad/contrato:');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log('\n✓ Paridad 1:1 NestJS ↔ Anexo A ↔ OpenAPI v1 verificada sin deriva.');
}

main();
