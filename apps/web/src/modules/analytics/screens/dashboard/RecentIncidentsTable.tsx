'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from 'primereact/card';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Skeleton } from 'primereact/skeleton';
import { Tooltip } from 'primereact/tooltip';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Search,
  UserCheck,
  Wrench,
  XCircle
} from 'lucide-react';
import type {
  IncidentCanonicalState,
  RecentIncidentRowDTO
} from '@/modules/analytics/adapters/analytics.adapter';
import { fallbackLabel } from '@/shared/lib/status-fallback';

export interface RecentIncidentsTableProps {
  incidents: RecentIncidentRowDTO[];
  loading?: boolean;
}

const PRIORITY_CONFIG: Record<
  RecentIncidentRowDTO['prioridad'],
  { label: string; severity: 'danger' | 'warning' | 'info' | 'secondary'; icon: React.ReactNode }
> = {
  CRITICA: {
    label: 'Crítica',
    severity: 'danger',
    icon: <AlertOctagon className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  ALTA: {
    label: 'Alta',
    severity: 'warning',
    icon: <AlertTriangle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  MEDIA: {
    label: 'Media',
    severity: 'info',
    icon: <Clock className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  BAJA: {
    label: 'Baja',
    severity: 'secondary',
    icon: <ClipboardList className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  }
};

const STATE_CONFIG: Record<
  IncidentCanonicalState,
  { label: string; severity: 'danger' | 'warning' | 'info' | 'success' | 'secondary'; icon: React.ReactNode }
> = {
  REGISTRADA: {
    label: 'REGISTRADA',
    severity: 'info',
    icon: <ClipboardList className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  ASIGNADA: {
    label: 'ASIGNADA',
    severity: 'info',
    icon: <UserCheck className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  EN_DIAGNOSTICO: {
    label: 'EN_DIAGNOSTICO',
    severity: 'warning',
    icon: <Search className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  EN_ATENCION: {
    label: 'EN_ATENCION',
    severity: 'warning',
    icon: <Wrench className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  RESUELTA: {
    label: 'RESUELTA',
    severity: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  CERRADA: {
    label: 'CERRADA',
    severity: 'secondary',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  CANCELADA: {
    label: 'CANCELADA',
    severity: 'danger',
    icon: <XCircle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  }
};

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function RecentIncidentsTable({
  incidents,
  loading = false
}: RecentIncidentsTableProps) {
  if (loading) {
    return (
      <Card className="border border-border shadow-sm">
        <div className="space-y-3">
          <Skeleton width="45%" height="1.25rem" />
          <Skeleton width="100%" height="2.75rem" />
          <Skeleton width="100%" height="2.75rem" />
          <Skeleton width="100%" height="2.75rem" />
          <Skeleton width="100%" height="2.75rem" />
        </div>
      </Card>
    );
  }

  return (
    <Card className="border border-border shadow-sm">
      <Tooltip target=".incident-cell-tooltip" position="top" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold text-foreground">
            Incidencias Recientes
          </h2>
          <p className="text-xs text-muted-foreground">
            Últimos tickets registrados en el ámbito seleccionado (estados canónicos de operación).
          </p>
        </div>
        <Link
          href="/incidencias"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline min-h-[44px] px-2"
        >
          <span>Ver todas</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <DataTable
        value={incidents.slice(0, 8)}
        scrollable
        scrollHeight="360px"
        size="small"
        stripedRows
        responsiveLayout="scroll"
        emptyMessage="No hay incidencias recientes para este ámbito y período."
        className="text-sm"
      >
        <Column
          field="codigoTicket"
          header="Ticket"
          style={{ minWidth: '150px' }}
          body={(row: RecentIncidentRowDTO) => (
            <div className="flex flex-col">
              <span className="font-semibold text-foreground tabular-nums">
                {row.codigoTicket}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatShortDate(row.creadoEn)}
              </span>
            </div>
          )}
        />
        <Column
          field="laboratorioNombre"
          header="Laboratorio / Activo"
          style={{ minWidth: '210px', maxWidth: '240px' }}
          body={(row: RecentIncidentRowDTO) => (
            <div className="min-w-0">
              <div
                className="incident-cell-tooltip font-medium text-foreground truncate"
                data-pr-tooltip={row.laboratorioNombre}
              >
                {row.laboratorioNombre}
              </div>
              <div className="text-xs text-muted-foreground tabular-nums">
                {row.codigoActivo}
              </div>
            </div>
          )}
        />
        <Column
          field="resumen"
          header="Resumen"
          style={{ minWidth: '220px', maxWidth: '280px' }}
          body={(row: RecentIncidentRowDTO) => (
            <span
              className="incident-cell-tooltip block truncate text-foreground"
              data-pr-tooltip={row.resumen}
            >
              {row.resumen}
            </span>
          )}
        />
        <Column
          field="prioridad"
          header="Prioridad"
          style={{ minWidth: '120px' }}
          body={(row: RecentIncidentRowDTO) => {
            const cfg = PRIORITY_CONFIG[row.prioridad] ?? { ...PRIORITY_CONFIG.BAJA, label: fallbackLabel(row.prioridad) };
            return (
              <Tag
                severity={cfg.severity}
                icon={cfg.icon}
                value={cfg.label}
                className="text-xs font-semibold"
              />
            );
          }}
        />
        <Column
          field="estado"
          header="Estado"
          style={{ minWidth: '155px' }}
          body={(row: RecentIncidentRowDTO) => {
            const cfg = STATE_CONFIG[row.estado] ?? { ...STATE_CONFIG.REGISTRADA, label: fallbackLabel(row.estado) };
            return (
              <Tag
                severity={cfg.severity}
                icon={cfg.icon}
                value={cfg.label}
                className="text-xs font-semibold tabular-nums"
              />
            );
          }}
        />
        <Column
          header="Detalle"
          style={{ minWidth: '90px' }}
          body={(row: RecentIncidentRowDTO) => (
            <Link
              href={`/incidencias/${row.id}`}
              aria-label={`Abrir detalle de incidencia ${row.codigoTicket}`}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px]"
            >
              <Button
                type="button"
                text
                size="small"
                icon={<ArrowUpRight className="w-4 h-4" aria-hidden="true" />}
                aria-label={`Ver ticket ${row.codigoTicket}`}
                className="min-h-[44px] min-w-[44px]"
                tabIndex={-1}
              />
            </Link>
          )}
        />
      </DataTable>
    </Card>
  );
}
