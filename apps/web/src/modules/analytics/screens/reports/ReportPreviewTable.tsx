'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { InteractiveDonutChart } from '@/modules/analytics/components/AnalyticsCharts';
import type { ReportPreviewResultDTO } from '@/modules/analytics/adapters/analytics.adapter';

export interface ReportPreviewTableProps {
  preview: ReportPreviewResultDTO;
}

const STATE_SEVERITY_MAP: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'secondary'> = {
  OPERATIVO: 'success',
  EXITOSO: 'success',
  CERRADA: 'success',
  RESUELTA: 'success',
  DISPONIBLE: 'success',
  EN_MANTENIMIENTO: 'warning',
  EN_ATENCION: 'warning',
  EN_DIAGNOSTICO: 'warning',
  ALTA: 'warning',
  PRESTADO: 'info',
  ASIGNADA: 'info',
  MEDIA: 'info',
  EN_FALLA: 'danger',
  FALLIDO: 'danger',
  CRITICA: 'danger'
};

function renderCellValue(
  row: Record<string, string | number>,
  field: string,
  isNumeric?: boolean
) {
  const raw = row[field];
  if (raw === undefined || raw === null) return '—';
  const strVal = String(raw);

  if (isNumeric) {
    return <span className="tabular-nums font-semibold">{strVal}</span>;
  }

  const mappedSeverity = STATE_SEVERITY_MAP[strVal];
  if (mappedSeverity) {
    return (
      <Tag
        value={strVal.replace(/_/g, ' ')}
        severity={mappedSeverity}
        className="text-xs font-semibold"
      />
    );
  }

  return <span className="text-sm text-foreground">{strVal}</span>;
}

export function ReportPreviewTable({ preview }: ReportPreviewTableProps) {
  const generatedLabel = new Date(preview.generadoEn).toLocaleString('es-PE', {
    dateStyle: 'short',
    timeStyle: 'short'
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <div className="xl:col-span-8">
        <Card className="border border-border shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Vista previa del reporte ({preview.tipoReporte})
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                {preview.previewRows.length} filas en muestra de{' '}
                {preview.totalCount.toLocaleString('es-PE')} registros totales · Generado {generatedLabel}
              </p>
            </div>
            <Tag
              severity="info"
              value={`Máx. 50 filas`}
              className="self-start sm:self-auto text-xs font-semibold tabular-nums"
            />
          </div>

          <div className="overflow-x-auto">
            <DataTable
              value={preview.previewRows}
              scrollable
              scrollHeight="420px"
              paginator
              rows={10}
              rowsPerPageOptions={[10, 25, 50]}
              stripedRows
              size="small"
              emptyMessage="No hay registros para mostrar en la vista previa."
              className="text-sm"
            >
              {preview.columnas.map((col) => {
                const isRight = col.align === 'right' || col.isNumeric;
                return (
                  <Column
                    key={col.field}
                    field={col.field}
                    header={col.header}
                    sortable
                    headerClassName={isRight ? 'text-right whitespace-nowrap' : 'whitespace-nowrap'}
                    bodyClassName={isRight ? 'text-right tabular-nums' : ''}
                    body={(row: Record<string, string | number>) =>
                      renderCellValue(row, col.field, col.isNumeric)
                    }
                  />
                );
              })}
            </DataTable>
          </div>
        </Card>
      </div>

      <div className="xl:col-span-4">
        <InteractiveDonutChart
          title="Distribución del conjunto"
          subtitle="Resumen proporcional (máx. 5 segmentos)"
          segments={preview.distributionSegments}
          unit="%"
          ariaLabel={`Distribución porcentual del reporte ${preview.tipoReporte}`}
        />
      </div>
    </div>
  );
}
