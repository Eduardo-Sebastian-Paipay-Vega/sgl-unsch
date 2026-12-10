import { UnprocessableEntityException } from '@nestjs/common';
import {
  AssetAvailability,
  AssetPatrimonialStatus,
  AssetTechnicalCondition,
  type PublicAssetSummaryDto
} from '@sgl-unsch/contracts';

export type AssetAxis = 'condicion_tecnica' | 'disponibilidad' | 'situacion_patrimonial';

export interface AssetStateSnapshot {
  condicionTecnica: AssetTechnicalCondition;
  disponibilidad: AssetAvailability;
  situacionPatrimonial: AssetPatrimonialStatus;
}

export function normalizeAssetCode(code: string): string {
  return code.trim().toUpperCase();
}

/**
 * Valida transiciones de estado en los 3 ejes desacoplados (modelos-estado.md §1, INV-ACT-01..07).
 */
export function validateAssetStateTransition(
  current: AssetStateSnapshot,
  axis: AssetAxis,
  nextValue: string,
  options: { hasSuccessfulMaintenance?: boolean } = {}
): AssetStateSnapshot {
  if (current.situacionPatrimonial === AssetPatrimonialStatus.DE_BAJA) {
    throw new UnprocessableEntityException({
      code: 'ASSET_DECOMMISSIONED',
      message: 'Un activo DE_BAJA es terminal y no admite cambios de estado (INV-ACT-01)'
    });
  }

  if (axis === 'condicion_tecnica') {
    const target = nextValue as AssetTechnicalCondition;
    if (!Object.values(AssetTechnicalCondition).includes(target)) {
      throw new UnprocessableEntityException({
        code: 'ILLEGAL_STATE_TRANSITION',
        message: `Condición técnica inválida: ${nextValue}`
      });
    }
    if (
      current.condicionTecnica === AssetTechnicalCondition.EN_FALLA &&
      target === AssetTechnicalCondition.OPERATIVO &&
      !options.hasSuccessfulMaintenance
    ) {
      throw new UnprocessableEntityException({
        code: 'ILLEGAL_STATE_TRANSITION',
        message: 'Un activo EN_FALLA requiere mantenimiento EXITOSO para pasar a OPERATIVO (INV-ACT-03/04)'
      });
    }
    return { ...current, condicionTecnica: target };
  }

  if (axis === 'disponibilidad') {
    const target = nextValue as AssetAvailability;
    if (!Object.values(AssetAvailability).includes(target)) {
      throw new UnprocessableEntityException({
        code: 'ILLEGAL_STATE_TRANSITION',
        message: `Disponibilidad inválida: ${nextValue}`
      });
    }
    if (
      target === AssetAvailability.PRESTADO &&
      current.condicionTecnica !== AssetTechnicalCondition.OPERATIVO
    ) {
      throw new UnprocessableEntityException({
        code: 'ASSET_NOT_OPERATIVE',
        message: 'Solo se puede prestar un activo en condición OPERATIVO (INV-ACT-02)'
      });
    }
    return { ...current, disponibilidad: target };
  }

  const target = nextValue as AssetPatrimonialStatus;
  if (!Object.values(AssetPatrimonialStatus).includes(target)) {
    throw new UnprocessableEntityException({
      code: 'ILLEGAL_STATE_TRANSITION',
      message: `Situación patrimonial inválida: ${nextValue}`
    });
  }
  if (
    target === AssetPatrimonialStatus.DE_BAJA &&
    current.disponibilidad !== AssetAvailability.DISPONIBLE
  ) {
    throw new UnprocessableEntityException({
      code: 'ILLEGAL_STATE_TRANSITION',
      message: 'Para dar de baja un activo debe estar DISPONIBLE (INV-ACT-01)'
    });
  }
  return { ...current, situacionPatrimonial: target };
}

/**
 * Proyección pública cerrada (RF-047, RN-ACT-32..34):
 * nunca incluye IP, MAC, serie, costos ni datos del custodio.
 */
export function toPublicQrProjection(row: {
  codigo_institucional: string;
  categoria: string;
  marca: string;
  modelo: string;
  condicion_tecnica: string;
  disponibilidad: string;
  nombre_lab: string;
  pabellon: string;
}): PublicAssetSummaryDto {
  return {
    codigoInstitucional: row.codigo_institucional,
    categoria: row.categoria,
    marca: row.marca,
    modelo: row.modelo,
    condicionTecnica: row.condicion_tecnica as AssetTechnicalCondition,
    disponibilidad: row.disponibilidad as AssetAvailability,
    nombreLaboratorio: row.nombre_lab,
    pabellon: row.pabellon
  };
}
