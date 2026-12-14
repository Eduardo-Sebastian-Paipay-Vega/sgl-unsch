import type { DependencyStatus, HealthCheckResult, LivenessResult } from '@sgl-unsch/contracts';

export interface HealthInputs {
  startedAtMs: number;
  nowMs: number;
  version: string;
  database: DependencyStatus;
  /** Estado del almacén de sesiones (SessionDO). No se expone en el cuerpo para no alterar el contrato. */
  sessionStore: DependencyStatus;
  shuttingDown?: boolean;
}

export function liveness(i: Pick<HealthInputs, 'startedAtMs' | 'nowMs'>): LivenessResult {
  return { status: 'ok', timestamp: new Date(i.nowMs).toISOString(), uptimeSeconds: Math.floor((i.nowMs - i.startedAtMs) / 1000) };
}

/**
 * Readiness equivalente al de NestJS con las sesiones en Durable Objects: Redis ya no existe (D-MIG-04),
 * por eso se informa `redis: 'not_configured'`, igual que NestJS en ese modo.
 */
export function readiness(i: HealthInputs): HealthCheckResult {
  const status = i.shuttingDown ? 'shutting_down' : i.database === 'up' && i.sessionStore === 'up' ? 'ok' : 'degraded';
  return {
    status,
    timestamp: new Date(i.nowMs).toISOString(),
    uptimeSeconds: Math.floor((i.nowMs - i.startedAtMs) / 1000),
    version: i.version,
    services: { database: i.database, redis: 'not_configured' }
  };
}
