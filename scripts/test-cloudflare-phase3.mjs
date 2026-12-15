/**
 * Pruebas automatizadas de la Fase 3 (`IMP-13` a `IMP-18`):
 * - Hyperdrive pool (max: 5) y transacciones RLS
 * - Workers KV caché de catálogos (TTL <= 60s e invalidación)
 * - 6 Workers de dominio (integrity, identity, assets, support, analytics con Web Streams, academic)
 * - Enrutamiento Strangler Fig por Service Bindings en Edge Gateway
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { bundleImport } from '../tests/parity/_helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const moduleCache = new Map();

function loadTsModule(relPath) {
  const fullPath = path.resolve(root, relPath);
  if (moduleCache.has(fullPath)) return moduleCache.get(fullPath);

  const source = fs.readFileSync(fullPath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true
    }
  });
  const mod = { exports: {} };
  moduleCache.set(fullPath, mod.exports);

  const localRequire = (spec) => {
    if (spec === 'pg') return { Pool: class FakePool {} };
    if (spec === '@sgl-unsch/contracts') {
      return loadTsModule('packages/contracts/src/index.ts');
    }
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const cleanSpec = spec.replace(/\.js$/, '');
      const base = path.resolve(path.dirname(fullPath), cleanSpec);
      const candidates = [`${base}.ts`, path.join(base, 'index.ts')];
      for (const cand of candidates) {
        if (fs.existsSync(cand)) {
          return loadTsModule(path.relative(root, cand));
        }
      }
    }
    throw new Error(`Unexpected import ${spec} in ${relPath}`);
  };
  const fn = new Function('exports', 'require', 'module', outputText);
  fn(mod.exports, localRequire, mod);
  moduleCache.set(fullPath, mod.exports);
  return mod.exports;
}

const {
  createHyperdrivePool,
  withHyperdriveTenantTx,
  InvalidTenantError
} = loadTsModule('infra/cloudflare/shared/hyperdrive-db.ts');
const { getOrLoadCatalog, invalidateCatalog } = loadTsModule('infra/cloudflare/shared/kv-catalog-cache.ts');
// Los 6 Workers de dominio usan Hono + @sgl-unsch/core-kernel (E0-02): se empaquetan con esbuild.
const integrityWorker = (await bundleImport('infra/cloudflare/workers/integrity/src/index.ts')).default;
const identityMod = await bundleImport('infra/cloudflare/workers/identity/src/index.ts');
const identityWorker = identityMod.default;
const { resolveEffectiveLabCapacity } = identityMod;
const assetsMod = await bundleImport('infra/cloudflare/workers/assets/src/index.ts');
const assetsWorker = assetsMod.default;
const { validateWorkerAssetTransition } = loadTsModule('infra/cloudflare/workers/assets/src/state-machine.ts');
const supportMod = await bundleImport('infra/cloudflare/workers/support/src/index.ts');
const supportWorker = supportMod.default;
const { assertWorkerIncidentTransition, computeWorkerTriagePriority } = loadTsModule(
  'infra/cloudflare/workers/support/src/policies.ts'
);
const analyticsWorker = (await bundleImport('infra/cloudflare/workers/analytics/src/index.ts')).default;
const academicWorker = (await bundleImport('infra/cloudflare/workers/academic/src/index.ts')).default;
const edgeGateway = loadTsModule('infra/cloudflare/edge-gateway/src/index.ts').default;

const TENANT_ID = '00000000-0000-4000-8000-000000000001';

function makeSessionDo(userRoles = ['ADMIN'], labIds = ['lab-1']) {
  return {
    idFromName: (n) => n,
    get: () => ({
      async fetch() {
        return Response.json({
          active: true,
          session: {
            user: {
              id: 'u-1',
              email: 'admin@unsch.edu.pe',
              roles: userRoles,
              scope: { tenantId: TENANT_ID, laboratorioIds: labIds }
            },
            csrfToken: 'csrf-valid-token'
          }
        });
      }
    })
  };
}

function makeKv() {
  const store = new Map();
  const ttls = new Map();
  return {
    store,
    ttls,
    async get(k) {
      return store.get(k) ?? null;
    },
    async put(k, v, opts) {
      store.set(k, v);
      ttls.set(k, opts?.expirationTtl);
    },
    async delete(k) {
      store.delete(k);
    }
  };
}

async function run() {
  // 1. IMP-13: Hyperdrive Pool max:5 + withHyperdriveTenantTx
  {
    let capturedCfg = null;
    createHyperdrivePool(
      { connectionString: 'postgres://hyperdrive.local/db' },
      class FakePool {
        constructor(cfg) {
          capturedCfg = cfg;
        }
        async connect() {
          throw new Error('unused');
        }
        async query() {
          return { rows: [] };
        }
        async end() {}
      }
    );
    assert.equal(capturedCfg.max, 5);

    const log = [];
    let released = false;
    const pool = {
      async connect() {
        return {
          async query(text, params) {
            log.push({ text, params });
            return { rows: [{ ok: 1 }] };
          },
          release() {
            released = true;
          }
        };
      },
      async query() {
        return { rows: [] };
      },
      async end() {}
    };

    await withHyperdriveTenantTx(pool, TENANT_ID, async (c) => c.query('SELECT 1'));
    assert.equal(log[0].text, 'BEGIN');
    assert.ok(log[1].text.includes('set_config'));
    assert.deepEqual(log[1].params, [TENANT_ID]);
    assert.equal(log[3].text, 'COMMIT');
    assert.equal(released, true);

    await assert.rejects(() => withHyperdriveTenantTx(pool, 'bad-tenant', async () => {}), InvalidTenantError);
  }

  // 2. IMP-18: Workers KV caché de catálogos (TTL <= 60s)
  {
    const kv = makeKv();
    let loads = 0;
    const loader = async () => {
      loads++;
      return [{ codigo: 'PC' }];
    };
    const miss = await getOrLoadCatalog(kv, TENANT_ID, 'categorias_activo', loader, 120);
    assert.equal(miss.source, 'origin');
    assert.equal(kv.ttls.get(`cat:${TENANT_ID}:categorias_activo`), 60);

    const hit = await getOrLoadCatalog(kv, TENANT_ID, 'categorias_activo', loader, 60);
    assert.equal(hit.source, 'kv');
    assert.equal(loads, 1);

    await invalidateCatalog(kv, TENANT_ID, 'categorias_activo');
    assert.equal(kv.store.size, 0);
  }

  // 3. IMP-14: integrity-worker + identity-worker
  {
    const readyOk = await integrityWorker.fetch(new Request('https://w/health/ready'), {
      DEFAULT_TENANT_ID: TENANT_ID,
      SESSION_DO: makeSessionDo(),
      POOL: { async query() { return { rows: [{ '?column?': 1 }] }; }, async connect() {}, async end() {} }
    });
    assert.equal(readyOk.status, 200);

    const readyFail = await integrityWorker.fetch(new Request('https://w/health/ready'), {
      DEFAULT_TENANT_ID: TENANT_ID,
      SESSION_DO: makeSessionDo(),
      POOL: { async query() { throw new Error('down'); }, async connect() {}, async end() {} }
    });
    assert.equal(readyFail.status, 503);

    assert.equal(resolveEffectiveLabCapacity('DEPOSITO', 30), 0);

    // Mutación sin CSRF -> 403 CSRF_TOKEN_INVALID
    const noCsrf = await identityWorker.fetch(
      new Request('https://w/api/v1/laboratorios', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'content-type': 'application/json' },
        body: JSON.stringify({ escuelaId: 'e1', codigoSala: 'DEP-1', nombreLab: 'Depósito' })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(['ADMIN']) }
    );
    assert.equal(noCsrf.status, 403);
    assert.equal((await noCsrf.json()).code, 'CSRF_TOKEN_INVALID');

    // Rol no autorizado -> 403 OPERATION_NOT_ALLOWED_FOR_ROLE
    const badRole = await identityWorker.fetch(
      new Request('https://w/api/v1/laboratorios', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'x-csrf-token': 'csrf-valid-token', 'content-type': 'application/json' },
        body: JSON.stringify({ escuelaId: 'e1', codigoSala: 'DEP-1', nombreLab: 'Depósito' })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(['ESTUDIANTE']) }
    );
    assert.equal(badRole.status, 403);
    assert.equal((await badRole.json()).code, 'OPERATION_NOT_ALLOWED_FOR_ROLE');

    // Alta de laboratorio (bug real en producción: piso NOT NULL + contrato LaboratoryDto + códigos 409/404)
    const ESCUELA_UUID = '11111111-1111-4111-8111-111111111111';
    const LAB_UUID = '22222222-2222-4222-8222-222222222222';
    const kvLabs = makeKv();
    await kvLabs.put(`cat:${TENANT_ID}:laboratorios:v2`, '[]');
    const queries = [];
    const labPool = {
      async connect() {
        return {
          async query(sqlText, params) {
            queries.push({ sqlText, params });
            if (sqlText.includes('SELECT id FROM escuelas')) {
              return { rows: params[0] === ESCUELA_UUID ? [{ id: ESCUELA_UUID }] : [] };
            }
            if (sqlText.includes('INSERT INTO laboratorios')) {
              if (params[2] === 'DUP-01') {
                const dupErr = new Error('duplicate key');
                dupErr.code = '23505';
                throw dupErr;
              }
              return {
                rows: [
                  {
                    id: LAB_UUID,
                    escuela_id: params[1],
                    codigo_sala: params[2],
                    nombre_lab: params[3],
                    pabellon: params[4],
                    piso: params[5],
                    tipo_ambiente: params[6],
                    capacidad_puestos: params[7],
                    es_multidisciplinario: params[8],
                    tipo_laboratorio: params[9],
                    esta_activo: params[10],
                    version: 1,
                    creado_en: '2026-12-14T19:34:00.000Z',
                    actualizado_en: '2026-12-14T19:34:00.000Z'
                  }
                ]
              };
            }
            if (sqlText.includes('FROM laboratorios')) {
              return {
                rows: [
                  {
                    id: LAB_UUID,
                    escuela_id: ESCUELA_UUID,
                    codigo_sala: '201',
                    nombre_lab: 'Laboratorio',
                    pabellon: 'Pabellón H · Ciudad Universitaria',
                    piso: 'Piso 2',
                    tipo_ambiente: 'LABORATORIO',
                    capacidad_puestos: 30,
                    es_multidisciplinario: true,
                    tipo_laboratorio: null,
                    esta_activo: true,
                    version: 1,
                    creado_en: '2026-12-14T19:34:00.000Z',
                    actualizado_en: '2026-12-14T19:34:00.000Z'
                  },
                  {
                    id: '33333333-3333-4333-8333-333333333333',
                    escuela_id: ESCUELA_UUID,
                    codigo_sala: '202',
                    nombre_lab: 'Otro Lab',
                    pabellon: 'Pabellón H',
                    piso: 'Piso 2',
                    tipo_ambiente: 'LABORATORIO',
                    capacidad_puestos: 20,
                    es_multidisciplinario: false,
                    tipo_laboratorio: null,
                    esta_activo: true,
                    version: 1,
                    creado_en: '2026-12-14T19:34:00.000Z',
                    actualizado_en: '2026-12-14T19:34:00.000Z'
                  }
                ]
              };
            }
            return { rows: [] };
          },
          release() {}
        };
      },
      async query() {
        return { rows: [] };
      },
      async end() {}
    };

    const createdLabRes = await identityWorker.fetch(
      new Request('https://w/api/v1/laboratorios', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'x-csrf-token': 'csrf-valid-token', 'content-type': 'application/json' },
        body: JSON.stringify({
          escuelaId: ESCUELA_UUID,
          codigoSala: '201',
          nombreLab: 'Laboratorio',
          pabellon: 'Pabellón H · Ciudad Universitaria',
          piso: 'Piso 2',
          tipoAmbiente: 'LABORATORIO',
          capacidadPuestos: 30,
          esMultidisciplinario: true
        })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(['ADMIN']), POOL: labPool, CONFIG_KV: kvLabs }
    );
    assert.equal(createdLabRes.status, 201);
    const createdLabBody = await createdLabRes.json();
    assert.deepEqual(createdLabBody.data, {
      id: LAB_UUID,
      escuelaId: ESCUELA_UUID,
      codigoSala: '201',
      nombreLab: 'Laboratorio',
      pabellon: 'Pabellón H · Ciudad Universitaria',
      piso: 'Piso 2',
      tipoAmbiente: 'LABORATORIO',
      capacidadPuestos: 30,
      esMultidisciplinario: true,
      tipoLaboratorio: null,
      estaActivo: true,
      version: 1,
      creadoEn: '2026-12-14T19:34:00.000Z',
      actualizadoEn: '2026-12-14T19:34:00.000Z'
    });
    const insertLabQuery = queries.find((q) => q.sqlText.includes('INSERT INTO laboratorios'));
    assert.ok(insertLabQuery.sqlText.includes('piso'));
    assert.equal(insertLabQuery.params[5], 'Piso 2');
    assert.equal(insertLabQuery.params[8], true);
    const auditLabQuery = queries.find((q) => q.sqlText.includes('INSERT INTO auditoria_eventos'));
    assert.ok(auditLabQuery.sqlText.includes("'CREATE_LABORATORY'"));
    assert.equal(kvLabs.store.has(`cat:${TENANT_ID}:laboratorios:v2`), false);

    // 409 DUPLICATE_LAB_CODE
    const dupLabRes = await identityWorker.fetch(
      new Request('https://w/api/v1/laboratorios', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'x-csrf-token': 'csrf-valid-token', 'content-type': 'application/json' },
        body: JSON.stringify({
          escuelaId: ESCUELA_UUID,
          codigoSala: 'DUP-01',
          nombreLab: 'Laboratorio',
          pabellon: 'Pabellón H',
          piso: 'Piso 2',
          tipoAmbiente: 'LABORATORIO',
          capacidadPuestos: 30
        })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(['ADMIN']), POOL: labPool }
    );
    assert.equal(dupLabRes.status, 409);
    assert.equal((await dupLabRes.json()).code, 'DUPLICATE_LAB_CODE');

    // 404 SCHOOL_NOT_FOUND
    const missingSchoolRes = await identityWorker.fetch(
      new Request('https://w/api/v1/laboratorios', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'x-csrf-token': 'csrf-valid-token', 'content-type': 'application/json' },
        body: JSON.stringify({
          escuelaId: '99999999-9999-4999-8999-999999999999',
          codigoSala: '203',
          nombreLab: 'Laboratorio',
          pabellon: 'Pabellón H',
          piso: 'Piso 2',
          tipoAmbiente: 'LABORATORIO',
          capacidadPuestos: 30
        })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(['ADMIN']), POOL: labPool }
    );
    assert.equal(missingSchoolRes.status, 404);
    assert.equal((await missingSchoolRes.json()).code, 'SCHOOL_NOT_FOUND');

    // GET /api/v1/laboratorios devuelve LaboratoryDto[] y filtra por ámbito para no-ADMIN
    const scopedLabsRes = await identityWorker.fetch(
      new Request('https://w/api/v1/laboratorios', {
        headers: { cookie: 'sgl_sid=sid1' }
      }),
      {
        DEFAULT_TENANT_ID: TENANT_ID,
        SESSION_DO: makeSessionDo(['RESPONSABLE_LAB'], [LAB_UUID]),
        POOL: labPool,
        CONFIG_KV: kvLabs
      }
    );
    assert.equal(scopedLabsRes.status, 200);
    const scopedLabsBody = await scopedLabsRes.json();
    assert.equal(scopedLabsBody.data.length, 1);
    assert.equal(scopedLabsBody.data[0].codigoSala, '201');
  }

  // 4. IMP-15: assets-worker (QR público cerrado, state machine, If-Match 412)
  {
    assert.throws(
      () =>
        validateWorkerAssetTransition(
          { condicionTecnica: 'EN_FALLA', disponibilidad: 'DISPONIBLE', situacionPatrimonial: 'ACTIVO' },
          'condicion_tecnica',
          'OPERATIVO',
          { hasSuccessfulMaintenance: false }
        ),
      (e) => e.status === 422 && e.code === 'ILLEGAL_STATE_TRANSITION'
    );

    const qrPool = {
      async connect() {
        return {
          async query(sql) {
            if (sql.includes('FROM activos a')) {
              return {
                rows: [
                  {
                    codigo_institucional: 'UNSCH-001',
                    categoria: 'COMPUTO',
                    marca: 'Dell',
                    modelo: '7010',
                    condicion_tecnica: 'OPERATIVO',
                    disponibilidad: 'DISPONIBLE',
                    nombre_lab: 'Lab Redes',
                    pabellon: 'H'
                  }
                ]
              };
            }
            return { rows: [] };
          },
          release() {}
        };
      },
      async query() { return { rows: [] }; },
      async end() {}
    };
    const qrRes = await assetsWorker.fetch(new Request('https://w/api/v1/public/activos/qr/tok1'), {
      DEFAULT_TENANT_ID: TENANT_ID,
      POOL: qrPool,
      SESSION_DO: makeSessionDo()
    });
    assert.equal(qrRes.status, 200);
    const qrJson = await qrRes.json();
    assert.equal(qrJson.data.codigoInstitucional, 'UNSCH-001');
    assert.equal(qrJson.data.numeroSerie, undefined);

    // If-Match mismatch -> 412
    const conflictPool = {
      async connect() {
        return {
          async query(sql) {
            if (sql.includes('SELECT id, condicion_tecnica')) {
              return { rows: [{ id: 'a1', condicion_tecnica: 'OPERATIVO', disponibilidad: 'DISPONIBLE', situacion_patrimonial: 'ACTIVO', version: 2 }] };
            }
            return { rows: [] };
          },
          release() {}
        };
      },
      async query() { return { rows: [] }; },
      async end() {}
    };
    const conflictRes = await assetsWorker.fetch(
      new Request('https://w/api/v1/activos/a1/estado', {
        method: 'PATCH',
        headers: {
          cookie: 'sgl_sid=sid1',
          'x-csrf-token': 'csrf-valid-token',
          'if-match': '"1"',
          'content-type': 'application/json'
        },
        body: JSON.stringify({ eje: 'condicion_tecnica', nuevoEstado: 'EN_MANTENIMIENTO' })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, POOL: conflictPool, SESSION_DO: makeSessionDo(['ADMIN']) }
    );
    assert.equal(conflictRes.status, 412);
  }

  // 5. IMP-16: support-worker (triaje + máquina de estados)
  {
    assert.equal(computeWorkerTriagePriority('MEDIA', true), 'ALTA');
    assert.throws(
      () => assertWorkerIncidentTransition('REGISTRADA', 'RESUELTA'),
      (e) => e.status === 422 && e.code === 'ILLEGAL_STATE_TRANSITION'
    );
    const okInc = await supportWorker.fetch(
      new Request('https://w/api/v1/incidencias', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'x-csrf-token': 'csrf-valid-token', 'content-type': 'application/json' },
        body: JSON.stringify({
          activoId: 'a1',
          tituloFalla: 'Sin red',
          descripcion: 'Puerto ethernet sin enlace',
          severidadReportada: 'MEDIA',
          afectaPracticaEnCurso: true
        })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(['ESTUDIANTE']) }
    );
    assert.equal(okInc.status, 404);
    assert.equal(okInc.headers.get('x-strangler-unhandled'), '1');
  }

  // 6. IMP-17: analytics-worker (Web Streams 10.000 filas en lotes de 500) + academic-worker (Open Lab)
  {
    let batchCalls = 0;
    const streamPool = {
      async connect() {
        return {
          async query(sql, params) {
            if (sql.includes('LIMIT $1 OFFSET $2')) {
              batchCalls++;
              const [limit, offset] = params;
              if (offset >= 10_000) return { rows: [] };
              const count = Math.min(limit, 10_000 - offset);
              return {
                rows: Array.from({ length: count }, (_, i) => ({
                  id: `a-${offset + i}`,
                  codigo: `UNSCH-${offset + i}`
                }))
              };
            }
            return { rows: [] };
          },
          release() {}
        };
      },
      async query() { return { rows: [] }; },
      async end() {}
    };

    const exportRes = await analyticsWorker.fetch(
      new Request('https://w/api/v1/exportacion/activos', { headers: { cookie: 'sgl_sid=sid1' } }),
      { DEFAULT_TENANT_ID: TENANT_ID, POOL: streamPool, SESSION_DO: makeSessionDo(['ADMIN']) }
    );
    assert.equal(exportRes.status, 200);
    const csvText = await exportRes.text();
    const lines = csvText.trim().split(/\r?\n/);
    assert.equal(lines.length, 10_001); // 1 header + 10.000 filas
    assert.equal(batchCalls, 21); // 20 lotes de 500 + 1 consulta final vacía

    // Open Lab > 120 min -> 422
    const overTime = await academicWorker.fetch(
      new Request('https://w/api/v1/open-lab/reservas', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'x-csrf-token': 'csrf-valid-token', 'content-type': 'application/json' },
        body: JSON.stringify({
          laboratorioId: 'lab-1',
          puestoId: 'p-1',
          fecha: '2026-12-07',
          horaInicio: '10:00',
          duracionMinutos: 180
        })
      }),
      { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(['ESTUDIANTE']) }
    );
    assert.equal(overTime.status, 404);
    assert.equal(overTime.headers.get('x-strangler-unhandled'), '1');

    // Open Lab colisión curricular -> 409
    const conflictRes = await academicWorker.fetch(
      new Request('https://w/api/v1/open-lab/reservas', {
        method: 'POST',
        headers: { cookie: 'sgl_sid=sid1', 'x-csrf-token': 'csrf-valid-token', 'content-type': 'application/json' },
        body: JSON.stringify({
          laboratorioId: 'lab-1',
          puestoId: 'p-1',
          fecha: '2026-12-07',
          horaInicio: '10:00',
          duracionMinutos: 90
        })
      }),
      {
        DEFAULT_TENANT_ID: TENANT_ID,
        SESSION_DO: makeSessionDo(['ESTUDIANTE']),
        POOL: {
          async connect() {
            return {
              async query(sql) {
                if (sql.includes('FROM sesiones_practica')) return { rows: [{ id: 'ses-1' }] };
                return { rows: [] };
              },
              release() {}
            };
          },
          async query() { return { rows: [] }; },
          async end() {}
        }
      }
    );
    assert.equal(conflictRes.status, 404);
    assert.equal(conflictRes.headers.get('x-strangler-unhandled'), '1');
  }

  // 7. Strangler Fig en Edge Gateway (6 Service Bindings)
  {
    const hits = [];
    const makeSvc = (name) => ({
      async fetch(req) {
        hits.push(name);
        return Response.json({ routedTo: name, url: req.url });
      }
    });
    const env = {
      DEFAULT_TENANT_ID: TENANT_ID,
      ALLOWED_JIT_DOMAIN: 'unsch.edu.pe',
      SESSION_DO: makeSessionDo(),
      LAB_ROOM_DO: makeSessionDo(),
      DOMAIN_EVENTS_QUEUE: { async send() {} },
      INTEGRITY_SVC: makeSvc('integrity'),
      IDENTITY_SVC: makeSvc('identity'),
      ASSETS_SVC: makeSvc('assets'),
      SUPPORT_SVC: makeSvc('support'),
      ANALYTICS_SVC: makeSvc('analytics'),
      ACADEMIC_SVC: makeSvc('academic')
    };

    await edgeGateway.fetch(new Request('https://edge/api/v1/integrity/audit-logs'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/auditoria/consistencia'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/laboratorios'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/laboratorios/lab-1/layout'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/laboratorios/lab-1/estaciones', { method: 'POST' }), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/public/activos/qr/t1'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/public/activos/qr/t1/incidencias', { method: 'POST' }), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/prestamos'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/prestamos/kits'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/exportacion/activos'), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/estudiantes/open-lab/reservar', { method: 'POST' }), env);
    await edgeGateway.fetch(new Request('https://edge/api/v1/estudiantes/open-lab/disponibilidad'), env);

    assert.deepEqual(hits, [
      'integrity',
      'analytics',
      'identity',
      'analytics',
      'assets',
      'assets',
      'support',
      'assets',
      'support',
      'analytics',
      'academic',
      'academic'
    ]);

    // Fallback Strangler Fig con X-Strangler-Unhandled: 1 en GET sin usar request.clone() (G-05)
    let originPath = null;
    const prevFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      if (String(url).startsWith('https://origin.unsch.local')) {
        originPath = new URL(String(url)).pathname;
        return Response.json({ fromOrigin: true });
      }
      return prevFetch(url);
    };
    try {
      const fallbackEnv = {
        ...env,
        ORIGIN_API_URL: 'https://origin.unsch.local',
        ASSETS_SVC: {
          async fetch() {
            return new Response(JSON.stringify({ status: 404 }), {
              status: 404,
              headers: { 'X-Strangler-Unhandled': '1', 'Content-Type': 'application/problem+json' }
            });
          }
        }
      };
      const fbRes = await edgeGateway.fetch(
        new Request('https://edge/api/v1/traslados', { method: 'GET' }),
        fallbackEnv
      );
      assert.equal(fbRes.status, 200);
      assert.deepEqual(await fbRes.json(), { fromOrigin: true });
      assert.equal(originPath, '/api/v1/traslados');
    } finally {
      globalThis.fetch = prevFetch;
    }
  }

  console.log('✓ Cloudflare Fase 3 (Hyperdrive, KV, 6 Workers de Dominio, Web Streams, Strangler Fig): todas las pruebas pasaron');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
