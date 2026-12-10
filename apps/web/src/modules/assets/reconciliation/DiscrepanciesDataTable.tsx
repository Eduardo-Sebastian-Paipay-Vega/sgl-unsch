'use client';

/**
 * CMP-004 · DiscrepanciesDataTable (SCR-012 · RF-069, RF-049).
 * Vista Fija: el contenedor tiene altura acotada y la DataTable usa
 * `scrollHeight="flex"`, de modo que la cabecera y el paginador quedan visibles
 * y solo las filas se desplazan. Paginación de servidor (`lazy`), sin infinite
 * scroll. Textos largos con ellipsis + Tooltip.
 */
import React from 'react';
import { DataTable, type DataTableStateEvent } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Tooltip } from 'primereact/tooltip';
import { ArrowRight, Check, Eye, Wrench } from 'lucide-react';
import type { DiscrepanciaDTO, PageDTO } from '../adapters/assets-ops.types';
import { DiscrepanciaTag } from './reconciliation-visual';

export interface DiscrepanciesDataTableProps {
  page: PageDTO<DiscrepanciaDTO>;
  first: number;
  rows: number;
  onPage: (first: number, rows: number) => void;
  loading: boolean;
  /** Acta SUSCRITA ⇒ solo lectura (RN-PAT-02). */
  readOnly: boolean;
  onOpen: (d: DiscrepanciaDTO, mode: 'regularizar' | 'ver') => void;
  /** Fila desde la que se abrió el diálogo (feedback de contexto). */
  activeId?: string | null;
}

const HIDE_MOBILE = 'hidden md:table-cell';

function LabCell({ d }: { d: DiscrepanciaDTO }) {
  const esperado = d.laboratorio_esperado?.codigo_sala ?? 'Sin registro';
  const hallado = d.laboratorio_hallado?.codigo_sala ?? 'No hallado';
  const distinto = d.tipo !== 'CONCILIADO';
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
      <span className="text-gray-700">{esperado}</span>
      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-gray-500" />
      <span className={distinto ? 'font-semibold text-gray-900' : 'text-gray-700'}>{hallado}</span>
      <span className="sr-only">
        Esperado en {esperado}, hallado en {hallado}
      </span>
    </span>
  );
}

export function DiscrepanciesDataTable({ page, first, rows, onPage, loading, readOnly, onOpen, activeId }: DiscrepanciesDataTableProps) {
  return (
    <div className="flex h-[calc(100dvh-12rem)] min-h-[420px] flex-col overflow-hidden rounded-brand border border-gray-200 bg-card shadow-card">
      <Tooltip target=".disc-ellipsis" position="top" showDelay={250} />
      <DataTable
        value={page.items}
        dataKey="id"
        lazy
        paginator
        first={first}
        rows={rows}
        totalRecords={page.total}
        onPage={(e: DataTableStateEvent) => onPage(e.first, e.rows)}
        rowsPerPageOptions={[10, 20, 50]}
        paginatorTemplate="RowsPerPageDropdown FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink"
        currentPageReportTemplate="{first}–{last} de {totalRecords}"
        loading={loading}
        scrollable
        scrollHeight="flex"
        stripedRows
        size="normal"
        rowClassName={(d: DiscrepanciaDTO) => (d.id === activeId ? 'bg-accent-ivory' : '')}
        tableStyle={{ minWidth: '56rem' }}
        className="flex min-h-0 flex-1 flex-col text-sm [&_.p-paginator]:flex-wrap [&_.p-paginator]:gap-1"
        aria-label="Discrepancias de la conciliación patrimonial"
      >
        <Column
          field="codigo_institucional"
          header="Código institucional"
          body={(d: DiscrepanciaDTO) => <span className="whitespace-nowrap font-mono text-xs tabular-nums text-gray-900">{d.codigo_institucional}</span>}
          style={{ minWidth: '11rem' }}
        />
        <Column
          field="codigo_patrimonial_sbn"
          header="Código SBN"
          body={(d: DiscrepanciaDTO) =>
            d.codigo_patrimonial_sbn ? (
              <span className="whitespace-nowrap font-mono text-xs tabular-nums">{d.codigo_patrimonial_sbn}</span>
            ) : (
              <span className="text-gray-500">Sin código</span>
            )
          }
          style={{ minWidth: '9rem' }}
        />
        <Column
          field="descripcion"
          header="Descripción"
          body={(d: DiscrepanciaDTO) => (
            <span className="disc-ellipsis block max-w-[18rem] truncate" data-pr-tooltip={d.descripcion}>
              {d.descripcion}
            </span>
          )}
          style={{ minWidth: '14rem' }}
        />
        <Column
          header="Marca / Modelo"
          headerClassName={HIDE_MOBILE}
          bodyClassName={HIDE_MOBILE}
          body={(d: DiscrepanciaDTO) => (
            <span className="disc-ellipsis block max-w-[12rem] truncate" data-pr-tooltip={`${d.marca} ${d.modelo}`}>
              {d.marca} · {d.modelo}
            </span>
          )}
          style={{ minWidth: '10rem' }}
        />
        <Column
          header="Lab. esperado → hallado"
          headerClassName={HIDE_MOBILE}
          bodyClassName={HIDE_MOBILE}
          body={(d: DiscrepanciaDTO) => <LabCell d={d} />}
          style={{ minWidth: '13rem' }}
        />
        <Column
          field="tipo"
          header="Estado"
          body={(d: DiscrepanciaDTO) => (
            <div className="flex flex-wrap items-center gap-1.5">
              <DiscrepanciaTag tipo={d.tipo} />
              {d.regularizada ? (
                <Tag
                  severity="secondary"
                  icon={<Check aria-hidden="true" className="mr-1 h-3.5 w-3.5" />}
                  value="Regularizada"
                  className="whitespace-nowrap text-xs"
                />
              ) : null}
            </div>
          )}
          style={{ minWidth: '10rem' }}
        />
        <Column
          header="Acción"
          alignFrozen="right"
          frozen
          body={(d: DiscrepanciaDTO) => {
            const puedeRegularizar = !readOnly && d.tipo !== 'CONCILIADO' && !d.regularizada;
            return puedeRegularizar ? (
              <Button
                type="button"
                label="Regularizar"
                icon={<Wrench aria-hidden="true" className="mr-2 h-4 w-4" />}
                size="small"
                outlined
                onClick={() => onOpen(d, 'regularizar')}
                aria-label={`Regularizar ${d.codigo_institucional}`}
                className="min-h-[44px] whitespace-nowrap"
              />
            ) : (
              <Button
                type="button"
                label="Ver"
                icon={<Eye aria-hidden="true" className="mr-2 h-4 w-4" />}
                size="small"
                text
                onClick={() => onOpen(d, 'ver')}
                aria-label={`Ver detalle de ${d.codigo_institucional}`}
                className="min-h-[44px] whitespace-nowrap"
              />
            );
          }}
          style={{ minWidth: '9rem' }}
        />
      </DataTable>
    </div>
  );
}
