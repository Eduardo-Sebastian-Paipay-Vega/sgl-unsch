'use client';

/**
 * Tags de estado de SCR-015 (icono + texto; nunca solo color — WCAG 1.4.1).
 */
import React from 'react';
import { Tag } from 'primereact/tag';
import {
  AlertOctagon,
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  Infinity as InfinityIcon,
  PackageMinus,
  Scale,
  Undo2,
  HelpCircle
} from 'lucide-react';
import type { TipoMovimientoKardex } from '../adapters/supplies-kardex.types';
import { diasParaVencer, type EstadoVencimiento } from './supplies-logic';

const ICON = 'mr-1 h-3.5 w-3.5 shrink-0';

export function BajoStockTag() {
  return <Tag severity="danger" icon={<PackageMinus className={ICON} aria-hidden="true" />} value="BAJO_STOCK" className="whitespace-nowrap" />;
}

export function StockOkTag() {
  return <Tag severity="success" icon={<CheckCircle2 className={ICON} aria-hidden="true" />} value="Stock suficiente" className="whitespace-nowrap" />;
}

export function VencimientoTag({ estado, fecha }: { estado: EstadoVencimiento; fecha?: string | null }) {
  const dias = fecha !== undefined ? diasParaVencer(fecha ?? null) : null;
  switch (estado) {
    case 'VENCIDO':
      return (
        <Tag
          severity="danger"
          icon={<CalendarX className={ICON} aria-hidden="true" />}
          value={dias !== null ? `VENCIDO (hace ${Math.abs(dias)} d)` : 'VENCIDO'}
          className="whitespace-nowrap"
        />
      );
    case 'POR_VENCER':
      return (
        <Tag
          severity="warning"
          icon={<CalendarClock className={ICON} aria-hidden="true" />}
          value={dias !== null ? `POR_VENCER (${dias === 0 ? 'hoy' : `${dias} d`})` : 'POR_VENCER'}
          className="whitespace-nowrap"
        />
      );
    case 'SIN_VENCIMIENTO':
      return <Tag severity="secondary" icon={<InfinityIcon className={ICON} aria-hidden="true" />} value="Sin vencimiento" className="whitespace-nowrap" />;
    default:
      return <Tag severity="success" icon={<CheckCircle2 className={ICON} aria-hidden="true" />} value="Vigente" className="whitespace-nowrap" />;
  }
}

const TIPO_META: Record<TipoMovimientoKardex, { label: string; severity: 'success' | 'info' | 'warning' | 'danger' | 'secondary'; Icon: typeof Scale }> = {
  INGRESO: { label: 'INGRESO', severity: 'success', Icon: ArrowDownToLine },
  SALIDA: { label: 'SALIDA', severity: 'info', Icon: ArrowUpFromLine },
  DEVOLUCION: { label: 'DEVOLUCIÓN', severity: 'secondary', Icon: Undo2 },
  AJUSTE: { label: 'AJUSTE', severity: 'warning', Icon: Scale },
  MERMA: { label: 'MERMA', severity: 'danger', Icon: AlertOctagon }
};

export function TipoMovimientoTag({ tipo }: { tipo: TipoMovimientoKardex }) {
  // Respaldo: un tipo que no esté en el mapa se muestra tal cual en lugar de romper la tabla.
  const m = TIPO_META[tipo] ?? { label: tipo ? String(tipo) : 'Sin dato', severity: 'secondary' as const, Icon: HelpCircle };
  return <Tag severity={m.severity} icon={<m.Icon className={ICON} aria-hidden="true" />} value={m.label} className="whitespace-nowrap" />;
}

export const TIPO_MOVIMIENTO_LABEL: Record<TipoMovimientoKardex, string> = {
  INGRESO: 'INGRESO — entrada de un lote',
  SALIDA: 'SALIDA — consumo en práctica (PEPS)',
  DEVOLUCION: 'DEVOLUCIÓN — retorno de material no usado',
  AJUSTE: 'AJUSTE — corrección de inventario (requiere motivo)',
  MERMA: 'MERMA — pérdida, derrame o vencimiento (requiere motivo)'
};
