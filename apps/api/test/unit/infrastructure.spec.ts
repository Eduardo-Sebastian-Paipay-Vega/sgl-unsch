import { parseConfig } from '../../src/config/env.schema';
import { DatabaseService } from '../../src/infrastructure/database/database.service';
import { RedisService } from '../../src/infrastructure/redis/redis.service';

// Puerto 1: nada escucha ahí, así que la conexión se rechaza al instante.
const unreachable = parseConfig({
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://sgl:sgl@127.0.0.1:1/sgl',
  REDIS_URL: 'redis://127.0.0.1:1/0'
});
const empty = parseConfig({ NODE_ENV: 'test' });

describe('DatabaseService', () => {
  it('informa not_configured sin DATABASE_URL y no expone una instancia', async () => {
    const database = new DatabaseService(empty);
    expect(database.isConfigured).toBe(false);
    await expect(database.ping()).resolves.toBe('not_configured');
    expect(() => database.db).toThrow(/DATABASE_URL/);
    await database.onModuleDestroy();
  });

  it('informa down si PostgreSQL no responde', async () => {
    const database = new DatabaseService(unreachable);
    expect(database.isConfigured).toBe(true);
    expect(database.db).toBeDefined();
    await expect(database.ping()).resolves.toBe('down');
    await database.onModuleDestroy();
  });
});

describe('RedisService', () => {
  it('informa not_configured sin REDIS_URL', async () => {
    const redis = new RedisService(empty);
    expect(redis.isConfigured).toBe(false);
    await expect(redis.ping()).resolves.toBe('not_configured');
    expect(() => redis.client).toThrow(/REDIS_URL/);
    redis.onModuleDestroy();
  });

  it('informa down si Redis no responde', async () => {
    const redis = new RedisService(unreachable);
    expect(redis.isConfigured).toBe(true);
    expect(redis.client).toBeDefined();
    await expect(redis.ping()).resolves.toBe('down');
    redis.onModuleDestroy();
  });
});
