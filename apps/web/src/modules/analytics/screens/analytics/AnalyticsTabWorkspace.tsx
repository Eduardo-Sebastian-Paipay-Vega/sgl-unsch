'use client';

import React from 'react';
import { TabView, TabPanel } from 'primereact/tabview';
import { Card } from 'primereact/card';
import { Skeleton } from 'primereact/skeleton';
import {
  InteractiveBarChart,
  InteractiveDonutChart,
  InteractiveLineChart,
  InteractiveRiskMatrixChart
} from '@/modules/analytics/components/AnalyticsCharts';
import { EmptyState } from '@/shared/components/empty-state';
import type { AnalyticsWorkspaceDTO } from '@/modules/analytics/adapters/analytics.adapter';
import type { AnalyticsTabKey } from './AnalyticsHeaderFilterBar';

export interface AnalyticsTabWorkspaceProps {
  activeTab: AnalyticsTabKey;
  workspace: AnalyticsWorkspaceDTO | null;
  selectedRiskCell: { prob: number; imp: number } | null;
  loading?: boolean;
  onTabChange: (tab: AnalyticsTabKey) => void;
  onSelectRiskCell: (cell: { prob: number; imp: number } | null) => void;
}

const TAB_ORDER: AnalyticsTabKey[] = ['tco', 'riesgo', 'fallas', 'anomalias'];

export function AnalyticsTabWorkspace({
  activeTab,
  workspace,
  selectedRiskCell,
  loading = false,
  onTabChange,
  onSelectRiskCell
}: AnalyticsTabWorkspaceProps) {
  const activeIndex = Math.max(0, TAB_ORDER.indexOf(activeTab));

  if (loading) {
    return (
      <Card className="border border-border shadow-sm">
        <div className="space-y-4">
          <div className="flex gap-2">
            <Skeleton width="7rem" height="2.25rem" />
            <Skeleton width="7rem" height="2.25rem" />
            <Skeleton width="7rem" height="2.25rem" />
            <Skeleton width="7rem" height="2.25rem" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Skeleton width="100%" height="18rem" borderRadius="12px" />
            <Skeleton width="100%" height="18rem" borderRadius="12px" />
          </div>
        </div>
      </Card>
    );
  }

  const isEmptyData =
    !workspace ||
    (workspace.tcoVsReplacementSeries.length === 0 &&
      workspace.candidates.length === 0 &&
      workspace.recurringFailures.length === 0 &&
      workspace.anomalies.length === 0);

  return (
    <Card className="border border-border shadow-sm">
      <TabView
        activeIndex={activeIndex}
        onTabChange={(e) => {
          const next = TAB_ORDER[e.index] ?? 'tco';
          onTabChange(next);
        }}
        scrollable
      >
        <TabPanel header="TCO y Reposición">
          {isEmptyData ? (
            <EmptyState
              variant="first-use"
              title="No se registran suficientes datos históricos para el cálculo de TCO"
              description="Amplía el alcance a toda la facultad o selecciona un rango temporal mayor."
            />
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 pt-2">
              <div className="xl:col-span-7">
                <InteractiveBarChart
                  title="Comparativa TCO Acumulado vs Valor de Reposición"
                  subtitle="Equipos evaluados en Nuevos Soles (PEN)"
                  labels={workspace.tcoVsReplacementSeries.map((item) => item.label)}
                  series={[
                    {
                      key: 'tcoPen',
                      label: 'TCO Acumulado',
                      tone: 'brand',
                      values: workspace.tcoVsReplacementSeries.map((item) => item.tcoPen),
                      unit: 'PEN'
                    },
                    {
                      key: 'reposicionPen',
                      label: 'Valor Reposición',
                      tone: 'gold',
                      values: workspace.tcoVsReplacementSeries.map((item) => item.reposicionPen),
                      unit: 'PEN'
                    }
                  ]}
                  ariaLabel="Gráfico de barras comparando TCO acumulado frente al valor de reposición"
                  height={300}
                />
              </div>
              <div className="xl:col-span-5">
                <InteractiveDonutChart
                  title="Composición de Costos TCO"
                  subtitle="Distribución por componente de gasto (máx. 5 segmentos)"
                  segments={workspace.costBreakdown}
                  unit="PEN"
                  ariaLabel="Gráfico donut de composición de costos TCO"
                />
              </div>
            </div>
          )}
        </TabPanel>

        <TabPanel header="Matriz de Riesgo (5×5)">
          {!workspace || workspace.candidates.length === 0 ? (
            <EmptyState
              variant="no-results"
              title="Sin activos evaluados en matriz de riesgo"
              description="Ejecuta la evaluación de impacto o selecciona otro ámbito."
            />
          ) : (
            <div className="pt-2">
              <InteractiveRiskMatrixChart
                items={workspace.candidates.map((c) => ({
                  id: c.id,
                  probabilidad: c.probabilidad,
                  impacto: c.impacto,
                  nivelRiesgo: c.nivelRiesgo
                }))}
                selectedCell={selectedRiskCell}
                onSelectCell={onSelectRiskCell}
              />
            </div>
          )}
        </TabPanel>

        <TabPanel header="Fallas Recurrentes">
          {!workspace || workspace.failureCategoriesTop.length === 0 ? (
            <EmptyState
              variant="no-results"
              title="Sin patrones de fallas recurrentes"
              description="No se detectaron recurrencias significativas en el período seleccionado."
            />
          ) : (
            <div className="pt-2 max-w-2xl">
              <InteractiveDonutChart
                title="Top Categorías de Fallas Recurrentes"
                subtitle="Eventos repetitivos por subsistema (máx. 5 segmentos)"
                segments={workspace.failureCategoriesTop}
                unit="eventos"
                ariaLabel="Gráfico donut de categorías de fallas recurrentes"
              />
            </div>
          )}
        </TabPanel>

        <TabPanel header="Anomalías de Telemetría">
          {!workspace || workspace.anomalyTrend.length === 0 ? (
            <EmptyState
              variant="no-results"
              title="Sin anomalías de telemetría detectadas"
              description="Los sensores y registros de actividad se mantienen dentro de la línea base."
            />
          ) : (
            <div className="pt-2">
              <InteractiveLineChart
                title="Tendencia de Anomalías Detectadas"
                subtitle="Comparación diaria frente a línea base operativa"
                labels={workspace.anomalyTrend.map((p) => p.etiqueta)}
                series={[
                  {
                    key: 'anomalias',
                    label: 'Anomalías detectadas',
                    tone: 'danger',
                    values: workspace.anomalyTrend.map((p) => p.anomalias),
                    unit: 'ev.'
                  },
                  {
                    key: 'lineaBase',
                    label: 'Línea base esperada',
                    tone: 'info',
                    values: workspace.anomalyTrend.map((p) => p.lineaBase),
                    unit: 'ev.'
                  }
                ]}
                threshold={{ value: 3, label: 'Umbral alerta (3 ev.)' }}
                ariaLabel="Gráfico lineal de anomalías de telemetría frente a línea base"
                height={280}
              />
            </div>
          )}
        </TabPanel>
      </TabView>
    </Card>
  );
}
