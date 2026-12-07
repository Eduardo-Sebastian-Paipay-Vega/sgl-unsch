import { createHash } from 'node:crypto';

export interface DossierHashPayload {
  escuelaId: string;
  periodoAcademico: string;
  estandar: 'SUNEDU' | 'ICACIT' | 'AMBOS';
  resumenIndicadores: Record<string, unknown>;
}

/**
 * Calcula un hash SHA-256 determinista sobre el resumen de indicadores
 * para garantizar la integridad inmutable de dossiers SUNEDU/ICACIT (RF-087).
 */
export function computeDossierIntegrityHash(payload: DossierHashPayload): string {
  const canonical = JSON.stringify({
    escuelaId: payload.escuelaId,
    periodoAcademico: payload.periodoAcademico,
    estandar: payload.estandar,
    resumenIndicadores: payload.resumenIndicadores
  });
  return createHash('sha256').update(canonical).digest('hex');
}

export interface PublicLaboratoryProjection {
  id: string;
  codigoSala: string;
  nombreLab: string;
  pabellon: string;
  piso: string;
  capacidadPuestos: number;
  estaActivo: boolean;
}

/**
 * Proyección pública cerrada de laboratorio sin PII ni datos internos sensibles.
 */
export function sanitizePublicLabProjection(row: {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
  pabellon: string;
  piso: string;
  capacidad_puestos: number;
  esta_activo: boolean;
}): PublicLaboratoryProjection {
  return {
    id: row.id,
    codigoSala: row.codigo_sala,
    nombreLab: row.nombre_lab,
    pabellon: row.pabellon,
    piso: row.piso,
    capacidadPuestos: row.capacidad_puestos,
    estaActivo: row.esta_activo
  };
}
