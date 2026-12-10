'use client';

import React from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { PageHeader, SegmentedTabs } from '@/shared/components/page-header';
import type {
  CanonicalRole,
  ScopeOptionDTO,
  TimeRangeFilter
} from '@/modules/analytics/adapters/analytics.adapter';

export interface InicioHeaderScopeBarProps {
  role: CanonicalRole;
  userName: string;
  scopeOptions: ScopeOptionDTO[];
  selectedScopeId: string;
  onScopeChange: (scopeId: string) => void;
  selectedRange: TimeRangeFilter;
  onRangeChange: (range: TimeRangeFilter) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  lastUpdatedIso?: string;
  activeScopeLabel?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
}

const RANGE_OPTIONS: { label: string; value: TimeRangeFilter }[] = [
  { label: 'Hoy', value: 'HOY' },
  { label: 'Semana', value: 'SEMANA' },
  { label: 'Mes', value: 'MES' },
  { label: 'Semestre', value: 'SEMESTRE' }
];

function formatUpdatedTime(iso?: string): string {
  if (!iso) return '--:--';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function InicioHeaderScopeBar({
  scopeOptions,
  selectedScopeId,
  onScopeChange,
  selectedRange,
  onRangeChange,
  onRefresh,
  isRefreshing,
  lastUpdatedIso,
  activeScopeLabel,
  searchValue,
  onSearchChange
}: InicioHeaderScopeBarProps) {
  const subtitle = activeScopeLabel
    ? `Ámbito activo: ${activeScopeLabel}`
    : 'Disponibilidad de puestos, parque activo, incidencias y confiabilidad operativa.';

  return (
    <PageHeader
      testId="dashboard-operativo"
      isLive
      title="Dashboard Operativo por Laboratorio"
      subtitle={subtitle}
      lastUpdatedLabel={formatUpdatedTime(lastUpdatedIso)}
      onRefresh={onRefresh}
      isRefreshing={isRefreshing}
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar ticket o laboratorio..."
      toolbarLeft={
        <SegmentedTabs
          options={RANGE_OPTIONS}
          value={selectedRange}
          onChange={onRangeChange}
          ariaLabel="Ventana temporal del dashboard"
        />
      }
      toolbarRight={
        <>
          <Link
            href="/reportes"
            className="inline-flex items-center gap-1.5 bg-brand-primary text-primary-foreground hover:bg-brand-primary-dark font-medium text-xs px-3.5 h-9 rounded-lg transition-colors shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar</span>
          </Link>

          <select
            id="inicio-scope-dropdown"
            value={selectedScopeId}
            onChange={(e) => onScopeChange(e.target.value)}
            aria-label="Filtrar por ámbito territorial"
            className="h-9 px-3 rounded-lg bg-card border border-border text-foreground text-xs focus:outline-none focus:border-ring max-w-[260px]"
          >
            {scopeOptions.length === 0 ? (
              <option value="all">Ámbito Global UNSCH</option>
            ) : (
              scopeOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))
            )}
          </select>
        </>
      }
    />
  );
}
