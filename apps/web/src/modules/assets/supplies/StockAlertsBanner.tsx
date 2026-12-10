'use client';

/**
 * CMP-002 — StockAndExpiryAlertsBanner (RF-078).
 * Alerta saldo total < stock_minimo y lotes vencidos / por vencer (≤ 30 días).
 * Cada contador es un botón que filtra la pestaña Catálogo/Stock. Colapsable;
 * icono + texto con cantidad faltante (nunca solo color).
 */
import React, { useId, useState } from 'react';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { CalendarClock, CheckCircle2, ChevronDown, ChevronUp, PackageMinus, TriangleAlert } from 'lucide-react';
import type { InsumoConLotesDTO } from '../adapters/supplies-kardex.types';
import { formatQty } from '../ops-shared/components';
import { DIAS_POR_VENCER, faltanteStock, saldoTotal, type ResumenAlertas } from './supplies-logic';

export type StockFilter = 'TODOS' | 'BAJO_STOCK' | 'POR_VENCER';

export function StockAlertsBanner({
  resumen,
  loading,
  activeFilter,
  onFilter
}: {
  resumen: ResumenAlertas | null;
  loading: boolean;
  activeFilter: StockFilter;
  onFilter: (f: StockFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const detailId = useId();

  if (loading) {
    return (
      <div role="status" aria-label="Cargando alertas de stock" className="rounded-brand border border-gray-200 bg-card p-4">
        <Skeleton width="60%" height="1rem" />
        <Skeleton width="35%" height="0.75rem" className="mt-2" />
      </div>
    );
  }
  if (!resumen) return null;

  const nBajo = resumen.bajoStock.length;
  const nVenc = resumen.lotesPorVencer + resumen.lotesVencidos;
  if (nBajo === 0 && nVenc === 0) {
    return (
      <Message
        severity="success"
        className="w-full justify-start"
        content={
          <p className="flex items-center gap-2 text-sm" role="status">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Sin alertas: todos los insumos superan su stock mínimo y ningún lote vence en los próximos {DIAS_POR_VENCER} días.
          </p>
        }
      />
    );
  }

  const chipCls = (active: boolean) =>
    `inline-flex min-h-[44px] items-center gap-2 rounded-brand border px-3 py-2 text-left text-sm font-medium transition-colors duration-fast ease-standard focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
      active ? 'border-brand-primary bg-card' : 'border-transparent bg-card/70 hover:border-gray-300'
    }`;

  return (
    <Message
      severity="warn"
      className="w-full justify-start"
      content={
        <div className="flex w-full flex-col gap-3" aria-live="polite">
          <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
              Alertas de reposición y vencimiento
            </span>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap md:ml-auto">
              {nBajo > 0 ? (
                <button
                  type="button"
                  className={chipCls(activeFilter === 'BAJO_STOCK')}
                  aria-pressed={activeFilter === 'BAJO_STOCK'}
                  onClick={() => onFilter(activeFilter === 'BAJO_STOCK' ? 'TODOS' : 'BAJO_STOCK')}
                >
                  <Tag severity="danger" icon={<PackageMinus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />} value={<span className="tabular-nums">{nBajo}</span>} />
                  <span>{nBajo === 1 ? 'insumo bajo stock mínimo' : 'insumos bajo stock mínimo'}</span>
                </button>
              ) : null}
              {nVenc > 0 ? (
                <button
                  type="button"
                  className={chipCls(activeFilter === 'POR_VENCER')}
                  aria-pressed={activeFilter === 'POR_VENCER'}
                  onClick={() => onFilter(activeFilter === 'POR_VENCER' ? 'TODOS' : 'POR_VENCER')}
                >
                  <Tag severity="warning" icon={<CalendarClock className="mr-1 h-3.5 w-3.5" aria-hidden="true" />} value={<span className="tabular-nums">{nVenc}</span>} />
                  <span>
                    {resumen.lotesPorVencer > 0 ? `${resumen.lotesPorVencer} por vencer (≤ ${DIAS_POR_VENCER} d)` : ''}
                    {resumen.lotesPorVencer > 0 && resumen.lotesVencidos > 0 ? ' · ' : ''}
                    {resumen.lotesVencidos > 0 ? `${resumen.lotesVencidos} vencido${resumen.lotesVencidos === 1 ? '' : 's'}` : ''}
                  </span>
                </button>
              ) : null}
              {nBajo > 0 ? (
                <Button
                  type="button"
                  text
                  size="small"
                  label={open ? 'Ocultar detalle' : 'Ver faltantes'}
                  icon={open ? <ChevronUp className="mr-1 h-4 w-4" aria-hidden="true" /> : <ChevronDown className="mr-1 h-4 w-4" aria-hidden="true" />}
                  aria-expanded={open}
                  aria-controls={detailId}
                  onClick={() => setOpen((v) => !v)}
                  className="min-h-[44px]"
                />
              ) : null}
            </div>
          </div>
          {open && nBajo > 0 ? (
            <ul id={detailId} className="grid grid-cols-1 gap-1 text-sm md:grid-cols-2">
              {resumen.bajoStock.map((i: InsumoConLotesDTO) => (
                <li key={i.id} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-brand bg-card/70 px-3 py-2">
                  <span className="min-w-0">
                    <span className="font-medium">{i.codigo}</span> · {i.nombre}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {formatQty(saldoTotal(i))} / {formatQty(i.stock_minimo)} {i.unidad_medida} · faltan{' '}
                    <strong>
                      {formatQty(faltanteStock(i))} {i.unidad_medida}
                    </strong>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      }
    />
  );
}
