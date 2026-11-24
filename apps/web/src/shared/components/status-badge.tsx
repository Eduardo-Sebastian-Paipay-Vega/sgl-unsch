import React from 'react';
import { AssetTechnicalCondition, type AssetPatrimonialStatus } from '@sgl-unsch/contracts';

interface StatusBadgeProps {
  status: AssetTechnicalCondition | AssetPatrimonialStatus | string;
  size?: 'small' | 'normal';
}

export function StatusBadge({ status, size = 'normal' }: StatusBadgeProps) {
  let label = status;
  let bgClass = 'bg-slate-100 text-slate-700 border-slate-300';

  switch (status) {
    case AssetTechnicalCondition.OPERATIVO:
    case 'OPERATIVO':
    case 'ACTIVO':
      label = status === 'ACTIVO' ? 'Patrimonial Activo' : 'Técnico Operativo';
      bgClass = 'bg-emerald-50 text-emerald-800 border-emerald-300';
      break;

    case AssetTechnicalCondition.EN_MANTENIMIENTO:
    case 'EN_MANTENIMIENTO':
    case 'BAJA_EN_TRAMITE':
      label = status === 'BAJA_EN_TRAMITE' ? 'Baja en Trámite' : 'En Mantenimiento';
      bgClass = 'bg-amber-50 text-amber-800 border-amber-300';
      break;

    case AssetTechnicalCondition.EN_FALLA:
    case 'EN_FALLA':
    case 'DE_BAJA':
      label = status === 'DE_BAJA' ? 'De Baja' : 'En Falla Crítica';
      bgClass = 'bg-rose-50 text-rose-800 border-rose-300';
      break;

    case AssetTechnicalCondition.DESCONOCIDO:
    case 'DESCONOCIDO':
    default:
      label = status || 'Sin Estado';
      bgClass = 'bg-slate-100 text-slate-700 border-slate-300';
      break;
  }

  const sizeClass = size === 'small' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border ${sizeClass} ${bgClass}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current" />
      {label}
    </span>
  );
}
