'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { Knob } from 'primereact/knob';
import { Tag } from 'primereact/tag';
import {
  Thermometer,
  Droplets,
  Zap,
  Flame,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon
} from 'lucide-react';
import type {
  EnvironmentalTelemetryDTO,
  ThresholdStatus
} from '@/modules/analytics/adapters/iot-map.adapter';
import { fallbackLabel } from '@/shared/lib/status-fallback';

export interface EnvironmentalGaugesGridProps {
  lecturas: EnvironmentalTelemetryDTO['lecturas'];
  esSalaServidores: boolean;
}

const STATUS_META: Record<
  ThresholdStatus,
  {
    label: string;
    severity: 'success' | 'warning' | 'danger';
    colorVar: string;
    icon: React.ReactNode;
  }
> = {
  NORMAL: {
    label: 'Normal',
    severity: 'success',
    colorVar: 'var(--utilities-success)',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  PREVENTIVO: {
    label: 'Preventivo',
    severity: 'warning',
    colorVar: 'var(--utilities-warning)',
    icon: <AlertTriangle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  CRITICO: {
    label: 'Crítico',
    severity: 'danger',
    colorVar: 'var(--utilities-error)',
    icon: <AlertOctagon className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  }
};

export function EnvironmentalGaugesGrid({
  lecturas,
  esSalaServidores
}: EnvironmentalGaugesGridProps) {
  const isServerTempCritical = esSalaServidores && lecturas.temperaturaC > 24;
  const tempEffectiveStatus: ThresholdStatus = isServerTempCritical
    ? 'CRITICO'
    : lecturas.temperaturaEstado;

  const gauges = [
    {
      key: 'temp',
      title: 'Temperatura',
      icon: <Thermometer className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />,
      value: lecturas.temperaturaC,
      min: 10,
      max: 40,
      unit: '°C',
      thresholdLabel: `Umbral máx: ${lecturas.temperaturaUmbralMax} °C`,
      status: tempEffectiveStatus,
      valueTemplate: '{value}°C'
    },
    {
      key: 'hum',
      title: 'Humedad Relativa',
      icon: <Droplets className="w-4 h-4 text-utility-info shrink-0" aria-hidden="true" />,
      value: lecturas.humedadPct,
      min: 0,
      max: 100,
      unit: '% RH',
      thresholdLabel: `Umbral máx: ${lecturas.humedadUmbralMax} % RH`,
      status: lecturas.humedadEstado,
      valueTemplate: '{value}%'
    },
    {
      key: 'kw',
      title: 'Consumo Eléctrico',
      icon: <Zap className="w-4 h-4 text-accent-gold shrink-0" aria-hidden="true" />,
      value: lecturas.consumoKw,
      min: 0,
      max: Math.max(20, Math.ceil(lecturas.consumoUmbralMax * 1.25)),
      unit: 'kW',
      thresholdLabel: `Umbral máx: ${lecturas.consumoUmbralMax} kW`,
      status: lecturas.consumoEstado,
      valueTemplate: '{value} kW'
    },
    {
      key: 'smoke',
      title: 'Sensor de Humo',
      icon: <Flame className="w-4 h-4 text-utility-error shrink-0" aria-hidden="true" />,
      value: lecturas.humoPpm,
      min: 0,
      max: 50,
      unit: 'ppm',
      thresholdLabel: `Umbral máx: ${lecturas.humoUmbralMax} ppm`,
      status: lecturas.humoEstado,
      valueTemplate: '{value}'
    }
  ];

  return (
    <section aria-label="Medidores ambientales instantáneos">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {gauges.map((g) => {
          const meta = STATUS_META[g.status] ?? { ...STATUS_META.NORMAL, label: fallbackLabel(g.status) };
          return (
            <Card
              key={g.key}
              className={`border shadow-sm ${
                g.status === 'CRITICO' ? 'border-utility-error bg-utility-error/5' : 'border-border'
              }`}
            >
              <div className="flex flex-col items-center text-center gap-2">
                <div className="flex items-center justify-center gap-1.5 w-full">
                  {g.icon}
                  <h2 className="text-xs sm:text-sm font-bold text-foreground truncate">{g.title}</h2>
                </div>

                <div
                  role="meter"
                  aria-label={`${g.title}: ${g.value} ${g.unit}`}
                  aria-valuemin={g.min}
                  aria-valuemax={g.max}
                  aria-valuenow={g.value}
                  className="tabular-nums"
                >
                  <Knob
                    value={g.value}
                    min={g.min}
                    max={g.max}
                    readOnly
                    size={108}
                    strokeWidth={11}
                    valueTemplate={g.valueTemplate}
                    valueColor={meta.colorVar}
                    rangeColor="var(--secondary-colors-gray-200)"
                    textColor="var(--secondary-colors-gray-900)"
                    aria-label={`${g.title} ${g.value} ${g.unit}`}
                  />
                </div>

                <Tag
                  severity={meta.severity}
                  value={
                    <span className="inline-flex items-center text-xs font-semibold">
                      {meta.icon}
                      <span>{meta.label}</span>
                    </span>
                  }
                />

                <p className="text-xs text-muted-foreground tabular-nums">
                  {g.thresholdLabel}
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
