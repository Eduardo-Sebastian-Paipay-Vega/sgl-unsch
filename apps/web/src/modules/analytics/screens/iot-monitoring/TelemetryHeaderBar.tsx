'use client';

import React from 'react';
import { Dropdown } from 'primereact/dropdown';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { RefreshCw, Radio, Server } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import type { MonitoredLabDTO } from '@/modules/analytics/adapters/iot-map.adapter';

export interface TelemetryHeaderBarProps {
  labs: MonitoredLabDTO[];
  selectedLabId: string;
  onSelectLab: (labId: string) => void;
  actualizadoEn: string | null;
  isFetching: boolean;
  onRefreshNow: () => void;
  labError?: string | null;
}

function formatClockTime(iso: string | null): string {
  if (!iso) return '--:--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function TelemetryHeaderBar({
  labs,
  selectedLabId,
  onSelectLab,
  actualizadoEn,
  isFetching,
  onRefreshNow,
  labError
}: TelemetryHeaderBarProps) {
  const selectedLab = labs.find((l) => l.id === selectedLabId) ?? null;

  return (
    <PageHeader
      isLive
      title="Monitoreo Ambiental IoT"
      subtitle={
        <>
          Telemetría de temperatura, humedad, consumo eléctrico y humo · Última lectura:{' '}
          <span className="font-semibold text-foreground tabular-nums">
            {formatClockTime(actualizadoEn)}
          </span>
        </>
      }
      badges={
        <>
          <Tag
            severity="success"
            value={
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>En vivo (30s)</span>
              </span>
            }
          />
          {selectedLab?.esSalaServidores && (
            <Tag
              value={
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Server className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sala de Servidores (&gt;24 °C crítico)</span>
                </span>
              }
              className="bg-accent-ivory text-brand-primary border border-border"
            />
          )}
        </>
      }
      lastUpdatedLabel={formatClockTime(actualizadoEn)}
      onRefresh={onRefreshNow}
      isRefreshing={isFetching}
      toolbarLeft={
        <div className="w-full sm:w-80">
          <label
            htmlFor="iot-lab-selector"
            className="block text-xs font-semibold text-foreground mb-1"
          >
            Laboratorio / Sala monitoreada
          </label>
          <Dropdown
            inputId="iot-lab-selector"
            value={selectedLabId}
            options={labs}
            optionLabel="nombreLab"
            optionValue="id"
            filter
            filterPlaceholder="Buscar sala..."
            placeholder="Selecciona un laboratorio"
            onChange={(e) => onSelectLab(String(e.value ?? ''))}
            className="w-full min-h-[40px]"
            aria-label="Seleccionar laboratorio para monitoreo ambiental"
            aria-invalid={Boolean(labError)}
          />
          {labError && (
            <p role="alert" className="text-xs text-utility-error mt-1 font-medium">
              {labError}
            </p>
          )}
        </div>
      }
      toolbarRight={
        <Button
          type="button"
          label={isFetching ? 'Actualizando...' : 'Actualizar ahora'}
          icon={<RefreshCw className={`w-4 h-4 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />}
          loading={isFetching}
          disabled={isFetching || !selectedLabId}
          onClick={onRefreshNow}
          className="min-h-[40px] bg-brand-primary border-brand-primary text-primary-foreground font-semibold shrink-0"
          aria-label="Actualizar lecturas de sensores IoT ahora"
        />
      }
    />
  );
}
