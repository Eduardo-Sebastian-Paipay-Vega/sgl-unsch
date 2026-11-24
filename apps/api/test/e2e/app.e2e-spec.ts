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

  it('los servicios de dominio aún no implementados responden 501 y no 500', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/activos');
    expect([401, 403, 404, 501]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});
