'use client';

import React from 'react';
import { DataView } from 'primereact/dataview';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import { Tooltip } from 'primereact/tooltip';
import { Ban, CheckCircle2, Monitor, UserCheck } from 'lucide-react';
import type { PuestoTrabajoDTO } from '../../adapters/academic.adapter';

export interface LiveSeatsGridProps {
  seats: PuestoTrabajoDTO[];
  isSessionClosed: boolean;
  onSelectSeatForAssign: (seat: PuestoTrabajoDTO) => void;
}

export function LiveSeatsGrid({
  seats,
  isSessionClosed,
  onSelectSeatForAssign
}: LiveSeatsGridProps) {
  const enabledCount = seats.filter((s) => s.condicion === 'HABILITADO').length;
  const occupiedCount = seats.filter((s) => Boolean(s.asignado_estudiante)).length;

  const renderSeatCard = (seat: PuestoTrabajoDTO) => {
    const isDisabledSeat = seat.condicion === 'INHABILITADO';
    const isOccupied = Boolean(seat.asignado_estudiante);
    const canAssign = !isDisabledSeat && !isOccupied && !isSessionClosed;

    const statusMeta = isDisabledSeat
      ? {
          label: 'INHABILITADO',
          severity: 'danger' as const,
          Icon: Ban,
          borderClass: 'border-utility-error/40 bg-muted/60 opacity-80'
        }
      : isOccupied
        ? {
            label: 'OCUPADO',
            severity: 'info' as const,
            Icon: UserCheck,
            borderClass: 'border-brand-primary/40 bg-accent-ivory'
          }
        : {
            label: 'HABILITADO',
            severity: 'success' as const,
            Icon: CheckCircle2,
            borderClass:
              'border-utility-success/40 bg-card hover:border-brand-primary cursor-pointer'
          };

    const StatusIcon = statusMeta.Icon;
    const ariaLabel = `Puesto ${seat.etiqueta}, estado ${statusMeta.label}${
      seat.asignado_estudiante
        ? `, asignado a ${seat.asignado_estudiante.nombre_estudiante}`
        : isDisabledSeat
          ? `, ${seat.motivo_inhabilitacion ?? 'fuera de servicio'}`
          : ', disponible para asignar'
    }`;

    return (
      <div key={seat.id} className="w-full">
        <Tooltip target={`.seat-tip-${seat.id}`} position="top" />
        <button
          type="button"
          disabled={!canAssign}
          onClick={() => canAssign && onSelectSeatForAssign(seat)}
          aria-label={ariaLabel}
          data-pr-tooltip={
            isDisabledSeat
              ? seat.motivo_inhabilitacion ?? 'Puesto inhabilitado'
              : isOccupied
                ? `${seat.asignado_estudiante?.codigo_estudiante} — ${seat.asignado_estudiante?.nombre_estudiante}`
                : isSessionClosed
                  ? 'Sesión cerrada (inmutable)'
                  : 'Clic o Enter para asignar estudiante'
          }
          className={`seat-tip-${seat.id} w-full text-left rounded-xl border p-3 transition min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${statusMeta.borderClass} disabled:cursor-not-allowed`}
        >
          <div className="flex items-center justify-between gap-1 mb-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-sm text-foreground tabular-nums">
              <Monitor className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
              {seat.etiqueta}
            </span>
            <StatusIcon className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </div>

          <Tag value={statusMeta.label} severity={statusMeta.severity} className="text-[11px] mb-2" />

          <p className="text-xs text-muted-foreground truncate">
            {seat.asignado_estudiante
              ? `${seat.asignado_estudiante.codigo_estudiante} · ${seat.asignado_estudiante.nombre_estudiante}`
              : isDisabledSeat
                ? 'Bloqueado por mantenimiento'
                : 'Libre · Asignar alumno'}
          </p>
        </button>
      </div>
    );
  };

  return (
    <Card
      title={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-base font-bold text-foreground">
            Plano de Puestos en Vivo
          </span>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {occupiedCount} ocupados · {enabledCount} habilitados / {seats.length} totales
          </span>
        </div>
      }
      className="border border-border rounded-2xl shadow-sm"
    >
      <DataView
        value={seats}
        emptyMessage="No hay puestos configurados para este laboratorio."
        listTemplate={(items) => (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {(items as PuestoTrabajoDTO[]).map((seat) => renderSeatCard(seat))}
          </div>
        )}
      />
    </Card>
  );
}
