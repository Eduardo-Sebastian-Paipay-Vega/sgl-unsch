'use client';

import React, { useMemo, useState } from 'react';
import { SelectButton } from 'primereact/selectbutton';
import type { SelectButtonChangeEvent } from 'primereact/selectbutton';
import {
  InteractiveBarChart,
  InteractiveLineChart
} from '@/modules/analytics/components/AnalyticsCharts';
import type { DashboardTrendPointDTO } from '@/modules/analytics/adapters/analytics.adapter';

export interface ReliabilityTrendPanelProps {
  tendencia: DashboardTrendPointDTO[];
  loading?: boolean;
  ambitoNombre?: string;
}

type ChartViewMode = 'LINE' | 'BAR';

const VIEW_MODE_OPTIONS: { label: string; value: ChartViewMode }[] = [
  { label: 'Líneas (Tendencia)', value: 'LINE' },
  { label: 'Barras (Comparativo)', value: 'BAR' }
];

export function ReliabilityTrendPanel({
  tendencia,
  loading = false,
  ambitoNombre
}: ReliabilityTrendPanelProps) {
  const [viewMode, setViewMode] = useState<ChartViewMode>('LINE');

  const labels = useMemo(() => tendencia.map((p) => p.etiqueta), [tendencia]);

  const series = useMemo(
    () => [
      {
        key: 'registradas',
        label: 'Incidencias Registradas',
        tone: 'brand' as const,
        values: tendencia.map((p) => p.registradas),
        unit: 'tickets'
      },
      {
        key: 'resueltas',
        label: 'Incidencias Resueltas',
        tone: 'success' as const,
        values: tendencia.map((p) => p.resueltas),
        unit: 'tickets'
      },
      {
        key: 'mttrHoras',
        label: 'MTTR Promedio',
        tone: 'gold' as const,
        values: tendencia.map((p) => p.mttrHoras),
        unit: 'h'
      }
    ],
    [tendencia]
  );

  return (
    <section aria-label="Evolución de incidencias y confiabilidad" className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Serie temporal de confiabilidad
        </span>
        <SelectButton
          value={viewMode}
          options={VIEW_MODE_OPTIONS}
          optionLabel="label"
          optionValue="value"
          allowEmpty={false}
          onChange={(e: SelectButtonChangeEvent) => {
            if (e.value) {
              setViewMode(e.value as ChartViewMode);
            }
          }}
          aria-label="Cambiar tipo de gráfico entre líneas y barras"
          className="min-h-[44px] text-base sm:text-sm"
        />
      </div>

      {viewMode === 'LINE' ? (
        <InteractiveLineChart
          title="Tendencia de Incidencias y MTTR"
          subtitle={
            ambitoNombre
              ? `Registradas vs. resueltas y tiempo medio de reparación — ${ambitoNombre}`
              : 'Registradas vs. resueltas y tiempo medio de reparación'
          }
          labels={labels}
          series={series}
          threshold={{ value: 4, label: 'Meta SLA MTTR (4h)' }}
          loading={loading}
          ariaLabel="Gráfico de líneas de tendencia de incidencias registradas, resueltas y MTTR promedio"
          emptyTitle="Sin datos de tendencia"
          emptyDescription="No existen registros de incidencias para graficar en el período seleccionado."
        />
      ) : (
        <InteractiveBarChart
          title="Comparativo de Incidencias y MTTR"
          subtitle={
            ambitoNombre
              ? `Comparación por intervalo — ${ambitoNombre}`
              : 'Comparación por intervalo temporal'
          }
          labels={labels}
          series={series}
          loading={loading}
          ariaLabel="Gráfico de barras comparativo de incidencias registradas, resueltas y MTTR"
        />
      )}
    </section>
  );
}
