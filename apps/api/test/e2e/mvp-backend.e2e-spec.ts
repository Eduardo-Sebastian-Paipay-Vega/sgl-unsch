import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { DatabaseService } from '../../src/infrastructure/database/database.service';
import { RedisService } from '../../src/infrastructure/redis/redis.service';
import {
  createInMemoryDatabaseService,
  createInMemoryRedisService,
  SEED_IDS
} from '../helpers/in-memory-backend.harness';

describe('MVP Backend Integration (E2E In-Memory Kysely + Redis)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const dbStub = await createInMemoryDatabaseService();
    const redisStub = createInMemoryRedisService();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(DatabaseService)
      .useValue(dbStub)
      .overrideProvider(RedisService)
      .useValue(redisStub)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health responde 200 con X-Correlation-Id', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.headers['x-correlation-id']).toBeDefined();
  });

  it('GET /api/v1/activos sin sesión responde 401 RFC 9457', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/activos').expect(401);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(res.body.status).toBe(401);
  });

  it('Flujo Auth Cookie HttpOnly + CSRF + /auth/me + RBAC + Scope + Lockout 429', async () => {
    // 1. Login exitoso como RESPONSABLE_LAB
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'resplab@unsch.edu.pe', password: 'LabSgl2026!' })
      .expect(200);

    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.startsWith('sgl_sid=') && c.includes('HttpOnly'))).toBe(true);
    const csrfCookie = setCookies.find((c) => c.startsWith('sgl_csrf='));
    expect(csrfCookie).toBeDefined();
    const csrfToken = decodeURIComponent(csrfCookie!.split(';')[0]!.split('=')[1]!);
    const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');

    // 2. /auth/me devuelve identidad y alcance
    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', cookieHeader)
      .expect(200);
    const meData = meRes.body.data ?? meRes.body;
    expect(meData.email).toBe('resplab@unsch.edu.pe');
    expect(meData.roles).toContain('RESPONSABLE_LAB');

    // 3. Mutación con cookie pero sin X-CSRF-Token => 403
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', cookieHeader)
      .expect(403);

    // 4. RESPONSABLE_LAB intentando crear usuario (ADMIN only) => 403 RBAC
    await request(app.getHttpServer())
      .post('/api/v1/usuarios')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'nuevo@unsch.edu.pe' })
      .expect(403);

    // 5. RESPONSABLE_LAB consultando laboratorio fuera de su ámbito => 403 OUT_OF_SCOPE
    await request(app.getHttpServer())
      .get(`/api/v1/laboratorios/${SEED_IDS.lab2Id}/layout`)
      .set('Cookie', cookieHeader)
      .expect(403);

    // 6. Lockout al 5to intento fallido => 429
    for (let i = 0; i < 4; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'tecnico@unsch.edu.pe', password: 'BadPassword!' })
        .expect(401);
    }
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'tecnico@unsch.edu.pe', password: 'BadPassword!' })
      .expect(429);
  });

  it('Rutas públicas QR (RF-047) y Portal (M4) funcionan sin sesión y sin PII', async () => {
    const qrRes = await request(app.getHttpServer())
      .get(`/api/v1/public/activos/qr/${SEED_IDS.assetQrToken}`)
      .expect(200);

    const qrData = qrRes.body.data ?? qrRes.body;
    expect(qrData.codigoInstitucional).toBe('UNSCH-PAT-001');
    expect(qrData.numeroSerie).toBeUndefined();
    expect(qrData.costoAdquisicion).toBeUndefined();

    const statsRes = await request(app.getHttpServer())
      .get('/api/v1/public/estadisticas')
      .expect(200);
    const statsData = statsRes.body.data ?? statsRes.body;
    expect(statsData.totalLaboratoriosOperativos).toBe(2);
    expect(statsData.totalActivosOperativos).toBe(1);
  });

  it('Las 3 rutas estrictamente prohibidas responden 404', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/analytics/consistency/repair')
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/v1/public/incidents/report')
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/assets/workstations/${SEED_IDS.assetId}/command`)
      .expect(404);
  });
});
