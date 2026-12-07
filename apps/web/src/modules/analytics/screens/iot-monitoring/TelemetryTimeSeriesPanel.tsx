'use client';

import React, { useMemo } from 'react';
import {
  InteractiveLineChart,
  type LineSeriesInput
} from '@/modules/analytics/components/AnalyticsCharts';
import type { EnvironmentalTelemetryDTO } from '@/modules/analytics/adapters/iot-map.adapter';

export interface TelemetryTimeSeriesPanelProps {
  serie24h: EnvironmentalTelemetryDTO['serie24h'];
  temperaturaUmbralMax: number;
  loading?: boolean;
}

export function TelemetryTimeSeriesPanel({
  serie24h,
  temperaturaUmbralMax,
  loading = false
}: TelemetryTimeSeriesPanelProps) {
  const labels = useMemo(() => serie24h.map((p) => p.hora), [serie24h]);

  const series: LineSeriesInput[] = useMemo(
    () => [
      {
        key: 'temperaturaC',
        label: 'Temperatura',
        tone: 'danger',
        values: serie24h.map((p) => p.temperaturaC),
        unit: '°C'
      },
      {
        key: 'humedadPct',
        label: 'Humedad Relativa',
        tone: 'info',
        values: serie24h.map((p) => p.humedadPct),
        unit: '% RH'
      },
      {
        key: 'consumoKw',
        label: 'Consumo Eléctrico',
        tone: 'gold',
        values: serie24h.map((p) => p.consumoKw),
        unit: 'kW'
      }
    ],
    [serie24h]
  );

  const summaryAria = useMemo(() => {
    if (serie24h.length === 0) return 'Sin datos de serie temporal 24 horas';
    const temps = serie24h.map((p) => p.temperaturaC);
    const minT = Math.min(...temps);
    const maxT = Math.max(...temps);
    const latestT = temps[temps.length - 1];
    return `Evolución ambiental últimas 24 horas. Temperatura mínima ${minT} °C, máxima ${maxT} °C, última lectura ${latestT} °C. Umbral crítico ${temperaturaUmbralMax} °C.`;
  }, [serie24h, temperaturaUmbralMax]);

  return (
    <InteractiveLineChart
      title="Serie Temporal Ambiental (Últimas 24 horas)"
      subtitle="Comparativa de temperatura, humedad y carga eléctrica con línea de umbral térmico crítico."
      labels={labels}
      series={series}
      threshold={{
        value: temperaturaUmbralMax,
        label: `Umbral Crítico (${temperaturaUmbralMax} °C)`
      }}
      loading={loading}
      ariaLabel={summaryAria}
      height={260}
    />
  );
}
