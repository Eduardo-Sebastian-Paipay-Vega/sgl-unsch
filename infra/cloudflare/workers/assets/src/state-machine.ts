import { AssetAvailability, AssetPatrimonialStatus, AssetTechnicalCondition } from '@sgl-unsch/contracts';
import { DomainWorkerError } from '../../../shared/http-kernel';

export type WorkerAssetAxis = 'condicion_tecnica' | 'disponibilidad' | 'situacion_patrimonial';

export interface WorkerAssetStateSnapshot {
  condicionTecnica: AssetTechnicalCondition;
  disponibilidad: AssetAvailability;
  situacionPatrimonial: AssetPatrimonialStatus;
}

/**
 * Máquina de estados pura de 3 ejes para activos (INV-ACT-01..07, modelos-estado.md §1).
 */
export function validateWorkerAssetTransition(
  current: WorkerAssetStateSnapshot,
  axis: WorkerAssetAxis,
  nextValue: string,
  options: { hasSuccessfulMaintenance?: boolean } = {}
): WorkerAssetStateSnapshot {
  if (current.situacionPatrimonial === AssetPatrimonialStatus.DE_BAJA) {
    throw new DomainWorkerError(
      422,
      'ASSET_DECOMMISSIONED',
      'Un activo DE_BAJA es terminal y no admite cambios de estado (INV-ACT-01)'
    );
  }

  if (axis === 'condicion_tecnica') {
    const target = nextValue as AssetTechnicalCondition;
    if (!Object.values(AssetTechnicalCondition).includes(target)) {
      throw new DomainWorkerError(422, 'ILLEGAL_STATE_TRANSITION', `Condición técnica inválida: ${nextValue}`);
    }
    if (
      current.condicionTecnica === AssetTechnicalCondition.EN_FALLA &&
      target === AssetTechnicalCondition.OPERATIVO &&
      !options.hasSuccessfulMaintenance
    ) {
      throw new DomainWorkerError(
        422,
        'ILLEGAL_STATE_TRANSITION',
        'Un activo EN_FALLA requiere mantenimiento EXITOSO para pasar a OPERATIVO (INV-ACT-03/04)'
      );
    }
    return { ...current, condicionTecnica: target };
  }

  if (axis === 'disponibilidad') {
    const target = nextValue as AssetAvailability;
    if (!Object.values(AssetAvailability).includes(target)) {
      throw new DomainWorkerError(422, 'ILLEGAL_STATE_TRANSITION', `Disponibilidad inválida: ${nextValue}`);
    }
    if (target === AssetAvailability.PRESTADO && current.condicionTecnica !== AssetTechnicalCondition.OPERATIVO) {
      throw new DomainWorkerError(
        422,
        'ASSET_NOT_OPERATIVE',
        'Solo se puede prestar un activo en condición OPERATIVO (INV-ACT-02)'
      );
    }
    return { ...current, disponibilidad: target };
  }

  const target = nextValue as AssetPatrimonialStatus;
  if (!Object.values(AssetPatrimonialStatus).includes(target)) {
    throw new DomainWorkerError(422, 'ILLEGAL_STATE_TRANSITION', `Situación patrimonial inválida: ${nextValue}`);
  }
  return { ...current, situacionPatrimonial: target };
}
