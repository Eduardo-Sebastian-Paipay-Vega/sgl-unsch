'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-006 AuditTimelinePanel (RF-031).
 * Línea de tiempo inmutable (`auditoria_eventos`): icono por tipo, fecha con
 * `tabular-nums`, actor y valor previo → nuevo (INV-ACT-07).
 */
import React from 'react';
import { Tag } from 'primereact/tag';
import { Timeline } from 'primereact/timeline';
import type { EventoHistorialDTO, TipoEventoHistorial } from '../../adapters/assets.adapter';
import { formatDateTime } from '../../lib/files';
import type { TagSeverity } from '../../lib/asset-state';

const TIPO_VISUAL: Record<TipoEventoHistorial, { label: string; icon: string; severity: TagSeverity }> = {
  ALTA: { label: 'Alta patrimonial', icon: 'plus-circle', severity: 'success' },
  EDICION: { label: 'Edición', icon: 'pencil', severity: 'info' },
  CAMBIO_ESTADO: { label: 'Cambio de estado', icon: 'sync', severity: 'warning' },
  TRASLADO: { label: 'Traslado', icon: 'truck', severity: 'secondary' },
  CUSTODIA: { label: 'Custodia', icon: 'user', severity: 'contrast' }
};

export function AuditTimelinePanel({ eventos }: { eventos: EventoHistorialDTO[] }) {
  return (
    <section aria-label="Historial del activo" className="[&_.p-timeline-event-opposite]:hidden">
      <p className="sr-only" aria-live="polite">
        {eventos.length} eventos en el historial.
      </p>
      <Timeline
        value={eventos}
        align="left"
        marker={(item: EventoHistorialDTO) => (
          <span
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
            aria-hidden="true"
          >
            <PrimeIcon name={TIPO_VISUAL[item.tipo]?.icon ?? 'circle'} className="w-4 h-4" />
          </span>
        )}
        content={(item: EventoHistorialDTO) => {
          const v = TIPO_VISUAL[item.tipo] ?? { label: item.tipo, icon: 'circle', severity: 'secondary' as const };
          return (
            <article className="mb-6 flex flex-col gap-2 rounded-md border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Tag value={v.label} severity={v.severity} icon={primeIcon(v.icon)} className="text-xs" />
                <time className="text-xs tabular-nums text-muted-foreground" dateTime={item.fecha}>
                  {formatDateTime(item.fecha)}
                </time>
              </div>
              <p className="text-sm text-foreground">{item.descripcion}</p>
              {(item.valor_previo || item.valor_nuevo) && (
                <p className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                  <span className={`text-muted-foreground ${item.valor_previo ? 'line-through decoration-1' : ''}`}>{item.valor_previo ?? '—'}</span>
                  <span aria-label="pasa a" className="inline-flex items-center">
                    <PrimeIcon name="arrow-right" className="w-3.5 h-3.5 text-muted-foreground" />
                  </span>
                  <span className="font-semibold text-foreground">{item.valor_nuevo ?? '—'}</span>
                </p>
              )}
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <PrimeIcon name="pi-user" className="w-4 h-4" />
                <span className="truncate">{item.actor}</span>
              </p>
            </article>
          );
        }}
      />
    </section>
  );
}
