import { createHash } from 'node:crypto';

export interface AuditRecordInput {
  usuarioId?: string | null;
  actorSistema?: string | null;
  accion: string;
  entidad: string;
  entidadId?: string | null;
  detalles: Record<string, unknown>;
  direccionIp?: string | null;
  agenteUsuario?: string | null;
  correlationId?: string | null;
}

export interface DomainEventInput {
  entidad: 'ACTIVO' | 'INCIDENCIA' | 'ORDEN_PREVENTIVA' | 'LABORATORIO';
  entidadId: string;
  tipoEvento: string;
  estadoPrevio?: string | null;
  estadoNuevo?: string | null;
  motivo?: string | null;
  datos?: Record<string, unknown>;
  usuarioId?: string | null;
  actorSistema?: string | null;
}

export function hashPayloadCanonical(payload: unknown): string {
  const normalized = JSON.stringify(payload ?? {});
  return createHash('sha256').update(normalized).digest('hex');
}
