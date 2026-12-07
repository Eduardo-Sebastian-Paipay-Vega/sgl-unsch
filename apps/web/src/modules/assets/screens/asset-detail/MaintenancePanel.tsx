'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-007 MaintenanceAndEconPanel — tabla de tickets (RF-057, RF-031).
 * `DataTable` lazy paginado (10 filas, densidad compacta) con `Tag` de estado de
 * incidencia (modelos-estado.md §2) y fecha alineada a la derecha con `tabular-nums`.
 */
import React from 'react';
import { Column } from 'primereact/column';
import { DataTable, type DataTableStateEvent } from 'primereact/datatable';
import { Tag } from 'primereact/tag';
import { Tooltip } from 'primereact/tooltip';
import type { MantenimientoDTO, PaginaDTO } from '../../adapters/assets.adapter';
import { formatDate } from '../../lib/files';
import type { TagSeverity } from '../../lib/asset-state';

export const MANT_ROWS = 10;

const ESTADO_INCIDENCIA: Record<MantenimientoDTO['estado'], { label: string; severity: TagSeverity; icon: string }> = {
  REGISTRADA: { label: 'Registrada', severity: 'info', icon: 'inbox' },
  ASIGNADA: { label: 'Asignada', severity: 'info', icon: 'user-plus' },
  EN_DIAGNOSTICO: { label: 'En diagnóstico', severity: 'warning', icon: 'search' },
  EN_ATENCION: { label: 'En atención', severity: 'warning', icon: 'wrench' },
  RESUELTA: { label: 'Resuelta', severity: 'success', icon: 'check' },
  CERRADA: { label: 'Cerrada', severity: 'secondary', icon: 'lock' },
  CANCELADA: { label: 'Cancelada', severity: 'contrast', icon: 'times' }
};

export interface MaintenancePanelProps {
  pagina: PaginaDTO<MantenimientoDTO>;
  page: number;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export function MaintenancePanel({ pagina, page, loading, onPageChange }: MaintenancePanelProps) {
  return (
    <section aria-label="Incidencias y mantenimientos del activo" className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        <span className="tabular-nums">{pagina.total}</span> {pagina.total === 1 ? 'ticket registrado' : 'tickets registrados'}
      </p>
      <Tooltip target=".mant-titulo" position="top" />
      <DataTable
        value={pagina.items}
        dataKey="id"
        lazy
        paginator
        rows={MANT_ROWS}
        first={(page - 1) * MANT_ROWS}
        totalRecords={pagina.total}
        loading={loading}
        onPage={(e: DataTableStateEvent) => onPageChange(Math.floor(e.first / MANT_ROWS) + 1)}
        size="small"
        stripedRows
        scrollable
        tableStyle={{ minWidth: '44rem' }}
        currentPageReportTemplate="{first}–{last} de {totalRecords}"
        paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport"
        emptyMessage="Sin incidencias registradas"
        aria-label="Tickets de incidencia y mantenimiento"
      >
        <Column
          field="codigo_ticket"
          header="Ticket"
          body={(r: MantenimientoDTO) => <span className="font-mono text-xs tabular-nums">{r.codigo_ticket}</span>}
        />
        <Column
          field="titulo_falla"
          header="Descripción"
          body={(r: MantenimientoDTO) => (
            <span className="mant-titulo block max-w-xs truncate" data-pr-tooltip={r.titulo_falla}>
              {r.titulo_falla}
            </span>
          )}
        />
        <Column
          field="tipo"
          header="Tipo"
          body={(r: MantenimientoDTO) => (r.tipo === 'PREVENTIVO' ? 'Preventivo' : 'Correctivo')}
        />
        <Column
          field="estado"
          header="Estado"
          body={(r: MantenimientoDTO) => {
            const v = ESTADO_INCIDENCIA[r.estado];
            return <Tag value={v.label} severity={v.severity} icon={primeIcon(v.icon)} className="whitespace-nowrap text-xs" />;
          }}
        />
        <Column field="tecnico" header="Técnico" body={(r: MantenimientoDTO) => r.tecnico ?? 'Sin asignar'} />
        <Column
          field="fecha"
          header="Fecha"
          headerClassName="text-right [&_.p-column-header-content]:justify-end"
          bodyClassName="text-right"
          body={(r: MantenimientoDTO) => (
            <time className="whitespace-nowrap tabular-nums" dateTime={r.fecha}>
              {formatDate(r.fecha)}
            </time>
          )}
        />
      </DataTable>
    </section>
  );
}
