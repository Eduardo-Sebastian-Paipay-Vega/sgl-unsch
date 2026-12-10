import { IncidentPriority, IncidentStatus } from '@sgl-unsch/contracts';
import { DomainWorkerError } from '../../../shared/http-kernel';

const ALLOWED_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  [IncidentStatus.REGISTRADA]: [IncidentStatus.ASIGNADA, IncidentStatus.CANCELADA],
  [IncidentStatus.ASIGNADA]: [IncidentStatus.EN_DIAGNOSTICO, IncidentStatus.CANCELADA],
  [IncidentStatus.EN_DIAGNOSTICO]: [IncidentStatus.EN_ATENCION, IncidentStatus.CANCELADA],
  [IncidentStatus.EN_ATENCION]: [IncidentStatus.RESUELTA, IncidentStatus.CANCELADA],
  [IncidentStatus.RESUELTA]: [IncidentStatus.CERRADA, IncidentStatus.EN_DIAGNOSTICO],
  [IncidentStatus.CERRADA]: [],
  [IncidentStatus.CANCELADA]: []
};

export function assertWorkerIncidentTransition(
  current: IncidentStatus,
  next: IncidentStatus,
  options: { motivoCancelacion?: string; observacionReapertura?: string } = {}
): void {
  const allowed = ALLOWED_TRANSITIONS[current] ?? [];
  if (!allowed.includes(next)) {
    throw new DomainWorkerError(
      422,
      'ILLEGAL_STATE_TRANSITION',
      `Transición de incidencia inválida: ${current} → ${next} (modelos-estado.md §2)`
    );
  }
  if (next === IncidentStatus.CANCELADA && !options.motivoCancelacion?.trim()) {
    throw new DomainWorkerError(422, 'CANCELLATION_REASON_REQUIRED', 'Cancelar una incidencia requiere motivoCancelacion');
  }
  if (current === IncidentStatus.RESUELTA && next === IncidentStatus.EN_DIAGNOSTICO && !options.observacionReapertura?.trim()) {
    throw new DomainWorkerError(
      422,
      'REOPEN_OBSERVATION_REQUIRED',
      'Reabrir una incidencia RESUELTA requiere observacionReapertura'
    );
  }
}

export function computeWorkerTriagePriority(
  severidadReportada: IncidentPriority,
  afectaPracticaEnCurso: boolean
): IncidentPriority {
  if (!afectaPracticaEnCurso) return severidadReportada;
  if (severidadReportada === IncidentPriority.BAJA) return IncidentPriority.MEDIA;
  if (severidadReportada === IncidentPriority.MEDIA) return IncidentPriority.ALTA;
  return IncidentPriority.CRITICA;
}
