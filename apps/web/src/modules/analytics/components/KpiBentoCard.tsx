'use client';

import React from 'react';
import { KpiCard, type KpiProgressTone } from '@/shared/components/kpi-card';
import type { StatusBadgeVariant } from '@/shared/components/status-badge';

export interface KpiBentoCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  progress?: {
    value: number;
    tone?: KpiProgressTone;
    ariaLabel?: string;
  };
  /**
   * @deprecated Preferir `progress` lineal. Mantenido por compatibilidad de API.
   */
  knob?: {
    value: number;
    min?: number;
    max?: number;
    valueTemplate?: string;
    ariaLabel: string;
    tone?: 'brand' | 'success' | 'warning' | 'danger' | 'info';
  };
  trend?: {
    deltaPct: number;
    label: string;
  };
  /**
   * Cuando `true`, subir la métrica (deltaPct > 0) es negativo (e.g. tasa de incidencias o MTTR).
   */
  invertTrendColors?: boolean;
  badgeText?: string;
  badgeSeverity?: 'success' | 'warning' | 'danger' | 'info';
  loading?: boolean;
  className?: string;
}

const BADGE_SEVERITY_MAP: Record<'success' | 'warning' | 'danger' | 'info', StatusBadgeVariant> = {
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info'
};

export function KpiBentoCard({
  title,
  value,
  unit,
  subtitle,
  icon,
  progress,
  trend,
  invertTrendColors = false,
  badgeText,
  badgeSeverity = 'info',
  loading = false,
  className = ''
}: KpiBentoCardProps) {
  return (
    <KpiCard
      title={title}
      value={value}
      unit={unit}
      subtitle={subtitle}
      icon={icon}
      progress={progress}
      badge={
        badgeText
          ? { label: badgeText, variant: BADGE_SEVERITY_MAP[badgeSeverity] }
          : undefined
      }
      trend={
        trend
          ? {
              deltaPct: trend.deltaPct,
              label: trend.label,
              invertColors: invertTrendColors
            }
          : undefined
      }
      loading={loading}
      className={className}
    />
  );
}
