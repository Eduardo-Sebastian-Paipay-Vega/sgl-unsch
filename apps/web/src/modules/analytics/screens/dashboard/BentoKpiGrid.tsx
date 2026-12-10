'use client';

import React from 'react';
import { Activity, AlertCircle, Clock, Server } from 'lucide-react';
import { KpiCard } from '@/shared/components/kpi-card';
import type { DashboardKpisDTO } from '@/modules/analytics/adapters/analytics.adapter';

export interface BentoKpiGridProps {
  kpis?: DashboardKpisDTO;
  loading?: boolean;
}

export function BentoKpiGrid({ kpis, loading = false }: BentoKpiGridProps) {
  return (
    <section
      aria-label="Indicadores clave de rendimiento de laboratorio"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      <KpiCard
        loading={loading}
        title="Disponibilidad Global"
        icon={<Activity className="w-4 h-4" />}
        iconTone="emerald"
        value={kpis ? `${kpis.disponibilidadPct.toFixed(1)}%` : '0.0%'}
        subtitle={
          kpis
            ? `${kpis.puestosOperativos.toLocaleString('es-PE')} / ${kpis.puestosTotales.toLocaleString('es-PE')} puestos operativos`
            : 'Sin puestos registrados'
        }
        trend={
          kpis
            ? {
                deltaPct: kpis.disponibilidadDeltaPct,
                label: 'vs. período anterior'
              }
            : undefined
        }
      />

      <KpiCard
        loading={loading}
        title="Activos Operativos"
        icon={<Server className="w-4 h-4" />}
        iconTone="zinc"
        value={kpis ? kpis.activosOperativos.toLocaleString('es-PE') : '0'}
        unit={kpis ? `/ ${kpis.activosTotales.toLocaleString('es-PE')}` : undefined}
        subtitle="Parque TI e instrumental habilitado"
        trend={
          kpis
            ? {
                deltaPct: kpis.activosOperativosDeltaPct,
                label: 'parque operativo'
              }
            : undefined
        }
      />

      <KpiCard
        loading={loading}
        title="Incidencias Abiertas"
        icon={<AlertCircle className="w-4 h-4" />}
        iconTone={kpis && kpis.incidenciasCriticas > 0 ? 'rose' : 'amber'}
        value={kpis ? kpis.incidenciasAbiertas.toLocaleString('es-PE') : '0'}
        unit="tickets"
        subtitle="Atención activa en mesa de ayuda"
        badge={
          kpis
            ? {
                label: `${kpis.incidenciasCriticas} ${
                  kpis.incidenciasCriticas === 1 ? 'crítica' : 'críticas'
                }`,
                variant: kpis.incidenciasCriticas > 0 ? 'danger' : 'success'
              }
            : undefined
        }
      />

      <KpiCard
        loading={loading}
        title="MTTR Promedio"
        icon={<Clock className="w-4 h-4" />}
        iconTone="zinc"
        value={kpis ? kpis.mttrHoras.toFixed(1) : '0.0'}
        unit="hrs"
        subtitle={
          kpis
            ? `MTBF ${kpis.mtbfHoras.toLocaleString('es-PE')}h · SLA < 4.0h`
            : 'Meta SLA < 4.0h'
        }
        trend={
          kpis
            ? {
                deltaPct: kpis.mttrDeltaPct,
                label: 'meta SLA < 4.0h',
                invertColors: true
              }
            : undefined
        }
      />
    </section>
  );
}
