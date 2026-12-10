import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../../src/app.module';
import { configureApp } from '../../../src/app.setup';
import { DatabaseService } from '../../../src/infrastructure/database/database.service';
import { RedisService } from '../../../src/infrastructure/redis/redis.service';
import {
  createInMemoryDatabaseService,
  createInMemoryRedisService,
  SEED_IDS
} from '../../helpers/in-memory-backend.harness';
import { loginAs, type TestRole, type TestSession } from '../../helpers/auth.helper';

/**
 * P06 · Matriz ruta × rol de la API (TEST-API-<METODO>-<ruta>-<ROL>).
 *
 * Fuente de verdad: `docs/arquitectura/routes-map.json` (endpoints `IMPLEMENTED` del MVP con
 * sus `permissions`, de los que se genera `matriz-rol-operacion.md`). Para cada endpoint:
 *  - sin sesión → 401 (salvo `auth: public`);
 *  - rol no autorizado → 403 `OPERATION_NOT_ALLOWED_FOR_ROLE`;
 *  - rol autorizado → nunca 401 ni 403 por rol (puede ser 2xx, 400/422 por cuerpo vacío,
 *    404, 409/412/428 de concurrencia o 403 `OUT_OF_SCOPE` del ámbito);
 *  - mutación sin `X-CSRF-Token` → 403 `CSRF_TOKEN_INVALID`.
 * Se ejecuta sobre el harness en memoria (PD-R08): no prueba persistencia real.
 */
interface MapEndpoint {
  method: string;
  path: string;
  auth: string;
  permissions: string[];
  release: string;
  status: string;
}

const ROLES: TestRole[] = [
  'ADMIN',
  'RESPONSABLE_FACULTAD',
  'RESPONSABLE_LAB',
  'TECNICO',
  'DOCENTE',
  'ESTUDIANTE'
];
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

const routesMap = JSON.parse(
  readFileSync(join(__dirname, '../../../../../docs/arquitectura/routes-map.json'), 'utf8')
) as { backendEndpoints: MapEndpoint[] };

/** Todos los endpoints `IMPLEMENTED` (MVP + R2 + R3) servidos por la API con sesión de usuario. */
const ENDPOINTS = routesMap.backendEndpoints.filter(
  (e) =>
    e.status === 'IMPLEMENTED' &&
    e.path.startsWith('/api/v1/') &&
    !e.path.startsWith('/api/v1/health') &&
    e.auth === 'jwt' &&
    e.permissions.some((p) => (ROLES as string[]).includes(p))
);

const PUBLIC_ENDPOINTS = routesMap.backendEndpoints.filter(
  (e) => e.status === 'IMPLEMENTED' && e.auth === 'public' && e.path.startsWith('/api/v1/')
);

function concretePath(path: string): string {
  return path.replace(/\{([^}]+)\}/g, (_match, name: string, offset: number) => {
    const before = path.slice(0, offset);
    if (name === 'token') return SEED_IDS.assetQrToken;
    if (name === 'usuarioId') return SEED_IDS.techId;
    if (name === 'tipo') return 'inventario';
    if (name === 'recurso') return 'activos';
    if (name === 'labId') return SEED_IDS.lab1Id;
    if (/laboratorios\/$/.test(before)) return SEED_IDS.lab1Id;
    if (/activos\/$/.test(before)) return SEED_IDS.assetId;
    if (/facultades\/$/.test(before)) return SEED_IDS.facultadId;
    if (/escuelas\/$/.test(before)) return SEED_IDS.escuelaId;
    if (/usuarios\/$/.test(before)) return SEED_IDS.techId;
    return '00000000-0000-4000-8000-0000000000aa';
  });
}

function send(app: INestApplication, method: string, path: string) {
  const agent = request(app.getHttpServer());
  const m = method.toLowerCase() as 'get' | 'post' | 'patch' | 'put' | 'delete';
  return agent[m](path);
}

describe('P06 · Matriz ruta × rol de la API (harness en memoria)', () => {
  let app: INestApplication;
  const sessions = {} as Record<TestRole, TestSession>;

  beforeAll(async () => {
    process.env.THROTTLE_LIMIT = '100000';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseService)
      .useValue(await createInMemoryDatabaseService())
      .overrideProvider(RedisService)
      .useValue(createInMemoryRedisService())
      .compile();
    app = moduleRef.createNestApplication({ bufferLogs: true });
    configureApp(app);
    (app.getHttpAdapter().getInstance() as { set?: (k: string, v: unknown) => void }).set?.('trust proxy', true);
    await app.init();
    for (const role of ROLES) {
      sessions[role] = await loginAs(app, role, { distinctIp: true });
    }
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  it('la matriz cubre todos los endpoints IMPLEMENTED (MVP + R2 + R3) con sesión de usuario', () => {
    expect(ENDPOINTS.length).toBeGreaterThanOrEqual(140);
  });

  describe.each(ENDPOINTS.map((e) => [`${e.method} ${e.path}`, e] as const))('%s', (_label, endpoint) => {
    const path = concretePath(endpoint.path);
    const tag = `${endpoint.method}-${endpoint.path.replace('/api/v1/', '')}`;

    it(`TEST-API-${tag}-SIN-SESION → 401`, async () => {
      const res = await send(app, endpoint.method, path).send({});
      expect(res.status).toBe(401);
      expect(res.headers['content-type']).toContain('application/problem+json');
    });

    it.each(ROLES)(`TEST-API-${tag}-%s según la matriz`, async (role) => {
      // `logout` invalida la sesión: se prueba con una sesión nueva para no romper las demás.
      const s = endpoint.path === '/api/v1/auth/logout' ? await loginAs(app, role, { distinctIp: true }) : sessions[role];
      const res = await send(app, endpoint.method, path)
        .set('Cookie', s.cookie)
        .set('X-CSRF-Token', s.csrfToken)
        .send({});
      if (endpoint.permissions.includes(role)) {
        expect(res.status).not.toBe(401);
        expect(res.body?.code).not.toBe('OPERATION_NOT_ALLOWED_FOR_ROLE');
        expect(res.status).not.toBe(500);
      } else {
        expect(res.status).toBe(403);
        expect(res.body.code).toBe('OPERATION_NOT_ALLOWED_FOR_ROLE');
      }
    });

    if (!SAFE.has(endpoint.method)) {
      it(`TEST-SEC-${tag}-SIN-CSRF → 403`, async () => {
        const role = endpoint.permissions.find((p) => (ROLES as string[]).includes(p)) as TestRole;
        const res = await send(app, endpoint.method, path).set('Cookie', sessions[role].cookie).send({});
        expect(res.status).toBe(403);
        expect(res.body.code).toBe('CSRF_TOKEN_INVALID');
      });
    }
  });

  describe('endpoints públicos', () => {
    it.each(PUBLIC_ENDPOINTS.filter((e) => e.method === 'GET').map((e) => [e.path]))(
      'TEST-API-GET-%s-PUBLICO no exige sesión',
      async (p) => {
        const res = await request(app.getHttpServer()).get(concretePath(p));
        expect(res.status).not.toBe(401);
        expect(res.status).not.toBe(403);
      }
    );

    it('TEST-API-POST-/api/v1/public/activos/qr/{token}/incidencias-PUBLICO no exige sesión ni CSRF (P-02)', async () => {
      const res = await request(app.getHttpServer())
        .post(concretePath('/api/v1/public/activos/qr/{token}/incidencias'))
        .send({});
      expect(res.status).not.toBe(401);
      expect(res.status).not.toBe(403);
    });
  });
});
