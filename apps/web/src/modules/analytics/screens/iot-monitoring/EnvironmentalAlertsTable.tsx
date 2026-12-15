'use client';

import React, { useState } from 'react';
import { Card } from 'primereact/card';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator } from 'primereact/paginator';
import { Tag } from 'primereact/tag';
import { CheckCircle2, AlertTriangle, AlertOctagon, Clock } from 'lucide-react';
import type {
  EnvironmentalAlertDTO,
  ThresholdStatus
} from '@/modules/analytics/adapters/iot-map.adapter';
import { fallbackLabel } from '@/shared/lib/status-fallback';

export interface EnvironmentalAlertsTableProps {
  alertas: EnvironmentalAlertDTO[];
}

const SEVERITY_META: Record<
  ThresholdStatus,
  { label: string; severity: 'success' | 'warning' | 'danger'; icon: React.ReactNode }
> = {
  NORMAL: {
    label: 'Normal',
    severity: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  PREVENTIVO: {
    label: 'Preventivo',
    severity: 'warning',
    icon: <AlertTriangle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  CRITICO: {
    label: 'Crítico',
    severity: 'danger',
    icon: <AlertOctagon className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  }
};

function formatAlertDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export function EnvironmentalAlertsTable({ alertas }: EnvironmentalAlertsTableProps) {
  const [first, setFirst] = useState<number>(0);
  const [rows, setRows] = useState<number>(10);

  const pageSlice = alertas.slice(first, first + rows);

  return (
    <Card className="border border-border shadow-sm">
      <div className="mb-3">
        <h2 className="text-base font-bold text-foreground">
          Historial de Eventos y Alertas Ambientales ({alertas.length})
        </h2>
        <p className="text-xs text-muted-foreground">
          Registro cronológico descendente de desviaciones sobre umbrales configurados.
        </p>
      </div>

      <div className="overflow-x-auto">
        <DataTable
          value={pageSlice}
          dataKey="id"
          size="small"
          stripedRows
          scrollable
          scrollHeight="340px"
          emptyMessage="No se registran alertas ambientales recientes en esta sala."
          aria-label="Tabla de alertas ambientales IoT"
        >
          <Column
            field="timestamp"
            header="Fecha y Hora"
            sortable
            body={(row: EnvironmentalAlertDTO) => (
              <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-foreground">
                <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                <span>{formatAlertDate(row.timestamp)}</span>
              </span>
            )}
          />
          <Column
            field="sensorCodigo"
            header="Sensor"
            body={(row: EnvironmentalAlertDTO) => (
              <span className="font-bold text-xs tabular-nums text-foreground">
                {row.sensorCodigo}
              </span>
            )}
          />
          <Column
            field="variable"
            header="Variable"
            body={(row: EnvironmentalAlertDTO) => (
              <span
                className="iot-alert-tooltip block max-w-[200px] truncate text-xs text-foreground"
                data-pr-tooltip={row.variable}
              >
                {row.variable}
              </span>
            )}
          />
          <Column
            field="valorRegistrado"
            header="Valor Registrado"
            body={(row: EnvironmentalAlertDTO) => (
              <span className="font-bold text-xs tabular-nums text-foreground">
                {row.valorRegistrado}
              </span>
            )}
          />
          <Column
            field="umbralConfigurado"
            header="Umbral"
            body={(row: EnvironmentalAlertDTO) => (
              <span className="text-xs tabular-nums text-muted-foreground">
                {row.umbralConfigurado}
              </span>
            )}
          />
          <Column
            field="severidad"
            header="Severidad"
            body={(row: EnvironmentalAlertDTO) => {
              const meta = SEVERITY_META[row.severidad] ?? { ...SEVERITY_META.PREVENTIVO, label: fallbackLabel(row.severidad) };
              return (
                <Tag
                  severity={meta.severity}
                  value={
                    <span className="inline-flex items-center text-xs font-semibold">
                      {meta.icon}
                      <span>{meta.label}</span>
                    </span>
                  }
                />
              );
            }}
          />
          <Column
            field="estadoAtencion"
            header="Atención"
            body={(row: EnvironmentalAlertDTO) => (
              <Tag
                severity={
                  row.estadoAtencion === 'ACTIVA'
                    ? 'danger'
                    : row.estadoAtencion === 'RECONOCIDA'
                      ? 'warning'
                      : 'success'
                }
                value={row.estadoAtencion}
              />
            )}
          />
        </DataTable>
      </div>

      {alertas.length > rows && (
        <Paginator
          first={first}
          rows={rows}
          totalRecords={alertas.length}
          rowsPerPageOptions={[10, 25, 50]}
          onPageChange={(e) => {
            setFirst(e.first);
            setRows(e.rows);
          }}
          className="mt-3 border-t border-border pt-2"
        />
      )}
    </Card>
  );
}
