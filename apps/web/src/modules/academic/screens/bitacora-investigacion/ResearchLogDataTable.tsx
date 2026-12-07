'use client';

import React from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Card } from 'primereact/card';
import { Tooltip } from 'primereact/tooltip';
import { formatDateTime24, useIsMobile } from '../../lib/hooks';
import type { ResearchRunDTO } from '../../adapters/academic.adapter';

export interface ResearchLogDataTableProps {
  runs: ResearchRunDTO[];
}

export function ResearchLogDataTable({ runs }: ResearchLogDataTableProps) {
  const isMobile = useIsMobile(768);

  if (isMobile) {
    return (
      <div className="space-y-3">
        {runs.map((r) => (
          <Card
            key={r.id}
            className="border border-border rounded-2xl shadow-sm"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-brand-primary tabular-nums">
                    {r.codigo_proyecto_vri}
                  </span>
                  <h3 className="text-sm font-bold text-foreground">
                    {r.activo_nombre}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {r.investigador_principal}
                  </p>
                </div>
                <Tag
                  value={`${r.horas_uso.toFixed(1)} h`}
                  severity="info"
                  className="tabular-nums shrink-0"
                />
              </div>

              <p className="text-xs text-foreground leading-relaxed">
                {r.observaciones}
              </p>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border tabular-nums">
                <span>{formatDateTime24(r.fecha_corrida)}</span>
                <span>
                  {r.temperatura_c}°C · {r.humedad_relativa}% HR
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <Card className="border border-border rounded-2xl shadow-sm">
      <Tooltip target=".run-obs-tip" position="top" />
      <DataTable
        value={runs}
        dataKey="id"
        scrollable
        scrollHeight="calc(100vh - 26rem)"
        paginator
        rows={10}
        rowsPerPageOptions={[10, 20, 50]}
        emptyMessage="No hay corridas experimentales registradas."
        className="text-sm"
      >
        <Column
          field="codigo_proyecto_vri"
          header="Proyecto VRI"
          sortable
          body={(r: ResearchRunDTO) => (
            <span className="font-mono font-semibold text-brand-primary tabular-nums whitespace-nowrap">
              {r.codigo_proyecto_vri}
            </span>
          )}
          style={{ width: '11rem' }}
        />
        <Column
          header="Equipo Científico"
          sortable
          sortField="activo_nombre"
          body={(r: ResearchRunDTO) => (
            <div>
              <p className="font-medium text-foreground">{r.activo_nombre}</p>
              <p className="text-xs text-muted-foreground font-mono tabular-nums">
                {r.activo_codigo}
              </p>
            </div>
          )}
        />
        <Column field="investigador_principal" header="Investigador" sortable />
        <Column
          header="Fecha y Hora"
          sortable
          sortField="fecha_corrida"
          body={(r: ResearchRunDTO) => (
            <span className="tabular-nums whitespace-nowrap text-muted-foreground">
              {formatDateTime24(r.fecha_corrida)}
            </span>
          )}
          style={{ width: '10.5rem' }}
        />
        <Column
          header="Condiciones"
          body={(r: ResearchRunDTO) => (
            <span className="tabular-nums text-xs text-muted-foreground whitespace-nowrap">
              {r.temperatura_c}°C · {r.humedad_relativa}% HR
            </span>
          )}
          style={{ width: '8.5rem' }}
        />
        <Column
          header="Calibración"
          body={(r: ResearchRunDTO) => (
            <Tag
              value={r.calibracion_verificada ? 'Verificada' : 'Sin verificar'}
              severity={r.calibracion_verificada ? 'success' : 'warning'}
            />
          )}
          style={{ width: '8rem' }}
        />
        <Column
          header="Observaciones"
          body={(r: ResearchRunDTO) => (
            <span
              className="run-obs-tip block max-w-[220px] truncate text-muted-foreground"
              data-pr-tooltip={r.observaciones}
            >
              {r.observaciones}
            </span>
          )}
        />
        <Column
          header="Horas"
          align="right"
          sortable
          sortField="horas_uso"
          body={(r: ResearchRunDTO) => (
            <span className="font-bold text-foreground tabular-nums">
              {r.horas_uso.toFixed(1)} h
            </span>
          )}
          style={{ width: '6rem' }}
        />
      </DataTable>
    </Card>
  );
}
