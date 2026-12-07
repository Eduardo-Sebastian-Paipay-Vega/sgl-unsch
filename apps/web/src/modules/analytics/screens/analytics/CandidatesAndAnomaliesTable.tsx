'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Card } from 'primereact/card';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Badge } from 'primereact/badge';
import { Tooltip } from 'primereact/tooltip';
import { ExternalLink } from 'lucide-react';
import type {
  AnalyticsWorkspaceDTO,
  RecurringFailureRowDTO,
  TcoCandidateRowDTO,
  TelemetryAnomalyRowDTO
} from '@/modules/analytics/adapters/analytics.adapter';
import type { AnalyticsTabKey } from './AnalyticsHeaderFilterBar';

export interface CandidatesAndAnomaliesTableProps {
  activeTab: AnalyticsTabKey;
  workspace: AnalyticsWorkspaceDTO;
  selectedRiskCell: { prob: number; imp: number } | null;
}

const formatPen = (val: number) =>
  `S/ ${val.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

export function CandidatesAndAnomaliesTable({
  activeTab,
  workspace,
  selectedRiskCell
}: CandidatesAndAnomaliesTableProps) {
  const filteredCandidates = useMemo(() => {
    if (activeTab === 'riesgo' && selectedRiskCell) {
      return workspace.candidates.filter(
        (c) =>
          c.probabilidad === selectedRiskCell.prob &&
          c.impacto === selectedRiskCell.imp
      );
    }
    return workspace.candidates;
  }, [activeTab, workspace.candidates, selectedRiskCell]);

  if (activeTab === 'fallas') {
    return (
      <Card className="border border-border shadow-sm">
        <Tooltip target=".analytics-ellipsis-tip" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Detalle de Fallas Recurrentes
            </h2>
            <p className="text-xs text-muted-foreground">
              Componentes con mayor frecuencia de incidencias y costo de impacto.
            </p>
          </div>
          <Badge value={workspace.recurringFailures.length} severity="warning" />
        </div>

        <div className="overflow-x-auto">
          <DataTable
            value={workspace.recurringFailures}
            scrollable
            scrollHeight="380px"
            paginator
            rows={10}
            rowsPerPageOptions={[5, 10, 20]}
            stripedRows
            size="small"
            sortField="cantidadEventos"
            sortOrder={-1}
            emptyMessage="No se registran fallas recurrentes."
          >
            <Column
              field="categoriaFalla"
              header="Categoría"
              sortable
              body={(row: RecurringFailureRowDTO) => (
                <Tag value={row.categoriaFalla} severity="info" className="text-xs font-semibold" />
              )}
            />
            <Column
              field="componente"
              header="Componente / Subsistema"
              sortable
              body={(row: RecurringFailureRowDTO) => (
                <span
                  className="analytics-ellipsis-tip block max-w-[240px] truncate font-medium text-foreground"
                  data-pr-tooltip={row.componente}
                  data-pr-position="top"
                >
                  {row.componente}
                </span>
              )}
            />
            <Column field="laboratorioNombre" header="Laboratorio" sortable />
            <Column
              field="cantidadEventos"
              header="Eventos"
              sortable
              headerClassName="text-right"
              bodyClassName="text-right tabular-nums font-bold"
            />
            <Column
              field="mttrPromedioHrs"
              header="MTTR Prom. (h)"
              sortable
              headerClassName="text-right"
              bodyClassName="text-right tabular-nums"
              body={(row: RecurringFailureRowDTO) => row.mttrPromedioHrs.toFixed(1)}
            />
            <Column
              field="costoImpactoPen"
              header="Impacto (PEN)"
              sortable
              headerClassName="text-right"
              bodyClassName="text-right tabular-nums font-semibold"
              body={(row: RecurringFailureRowDTO) => formatPen(row.costoImpactoPen)}
            />
          </DataTable>
        </div>
      </Card>
    );
  }

  if (activeTab === 'anomalias') {
    return (
      <Card className="border border-border shadow-sm">
        <Tooltip target=".analytics-ellipsis-tip" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Anomalías de Telemetría Detectadas
            </h2>
            <p className="text-xs text-muted-foreground">
              Desviaciones estadísticas respecto a la línea base operativa.
            </p>
          </div>
          <Badge value={workspace.anomalies.length} severity="danger" />
        </div>

        <div className="overflow-x-auto">
          <DataTable
            value={workspace.anomalies}
            scrollable
            scrollHeight="380px"
            paginator
            rows={10}
            rowsPerPageOptions={[5, 10, 20]}
            stripedRows
            size="small"
            sortField="severidad"
            sortOrder={1}
            emptyMessage="Sin anomalías activas."
          >
            <Column
              field="codigoInstitucional"
              header="Activo"
              sortable
              body={(row: TelemetryAnomalyRowDTO) => (
                <Link
                  href={`/activos/${row.activoId}`}
                  aria-label={`Ver detalle del activo ${row.codigoInstitucional}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-link hover:text-link-hover underline-offset-2 hover:underline min-h-[44px]"
                >
                  <span className="tabular-nums">{row.codigoInstitucional}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              )}
            />
            <Column field="laboratorioNombre" header="Laboratorio" sortable />
            <Column
              field="metrica"
              header="Métrica"
              sortable
              body={(row: TelemetryAnomalyRowDTO) => (
                <span
                  className="analytics-ellipsis-tip block max-w-[220px] truncate"
                  data-pr-tooltip={row.metrica}
                  data-pr-position="top"
                >
                  {row.metrica}
                </span>
              )}
            />
            <Column
              field="valorObservado"
              header="Observado"
              headerClassName="text-right"
              bodyClassName="text-right tabular-nums font-bold text-utility-error"
            />
            <Column
              field="lineaBase"
              header="Línea Base"
              headerClassName="text-right"
              bodyClassName="text-right tabular-nums text-muted-foreground"
            />
            <Column
              field="severidad"
              header="Severidad"
              sortable
              body={(row: TelemetryAnomalyRowDTO) => (
                <Tag
                  value={row.severidad}
                  severity={
                    row.severidad === 'ALTA'
                      ? 'danger'
                      : row.severidad === 'MEDIA'
                        ? 'warning'
                        : 'info'
                  }
                  className="text-xs font-semibold"
                />
              )}
            />
          </DataTable>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border border-border shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base font-bold text-foreground">
            {activeTab === 'riesgo'
              ? 'Activos Evaluados en Matriz de Riesgo (RF-071)'
              : 'Equipos Candidatos a Recambio por TCO (RF-070)'}
          </h2>
          <p className="text-xs text-muted-foreground">
            {selectedRiskCell && activeTab === 'riesgo'
              ? `Filtrado por Probabilidad ${selectedRiskCell.prob} × Impacto ${selectedRiskCell.imp}`
              : 'Comparación de costo acumulado de mantenimiento frente al valor de reposición.'}
          </p>
        </div>
        <Badge value={filteredCandidates.length} severity="info" />
      </div>

      <div className="overflow-x-auto">
        <DataTable
          value={filteredCandidates}
          scrollable
          scrollHeight="400px"
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 20]}
          stripedRows
          size="small"
          sortField="ratioSobreReposicionPct"
          sortOrder={-1}
          emptyMessage="No hay activos que coincidan con el criterio seleccionado."
        >
          <Column
            field="codigoInstitucional"
            header="Activo"
            sortable
            body={(row: TcoCandidateRowDTO) => (
              <Link
                href={`/activos/${row.activoId}`}
                aria-label={`Ver ficha patrimonial de ${row.codigoInstitucional} (${row.equipoNombre})`}
                className="inline-flex items-center gap-1.5 font-semibold text-link hover:text-link-hover underline-offset-2 hover:underline min-h-[44px]"
              >
                <span className="tabular-nums">{row.codigoInstitucional}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}
          />
          <Column field="equipoNombre" header="Equipo" sortable />
          <Column field="laboratorioNombre" header="Laboratorio" sortable />
          <Column
            field="costoMantenimientoPen"
            header="Mantenimiento (PEN)"
            sortable
            headerClassName="text-right"
            bodyClassName="text-right tabular-nums"
            body={(row: TcoCandidateRowDTO) => formatPen(row.costoMantenimientoPen)}
          />
          <Column
            field="valorReposicionPen"
            header="Reposición (PEN)"
            sortable
            headerClassName="text-right"
            bodyClassName="text-right tabular-nums"
            body={(row: TcoCandidateRowDTO) => formatPen(row.valorReposicionPen)}
          />
          <Column
            field="ratioSobreReposicionPct"
            header="Ratio TCO (%)"
            sortable
            headerClassName="text-right"
            bodyClassName="text-right tabular-nums font-bold"
            body={(row: TcoCandidateRowDTO) => (
              <Tag
                value={`${row.ratioSobreReposicionPct.toFixed(1)}%`}
                severity={row.superaUmbral ? 'danger' : 'success'}
                className="text-xs font-bold tabular-nums"
              />
            )}
          />
          <Column
            field="nivelRiesgo"
            header="Riesgo"
            sortable
            body={(row: TcoCandidateRowDTO) => (
              <Tag
                value={row.nivelRiesgo}
                severity={
                  row.nivelRiesgo === 'ALTO'
                    ? 'danger'
                    : row.nivelRiesgo === 'MEDIO'
                      ? 'warning'
                      : 'success'
                }
                className="text-xs font-semibold"
              />
            )}
          />
        </DataTable>
      </div>
    </Card>
  );
}
