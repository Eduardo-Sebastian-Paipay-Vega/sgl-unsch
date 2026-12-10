import type { DependencyStatus } from '@sgl-unsch/contracts';
import { parseConfig } from '../../src/config/env.schema';
import type { DatabaseService } from '../../src/infrastructure/database/database.service';
import type { RedisService } from '../../src/infrastructure/redis/redis.service';
import { HealthService } from '../../src/modules/health/health.service';

const dependency = (status: DependencyStatus) => ({ ping: async () => status });

function service(database: DependencyStatus, redis: DependencyStatus, env: Record<string, string> = {}) {
  return new HealthService(
    parseConfig({ NODE_ENV: 'test', ...env }),
    dependency(database) as unknown as DatabaseService,
    dependency(redis) as unknown as RedisService
  );
}

describe('HealthService', () => {
  it('está lista solo si PostgreSQL y Redis responden', async () => {
    await expect(service('up', 'up').readiness()).resolves.toMatchObject({
      status: 'ok',
      services: { database: 'up', redis: 'up' },
      version: '1.0.0'
    });
    await expect(service('up', 'down').readiness()).resolves.toMatchObject({ status: 'degraded' });
    await expect(service('not_configured', 'up').readiness()).resolves.toMatchObject({ status: 'degraded' });
  });

  it('con sesiones en Durable Objects, Redis sin configurar no la degrada', async () => {
    const doEnv = { SESSION_DO_BASE_URL: 'https://edge.example.org', EDGE_INTERNAL_SECRET: 'secreto-interno-de-prueba' };
    await expect(service('up', 'not_configured', doEnv).readiness()).resolves.toMatchObject({
      status: 'ok',
      services: { database: 'up', redis: 'not_configured' }
    });
    await expect(service('up', 'down', doEnv).readiness()).resolves.toMatchObject({ status: 'degraded' });
    await expect(service('up', 'not_configured').readiness()).resolves.toMatchObject({ status: 'degraded' });
  });

  it('deja de estar lista al apagarse', async () => {
    const health = service('up', 'up');
    health.beforeApplicationShutdown();
    await expect(health.readiness()).resolves.toMatchObject({ status: 'shutting_down' });
  });

  it('liveness no consulta dependencias', () => {
    expect(service('down', 'down').liveness()).toMatchObject({ status: 'ok' });
  });
});
