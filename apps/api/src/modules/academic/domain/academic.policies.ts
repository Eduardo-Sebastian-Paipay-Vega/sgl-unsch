import { ConflictException } from '@nestjs/common';
import { createHash } from 'node:crypto';

export interface SessionLogbookHashPayload {
  sesionId: string;
  grupoId: string;
  laboratorioId: string;
  temaPractica: string;
  asistenciasDetalle: Record<string, unknown>;
  incidenciasObservadas: string | null;
  cerradaPorId: string;
  cerradaEnIso: string;
}

/**
 * Calcula hash SHA-256 de bitácora al cierre de sesión de práctica (RF-055).
 */
export function computeSessionLogbookHash(payload: SessionLogbookHashPayload): string {
  const canonical = JSON.stringify(payload);
  return createHash('sha256').update(canonical).digest('hex');
}

export function assertSessionOpen(estado: 'ABIERTA' | 'CERRADA'): void {
  if (estado !== 'ABIERTA') {
    throw new ConflictException(
      'La sesión de práctica ya se encuentra cerrada y su bitácora es inmutable'
    );
  }
}
