'use client';

/**
 * Presentación de los estados de SCR-012: tipo de discrepancia y estado del acta.
 * Siempre icono + texto (WCAG 1.4.1: nunca solo color).
 */
import React from 'react';
import { Tag } from 'primereact/tag';
import { CircleCheck, CircleMinus, CirclePlus, Lock, MapPinOff, PencilLine } from 'lucide-react';
import type { EstadoActa, FiltroDiscrepancia, TipoDiscrepancia } from '../adapters/assets-ops.types';

type Severity = 'success' | 'info' | 'warning' | 'danger' | 'secondary';

const ICON = 'mr-1 h-3.5 w-3.5';

export const DISCREPANCIA_VISUAL: Record<TipoDiscrepancia, { label: string; severity: Severity; icon: React.ReactNode }> = {
  CONCILIADO: { label: 'Conciliado', severity: 'success', icon: <CircleCheck aria-hidden="true" className={ICON} /> },
  FALTANTE: { label: 'Faltante', severity: 'danger', icon: <CircleMinus aria-hidden="true" className={ICON} /> },
  SOBRANTE: { label: 'Sobrante', severity: 'warning', icon: <CirclePlus aria-hidden="true" className={ICON} /> },
  DESUBICADO: { label: 'Desubicado', severity: 'info', icon: <MapPinOff aria-hidden="true" className={ICON} /> }
};

export const FILTRO_OPCIONES: Array<{ label: string; value: FiltroDiscrepancia }> = [
  { label: 'Todos', value: 'TODOS' },
  { label: 'Conciliado', value: 'CONCILIADO' },
  { label: 'Faltante', value: 'FALTANTE' },
  { label: 'Sobrante', value: 'SOBRANTE' },
  { label: 'Desubicado', value: 'DESUBICADO' }
];

export function DiscrepanciaTag({ tipo }: { tipo: TipoDiscrepancia }) {
  const v = DISCREPANCIA_VISUAL[tipo];
  return (
    <Tag
      severity={v.severity}
      icon={v.icon}
      value={v.label}
      aria-label={`Resultado del cruce: ${v.label}`}
      className="whitespace-nowrap text-xs font-semibold"
    />
  );
}

export function ActaEstadoTag({ estado }: { estado: EstadoActa }) {
  const suscrita = estado === 'SUSCRITA';
  return (
    <Tag
      severity={suscrita ? 'success' : 'warning'}
      icon={suscrita ? <Lock aria-hidden="true" className={ICON} /> : <PencilLine aria-hidden="true" className={ICON} />}
      value={suscrita ? 'SUSCRITA' : 'BORRADOR'}
      aria-label={`Estado del acta: ${suscrita ? 'suscrita (inmutable)' : 'borrador'}`}
      className="whitespace-nowrap text-xs font-semibold tracking-wide"
    />
  );
}

/** Descarga un Blob generado por el adaptador (exportaciones y papeletas). */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
