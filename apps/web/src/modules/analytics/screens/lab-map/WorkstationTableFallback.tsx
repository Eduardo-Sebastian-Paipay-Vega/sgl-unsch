'use client';

import React, { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator } from 'primereact/paginator';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Eye, CheckCircle2, XCircle, Wrench, Ban } from 'lucide-react';
import type {
  LabWorkstationNodeDTO,
  WorkstationVisualState
} from '@/modules/analytics/adapters/iot-map.adapter';

export interface WorkstationTableFallbackProps {
  puestos: LabWorkstationNodeDTO[];
  onInspect: (node: LabWorkstationNodeDTO, targetEl: HTMLElement | null) => void;
}

const STATE_TAG: Record<
  WorkstationVisualState,
  { label: string; severity: 'success' | 'danger' | 'warning' | 'secondary'; icon: React.ReactNode }
> = {
  OPERATIVO: {
    label: 'Operativo',
    severity: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  EN_FALLA: {
    label: 'En Falla',
    severity: 'danger',
    icon: <XCircle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  EN_MANTENIMIENTO: {
    label: 'Mantenimiento',
    severity: 'warning',
    icon: <Wrench className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  INHABILITADO: {
    label: 'Inhabilitado',
    severity: 'secondary',
    icon: <Ban className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  }
};

export function WorkstationTableFallback({ puestos, onInspect }: WorkstationTableFallbackProps) {
  const [first, setFirst] = useState<number>(0);
  const [rows, setRows] = useState<number>(12);

  const pageSlice = puestos.slice(first, first + rows);

  return (
    <Card className="border border-border shadow-sm">
      <div className="mb-3">
        <h2 className="text-base font-bold text-foreground">
          Vista Tabular Accesible de Puestos ({puestos.length})
        </h2>
        <p className="text-xs text-muted-foreground">
          Sincronizada en tiempo real con las coordenadas 2D y estado de activos del plano.
        </p>
      </div>

      <div className="overflow-x-auto">
        <DataTable
          value={pageSlice}
          dataKey="id"
          size="small"
          stripedRows
          scrollable
          scrollHeight="480px"
          emptyMessage="No hay puestos registrados en este laboratorio."
          aria-label="Tabla accesible de puestos del laboratorio"
        >
          <Column
            field="codigoPuesto"
            header="Puesto"
            sortable
            body={(row: LabWorkstationNodeDTO) => (
              <span className="font-bold text-foreground tabular-nums">{row.codigoPuesto}</span>
            )}
          />
          <Column
            field="etiqueta"
            header="Etiqueta / Ubicación"
            body={(row: LabWorkstationNodeDTO) => (
              <span
                className="ws-label-tooltip block max-w-[240px] truncate text-xs text-foreground"
                data-pr-tooltip={row.etiqueta}
              >
                {row.etiqueta}
              </span>
            )}
          />
          <Column
            header="Coordenadas (X, Y)"
            body={(row: LabWorkstationNodeDTO) => (
              <span className="tabular-nums text-xs font-medium text-muted-foreground">
                ({row.coordenadaX2d}, {row.coordenadaY2d})
              </span>
            )}
          />
          <Column
            header="Activo Asignado"
            body={(row: LabWorkstationNodeDTO) =>
              row.activo ? (
                <div className="text-xs">
                  <div className="font-semibold text-foreground tabular-nums">
                    {row.activo.codigoInstitucional}
                  </div>
                  <div className="text-muted-foreground">
                    {row.activo.marca} {row.activo.modelo}
                  </div>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Sin asignar</span>
              )
            }
          />
          <Column
            field="estadoVisual"
            header="Estado"
            sortable
            body={(row: LabWorkstationNodeDTO) => {
              const tag = STATE_TAG[row.estadoVisual];
              return (
                <Tag
                  severity={tag.severity}
                  value={
                    <span className="inline-flex items-center text-xs font-semibold">
                      {tag.icon}
                      <span>{tag.label}</span>
                    </span>
                  }
                />
              );
            }}
          />
          <Column
            header="Acciones"
            body={(row: LabWorkstationNodeDTO) => (
              <Button
                type="button"
                outlined
                size="small"
                label="Inspeccionar"
                icon={<Eye className="w-4 h-4 mr-1.5" aria-hidden="true" />}
                onClick={(e) => onInspect(row, e.currentTarget)}
                className="min-h-[44px]"
                aria-label={`Inspeccionar puesto ${row.codigoPuesto}`}
              />
            )}
          />
        </DataTable>
      </div>

      <Paginator
        first={first}
        rows={rows}
        totalRecords={puestos.length}
        rowsPerPageOptions={[12, 24, 60]}
        onPageChange={(e) => {
          setFirst(e.first);
          setRows(e.rows);
        }}
        className="mt-3 border-t border-border pt-2"
      />
    </Card>
  );
}
