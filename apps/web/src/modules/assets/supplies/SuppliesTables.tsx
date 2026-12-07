'use client';

/**
 * CMP-004 — KardexAndWasteDataTable (RF-078, RF-081, RF-086).
 * Vista Fija: cabecera sticky (scrollable + scrollHeight), scroll confinado al cuerpo
 * y paginador siempre visible. Cantidades NUMERIC(12,3) y fechas alineadas a la derecha
 * con tabular-nums; unidad_medida nunca se trunca (whitespace-nowrap + scroll horizontal).
 * kardex_movimientos es append-only: SIN acciones de edición/eliminación ni edición en fila.
 */
import React, { useState } from 'react';
import { DataTable, type DataTableExpandedRows, type DataTableValueArray } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Badge } from 'primereact/badge';
import { Button } from 'primereact/button';
import { ArrowUpFromLine, Lock, PackageCheck, Recycle, Send, Skull, Sparkles } from 'lucide-react';
import type {
  CustodiaEventoDTO,
  InsumoConLotesDTO,
  KardexMovimientoDTO,
  ResiduoRegistroDTO
} from '../adapters/supplies-kardex.types';
import { formatDate, formatDateTime, formatQty } from '../ops-shared/components';
import { clasificarVencimiento, esBajoStock, estadoVencimientoInsumo, ordenarPeps, restaSaldo, saldoTotal, sugerirLotePeps } from './supplies-logic';
import { BajoStockTag, StockOkTag, TipoMovimientoTag, VencimientoTag } from './SuppliesTags';

const SCROLL_HEIGHT = 'min(60vh, 560px)';
const PAGINATOR_TEMPLATE = 'FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink RowsPerPageDropdown';
const NUM = 'text-right tabular-nums whitespace-nowrap';
const TABLE_CLS = '[&_.p-datatable-tbody>tr>td]:py-2.5 [&_.p-datatable-tbody>tr]:h-12 text-sm';

function Qty({ value, unidad, strong }: { value: number; unidad: string; strong?: boolean }) {
  return (
    <span className={`${NUM} ${strong ? 'font-semibold' : ''}`}>
      {formatQty(value)} <span className="text-gray-600">{unidad}</span>
    </span>
  );
}

/* ------------------------------ Catálogo / Stock ------------------------------ */

export function StockTable({
  insumos,
  canMove,
  onRegisterSalida
}: {
  insumos: InsumoConLotesDTO[];
  canMove: boolean;
  onRegisterSalida: (insumo: InsumoConLotesDTO) => void;
}) {
  const [expanded, setExpanded] = useState<DataTableExpandedRows | DataTableValueArray | undefined>(undefined);

  const lotesTemplate = (insumo: InsumoConLotesDTO) => {
    const peps = sugerirLotePeps(insumo.lotes);
    const lotes = ordenarPeps(insumo.lotes);
    return (
      <div className="px-2 py-1 md:px-6">
        <h3 className="mb-2 text-sm font-semibold text-gray-800">
          Lotes de {insumo.codigo} en orden PEPS (vencimiento más próximo primero)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <caption className="sr-only">Lotes de {insumo.nombre}</caption>
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-600">
                <th scope="col" className="py-2 pr-3 font-semibold">Orden</th>
                <th scope="col" className="py-2 pr-3 font-semibold">Lote</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">Vencimiento</th>
                <th scope="col" className="py-2 pr-3 font-semibold">Estado</th>
                <th scope="col" className="py-2 text-right font-semibold">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {lotes.map((l, idx) => (
                <tr key={l.id} className={`h-11 border-b border-gray-100 last:border-b-0 ${peps?.id === l.id ? 'bg-accent-ivory' : ''}`}>
                  <td className="py-1.5 pr-3 tabular-nums">{idx + 1}</td>
                  <td className="py-1.5 pr-3">
                    <span className="flex items-center gap-2">
                      <span className="font-medium tabular-nums">{l.lote_codigo}</span>
                      {peps?.id === l.id ? (
                        <Tag severity="info" value="Lote PEPS sugerido" icon={<Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />} className="whitespace-nowrap" />
                      ) : null}
                    </span>
                  </td>
                  <td className={`py-1.5 pr-3 ${NUM}`}>{formatDate(l.fecha_vencimiento)}</td>
                  <td className="py-1.5 pr-3">
                    {l.saldo > 0 ? <VencimientoTag estado={clasificarVencimiento(l.fecha_vencimiento)} fecha={l.fecha_vencimiento} /> : <Tag severity="secondary" value="Agotado (saldo 0)" />}
                  </td>
                  <td className="py-1.5">
                    <div className="flex justify-end">
                      <Qty value={l.saldo} unidad={insumo.unidad_medida} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <DataTable
      value={insumos}
      dataKey="id"
      scrollable
      scrollHeight={SCROLL_HEIGHT}
      paginator
      rows={10}
      rowsPerPageOptions={[10, 25, 50]}
      paginatorTemplate={PAGINATOR_TEMPLATE}
      currentPageReportTemplate="{first}–{last} de {totalRecords}"
      expandedRows={expanded}
      onRowToggle={(e) => setExpanded(e.data)}
      rowExpansionTemplate={lotesTemplate}
      sortField="codigo"
      sortOrder={1}
      removableSort
      tableStyle={{ minWidth: '980px' }}
      className={TABLE_CLS}
      aria-label="Insumos con saldo por lote"
    >
      <Column expander style={{ width: '3.5rem' }} header={<span className="sr-only">Ver lotes</span>} />
      <Column field="codigo" header="Código" sortable bodyClassName="font-medium tabular-nums whitespace-nowrap" />
      <Column
        field="nombre"
        header="Insumo"
        sortable
        body={(r: InsumoConLotesDTO) => (
          <span className="line-clamp-2 min-w-[14rem]" title={r.nombre}>
            {r.nombre}
          </span>
        )}
      />
      <Column field="unidad_medida" header="Unidad" bodyClassName="whitespace-nowrap" />
      <Column
        header="Stock mínimo"
        align="right"
        alignHeader="right"
        body={(r: InsumoConLotesDTO) => <Qty value={r.stock_minimo} unidad={r.unidad_medida} />}
      />
      <Column
        header="Saldo total"
        align="right"
        alignHeader="right"
        sortable
        sortField="saldo_total"
        sortFunction={(e) =>
          [...(e.data as InsumoConLotesDTO[])].sort((a, b) => (saldoTotal(a) - saldoTotal(b)) * (e.order ?? 1))
        }
        body={(r: InsumoConLotesDTO) => <Qty value={saldoTotal(r)} unidad={r.unidad_medida} strong />}
      />
      <Column
        header="Lote PEPS"
        body={(r: InsumoConLotesDTO) => {
          const p = sugerirLotePeps(r.lotes);
          return p ? (
            <span className="flex flex-col whitespace-nowrap">
              <span className="font-medium tabular-nums">{p.lote_codigo}</span>
              <span className="text-xs text-gray-600 tabular-nums">vence {formatDate(p.fecha_vencimiento)}</span>
            </span>
          ) : (
            <span className="text-gray-600">Sin saldo</span>
          );
        }}
      />
      <Column
        header="Lotes"
        align="right"
        alignHeader="right"
        body={(r: InsumoConLotesDTO) => <Badge value={r.lotes.length} severity="secondary" aria-label={`${r.lotes.length} lotes`} />}
      />
      <Column
        header="Estado"
        body={(r: InsumoConLotesDTO) => {
          const venc = estadoVencimientoInsumo(r);
          return (
            <span className="flex flex-wrap gap-1">
              {esBajoStock(r) ? <BajoStockTag /> : <StockOkTag />}
              {venc === 'VENCIDO' || venc === 'POR_VENCER' ? <VencimientoTag estado={venc} /> : null}
            </span>
          );
        }}
      />
      {canMove ? (
        <Column
          header={<span className="sr-only">Acciones</span>}
          frozen
          alignFrozen="right"
          body={(r: InsumoConLotesDTO) => (
            <Button
              type="button"
              text
              size="small"
              label="Registrar salida"
              icon={<ArrowUpFromLine className="mr-1 h-4 w-4" aria-hidden="true" />}
              onClick={() => onRegisterSalida(r)}
              disabled={saldoTotal(r) <= 0}
              aria-label={`Registrar salida PEPS de ${r.codigo}`}
              className="min-h-[44px] whitespace-nowrap"
            />
          )}
        />
      ) : null}
    </DataTable>
  );
}

/* ------------------------------ Kardex (append-only) ------------------------------ */

export function KardexTable({ movimientos }: { movimientos: KardexMovimientoDTO[] }) {
  return (
    <DataTable
      value={movimientos}
      dataKey="id"
      scrollable
      scrollHeight={SCROLL_HEIGHT}
      paginator
      rows={25}
      rowsPerPageOptions={[25, 50, 100]}
      paginatorTemplate={PAGINATOR_TEMPLATE}
      currentPageReportTemplate="{first}–{last} de {totalRecords}"
      tableStyle={{ minWidth: '1100px' }}
      className={TABLE_CLS}
      aria-label="Movimientos del Kardex (registro inmutable)"
    >
      <Column
        field="registrado_en"
        header="Registrado"
        align="right"
        alignHeader="right"
        body={(m: KardexMovimientoDTO) => <span className={NUM}>{formatDateTime(m.registrado_en)}</span>}
      />
      <Column header="Tipo" body={(m: KardexMovimientoDTO) => <TipoMovimientoTag tipo={m.tipo_movimiento} />} />
      <Column
        header="Insumo"
        body={(m: KardexMovimientoDTO) => (
          <span className="flex min-w-[14rem] flex-col">
            <span className="font-medium tabular-nums">{m.insumo_codigo}</span>
            <span className="line-clamp-1 text-xs text-gray-600" title={m.insumo_nombre}>
              {m.insumo_nombre}
            </span>
          </span>
        )}
      />
      <Column field="lote_codigo" header="Lote" bodyClassName="tabular-nums whitespace-nowrap" />
      <Column
        header="Cantidad"
        align="right"
        alignHeader="right"
        body={(m: KardexMovimientoDTO) => {
          const resta = restaSaldo(m.tipo_movimiento, m.sentido_ajuste);
          return (
            <span className={NUM}>
              <span aria-hidden="true">{resta ? '−' : '+'}</span>
              <span className="sr-only">{resta ? 'menos ' : 'más '}</span>
              {formatQty(m.cantidad)} <span className="text-gray-600">{m.unidad_medida}</span>
            </span>
          );
        }}
      />
      <Column
        header="Saldo resultante"
        align="right"
        alignHeader="right"
        body={(m: KardexMovimientoDTO) => <Qty value={m.saldo_resultante} unidad={m.unidad_medida} strong />}
      />
      <Column
        header="Motivo"
        body={(m: KardexMovimientoDTO) =>
          m.motivo ? (
            <span className="line-clamp-2 min-w-[12rem]" title={m.motivo}>
              {m.motivo}
            </span>
          ) : (
            <span className="text-gray-500">—</span>
          )
        }
      />
      <Column field="usuario_nombre" header="Usuario" bodyClassName="whitespace-nowrap" />
      <Column
        header={<span className="sr-only">Inmutable</span>}
        style={{ width: '3rem' }}
        body={() => (
          <span title="Registro inmutable (append-only)" className="inline-flex text-gray-500">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Registro inmutable</span>
          </span>
        )}
      />
    </DataTable>
  );
}

/* ------------------------------ RESPEL / RAEE (R2) ------------------------------ */

export function ResiduosTable({ residuos }: { residuos: ResiduoRegistroDTO[] }) {
  return (
    <DataTable
      value={residuos}
      dataKey="id"
      scrollable
      scrollHeight={SCROLL_HEIGHT}
      paginator
      rows={10}
      rowsPerPageOptions={[10, 25, 50]}
      paginatorTemplate={PAGINATOR_TEMPLATE}
      currentPageReportTemplate="{first}–{last} de {totalRecords}"
      tableStyle={{ minWidth: '960px' }}
      className={TABLE_CLS}
      aria-label="Registros de residuos RESPEL y RAEE"
    >
      <Column
        header="Generado"
        align="right"
        alignHeader="right"
        body={(r: ResiduoRegistroDTO) => <span className={NUM}>{formatDate(r.fecha_generacion)}</span>}
      />
      <Column
        header="Tipo"
        body={(r: ResiduoRegistroDTO) =>
          r.tipo_residuo === 'RESPEL' ? (
            <Tag severity="danger" value="RESPEL" icon={<Skull className="mr-1 h-3.5 w-3.5" aria-hidden="true" />} />
          ) : (
            <Tag severity="info" value="RAEE" icon={<Recycle className="mr-1 h-3.5 w-3.5" aria-hidden="true" />} />
          )
        }
      />
      <Column
        header="Descripción"
        body={(r: ResiduoRegistroDTO) => (
          <span className="line-clamp-2 min-w-[14rem]" title={r.descripcion}>
            {r.descripcion}
          </span>
        )}
      />
      <Column
        header="MSDS / Activo"
        body={(r: ResiduoRegistroDTO) => (
          <span className="whitespace-nowrap tabular-nums">{r.tipo_residuo === 'RESPEL' ? `MSDS ${r.hoja_msds_codigo ?? '—'}` : r.codigo_activo ?? '—'}</span>
        )}
      />
      <Column header="Cantidad" align="right" alignHeader="right" body={(r: ResiduoRegistroDTO) => <Qty value={r.cantidad} unidad={r.unidad_medida} />} />
      <Column field="registrado_por" header="Registrado por" bodyClassName="whitespace-nowrap" />
      <Column
        header="Observaciones"
        body={(r: ResiduoRegistroDTO) => (
          <span className="line-clamp-2 min-w-[10rem]" title={r.observaciones ?? undefined}>
            {r.observaciones ?? '—'}
          </span>
        )}
      />
    </DataTable>
  );
}

/* ------------------------------ Cadena de custodia (R2) ------------------------------ */

export function CustodiaTable({ eventos }: { eventos: CustodiaEventoDTO[] }) {
  return (
    <DataTable
      value={eventos}
      dataKey="id"
      scrollable
      scrollHeight={SCROLL_HEIGHT}
      paginator
      rows={10}
      rowsPerPageOptions={[10, 25, 50]}
      paginatorTemplate={PAGINATOR_TEMPLATE}
      currentPageReportTemplate="{first}–{last} de {totalRecords}"
      tableStyle={{ minWidth: '980px' }}
      className={TABLE_CLS}
      aria-label="Eventos de cadena de custodia de muestras"
    >
      <Column header="Fecha y hora" align="right" alignHeader="right" body={(c: CustodiaEventoDTO) => <span className={NUM}>{formatDateTime(c.fecha_evento)}</span>} />
      <Column field="codigo_muestra" header="Muestra" bodyClassName="font-medium tabular-nums whitespace-nowrap" />
      <Column
        header="Evento"
        body={(c: CustodiaEventoDTO) =>
          c.tipo_evento === 'RECEPCION' ? (
            <Tag severity="success" value="RECEPCIÓN" icon={<PackageCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />} />
          ) : (
            <Tag severity="info" value="ENTREGA" icon={<Send className="mr-1 h-3.5 w-3.5" aria-hidden="true" />} />
          )
        }
      />
      <Column field="entregado_por" header="Entregado por" bodyClassName="min-w-[12rem]" />
      <Column field="recibido_por" header="Recibido por" bodyClassName="min-w-[12rem]" />
      <Column header="Precinto" body={(c: CustodiaEventoDTO) => <span className="tabular-nums whitespace-nowrap">{c.precinto ?? '—'}</span>} />
      <Column
        header="Observaciones"
        body={(c: CustodiaEventoDTO) => (
          <span className="line-clamp-2 min-w-[10rem]" title={c.observaciones ?? undefined}>
            {c.observaciones ?? '—'}
          </span>
        )}
      />
    </DataTable>
  );
}
