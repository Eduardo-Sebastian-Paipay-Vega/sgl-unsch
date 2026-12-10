import React from 'react';
import { AssetTechnicalCondition, type AssetPatrimonialStatus } from '@sgl-unsch/contracts';

export type StatusBadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand';

export interface StatusBadgeProps {
  status?: AssetTechnicalCondition | AssetPatrimonialStatus | string;
  variant?: StatusBadgeVariant;
  label?: string;
  size?: 'small' | 'normal';
  icon?: React.ReactNode;
  showDot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  success:
    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 dark:border-emerald-500/20',
  warning:
    'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 dark:border-amber-500/20',
  danger:
    'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25 dark:border-rose-500/20',
  info:
    'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/25 dark:border-sky-500/20',
  neutral:
    'bg-muted text-muted-foreground border-border dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  brand:
    'bg-brand-tint text-brand-primary border-brand-tint-border dark:text-rose-300'
};

function resolveStatusMeta(status?: string): { label: string; variant: StatusBadgeVariant } {
  switch (status) {
    case AssetTechnicalCondition.OPERATIVO:
    case 'OPERATIVO':
      return { label: 'Técnico Operativo', variant: 'success' };
    case 'ACTIVO':
      return { label: 'Patrimonial Activo', variant: 'success' };
    case AssetTechnicalCondition.EN_MANTENIMIENTO:
    case 'EN_MANTENIMIENTO':
      return { label: 'En Mantenimiento', variant: 'warning' };
    case 'BAJA_EN_TRAMITE':
      return { label: 'Baja en Trámite', variant: 'warning' };
    case AssetTechnicalCondition.EN_FALLA:
    case 'EN_FALLA':
      return { label: 'En Falla Crítica', variant: 'danger' };
    case 'DE_BAJA':
      return { label: 'De Baja', variant: 'danger' };
    case 'DESCONOCIDO':
    default:
      return { label: status || 'Sin Estado', variant: 'neutral' };
  }
}

export function StatusBadge({
  status,
  variant,
  label,
  size = 'normal',
  icon,
  showDot = true,
  className = ''
}: StatusBadgeProps) {
  const resolved = resolveStatusMeta(status);
  const finalVariant = variant ?? resolved.variant;
  const finalLabel = label ?? resolved.label;
  const sizeClass = size === 'small' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${sizeClass} ${VARIANT_CLASSES[finalVariant]} ${className}`.trim()}
    >
      {icon ? (
        <span className="shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : showDot ? (
        <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
      ) : null}
      <span>{finalLabel}</span>
    </span>
  );
}
