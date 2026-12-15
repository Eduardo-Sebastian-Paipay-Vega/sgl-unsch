'use client';

import React from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Tooltip } from 'primereact/tooltip';
import {
  Activity,
  FileCode2,
  KeyRound,
  LogOut,
  Pencil,
  PlusCircle,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import type { AuditLogEntryDTO } from '@/modules/integrity/adapters/integrity-audit.adapter';
import {
  getAuditActionFamily,
  type AuditActionFamily
} from '@/modules/integrity/adapters/audit-actions';

export interface WormAuditDataTableProps {
  items: AuditLogEntryDTO[];
  totalRecords: number;
  page: number;
  pageSize: number;
  selectedId?: string | null;
  onPageChange: (page: number, pageSize: number) => void;
  onInspectEntry: (entry: AuditLogEntryDTO) => void;
}

type ActionMeta = {
  severity: 'success' | 'info' | 'danger' | 'warning' | 'secondary';
  icon: React.ReactNode;
};

/**
 * Estilo por familia de acción. La API registra códigos de dominio libres
 * (p. ej. `ACTUALIZAR_LAYOUT_2D`, `TRANSFER_APPROVE`), así que el color se decide por familia
 * y todo código desconocido cae en `other`, con un estilo neutro.
 */
const ACTION_META: Record<AuditActionFamily, ActionMeta> = {
  create: {
    severity: 'success',
    icon: <PlusCircle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  update: {
    severity: 'info',
    icon: <Pencil className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  delete: {
    severity: 'danger',
    icon: <Trash2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  auth: {
    severity: 'secondary',
    icon: <KeyRound className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  logout: {
    severity: 'warning',
    icon: <LogOut className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  denied: {
    severity: 'danger',
    icon: <ShieldAlert className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  other: {
    severity: 'secondary',
    icon: <Activity className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  }
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-PE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(date);
}

/**
 * CMP-003 — WormAuditDataTable (SCR-031 /auditoria, RF-037).
 * Tabla cronológica inmutable (solo lectura): no expone botones de edición ni borrado.
 * Incluye tipografía monoespaciada con tabular-nums, columna de acción fija a la derecha
 * y Tooltip para correlation_id y agente_usuario truncados.
 */
export function WormAuditDataTable({
  items,
  totalRecords,
  page,
  pageSize,
  selectedId,
  onPageChange,
  onInspectEntry
}: WormAuditDataTableProps) {
  const first = Math.max(0, (page - 1) * pageSize);

  const handlePaginatorChange = (event: PaginatorPageChangeEvent) => {
    const nextPage = Math.floor(event.first / event.rows) + 1;
    onPageChange(nextPage, event.rows);
  };

  return (
    <section
      aria-label="Registro inmutable de eventos WORM"
      className="rounded-xl border border-border bg-card shadow-sm overflow-hidden"
    >
      <Tooltip target=".worm-truncate-tooltip" position="top" />

      <DataTable
        value={items}
        dataKey="id"
        scrollable
        scrollHeight="520px"
        stripedRows
        rowClassName={(row: AuditLogEntryDTO) =>
          row.id === selectedId ? 'bg-accent/60' : ''
        }
        tableStyle={{ minWidth: '68rem' }}
        emptyMessage="Sin eventos para mostrar."
      >
        <Column
          field="secuencia"
          header="Seq."
          style={{ width: '5.5rem' }}
          body={(row: AuditLogEntryDTO) => (
            <span className="font-mono text-xs font-semibold tabular-nums text-muted-foreground">
              #{row.secuencia}
            </span>
          )}
        />

        <Column
          field="fechaEvento"
          header="Fecha y Hora"
          style={{ minWidth: '11.5rem' }}
          body={(row: AuditLogEntryDTO) => (
            <time
              dateTime={row.fechaEvento}
              className="font-mono text-xs tabular-nums text-foreground whitespace-nowrap"
            >
              {formatTimestamp(row.fechaEvento)}
            </time>
          )}
        />

        <Column
          header="Actor"
          style={{ minWidth: '13rem' }}
          body={(row: AuditLogEntryDTO) => (
            <div className="flex flex-col">
              <span className="text-sm font-medium text-foreground">
                {row.actorNombre}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {row.actorEmail ?? row.actorSistema ?? 'SISTEMA'}
              </span>
            </div>
          )}
        />

        <Column
          field="accion"
          header="Acción"
          style={{ width: '8rem' }}
          body={(row: AuditLogEntryDTO) => {
            const meta = ACTION_META[getAuditActionFamily(row.accion)] ?? ACTION_META.other;
            return (
              <Tag
                severity={meta.severity}
                value={row.accion}
                icon={meta.icon}
                className="text-xs font-semibold"
              />
            );
          }}
        />

        <Column
          header="Entidad / Registro"
          style={{ minWidth: '12rem' }}
          body={(row: AuditLogEntryDTO) => (
            <div className="flex flex-col">
              <span className="font-mono text-xs font-semibold text-foreground">
                {row.entidad}
              </span>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {row.entidadId}
              </span>
            </div>
          )}
        />

        <Column
          field="direccionIp"
          header="IP Origen"
          style={{ width: '8.5rem' }}
          body={(row: AuditLogEntryDTO) => (
            <span className="font-mono text-xs tabular-nums text-foreground">
              {row.direccionIp}
            </span>
          )}
        />

        <Column
          field="correlationId"
          header="Correlation ID"
          style={{ maxWidth: '10.5rem' }}
          body={(row: AuditLogEntryDTO) => (
            <span
              className="worm-truncate-tooltip block max-w-[9.5rem] truncate font-mono text-xs tabular-nums text-muted-foreground cursor-help"
              data-pr-tooltip={row.correlationId}
            >
              {row.correlationId}
            </span>
          )}
        />

        <Column
          field="agenteUsuario"
          header="Agente de Usuario"
          style={{ maxWidth: '12rem' }}
          body={(row: AuditLogEntryDTO) => (
            <span
              className="worm-truncate-tooltip block max-w-[11rem] truncate text-xs text-muted-foreground cursor-help"
              data-pr-tooltip={row.agenteUsuario}
            >
              {row.agenteUsuario}
            </span>
          )}
        />

        <Column
          field="hashActual"
          header="Hash SHA-256"
          style={{ width: '9.5rem' }}
          body={(row: AuditLogEntryDTO) => (
            <span
              className="worm-truncate-tooltip block max-w-[8.5rem] truncate font-mono text-xs tabular-nums text-muted-foreground cursor-help"
              data-pr-tooltip={row.hashActual}
            >
              {row.hashActual}
            </span>
          )}
        />

        <Column
          header="Inspección"
          frozen
          alignFrozen="right"
          style={{ width: '9.5rem' }}
          body={(row: AuditLogEntryDTO) => (
            <Button
              type="button"
              label="Ver Diff JSON"
              size="small"
              outlined
              icon={<FileCode2 className="w-4 h-4 mr-1.5" aria-hidden="true" />}
              aria-label={`Ver Diff JSON del evento ${row.secuencia} (${row.entidadId})`}
              onClick={() => onInspectEntry(row)}
              className="min-h-[44px] whitespace-nowrap"
            />
          )}
        />
      </DataTable>

      <div className="border-t border-border bg-card px-3 py-2">
        <Paginator
          first={first}
          rows={pageSize}
          totalRecords={totalRecords}
          rowsPerPageOptions={[10, 15, 25, 50]}
          onPageChange={handlePaginatorChange}
          template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
          currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} eventos"
        />
      </div>
    </section>
  );
}
