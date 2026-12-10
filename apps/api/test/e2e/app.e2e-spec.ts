import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';

/**
 * Prueba la aplicación con la misma configuración HTTP que se despliega (configureApp),
 * sin PostgreSQL ni Redis configurados.
 */
describe('API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    delete process.env.DATABASE_URL;
    delete process.env.REDIS_URL;
    process.env.THROTTLE_LIMIT = '1000';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ bufferLogs: true });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health/live responde 200 fuera del prefijo', async () => {
    const res = await request(app.getHttpServer()).get('/health/live').expect(200);
    expect(res.body).toMatchObject({ status: 'ok' });
  });

  it('GET /health/ready responde 503 si las dependencias no están configuradas', async () => {
    const res = await request(app.getHttpServer()).get('/health/ready').expect(503);
    expect(res.body).toMatchObject({
      status: 'degraded',
      services: { database: 'not_configured', redis: 'not_configured' }
    });
  });

  it('GET /api/v1/health resume la salud sin mentir sobre las dependencias', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.services).toEqual({ database: 'not_configured', redis: 'not_configured' });
  });

  it('responde los errores como application/problem+json con correlation id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/no-existe')
      .set('X-Correlation-Id', 'e2e-404')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/)
      .expect('X-Correlation-Id', 'e2e-404');
    expect(res.body).toMatchObject({ status: 404, statusCode: 404, instance: '/api/v1/no-existe', correlationId: 'e2e-404' });
  });

  it('genera un correlation id si el cliente no lo envía', async () => {
    const res = await request(app.getHttpServer()).get('/health/live');
    expect(res.headers['x-correlation-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('aplica las cabeceras de seguridad de helmet', async () => {
    const res = await request(app.getHttpServer()).get('/health/live');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('una ruta de dominio sin sesión responde 401 RFC 9457 y nunca 500', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/activos');
    expect(res.status).toBe(401);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });

  it.each([
    ['POST', '/api/v1/analytics/consistency/repair'],
    ['POST', '/api/v1/public/incidents/report'],
    ['POST', '/api/v1/assets/workstations/00000000-0000-4000-8000-000000000000/command']
  ])('TEST-SEC-07: la ruta prohibida %s %s no existe (404)', async (_method, path) => {
    const res = await request(app.getHttpServer()).post(path).send({});
    expect(res.status).toBe(404);
  });
});
