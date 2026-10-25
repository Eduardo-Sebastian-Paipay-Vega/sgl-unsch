import { Injectable, NotImplementedException } from '@nestjs/common';

export interface AuditLogQueryDto {
  actorEmail?: string;
  recurso?: string;
  fechaInicio?: string;
  fechaFin?: string;
}

@Injectable()
export class IntegrityService {
  async queryAuditLogs(_query: AuditLogQueryDto): Promise<{ total: number; logs: unknown[] }> {
    // Esqueleto arquitectónico para RF-037 (Registro Inmutable de Auditoría Transaccional)
    throw new NotImplementedException(
      'M5_INTEGRITY: Consulta de pistas de auditoría forense WORM pendiente de repositorio'
    );
  }

  async validateIdempotencyKey(_key: string): Promise<boolean> {
    // Esqueleto arquitectónico para RF-039 (Idempotencia Transaccional)
    return true; // En esqueleto simula verificación positiva
  }
}
