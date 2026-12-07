'use client';

/**
 * CMP-004 — RecentScansList (RF-065). Últimos 5 bienes leídos (DataView, filas ≥ 56 px)
 * con Tag VERIFICADO / OTRA_SALA / NO_RECONOCIDO (icono + texto) y estado de envío.
 */
import React from 'react';
import { DataView } from 'primereact/dataview';
import { Tag } from 'primereact/tag';
import { CheckCircle2, CloudOff, CloudUpload, HelpCircle, MapPinned } from 'lucide-react';
import type { EstadoLecturaLocal, ScanQueueRecord } from '../adapters/mobile-inventory.types';

const ICON = 'mr-1 h-4 w-4';

export function EstadoLecturaTag({ estado }: { estado: EstadoLecturaLocal }) {
  if (estado === 'VERIFICADO') return <Tag severity="success" value="VERIFICADO" icon={<CheckCircle2 className={ICON} aria-hidden="true" />} className="whitespace-nowrap" />;
  if (estado === 'OTRA_SALA') return <Tag severity="warning" value="OTRA_SALA" icon={<MapPinned className={ICON} aria-hidden="true" />} className="whitespace-nowrap" />;
  return <Tag severity="danger" value="NO_RECONOCIDO" icon={<HelpCircle className={ICON} aria-hidden="true" />} className="whitespace-nowrap" />;
}

const timeFmt = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function RecentScansList({ scans, totalLecturas }: { scans: ScanQueueRecord[]; totalLecturas: number }) {
  const item = (s: ScanQueueRecord) => (
    <div className="flex min-h-[56px] w-full flex-wrap items-center gap-x-3 gap-y-1 border-b border-gray-700 px-1 py-2 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold tabular-nums text-accent-ivory" title={s.codigo_escaneado}>
          {s.codigo_escaneado}
        </p>
        <p className="truncate text-sm text-gray-300">
          {s.estado_local === 'NO_RECONOCIDO'
            ? 'No existe en la base local'
            : `${s.marca ?? ''} ${s.modelo ?? ''}`.trim() + (s.estado_local === 'OTRA_SALA' && s.codigo_sala_bien ? ` · pertenece a ${s.codigo_sala_bien}` : '')}
        </p>
      </div>
      <EstadoLecturaTag estado={s.estado_local} />
      <span className="flex items-center gap-1 text-xs text-gray-300 tabular-nums">
        {s.sincronizado ? <CloudUpload className="h-4 w-4" aria-hidden="true" /> : <CloudOff className="h-4 w-4" aria-hidden="true" />}
        {s.sincronizado ? 'Sincronizada' : 'En cola'} · {timeFmt.format(new Date(s.timestamp))}
      </span>
    </div>
  );

  return (
    <section aria-labelledby="recent-scans-title" className="rounded-brand border border-gray-700 bg-gray-800 p-4">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="recent-scans-title" className="font-heading text-base font-semibold text-accent-ivory">
          Últimas lecturas
        </h2>
        {totalLecturas > scans.length ? (
          <span className="text-xs text-gray-300 tabular-nums">
            Mostrando {scans.length} de {totalLecturas}
          </span>
        ) : null}
      </div>
      <DataView
        value={scans}
        dataKey="id_local"
        itemTemplate={(s: ScanQueueRecord) => item(s)}
        emptyMessage="Aún no hay lecturas en esta jornada. Cámara lista para escanear etiquetas."
        pt={{ content: { className: '!bg-transparent !text-accent-ivory' }, emptyMessage: { className: '!bg-transparent text-gray-300 py-4' } }}
      />
    </section>
  );
}
