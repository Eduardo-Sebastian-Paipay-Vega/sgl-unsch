'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-007 · `/activos` · RF-016, RF-017
 * CMP-003 AssetsEnterpriseTable — DataTable `lazy` (paginación y orden de servidor),
 *   Vista Fija (`scrollable` + `scrollHeight="flex"`: solo el cuerpo hace scroll),
 *   densidad Compacta (filas 32–36px), 3 `Tag` independientes por eje, alineación
 *   estricta (códigos `font-mono tabular-nums`, fechas a la derecha), overflow con
 *   `truncate` + `Tooltip`, resaltado de la última fila abierta.
 * CMP-004 (acciones por fila) — columna `frozen alignFrozen="right"` con icon buttons
 *   y `ContextMenu` por fila (clic derecho / tecla Menú / botón "Más acciones").
 * CMP-005 (Loading) — modo `skeleton`: 10 filas con las mismas columnas (CLS < 0.1).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { ContextMenu } from 'primereact/contextmenu';
import { DataTable } from 'primereact/datatable';
import type { MenuItem } from 'primereact/menuitem';
import { Skeleton } from 'primereact/skeleton';
import { Tooltip } from 'primereact/tooltip';
import type { ActivoResumenDTO, EjeEstado, OrdenActivos } from '../../adapters/assets.adapter';
import { AssetStateTag } from '../../components/AssetStateTags';
import { formatDateTime } from '../../lib/files';
import { ROWS_OPTIONS, sortToTable, tableToSort } from './inventory-query';

export type RowAction = 'ficha' | 'editar' | 'qr';

export interface AssetsTableProps {
  items: ActivoResumenDTO[];
  total: number;
  page: number;
  rows: number;
  sort: OrdenActivos;
  /** Primera carga: Skeleton de 10 filas con las columnas reales. */
  skeleton: boolean;
  /** Recarga (cambio de página/orden/filtro) manteniendo las filas actuales. */
  loading: boolean;
  canEdit: boolean;
  selection: ActivoResumenDTO[];
  onSelectionChange: (rows: ActivoResumenDTO[]) => void;
  onPage: (page: number, rows: number) => void;
  onSort: (sort: OrdenActivos) => void;
  onAction: (action: RowAction, row: ActivoResumenDTO) => void;
  lastOpenedId: string | null;
  emptyContent: React.ReactNode;
}

const SKELETON_ROWS = Array.from({ length: 10 }, (_, i) => ({ id: `skeleton-${i}` })) as unknown as ActivoResumenDTO[];

/** Columnas accesorias ocultas en móvil (<768px). */
const ACCESSORY = 'hidden md:table-cell';
const HEADER = 'whitespace-nowrap text-xs';

function Truncated({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={`inv-tip block truncate ${className}`.trim()} data-pr-tooltip={text} data-pr-position="top">
      {text}
    </span>
  );
}

export function AssetsTable({
  items,
  total,
  page,
  rows,
  sort,
  skeleton,
  loading,
  canEdit,
  selection,
  onSelectionChange,
  onPage,
  onSort,
  onAction,
  lastOpenedId,
  emptyContent
}: AssetsTableProps) {
  const cm = useRef<ContextMenu>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrolledFor = useRef<string | null>(null);
  const [menuRow, setMenuRow] = useState<ActivoResumenDTO | null>(null);
  const { sortField, sortOrder } = sortToTable(sort);

  // Lleva a la vista la última fila abierta al volver de la ficha / edición (una vez).
  useEffect(() => {
    if (skeleton || !lastOpenedId || scrolledFor.current === lastOpenedId) return;
    if (!items.some((r) => r.id === lastOpenedId)) return;
    scrolledFor.current = lastOpenedId;
    const el = wrapperRef.current?.querySelector('.sgl-last-opened');
    el?.scrollIntoView({ block: 'nearest' });
  }, [items, lastOpenedId, skeleton]);

  const menuModel = useMemo<MenuItem[]>(() => {
    if (!menuRow) return [];
    return [
      { label: 'Ver ficha', icon: primeIcon('pi pi-eye'), command: () => onAction('ficha', menuRow) },
      { label: 'Editar', icon: primeIcon('pi pi-pencil'), visible: canEdit, command: () => onAction('editar', menuRow) },
      { label: 'Ver QR', icon: primeIcon('pi pi-qrcode'), command: () => onAction('qr', menuRow) }
    ];
  }, [canEdit, menuRow, onAction]);

  const openMenu = (event: React.SyntheticEvent, row: ActivoResumenDTO) => {
    setMenuRow(row);
    cm.current?.show(event);
  };

  const sk = (width: string) => <Skeleton height="1rem" width={width} />;

  const tagBody = (eje: EjeEstado) =>
    function TagCell(row: ActivoResumenDTO) {
      return skeleton ? (
        <Skeleton height="1.375rem" width="5.5rem" borderRadius="999px" />
      ) : (
        <AssetStateTag eje={eje} valor={row[eje]} />
      );
    };

  const actionsBody = (row: ActivoResumenDTO) => {
    if (skeleton) return <div className="flex justify-end gap-1">{sk('5.5rem')}</div>;
    const btn = 'h-7 w-7 min-h-11 min-w-11 md:min-h-0 md:min-w-0';
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          type="button"
          icon={primeIcon('pi pi-eye')}
          rounded
          text
          size="small"
          aria-label={`Ver ficha de ${row.codigo_institucional}`}
          tooltip="Ver ficha"
          tooltipOptions={{ position: 'top' }}
          className={btn}
          onClick={() => onAction('ficha', row)}
        />
        {canEdit && (
          <Button
            type="button"
            icon={primeIcon('pi pi-pencil')}
            rounded
            text
            size="small"
            aria-label={`Editar ${row.codigo_institucional}`}
            tooltip="Editar"
            tooltipOptions={{ position: 'top' }}
            className={`${btn} hidden md:inline-flex`}
            onClick={() => onAction('editar', row)}
          />
        )}
        <Button
          type="button"
          icon={primeIcon('pi pi-qrcode')}
          rounded
          text
          size="small"
          aria-label={`Ver QR de ${row.codigo_institucional}`}
          tooltip="Ver QR"
          tooltipOptions={{ position: 'top' }}
          className={`${btn} hidden md:inline-flex`}
          onClick={() => onAction('qr', row)}
        />
        <Button
          type="button"
          icon={primeIcon('pi pi-ellipsis-v')}
          rounded
          text
          size="small"
          aria-label={`Más acciones de ${row.codigo_institucional}`}
          aria-haspopup="menu"
          className={btn}
          onClick={(e) => openMenu(e, row)}
        />
      </div>
    );
  };

  return (
    <div ref={wrapperRef} className="h-full min-h-0">
      <Tooltip target=".inv-tip" showDelay={300} />
      <ContextMenu model={menuModel} ref={cm} onHide={() => setMenuRow(null)} />
      <DataTable
        value={skeleton ? SKELETON_ROWS : items}
        dataKey="id"
        lazy
        scrollable
        scrollHeight="flex"
        size="small"
        stripedRows={false}
        loading={loading && !skeleton}
        paginator
        first={(page - 1) * rows}
        rows={rows}
        totalRecords={skeleton ? 0 : total}
        rowsPerPageOptions={[...ROWS_OPTIONS]}
        paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
        currentPageReportTemplate="{first}–{last} de {totalRecords}"
        onPage={(e) => onPage(Math.floor(e.first / e.rows) + 1, e.rows)}
        sortField={sortField}
        sortOrder={sortOrder}
        onSort={(e) => onSort(tableToSort(e.sortField, e.sortOrder))}
        selectionMode="checkbox"
        selection={selection}
        onSelectionChange={(e) => onSelectionChange(e.value)}
        selectionPageOnly
        onContextMenu={(e) => {
          if (!skeleton) openMenu(e.originalEvent, e.data as ActivoResumenDTO);
        }}
        rowClassName={(row: ActivoResumenDTO) =>
          !skeleton && row.id === lastOpenedId
            ? 'sgl-last-opened !bg-accent [&>td:first-child]:!border-l-4 [&>td:first-child]:!border-l-primary'
            : ''
        }
        emptyMessage={emptyContent}
        aria-busy={skeleton || loading}
        className="h-full text-sm [&_.p-datatable-tbody>tr>td]:!py-1 [&_.p-datatable-thead>tr>th]:!py-2"
        tableClassName="min-w-[72rem]"
      >
        {skeleton ? (
          <Column header={<span className="sr-only">Selección</span>} body={() => sk('1rem')} headerClassName="w-12" />
        ) : (
          <Column selectionMode="multiple" headerClassName="w-12" />
        )}
        <Column
          field="codigo_institucional"
          header="Código"
          sortable={!skeleton}
          headerClassName={HEADER}
          bodyClassName="font-mono text-xs tabular-nums whitespace-nowrap"
          body={(r: ActivoResumenDTO) => (skeleton ? sk('7rem') : r.codigo_institucional)}
        />
        <Column
          field="codigo_patrimonial_sbn"
          header="Código SBN"
          headerClassName={`${HEADER} ${ACCESSORY}`}
          bodyClassName={`font-mono text-xs tabular-nums whitespace-nowrap ${ACCESSORY}`}
          body={(r: ActivoResumenDTO) =>
            skeleton ? sk('6rem') : r.codigo_patrimonial_sbn ?? <span className="text-muted-foreground">—</span>
          }
        />
        <Column
          field="categoria_nombre"
          header="Categoría"
          headerClassName={HEADER}
          bodyClassName="whitespace-nowrap"
          body={(r: ActivoResumenDTO) => (skeleton ? sk('6rem') : r.categoria_nombre)}
        />
        <Column
          field="marca"
          header="Marca"
          sortable={!skeleton}
          headerClassName={HEADER}
          bodyClassName="whitespace-nowrap"
          body={(r: ActivoResumenDTO) => (skeleton ? sk('5rem') : r.marca)}
        />
        <Column
          field="modelo"
          header="Modelo"
          headerClassName={HEADER}
          style={{ maxWidth: '12rem' }}
          body={(r: ActivoResumenDTO) => (skeleton ? sk('8rem') : <Truncated text={r.modelo} />)}
        />
        <Column
          field="numero_serie"
          header="N.º de serie"
          headerClassName={`${HEADER} ${ACCESSORY}`}
          bodyClassName={`font-mono text-xs tabular-nums whitespace-nowrap ${ACCESSORY}`}
          body={(r: ActivoResumenDTO) =>
            skeleton ? sk('6rem') : r.numero_serie ?? <span className="text-muted-foreground">S/N</span>
          }
        />
        <Column
          field="nombre_lab"
          header="Laboratorio"
          headerClassName={HEADER}
          style={{ maxWidth: '14rem' }}
          body={(r: ActivoResumenDTO) =>
            skeleton ? sk('9rem') : <Truncated text={`${r.codigo_sala} · ${r.nombre_lab}`} />
          }
        />
        <Column
          field="codigo_puesto"
          header="Puesto"
          headerClassName={`${HEADER} ${ACCESSORY}`}
          bodyClassName={`font-mono text-xs tabular-nums whitespace-nowrap ${ACCESSORY}`}
          body={(r: ActivoResumenDTO) =>
            skeleton ? sk('3rem') : r.codigo_puesto ?? <span className="text-muted-foreground">—</span>
          }
        />
        <Column header="Condición técnica" headerClassName={HEADER} body={tagBody('condicion_tecnica')} />
        <Column header="Disponibilidad" headerClassName={HEADER} body={tagBody('disponibilidad')} />
        <Column header="Situación patrimonial" headerClassName={HEADER} body={tagBody('situacion_patrimonial')} />
        <Column
          field="actualizado_en"
          header="Actualizado"
          sortable={!skeleton}
          align="right"
          headerClassName={`${HEADER} ${ACCESSORY}`}
          bodyClassName={`tabular-nums whitespace-nowrap text-xs ${ACCESSORY}`}
          body={(r: ActivoResumenDTO) => (skeleton ? sk('7rem') : formatDateTime(r.actualizado_en))}
        />
        <Column
          header={<span className="sr-only">Acciones</span>}
          frozen
          alignFrozen="right"
          align="right"
          headerClassName="w-40"
          body={actionsBody}
        />
      </DataTable>
    </div>
  );
}
