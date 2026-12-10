import { InvalidConfigError, parseConfig } from '../../src/config/env.schema';

const SECRET = 'x'.repeat(32);

describe('parseConfig', () => {
  it('aplica valores por defecto en desarrollo sin base ni Redis', () => {
    const config = parseConfig({});
    expect(config).toMatchObject({ NODE_ENV: 'development', PORT: 3001, API_PREFIX: 'api/v1', THROTTLE_LIMIT: 120 });
    expect(config.DATABASE_URL).toBeUndefined();
  });

  it('quita las barras del prefijo y convierte el puerto', () => {
    expect(parseConfig({ API_PREFIX: '/api/v1/', PORT: '8080' })).toMatchObject({ API_PREFIX: 'api/v1', PORT: 8080 });
  });

  it('trata una variable vacía como ausente', () => {
    expect(parseConfig({ DATABASE_URL: '  ', JWT_SECRET: '' }).DATABASE_URL).toBeUndefined();
  });

  it('exige DATABASE_URL, REDIS_URL y JWT_SECRET en producción', () => {
    expect(() => parseConfig({ NODE_ENV: 'production' })).toThrow(InvalidConfigError);
    try {
      parseConfig({ NODE_ENV: 'production' });
    } catch (error) {
      expect((error as Error).message).toMatch(/DATABASE_URL.*\n.*REDIS_URL.*\n.*JWT_SECRET/);
    }
  });

  it('con sesiones en Durable Objects, REDIS_URL es opcional en producción', () => {
    const config = parseConfig({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://u:p@db:5432/sgl',
      JWT_SECRET: SECRET,
      SESSION_DO_BASE_URL: 'https://edge.example.org',
      EDGE_INTERNAL_SECRET: 'secreto-interno-de-prueba'
    });
    expect(config.REDIS_URL).toBeUndefined();
  });

  it('sin Durable Objects, sigue exigiendo REDIS_URL en producción', () => {
    expect(() =>
      parseConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://u:p@db:5432/sgl', JWT_SECRET: SECRET })
    ).toThrow(/REDIS_URL/);
  });

  it('acepta producción completa', () => {
    const config = parseConfig({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://u:p@db:5432/sgl',
      REDIS_URL: 'redis://:p@cache:6379/0',
      JWT_SECRET: SECRET
    });
    expect(config.NODE_ENV).toBe('production');
  });

  it('rechaza un JWT_SECRET corto sin mostrar su valor', () => {
    expect(() => parseConfig({ JWT_SECRET: 'secreto-corto' })).toThrow(/JWT_SECRET: debe tener al menos 32/);
    expect(() => parseConfig({ JWT_SECRET: 'secreto-corto' })).not.toThrow(/secreto-corto/);
  });

  it('rechaza URLs con esquema incorrecto', () => {
    expect(() => parseConfig({ DATABASE_URL: 'mysql://x' })).toThrow(/DATABASE_URL/);
    expect(() => parseConfig({ REDIS_URL: 'http://x' })).toThrow(/REDIS_URL/);
  });

  it('rechaza el endpoint pooled de Neon sin mostrar la URL y acepta el directo', () => {
    const pooled = 'postgresql://usuario-demo@ep-demo-123-pooler.us-east-2.aws.neon.tech/sgl?sslmode=require';
    expect(() => parseConfig({ DATABASE_URL: pooled })).toThrow(/DATABASE_URL: no debe usar el endpoint pooled/);
    expect(() => parseConfig({ DATABASE_URL: pooled })).not.toThrow(/usuario-demo/);
    const direct = 'postgresql://usuario-demo@ep-demo-123.us-east-2.aws.neon.tech/sgl?sslmode=require';
    expect(parseConfig({ DATABASE_URL: direct }).DATABASE_URL).toBe(direct);
  });
});
