import { NotFoundException } from '@nestjs/common';
import { createRequestMetricsMiddleware } from '../../src/app.setup';
import { parseConfig } from '../../src/config/env.schema';
import type { DatabaseService } from '../../src/infrastructure/database/database.service';
import { HealthController } from '../../src/modules/health/health.controller';
import type { HealthService } from '../../src/modules/health/health.service';
import { OperationalMetricsService, percentile } from '../../src/modules/health/operational-metrics.service';

const TOKEN = 'token-de-metricas-de-prueba-123';

function controller(env: Record<string, string>, metrics = new OperationalMetricsService()) {
  const db = { poolStats: () => ({ total: 3, idle: 2, waiting: 0, max: 10 }) } as unknown as DatabaseService;
  return { metrics, ctrl: new HealthController({} as HealthService, metrics, db, parseConfig({ NODE_ENV: 'test', ...env })) };
}

describe('OperationalMetricsService', () => {
  it('calcula percentiles por rango más cercano', () => {
    const sorted = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(percentile(sorted, 50)).toBe(50);
    expect(percentile(sorted, 95)).toBe(95);
    expect(percentile([], 95)).toBeNull();
  });

  it('resume latencia y errores sin exponer rutas ni usuarios', () => {
    const m = new OperationalMetricsService();
    for (let i = 1; i <= 20; i++) m.record(i * 10, 200);
    m.record(5, 404);
    m.record(7, 503);
    const snap = m.snapshot(null);
    expect(snap.requests).toMatchObject({ total: 22, errors4xx: 1, errors5xx: 1, windowSize: 22, maxMs: 200 });
    expect(snap.requests.p95Ms).toBe(190);
    expect(snap.dbPool).toBeNull();
    expect(Object.keys(snap).sort()).toEqual(['dbPool', 'generatedAt', 'memory', 'requests', 'startedAt', 'uptimeSeconds']);
  });

  it('conserva solo las últimas 1000 muestras', () => {
    const m = new OperationalMetricsService();
    for (let i = 0; i < 1500; i++) m.record(1, 200);
    expect(m.snapshot(null).requests).toMatchObject({ total: 1500, windowSize: 1000 });
  });
});

describe('middleware de métricas', () => {
  function run(url: string) {
    const record = jest.fn();
    let finish: () => void = () => undefined;
    const res = { statusCode: 200, on: (_e: 'finish', cb: () => void) => (finish = cb) };
    const next = jest.fn();
    createRequestMetricsMiddleware({ record })(({ originalUrl: url }), res, next);
    finish();
    return { record, next };
  }

  it('registra peticiones de negocio y omite las sondas /health', () => {
    expect(run('/api/v1/laboratorios').record).toHaveBeenCalledWith(expect.any(Number), 200);
    expect(run('/health/ready').record).not.toHaveBeenCalled();
    expect(run('/api/v1/health/metrics').record).not.toHaveBeenCalled();
    expect(run('/health/ready').next).toHaveBeenCalled();
  });
});

describe('GET health/metrics', () => {
  it('responde 404 sin METRICS_TOKEN configurado', () => {
    expect(() => controller({}).ctrl.operationalMetrics(TOKEN)).toThrow(NotFoundException);
  });

  it('responde 404 con token ausente o incorrecto', () => {
    const { ctrl } = controller({ METRICS_TOKEN: TOKEN });
    expect(() => ctrl.operationalMetrics(undefined)).toThrow(NotFoundException);
    expect(() => ctrl.operationalMetrics('otro-token-distinto-de-igual-largo')).toThrow(NotFoundException);
  });

  it('entrega el resumen con el token correcto, incluidas las conexiones del pool', () => {
    const { ctrl, metrics } = controller({ METRICS_TOKEN: TOKEN });
    metrics.record(120, 200);
    const snap = ctrl.operationalMetrics(TOKEN);
    expect(snap.requests.p50Ms).toBe(120);
    expect(snap.dbPool).toEqual({ total: 3, idle: 2, waiting: 0, max: 10 });
  });
});
