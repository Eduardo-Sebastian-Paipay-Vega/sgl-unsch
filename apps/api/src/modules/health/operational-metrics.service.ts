import { Injectable } from '@nestjs/common';

/** Muestras de latencia que se conservan (anillo en memoria; no se persiste nada). */
const MAX_SAMPLES = 1000;

export interface OperationalMetricsSnapshot {
  generatedAt: string;
  /** Segundos desde que arrancó el proceso: un valor bajo indica un arranque en frío reciente (T-04). */
  uptimeSeconds: number;
  startedAt: string;
  requests: {
    /** Peticiones contadas desde el arranque (excluye las sondas /health/*). */
    total: number;
    errors5xx: number;
    errors4xx: number;
    /** Latencia sobre las últimas `windowSize` peticiones, en milisegundos. */
    windowSize: number;
    p50Ms: number | null;
    p95Ms: number | null;
    maxMs: number | null;
  };
  memory: { rssMb: number; heapUsedMb: number };
  /** Conexiones del pool hacia Neon (T-05); `null` si no hay base configurada. */
  dbPool: { total: number; idle: number; waiting: number; max: number } | null;
}

/** Percentil por rango más cercano sobre una lista ya ordenada. */
export function percentile(sorted: readonly number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1] ?? null;
}

/**
 * Métricas operativas agregadas para decidir T-04 (tamaño del Container) y T-05 (plan de Neon),
 * según `docs/deployment/produccion-errores-y-mejoras.md` §3.1.
 *
 * Solo guarda duración y clase de estado: no rutas, parámetros, usuarios ni cabeceras, de modo que
 * el resumen no puede filtrar datos personales ni de negocio.
 */
@Injectable()
export class OperationalMetricsService {
  private readonly startedAtMs = Date.now();
  private readonly samples: number[] = [];
  private next = 0;
  private total = 0;
  private errors5xx = 0;
  private errors4xx = 0;

  record(durationMs: number, statusCode: number): void {
    const value = Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : 0;
    if (this.samples.length < MAX_SAMPLES) this.samples.push(value);
    else {
      this.samples[this.next] = value;
      this.next = (this.next + 1) % MAX_SAMPLES;
    }
    this.total += 1;
    if (statusCode >= 500) this.errors5xx += 1;
    else if (statusCode >= 400) this.errors4xx += 1;
  }

  snapshot(dbPool: OperationalMetricsSnapshot['dbPool'], now: Date = new Date()): OperationalMetricsSnapshot {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const round = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);
    const mem = process.memoryUsage();
    const mb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;
    return {
      generatedAt: now.toISOString(),
      uptimeSeconds: Math.floor((now.getTime() - this.startedAtMs) / 1000),
      startedAt: new Date(this.startedAtMs).toISOString(),
      requests: {
        total: this.total,
        errors5xx: this.errors5xx,
        errors4xx: this.errors4xx,
        windowSize: sorted.length,
        p50Ms: round(percentile(sorted, 50)),
        p95Ms: round(percentile(sorted, 95)),
        maxMs: round(sorted[sorted.length - 1] ?? null)
      },
      memory: { rssMb: mb(mem.rss), heapUsedMb: mb(mem.heapUsed) },
      dbPool
    };
  }
}
