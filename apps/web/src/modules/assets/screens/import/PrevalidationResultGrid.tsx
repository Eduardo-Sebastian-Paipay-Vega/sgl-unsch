'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-011 · `/activos/importar` · RF-041 · CMP-004 PrevalidationResultGrid
 * (`DataTable` + `Column` + `Paginator` + `Tag` + `Button` + `SelectButton`)
 *  - Densidad Compacta (`size="small"`), paginación explícita de 25 filas.
 *  - Filtro "Solo errores / Todas"; resumen "X de N filas válidas" (aria-live).
 *  - Celdas con error resaltadas con token (`bg-destructive/10 text-destructive`) + icono:
 *    nunca solo color. Estado por fila con Tag "Válida" / "Error".
 *  - "Descargar reporte de errores (CSV)" generado en cliente desde `errores`.
 */
import React, { useMemo, useState } from 'react';
import { DataTable, type DataTablePageEvent } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { SelectButton } from 'primereact/selectbutton';
import type { FilaPrevalidadaDTO, PrevalidacionLoteDTO } from '../../adapters/assets.adapter';

type Filtro = 'errores' | 'todas';
type CampoFila = 'codigo_institucional' | 'categoria' | 'marca' | 'modelo' | 'numero_serie';

const FILTRO_OPCIONES: Array<{ label: string; value: Filtro }> = [
  { label: 'Solo errores', value: 'errores' },
  { label: 'Todas', value: 'todas' }
];

const tieneError = (row: FilaPrevalidadaDTO, campo: CampoFila) => row.errores.some((e) => e.columna === campo);

function celda(campo: CampoFila, mono = false) {
  const CeldaBody = (row: FilaPrevalidadaDTO) => {
    const valor = row[campo];
    const err = tieneError(row, campo);
    return (
      <span className={`inline-flex max-w-[14rem] items-center gap-1 ${mono ? 'font-mono' : ''}`}>
        {err && <PrimeIcon name="pi-times-circle" className="w-4 h-4 shrink-0" />}
        <span className="truncate" title={valor ?? undefined}>
          {valor || '—'}
        </span>
        {err && <span className="sr-only">(con error)</span>}
      </span>
    );
  };
  return CeldaBody;
}

const bodyClass = (campo: CampoFila) => (row: FilaPrevalidadaDTO) =>
  tieneError(row, campo) ? 'bg-destructive/10 text-destructive font-medium' : '';

export interface PrevalidationResultGridProps {
  lote: PrevalidacionLoteDTO;
  onDownloadErrors: () => void;
}

export function PrevalidationResultGrid({ lote, onDownloadErrors }: PrevalidationResultGridProps) {
  const conErrores = lote.errores.length > 0;
  const [filtro, setFiltro] = useState<Filtro>(conErrores ? 'errores' : 'todas');
  const [first, setFirst] = useState(0);

  const filas = useMemo(
    () => (filtro === 'errores' ? lote.filas.filter((f) => !f.valida) : lote.filas),
    [filtro, lote.filas]
  );
  const invalidas = lote.total_filas - lote.filas_validas;

  return (
    <section aria-labelledby="preval-titulo" className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h2 id="preval-titulo" className="text-lg font-semibold text-foreground">
            Resultado de la prevalidación
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            <strong className="text-foreground">
              {lote.filas_validas} de {lote.total_filas}
            </strong>{' '}
            filas válidas
            {conErrores && (
              <>
                {' · '}
                <span className="font-semibold text-destructive">
                  {invalidas} {invalidas === 1 ? 'fila con error' : 'filas con errores'} ({lote.errores.length}{' '}
                  {lote.errores.length === 1 ? 'error' : 'errores'})
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SelectButton
            value={filtro}
            options={FILTRO_OPCIONES}
            onChange={(e) => {
              if (!e.value) return;
              setFiltro(e.value as Filtro);
              setFirst(0);
            }}
            allowEmpty={false}
            aria-label="Filtrar filas de la prevalidación"
            className="[&_.p-button]:min-h-11 [&_.p-button]:text-sm"
          />
          {conErrores && (
            <Button
              type="button"
              label="Descargar reporte de errores (CSV)"
              icon={primeIcon('pi pi-download')}
              severity="secondary"
              outlined
              size="small"
              onClick={onDownloadErrors}
              className="min-h-11"
            />
          )}
        </div>
      </div>

      <DataTable
        value={filas}
        dataKey="fila"
        size="small"
        stripedRows
        paginator
        rows={25}
        first={first}
        onPage={(e: DataTablePageEvent) => setFirst(e.first)}
        paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport"
        currentPageReportTemplate="{first}–{last} de {totalRecords} filas"
        scrollable
        scrollHeight="400px"
        tableStyle={{ minWidth: '60rem' }}
        emptyMessage={filtro === 'errores' ? 'No hay filas con errores: el lote es 100 % válido.' : 'El archivo no contiene filas.'}
        aria-label="Filas prevalidadas del lote"
        className="rounded-brand border border-border text-sm"
      >
        <Column field="fila" header="Fila" bodyClassName="tabular-nums text-right" headerClassName="w-16" />
        <Column header="Código" body={celda('codigo_institucional', true)} bodyClassName={bodyClass('codigo_institucional')} />
        <Column header="Categoría" body={celda('categoria')} bodyClassName={bodyClass('categoria')} />
        <Column header="Marca" body={celda('marca')} bodyClassName={bodyClass('marca')} />
        <Column header="Modelo" body={celda('modelo')} bodyClassName={bodyClass('modelo')} />
        <Column header="Serie" body={celda('numero_serie', true)} bodyClassName={bodyClass('numero_serie')} />
        <Column
          header="Estado"
          body={(row: FilaPrevalidadaDTO) =>
            row.valida ? (
              <Tag severity="success" icon={primeIcon('pi pi-check')} value="Válida" />
            ) : (
              <Tag severity="danger" icon={primeIcon('pi pi-times')} value="Error" />
            )
          }
        />
        <Column
          header="Errores (columna: motivo)"
          body={(row: FilaPrevalidadaDTO) =>
            row.errores.length === 0 ? (
              <span className="text-muted-foreground">—</span>
            ) : (
              <ul className="flex flex-col gap-1">
                {row.errores.map((e, i) => (
                  <li key={`${e.columna}-${i}`} className="text-destructive">
                    <span className="font-mono font-semibold">{e.columna}</span>: {e.mensaje}
                  </li>
                ))}
              </ul>
            )
          }
          bodyClassName="min-w-[18rem]"
        />
      </DataTable>
    </section>
  );
}
