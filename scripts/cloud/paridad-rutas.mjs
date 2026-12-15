/**
 * Verificador continuo de paridad multi-modular y contrato OpenAPI (M0-03 / M0-04 / E0-04, ADR-006).
 *
 * Comprueba:
 *  1. Correspondencia 1:1 exacta (método + ruta) entre controladores NestJS y ANEXO_A_MATRIZ_PARIDAD_RUTAS.md.
 *  2. Correspondencia bidireccional entre el estado declarado en Anexo A y los manejadores reales en
 *     `infra/cloudflare/workers/<modulo>/src/` (incluidos parámetros `:id` y mapas `SIMPLIFIED_TABLE_MAP`).
 *  3. Que no aparezcan rutas nuevas "solo-Worker" ni delegaciones `NOT_IMPLEMENTED_HERE`.
 *  4. Que el snapshot congelado `docs/api/openapi.v1.json` exista y, si se pasa `--openapi <ruta>`, no haya
 *     ruptura ni deriva de contrato frente a la exportación actual de NestJS.
 *  5. Conteo real de "Paridad verificada" a partir de `docs/architecture/cloud-evolution/evidencias/<ola>/*.md`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEFAULT_ANEXO_A_PATH = path.join(root, 'docs', 'architecture', 'cloud-evolution', 'ANEXO_A_MATRIZ_PARIDAD_RUTAS.md');
const DEFAULT_EVIDENCIAS_DIR = path.join(root, 'docs', 'architecture', 'cloud-evolution', 'evidencias');
const OPENAPI_SNAPSHOT_PATH = path.join(root, 'docs', 'api', 'openapi.v1.json');

const DOMAIN_WORKERS = new Set(['identity', 'assets', 'support', 'analytics', 'integrity', 'academic']);
const WORKER_DECLARED_STATUSES = new Set(['Worker', 'Worker (simplificado)', 'Migrado']);

/**
 * Rutas que existen solo en un Worker y no pertenecen al contrato OpenAPI (M1-07):
 *  - INTERNAL_ROUTES: no públicas (protegidas con `X-Edge-Secret`); no migran ni se exponen.
 *  - DEPRECATED_ALIAS_ROUTES: alias heredados con consumidor aún no descartado; con fecha de retiro.
 */
const INTERNAL_ROUTES = new Set(['POST /internal/outbox/dispatch']);
const DEPRECATED_ALIAS_ROUTES = new Set(['POST /api/v1/telemetria/lecturas']);
const LEGACY_ONLY_WORKER_ROUTES = new Set([...INTERNAL_ROUTES, ...DEPRECATED_ALIAS_ROUTES]);

const WEIGHTS = { S: 1, M: 2, L: 4, XL: 8 };

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

export function normalizeRoutePattern(routePath) {
  return routePath
    .replace(/\{([^}]+)\}/g, ':param')
    .replace(/:[^/]+/g, ':param')
    .replace(/\/+$/, '') || '/';
}

export function normalizeRouteKey(method, routePath) {
  return `${method.toUpperCase()} ${normalizeRoutePattern(routePath)}`;
}

export function extractNestRoutes(projectRoot = root) {
  const controllers = walk(path.join(projectRoot, 'apps', 'api', 'src')).filter((f) => f.endsWith('.controller.ts'));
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
        routes.push({
          mod,
          method,
          path: fullPath,
          key: `${method} ${fullPath}`,
          normKey: normalizeRouteKey(method, fullPath)
        });
      }
    }
  }
  return routes;
}

export function parseAnexoA(anexoPath = DEFAULT_ANEXO_A_PATH) {
  const md = fs.readFileSync(anexoPath, 'utf8');
  const lines = md.split(/\r?\n/);
  const rowRe = /^\|\s*(\d+)\s*\|\s*(GET|POST|PATCH|PUT|DELETE)\s*\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|\s*(S|M|L|XL)\s*\|\s*(O[1-6])\s*\|/;
  const sectionRe = /^###\s+M\d+\s+·\s+([a-z-]+)\s+—.*?→\s+Worker\s+`([a-z-]+)`/i;

  let currentWorker = null;
  let currentModule = null;
  const rows = [];

  for (const line of lines) {
    const sec = line.match(sectionRe);
    if (sec) {
      currentModule = sec[1];
      currentWorker = sec[2];
      continue;
    }
    const m = line.match(rowRe);
    if (!m) continue;
    const [, , method, route, status, cx, ola] = m;
    rows.push({
      module: currentModule,
      expectedWorker: currentWorker,
      method,
      path: route,
      key: `${method} ${route}`,
      normKey: normalizeRouteKey(method, route),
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

function extractObjectMapKeys(src, varName) {
  const esc = varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const objRe = new RegExp(`(?:const|let)\\s+${esc}(?:\\s*:[^=]+)?\\s*=\\s*\\{([\\s\\S]*?)\\};`);
  const objMatch = src.match(objRe);
  if (!objMatch) return [];
  const routes = [];
  for (const m of objMatch[1].matchAll(/['"`](\/(?:api\/v1|health|internal)[^'"`\s]*)['"`]\s*:/g)) {
    routes.push(m[1]);
  }
  return routes;
}

/**
 * Extrae todas las rutas Hono registradas (`app.get(...)`, `app.post(...)`, mapas `SIMPLIFIED_TABLE_MAP` / `tableMap`)
 * y detecta marcadores `NOT_IMPLEMENTED_HERE` en `infra/cloudflare/workers/<worker>/src/**`.
 */
export function extractWorkerRoutes(projectRoot = root) {
  const workersDir = path.join(projectRoot, 'infra', 'cloudflare', 'workers');
  const found = [];
  const notImplemented = [];

  for (const workerName of fs.readdirSync(workersDir)) {
    if (!DOMAIN_WORKERS.has(workerName)) continue;
    const srcDir = path.join(workersDir, workerName, 'src');
    const files = walk(srcDir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
    const seen = new Set();

    for (const file of files) {
      const src = fs.readFileSync(file, 'utf8');
      if (src.includes('NOT_IMPLEMENTED_HERE')) {
        notImplemented.push({ worker: workerName, file: path.relative(projectRoot, file) });
      }

      // 1. Llamadas directas: app.get('/api/v1/...', ...)
      const directRe = /\bapp\.(get|post|patch|put|delete)\(\s*['"`](\/[^'"`\s]*)['"`]/g;
      let m;
      while ((m = directRe.exec(src)) !== null) {
        const method = m[1].toUpperCase();
        const routePath = m[2];
        const key = `${method} ${routePath}`;
        if (!seen.has(key)) {
          seen.add(key);
          found.push({
            worker: workerName,
            method,
            path: routePath,
            key,
            normKey: normalizeRouteKey(method, routePath)
          });
        }
      }

      // 2. Iteración sobre mapas de rutas: for (const [varKey, ...] of Object.entries(MAP)) { app.get(varKey, ...) }
      const forMapRe =
        /for\s*\(\s*const\s+\[\s*([a-zA-Z0-9_]+)\s*[^\]]*\]\s+of\s+Object\.entries\(\s*([a-zA-Z0-9_]+)\s*\)\s*\)\s*\{[\s\S]*?\bapp\.(get|post|patch|put|delete)\(\s*\1\b/g;
      while ((m = forMapRe.exec(src)) !== null) {
        const mapVar = m[2];
        const method = m[3].toUpperCase();
        for (const routePath of extractObjectMapKeys(src, mapVar)) {
          const key = `${method} ${routePath}`;
          if (!seen.has(key)) {
            seen.add(key);
            found.push({
              worker: workerName,
              method,
              path: routePath,
              key,
              normKey: normalizeRouteKey(method, routePath)
            });
          }
        }
      }
    }
  }

  return { routes: found, notImplemented };
}

/**
 * Cuenta expedientes de evidencia válidos bajo `evidencias/O[1-6]/*.md`.
 * Un expediente cuenta como verificado si tiene `# Evidencia — <METHOD> <ruta>`,
 * al menos 1 fila de criterio marcada con `✅` y ninguna fila marcada con `❌`.
 */
export function countVerifiedEvidences(evidenciasDir = DEFAULT_EVIDENCIAS_DIR, validNormKeys) {
  if (!fs.existsSync(evidenciasDir)) return { count: 0, verifiedKeys: new Set() };
  const verifiedKeys = new Set();
  const files = walk(evidenciasDir).filter((f) => f.endsWith('.md'));

  for (const file of files) {
    const rel = path.relative(evidenciasDir, file).replace(/\\/g, '/');
    if (!/^O[1-6]\//.test(rel)) continue;
    const md = fs.readFileSync(file, 'utf8');
    const heading = md.match(/^#\s+Evidencia\s+—\s+(GET|POST|PATCH|PUT|DELETE)\s+(\/[^\s]+)/m);
    if (!heading) continue;
    const normKey = normalizeRouteKey(heading[1], heading[2]);
    if (validNormKeys && !validNormKeys.has(normKey)) continue;

    const criteriaRows = md
      .split(/\r?\n/)
      .filter((l) => /^\|\s*\d+\s+/.test(l));
    if (criteriaRows.length === 0) continue;
    const hasPass = criteriaRows.some((l) => l.includes('✅'));
    const hasFail = criteriaRows.some((l) => l.includes('❌'));
    if (hasPass && !hasFail) {
      verifiedKeys.add(normKey);
    }
  }

  return { count: verifiedKeys.size, verifiedKeys };
}

export function auditRouteParity(options = {}) {
  const projectRoot = options.projectRoot ?? root;
  const anexoPath = options.anexoPath ?? path.join(projectRoot, 'docs', 'architecture', 'cloud-evolution', 'ANEXO_A_MATRIZ_PARIDAD_RUTAS.md');
  const evidenciasDir = options.evidenciasDir ?? path.join(projectRoot, 'docs', 'architecture', 'cloud-evolution', 'evidencias');
  const openapiSnapshotPath = options.openapiSnapshotPath ?? path.join(projectRoot, 'docs', 'api', 'openapi.v1.json');
  const liveOpenapiPath = options.openapiPath;

  const errors = [];
  const nestRoutes = extractNestRoutes(projectRoot);
  const anexoRows = parseAnexoA(anexoPath);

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
  if (!fs.existsSync(openapiSnapshotPath)) {
    errors.push(`Falta el snapshot OpenAPI congelado en ${path.relative(projectRoot, openapiSnapshotPath)}.`);
  } else {
    const snapDoc = JSON.parse(fs.readFileSync(openapiSnapshotPath, 'utf8'));
    const snapKeys = extractOpenApiKeys(snapDoc);
    const missingInSnap = [...nestSet].filter((k) => !snapKeys.has(k));
    const extraInSnap = [...snapKeys].filter((k) => !nestSet.has(k));
    if (missingInSnap.length > 0 || extraInSnap.length > 0) {
      errors.push(
        `Snapshot OpenAPI desactualizado frente a NestJS (faltan: ${missingInSnap.length}, sobran: ${extraInSnap.length}). Regenerar docs/api/openapi.v1.json.`
      );
    }

    if (liveOpenapiPath) {
      if (!fs.existsSync(liveOpenapiPath)) {
        errors.push(`No se encontró el OpenAPI generado en ${liveOpenapiPath}.`);
      } else {
        const liveDoc = JSON.parse(fs.readFileSync(liveOpenapiPath, 'utf8'));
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

  // Validación bidireccional Anexo A ↔ Código real de Workers (E0-04)
  const { routes: workerRoutes, notImplemented } = extractWorkerRoutes(projectRoot);
  for (const stub of notImplemented) {
    errors.push(`Delegación a medias (NOT_IMPLEMENTED_HERE) detectada en ${stub.file} (E0-03).`);
  }

  const anexoByNormKey = new Map(anexoRows.map((r) => [r.normKey, r]));
  const workerHandlersByWorkerAndNormKey = new Map();
  for (const w of workerRoutes) {
    workerHandlersByWorkerAndNormKey.set(`${w.worker}::${w.normKey}`, w);
  }

  // (a) Cada fila marcada como Worker/Worker(simplificado)/Migrado en Anexo A debe tener manejador en su Worker
  for (const row of anexoRows) {
    if (!WORKER_DECLARED_STATUSES.has(row.status)) continue;
    if (!row.expectedWorker) {
      errors.push(`Fila ${row.key} en Anexo A sin Worker propietario de sección.`);
      continue;
    }
    const handlerKey = `${row.expectedWorker}::${row.normKey}`;
    if (!workerHandlersByWorkerAndNormKey.has(handlerKey)) {
      errors.push(
        `Deriva Anexo A → Worker: ${row.key} figura como "${row.status}" en Anexo A pero falta manejador en workers/${row.expectedWorker}.`
      );
    }
  }

  // (b) Cada manejador real en Worker (fuera de heredados y sondas base /health/*) debe estar declarado en Anexo A en ese Worker
  const BASE_PROBES = new Set(['GET /health/live', 'GET /health/ready']);
  for (const w of workerRoutes) {
    if (LEGACY_ONLY_WORKER_ROUTES.has(w.key)) continue;
    if (BASE_PROBES.has(w.normKey) && w.worker !== 'integrity') continue;

    const row = anexoByNormKey.get(w.normKey);
    if (!row) {
      errors.push(`Nueva ruta solo-Worker detectada en workers/${w.worker}: ${w.key}`);
      continue;
    }
    if (!WORKER_DECLARED_STATUSES.has(row.status)) {
      errors.push(
        `Deriva Worker → Anexo A: ${w.key} tiene manejador en workers/${w.worker} pero en Anexo A figura como "${row.status}".`
      );
      continue;
    }
    if (row.expectedWorker && row.expectedWorker !== w.worker) {
      errors.push(
        `Deriva de propietario: ${w.key} está en workers/${w.worker} pero Anexo A lo asigna a workers/${row.expectedWorker}.`
      );
    }
  }

  // (c) Verificar coherencia de Edge Gateway (R2) para landing-media
  const landingHandlerPath = path.join(projectRoot, 'infra', 'cloudflare', 'edge-gateway', 'src', 'landing-media-handler.ts');
  const landingHandlerSrc = fs.existsSync(landingHandlerPath) ? fs.readFileSync(landingHandlerPath, 'utf8') : '';
  for (const row of anexoRows) {
    if (row.status === 'Edge Gateway (R2)' && (!row.path.startsWith('/api/v1/public/landing-media/') || !landingHandlerSrc.includes('/api/v1/public/landing-media/'))) {
      errors.push(`Fila Edge Gateway (R2) sin respaldo en landing-media-handler.ts: ${row.key}`);
    }
  }

  // Conteos y evidencias verificadas
  const byStatus = {};
  let totalWeight = 0;
  let soloNestWeight = 0;
  for (const row of anexoRows) {
    byStatus[row.status] = (byStatus[row.status] || 0) + 1;
    totalWeight += row.weight;
    if (row.status === 'Solo NestJS') soloNestWeight += row.weight;
  }

  const validNormKeys = new Set(anexoRows.map((r) => r.normKey));
  const { count: verifiedCount, verifiedKeys } = countVerifiedEvidences(evidenciasDir, validNormKeys);

  return {
    ok: errors.length === 0,
    errors,
    nestCount: nestRoutes.length,
    anexoCount: anexoRows.length,
    workerHandlerCount: workerRoutes.length,
    byStatus,
    totalWeight,
    soloNestWeight,
    verifiedCount,
    verifiedKeys: [...verifiedKeys]
  };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--openapi' && argv[i + 1]) {
      out.openapiPath = path.resolve(root, argv[i + 1]);
      i++;
    } else if (argv[i] === '--anexo' && argv[i + 1]) {
      out.anexoPath = path.resolve(root, argv[i + 1]);
      i++;
    } else if (argv[i] === '--evidencias' && argv[i + 1]) {
      out.evidenciasDir = path.resolve(root, argv[i + 1]);
      i++;
    } else if (argv[i] === '--quiet') {
      out.quiet = true;
    }
  }
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const result = auditRouteParity(args);

  if (!args.quiet) {
    console.log('=== Auditoría de Paridad Multi-Modular (ADR-006 / M0-03 / M0-04 / E0-04) ===');
    console.log(`Endpoints NestJS: ${result.nestCount} | Filas Anexo A: ${result.anexoCount}`);
    console.log(
      `Distribución: Worker=${result.byStatus['Worker'] ?? 0}, Worker(simplificado)=${result.byStatus['Worker (simplificado)'] ?? 0}, EdgeGateway(R2)=${result.byStatus['Edge Gateway (R2)'] ?? 0}, SoloNestJS=${result.byStatus['Solo NestJS'] ?? 0}`
    );
    console.log(
      `Peso total: ${result.totalWeight} pts (Solo NestJS: ${result.soloNestWeight} pts) | Paridad verificada: ${result.verifiedCount}/${result.nestCount}`
    );
  }

  if (!result.ok) {
    console.error('\n❌ Errores de paridad/contrato:');
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  if (!args.quiet) {
    console.log('\n✓ Paridad 1:1 NestJS ↔ Anexo A ↔ Workers ↔ OpenAPI v1 verificada sin deriva.');
  }
}
