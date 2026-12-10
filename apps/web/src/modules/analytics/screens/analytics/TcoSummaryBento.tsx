'use client';

import React from 'react';
import { KpiBentoCard } from '@/modules/analytics/components/KpiBentoCard';
import type { AnalyticsWorkspaceDTO } from '@/modules/analytics/adapters/analytics.adapter';

export interface TcoSummaryBentoProps {
  kpis: AnalyticsWorkspaceDTO['kpis'] | null;
  umbralPct: number;
  loading?: boolean;
}

export function TcoSummaryBento({
  kpis,
  umbralPct,
  loading = false
}: TcoSummaryBentoProps) {
  const formatPen = (amount: number) =>
    `S/ ${amount.toLocaleString('es-PE', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })}`;

  return (
    <section aria-label="Indicadores económicos TCO y riesgo">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiBentoCard
          loading={loading}
          title="TCO Acumulado"
          value={kpis ? formatPen(kpis.tcoAcumuladoPen) : 'S/ 0'}
          subtitle="Adquisición + mantenimiento + operación"
          invertTrendColors={true}
          trend={
            kpis
              ? {
                  deltaPct: kpis.tcoDeltaPct,
                  label: 'vs período anterior'
                }
              : undefined
          }
        />

        <KpiBentoCard
          loading={loading}
          title="Costo por Hora de Uso"
          value={kpis ? `S/ ${kpis.costoPorHoraPen.toFixed(2)}` : 'S/ 0.00'}
          unit="/ h"
          subtitle="Promedio ponderado del parque"
          invertTrendColors={true}
          trend={
            kpis
              ? {
                  deltaPct: kpis.costoHoraDeltaPct,
                  label: 'eficiencia operativa'
                }
              : undefined
          }
        />

        <KpiBentoCard
          loading={loading}
          title="Activos sobre Umbral"
          value={kpis ? kpis.activosSobreUmbral : 0}
          unit="equipos"
          subtitle={`Superan ${umbralPct}% del valor de reposición`}
          badgeText={kpis && kpis.activosSobreUmbral > 0 ? 'Recambio' : undefined}
          badgeSeverity="warning"
          invertTrendColors={true}
          trend={
            kpis
              ? {
                  deltaPct: kpis.activosSobreUmbralDeltaPct,
                  label: 'candidatos a baja'
                }
              : undefined
          }
        />

        <KpiBentoCard
          loading={loading}
          title="Equipos en Riesgo Alto"
          value={kpis ? kpis.riesgoAltoCount : 0}
          unit="activos"
          subtitle="Probabilidad × Impacto ≥ 15"
          badgeText={kpis && kpis.riesgoAltoCount > 0 ? 'Crítico' : undefined}
          badgeSeverity="danger"
          invertTrendColors={true}
          trend={
            kpis
              ? {
                  deltaPct: kpis.riesgoAltoDeltaPct,
                  label: 'prioridad de atención'
                }
              : undefined
          }
        />
      </div>
    </section>
  );
}
