'use client';

import React from 'react';
import Link from 'next/link';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Tooltip } from 'primereact/tooltip';
import {
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Info,
  Wrench
} from 'lucide-react';
import type {
  ConsistencyIssueDTO,
  ConsistencySeverity
} from '@/modules/integrity/adapters/integrity-audit.adapter';

export interface InconsistenciesDataTableProps {
  items: ConsistencyIssueDTO[];
  page: number;
  pageSize: number;
  repairingId?: string | null;
  onPageChange: (page: number, pageSize: number) => void;
  /**
   * La reparación automática de inconsistencias está prohibida por
   * reglas de negocio: sin este callback no se muestra el botón «Regularizar».
   */
  onRequestRepair?: (issue: ConsistencyIssueDTO) => void;
}

const SEVERITY_META: Record<
  ConsistencySeverity,
  {
    severity: 'danger' | 'warning' | 'info';
    icon: React.ReactNode;
  }
> = {
  ALTA: {
    severity: 'danger',
    icon: <AlertCircle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  MEDIA: {
    severity: 'warning',
    icon: <AlertTriangle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  BAJA: {
    severity: 'info',
    icon: <Info className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  }
};

/**
 * CMP-004 — InconsistenciesDataTable (SCR-032 /auditoria/consistencia, RF-052).
 * DataTable scrollable con columna de acción fija a la derecha, enlace `Revisar`
 * al registro afectado, botón `Regularizar` cuando `reparableAutomaticamente === true`
 * y Tooltip para descripciones largas.
 */
export function InconsistenciesDataTable({
  items,
  page,
  pageSize,
  repairingId = null,
  onPageChange,
  onRequestRepair
}: InconsistenciesDataTableProps) {
  const first = Math.max(0, (page - 1) * pageSize);
  const pageItems = items.slice(first, first + pageSize);

  const handlePaginatorChange = (event: PaginatorPageChangeEvent) => {
    const nextPage = Math.floor(event.first / event.rows) + 1;
    onPageChange(nextPage, event.rows);
  };

  return (
    <section
      aria-label="Listado de inconsistencias detectadas"
      className="rounded-xl border border-border bg-card shadow-sm overflow-hidden"
    >
      <Tooltip target=".consistency-desc-tooltip" position="top" />

      <DataTable
        value={pageItems}
        dataKey="id"
        scrollable
        scrollHeight="480px"
        stripedRows
        tableStyle={{ minWidth: '66rem' }}
        emptyMessage="Sin inconsistencias para mostrar."
      >
        <Column
          field="severidad"
          header="Severidad"
          style={{ width: '7.5rem' }}
          body={(row: ConsistencyIssueDTO) => {
            const meta = SEVERITY_META[row.severidad] ?? SEVERITY_META.BAJA;
            return (
              <Tag
                severity={meta.severity}
                value={row.severidad}
                icon={meta.icon}
                className="text-xs font-semibold"
              />
            );
          }}
        />

        <Column
          field="modulo"
          header="Módulo"
          style={{ width: '8.5rem' }}
          body={(row: ConsistencyIssueDTO) => (
            <Tag severity="secondary" value={row.modulo} className="text-xs font-medium" />
          )}
        />

        <Column
          field="reglaCodigo"
          header="Regla / Invariante"
          style={{ minWidth: '13rem' }}
          body={(row: ConsistencyIssueDTO) => (
            <span className="font-mono text-xs font-semibold text-foreground">
              {row.reglaCodigo}
            </span>
          )}
        />

        <Column
          header="Registro Afectado"
          style={{ minWidth: '11rem' }}
          body={(row: ConsistencyIssueDTO) => (
            <div className="flex flex-col">
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {row.entidadCodigo}
              </span>
              <span className="font-mono text-xs text-muted-foreground">{row.entidad}</span>
            </div>
          )}
        />

        <Column
          field="descripcion"
          header="Descripción del Conflicto"
          style={{ minWidth: '18rem', maxWidth: '22rem' }}
          body={(row: ConsistencyIssueDTO) => (
            <div className="space-y-1">
              <p
                className="consistency-desc-tooltip line-clamp-2 text-xs text-foreground cursor-help"
                data-pr-tooltip={`${row.descripcion} — Sugerencia: ${row.sugerencia}`}
              >
                {row.descripcion}
              </p>
            </div>
          )}
        />

        <Column
          header="Acciones"
          frozen
          alignFrozen="right"
          style={{ width: '15.5rem' }}
          body={(row: ConsistencyIssueDTO) => (
            <div className="flex items-center gap-2">
              <Link
                href={row.rutaRegistro}
                aria-label={`Revisar ${row.entidadCodigo}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-muted transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Revisar
              </Link>

              {row.reparableAutomaticamente && onRequestRepair && (
                <Button
                  type="button"
                  label="Regularizar"
                  size="small"
                  icon={<Wrench className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />}
                  loading={repairingId === row.id}
                  disabled={repairingId !== null}
                  aria-label={`Regularizar inconsistencia ${row.entidadCodigo}`}
                  onClick={() => onRequestRepair(row)}
                  className="min-h-[44px] whitespace-nowrap"
                />
              )}
            </div>
          )}
        />
      </DataTable>

      <div className="border-t border-border bg-card px-3 py-2">
        <Paginator
          first={first}
          rows={pageSize}
          totalRecords={items.length}
          rowsPerPageOptions={[10, 15, 25]}
          onPageChange={handlePaginatorChange}
          template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
          currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} inconsistencias"
        />
      </div>
    </section>
  );
}
