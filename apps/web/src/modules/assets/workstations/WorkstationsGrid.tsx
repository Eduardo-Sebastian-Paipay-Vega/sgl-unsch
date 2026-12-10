'use client';

/**
 * CMP-002 RoomTelemetryKpiStrip + CMP-003 WorkstationsGrid (SCR-016 · RF-056).
 * Grilla compacta de `puestos_trabajo` (2 columnas en móvil) con estado,
 * activo y antigüedad de heartbeat en minutos (tabular-nums).
 */
import React from 'react';
import { DataView } from 'primereact/dataview';
import { Badge } from 'primereact/badge';
import { Skeleton } from 'primereact/skeleton';
import { Tooltip } from 'primereact/tooltip';
import { AlertTriangle, Monitor, PowerOff, Wifi } from 'lucide-react';
import type { EstacionResumenDTO, ResumenSalaDTO } from '../adapters/workstations-telemetry.types';
import { KpiCard } from '../ops-shared/components';
import { ESTADO_BORDER, ESTADO_LABEL, EstadoEstacionTag, MOTIVO_LABEL, heartbeatText } from './workstation-visuals';

/* ------------------------------ CMP-002 ------------------------------ */

export function RoomTelemetryKpiStrip({ resumen }: { resumen: ResumenSalaDTO }) {
  const pctLinea = resumen.total_puestos > 0 ? (resumen.en_linea / resumen.total_puestos) * 100 : 0;
  return (
    <section aria-label="Indicadores de la sala" className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <KpiCard label="Total puestos" value={resumen.total_puestos} hint="Puestos con equipo de cómputo" icon={<Monitor className="h-4 w-4" />} />
      <KpiCard
        label="En línea"
        value={resumen.en_linea}
        tone="success"
        icon={<Wifi className="h-4 w-4" />}
        hint={<span className="tabular-nums">{Math.round(pctLinea)} % de la sala</span>}
        progress={pctLinea}
        progressLabel={`${resumen.en_linea} de ${resumen.total_puestos} estaciones en línea`}
      />
      <KpiCard label="Apagadas" value={resumen.apagadas} icon={<PowerOff className="h-4 w-4" />} hint="Apagado ordenado o sin lecturas" />
      <KpiCard
        label="Alertas"
        value={resumen.alertas}
        tone={resumen.alertas > 0 ? 'danger' : 'neutral'}
        icon={<AlertTriangle className="h-4 w-4" />}
        hint={
          <span className="tabular-nums">
            Disco &lt; 10 %: {resumen.alertas_disco} · Heartbeat &gt; 15 min: {resumen.alertas_heartbeat}
          </span>
        }
      />
    </section>
  );
}

export function KpiStripSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="rounded-brand border border-gray-200 bg-card p-4">
          <Skeleton width="50%" height="0.75rem" />
          <Skeleton width="35%" height="2rem" className="mt-3" />
          <Skeleton width="80%" height="0.5rem" className="mt-4" />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ CMP-003 ------------------------------ */

const GRID_CLASS = 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6';

export function WorkstationsGridSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Cargando estaciones">
      <span className="sr-only">Cargando estaciones…</span>
      <div className={GRID_CLASS} aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="rounded-brand border border-gray-200 bg-card p-3">
            <div className="flex items-center justify-between">
              <Skeleton width="40%" height="0.9rem" />
              <Skeleton width="30%" height="1.1rem" />
            </div>
            <Skeleton width="80%" height="0.7rem" className="mt-3" />
            <Skeleton width="50%" height="0.7rem" className="mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkstationsGrid({
  estaciones,
  selectedId,
  registerTile,
  onOpen
}: {
  estaciones: EstacionResumenDTO[];
  selectedId: string | null;
  registerTile: (puestoId: string, el: HTMLButtonElement | null) => void;
  onOpen: (puestoId: string) => void;
}) {
  const tile = (e: EstacionResumenDTO) => {
    const motivos = e.motivos_alerta.map((m) => MOTIVO_LABEL[m]).join('; ');
    const label = [
      `Puesto ${e.codigo_puesto}`,
      ESTADO_LABEL[e.estado],
      heartbeatText(e.minutos_desde_heartbeat),
      motivos,
      e.condicion === 'INHABILITADO' ? 'puesto inhabilitado' : '',
      e.activo_codigo_institucional ? `equipo ${e.activo_codigo_institucional}` : 'sin equipo vinculado'
    ]
      .filter(Boolean)
      .join(', ');
    const selected = selectedId === e.puesto_id;
    return (
      <button
        key={e.puesto_id}
        ref={(el) => registerTile(e.puesto_id, el)}
        type="button"
        onClick={() => onOpen(e.puesto_id)}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={selected}
        className={`flex h-full min-h-[44px] w-full min-w-0 flex-col gap-1.5 rounded-brand border border-l-4 border-gray-200 bg-card p-2.5 text-left shadow-card transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 ${ESTADO_BORDER[e.estado]} ${selected ? 'ring-2 ring-brand-primary' : ''}`}
      >
        <span className="flex w-full items-center justify-between gap-1">
          <span className="font-heading text-sm font-bold tabular-nums text-gray-900">{e.codigo_puesto}</span>
          <EstadoEstacionTag estado={e.estado} className="px-1.5 py-0.5" />
        </span>
        <span
          className="ws-ellipsis block w-full truncate text-xs text-gray-600"
          data-pr-tooltip={e.activo_codigo_institucional ? `${e.activo_codigo_institucional} · ${e.activo_modelo ?? ''}` : 'Sin equipo vinculado'}
          data-pr-position="top"
        >
          {e.activo_codigo_institucional ?? 'Sin equipo vinculado'}
        </span>
        <span className="flex w-full flex-wrap items-center justify-between gap-1">
          <span className="text-xs tabular-nums text-gray-700">{heartbeatText(e.minutos_desde_heartbeat)}</span>
          {e.motivos_alerta.includes('DISCO_BAJO') ? <Badge value="Disco < 10 %" severity="danger" className="text-[0.7rem]" /> : null}
          {e.condicion === 'INHABILITADO' ? <Badge value="Inhabilitado" severity="secondary" className="text-[0.7rem]" /> : null}
        </span>
      </button>
    );
  };

  return (
    <>
      <Tooltip target=".ws-ellipsis" showDelay={300} />
      <DataView
        value={estaciones}
        layout="grid"
        dataKey="puesto_id"
        listTemplate={(items: EstacionResumenDTO[]) => (
          <div className={GRID_CLASS} role="list" aria-label="Estaciones de trabajo de la sala">
            {items.map((item) => (
              <div key={item.puesto_id} role="listitem" className="min-w-0">
                {tile(item)}
              </div>
            ))}
          </div>
        )}
        pt={{ content: { className: 'bg-transparent p-0' } }}
        className="[&_.p-dataview-content]:bg-transparent"
      />
    </>
  );
}
