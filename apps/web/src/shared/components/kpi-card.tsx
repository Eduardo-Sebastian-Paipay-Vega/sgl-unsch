'use client';

import React from 'react';
import { ProgressBar } from 'primereact/progressbar';
import { StatusBadge, type StatusBadgeVariant } from './status-badge';

export type KpiIconTone = 'emerald' | 'zinc' | 'amber' | 'rose' | 'sky' | 'brand';
export type KpiProgressTone = 'brand' | 'success' | 'warning' | 'danger' | 'info';

export interface KpiCardProps {
  title: string;
  value: React.ReactNode;
  unit?: string;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  iconTone?: KpiIconTone;
  badge?: {
    label: string;
    variant?: StatusBadgeVariant;
  };
  progress?: {
    value: number;
    tone?: string;
    ariaLabel?: string;
    showBar?: boolean;
  };
  trend?: {
    deltaPct: number;
    label: string;
    invertColors?: boolean;
  };
  footer?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  loading?: boolean;
  className?: string;
}

const ICON_BOX_CLASS: Record<KpiIconTone, string> = {
  emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  zinc: 'bg-muted text-muted-foreground',
  amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
  sky: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
  brand: 'bg-brand-tint text-brand-primary dark:text-rose-300'
};

export function KpiCard({
  title,
  value,
  unit,
  subtitle,
  icon,
  iconTone = 'zinc',
  badge,
  progress,
  trend,
  footer,
  active = false,
  onClick,
  loading = false,
  className = ''
}: KpiCardProps) {
  if (loading) {
    return (
      <div
        className={`bg-card border border-border rounded-2xl p-5 flex flex-col justify-between min-h-[142px] animate-pulse ${className}`.trim()}
        aria-busy="true"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="h-3.5 w-28 rounded bg-muted" />
          <div className="h-8 w-8 rounded-lg bg-muted" />
        </div>
        <div className="h-8 w-24 rounded bg-muted my-2" />
        <div className="flex items-center justify-between gap-2">
          <div className="h-3 w-32 rounded bg-muted/80" />
          <div className="h-5 w-14 rounded-full bg-muted" />
        </div>
      </div>
    );
  }

  let pillLabel = badge?.label;
  let pillVariant: StatusBadgeVariant = badge?.variant ?? 'neutral';

  if (!pillLabel && trend) {
    const sign = trend.deltaPct > 0 ? '+' : '';
    pillLabel = `${sign}${trend.deltaPct}%`;
    if (trend.deltaPct === 0) {
      pillVariant = 'neutral';
    } else {
      const isUp = trend.deltaPct > 0;
      const isFavorable = trend.invertColors ? !isUp : isUp;
      pillVariant = isFavorable ? 'success' : 'danger';
    }
  }

  const cardSurfaceClass = `bg-card border border-border rounded-2xl p-5 flex flex-col justify-between min-h-[142px] text-left w-full transition-colors ${
    active ? 'ring-2 ring-brand-primary bg-accent/60' : 'hover:border-brand-accent/60'
  } ${className}`.trim();

  const innerContent = (
    <>
      {/* Fila Superior: Título + Caja de ícono cuadrada */}
      <div className="flex items-center justify-between gap-3 w-full">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        {icon && (
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${ICON_BOX_CLASS[iconTone]}`}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>

      {/* Fila Central: Cifra principal (Outfit) + unidad sutil */}
      <div className="flex items-baseline gap-1.5 my-2">
        <span className="font-heading text-3xl font-bold text-foreground tracking-tight tabular-nums">
          {value}
        </span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>

      {/* Barra de progreso opcional */}
      {progress?.showBar && (
        <ProgressBar
          value={Math.round(progress.value)}
          showValue={false}
          className="mb-2 h-1.5 w-full"
          aria-label={progress.ariaLabel ?? title}
          aria-valuenow={Math.round(progress.value)}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      )}

      {/* Fila Inferior: Subtítulo descriptivo + Pill badge alineado a la derecha */}
      {(subtitle || trend?.label || pillLabel) && (
        <div className="flex items-center justify-between gap-2 pt-1 w-full">
          <span
            className="text-xs text-muted-foreground truncate"
            title={typeof subtitle === 'string' ? subtitle : (trend?.label ?? '')}
          >
            {subtitle ?? trend?.label ?? ''}
          </span>
          {pillLabel && (
            <StatusBadge
              variant={pillVariant}
              size="small"
              showDot={false}
              label={pillLabel}
              className="shrink-0 tabular-nums"
            />
          )}
        </div>
      )}

      {footer && <div className="mt-3 pt-3 border-t border-border w-full">{footer}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`${cardSurfaceClass} cursor-pointer`}
      >
        {innerContent}
      </button>
    );
  }

  return <article className={cardSurfaceClass}>{innerContent}</article>;
}
