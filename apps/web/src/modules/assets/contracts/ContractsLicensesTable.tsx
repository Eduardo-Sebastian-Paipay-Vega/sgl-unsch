'use client';

/**
 * CMP-003 (filtros por pestaña) + CMP-004 ContractsLicensesDataTable
 * (SCR-014 · RF-066, RF-067). Vista Fija: filtros, cabecera y paginador fijos;
 * solo las filas desplazan. Paginación en servidor (lazy).
 */
import React from 'react';
import { DataTable, type DataTablePageEvent } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { ProgressBar } from 'primereact/progressbar';
import { Button } from 'primereact/button';
import { Tooltip } from 'primereact/tooltip';
import { Link2, Pencil, Search } from 'lucide-react';
import type {
  ContratoLicenciaDTO,
  PaginaContratosDTO,
  PestanaContratos,
  RangoVigencia
} from '../adapters/contracts-licenses.types';
import { RANGO_OPTIONS, TIPO_LABEL, TipoTag, VigenciaTag, formatIsoDate } from './contract-visuals';

export interface TabFilters {
  q: string;
  vigencia: RangoVigencia | null;
  tipo: 'GARANTIA' | 'CONTRATO_SOPORTE' | null;
  page: number;
}

export const EMPTY_FILTERS: TabFilters = { q: '', vigencia: null, tipo: null, page: 0 };
export const PAGE_SIZE = 10;

export function hasActiveFilters(f: TabFilters): boolean {
  return f.q.trim().length > 0 || f.vigencia !== null || f.tipo !== null;
}

const TIPO_OPTIONS = [
  { label: TIPO_LABEL.GARANTIA, value: 'GARANTIA' },
  { label: TIPO_LABEL.CONTRATO_SOPORTE, value: 'CONTRATO_SOPORTE' }
];

export function ContractsFiltersBar({
  pestana,
  filters,
  onChange
}: {
  pestana: PestanaContratos;
  filters: TabFilters;
  onChange: (patch: Partial<TabFilters>) => void;
}) {
  const idBase = `cl-${pestana}`;
  return (
    <div role="search" aria-label="Filtros del listado" className="grid grid-cols-1 gap-3 md:grid-cols-12">
      <div className="flex flex-col gap-1.5 md:col-span-6">
        <label htmlFor={`${idBase}-q`} className="text-sm font-medium text-gray-800">
          Buscar por nombre o proveedor
        </label>
        <span className="relative block">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <InputText
            id={`${idBase}-q`}
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
            placeholder={pestana === 'licencias' ? 'Ej. MATLAB, Autodesk' : 'Ej. Lenovo, soporte servidores'}
            maxLength={100}
            autoComplete="off"
            className="min-h-[44px] w-full pl-9 text-base md:text-sm"
          />
        </span>
      </div>
      <div className={`flex flex-col gap-1.5 ${pestana === 'contratos' ? 'md:col-span-3' : 'md:col-span-6'}`}>
        <label htmlFor={`${idBase}-vigencia`} className="text-sm font-medium text-gray-800">
          Estado de vigencia
        </label>
        <Dropdown
          inputId={`${idBase}-vigencia`}
          value={filters.vigencia}
          options={RANGO_OPTIONS}
          onChange={(e) => onChange({ vigencia: (e.value as RangoVigencia | null) ?? null })}
          placeholder="Todos los estados"
          showClear
          className="min-h-[44px] w-full [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
        />
      </div>
      {pestana === 'contratos' ? (
        <div className="flex flex-col gap-1.5 md:col-span-3">
          <label htmlFor={`${idBase}-tipo`} className="text-sm font-medium text-gray-800">
            Tipo
          </label>
          <Dropdown
            inputId={`${idBase}-tipo`}
            value={filters.tipo}
            options={TIPO_OPTIONS}
            onChange={(e) => onChange({ tipo: (e.value as TabFilters['tipo']) ?? null })}
            placeholder="Garantías y contratos"
            showClear
            className="min-h-[44px] w-full [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
          />
        </div>
      ) : null}
    </div>
  );
}

function SeatsCell({ row, pestana }: { row: ContratoLicenciaDTO; pestana: PestanaContratos }) {
  const pct = row.cantidad_licencias > 0 ? Math.round((row.asientos_usados / row.cantidad_licencias) * 100) : 0;
  const unidad = pestana === 'licencias' ? 'asientos usados' : 'equipos cubiertos';
  const full = row.asientos_usados >= row.cantidad_licencias;
  return (
    <div className="flex min-w-[140px] flex-col gap-1">
      <div className="flex items-baseline justify-end gap-2 text-sm tabular-nums">
        <span className={full ? 'font-semibold text-utility-error' : 'text-gray-900'}>
          {row.asientos_usados} / {row.cantidad_licencias}
        </span>
        <span className="text-xs text-gray-600">{pct}%</span>
      </div>
      <ProgressBar
        value={pct}
        showValue={false}
        className="h-2"
        aria-label={`${row.asientos_usados} de ${row.cantidad_licencias} ${unidad} (${pct} %)`}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      />
      {full ? <span className="text-right text-xs font-medium text-utility-error">Cupo completo</span> : null}
    </div>
  );
}

function EllipsisCell({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span
      className={`cl-ellipsis block max-w-[18rem] truncate ${className}`}
      data-pr-tooltip={text}
      data-pr-position="top"
      tabIndex={0}
      aria-label={text}
    >
      {text}
    </span>
  );
}

export function ContractsLicensesTable({
  pestana,
  page,
  loading,
  first,
  canWrite,
  onPage,
  onAssign,
  onEdit
}: {
  pestana: PestanaContratos;
  page: PaginaContratosDTO;
  loading: boolean;
  first: number;
  canWrite: boolean;
  onPage: (pageIndex: number) => void;
  onAssign: (row: ContratoLicenciaDTO) => void;
  onEdit: (row: ContratoLicenciaDTO) => void;
}) {
  const isLic = pestana === 'licencias';
  return (
    <div className="flex h-[62vh] min-h-[420px] flex-col">
      <Tooltip target=".cl-ellipsis" showDelay={250} />
      <DataTable
        value={page.items}
        dataKey="id"
        lazy
        paginator
        rows={PAGE_SIZE}
        first={first}
        totalRecords={page.total}
        onPage={(e: DataTablePageEvent) => onPage(e.page ?? Math.floor(e.first / PAGE_SIZE))}
        loading={loading}
        scrollable
        scrollHeight="flex"
        size="normal"
        stripedRows
        className="flex min-h-0 flex-1 flex-col rounded-brand border border-gray-200 bg-card [&_.p-datatable-wrapper]:flex-1"
        paginatorTemplate="FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink"
        currentPageReportTemplate="{first}–{last} de {totalRecords}"
        aria-label={isLic ? 'Licencias de software' : 'Garantías y contratos de soporte'}
        tableStyle={{ minWidth: '60rem' }}
        pt={{ bodyRow: { className: 'h-12' } }}
      >
        <Column
          header={isLic ? 'Software' : 'Garantía / contrato'}
          body={(row: ContratoLicenciaDTO) => <EllipsisCell text={row.nombre} className="font-medium text-gray-900" />}
          style={{ minWidth: '16rem' }}
        />
        {!isLic ? <Column header="Tipo" body={(row: ContratoLicenciaDTO) => <TipoTag tipo={row.tipo} />} style={{ minWidth: '11rem' }} /> : null}
        <Column
          header="Proveedor"
          body={(row: ContratoLicenciaDTO) => <EllipsisCell text={row.proveedor} className="text-gray-700" />}
          headerClassName="hidden md:table-cell"
          bodyClassName="hidden md:table-cell"
          style={{ minWidth: '12rem' }}
        />
        <Column
          header={isLic ? 'Asientos usados' : 'Equipos cubiertos'}
          body={(row: ContratoLicenciaDTO) => <SeatsCell row={row} pestana={pestana} />}
          headerClassName="[&_.p-column-header-content]:justify-end"
          style={{ minWidth: '10rem' }}
        />
        <Column
          header="Inicio"
          body={(row: ContratoLicenciaDTO) => <span className="tabular-nums">{formatIsoDate(row.fecha_inicio)}</span>}
          headerClassName="hidden lg:table-cell [&_.p-column-header-content]:justify-end"
          bodyClassName="hidden text-right lg:table-cell"
          style={{ minWidth: '7rem' }}
        />
        <Column
          header="Vencimiento"
          body={(row: ContratoLicenciaDTO) => <span className="tabular-nums">{formatIsoDate(row.fecha_vencimiento)}</span>}
          headerClassName="[&_.p-column-header-content]:justify-end"
          bodyClassName="text-right"
          style={{ minWidth: '7rem' }}
        />
        <Column header="Estado" body={(row: ContratoLicenciaDTO) => <VigenciaTag row={row} />} style={{ minWidth: '10rem' }} />
        <Column
          header="Acciones"
          frozen
          alignFrozen="right"
          headerClassName="[&_.p-column-header-content]:justify-end"
          bodyClassName="text-right"
          style={{ minWidth: '7.5rem' }}
          body={(row: ContratoLicenciaDTO) =>
            canWrite ? (
              <div className="flex justify-end gap-1">
                <Button
                  type="button"
                  icon={<Link2 aria-hidden="true" className="h-4 w-4" />}
                  text
                  rounded
                  severity="secondary"
                  className="h-11 w-11"
                  aria-label={`${isLic ? 'Asignar asientos de' : 'Vincular activos a'} ${row.nombre}`}
                  tooltip={isLic ? 'Asignar asientos' : 'Vincular activos'}
                  tooltipOptions={{ position: 'left' }}
                  onClick={() => onAssign(row)}
                />
                <Button
                  type="button"
                  icon={<Pencil aria-hidden="true" className="h-4 w-4" />}
                  text
                  rounded
                  severity="secondary"
                  className="h-11 w-11"
                  aria-label={`Editar ${row.nombre}`}
                  tooltip="Editar"
                  tooltipOptions={{ position: 'left' }}
                  onClick={() => onEdit(row)}
                />
              </div>
            ) : (
              <span className="text-xs text-gray-500">Solo lectura</span>
            )
          }
        />
      </DataTable>
    </div>
  );
}
