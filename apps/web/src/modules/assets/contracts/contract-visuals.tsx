'use client';

/**
 * Visuales de vigencia y tipo (SCR-014 · RF-066, RF-067).
 * Cada Tag combina icono + texto + color: el estado nunca depende solo del color.
 */
import React from 'react';
import { Tag } from 'primereact/tag';
import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, KeyRound, ShieldCheck, Wrench, XCircle } from 'lucide-react';
import type {
  ContratoLicenciaDTO,
  RangoVigencia,
  TipoContratoLicencia
} from '../adapters/contracts-licenses.types';

type Severity = 'success' | 'info' | 'warning' | 'danger' | 'secondary';

export const RANGO_LABEL: Record<RangoVigencia, string> = {
  VENCIDO: 'Vencido',
  D30: 'Vence en ≤ 30 días',
  D60: 'Vence en 31–60 días',
  D90: 'Vence en 61–90 días',
  VIGENTE: 'Vigente (> 90 días)'
};

export const RANGO_OPTIONS: Array<{ label: string; value: RangoVigencia }> = (
  ['VENCIDO', 'D30', 'D60', 'D90', 'VIGENTE'] as const
).map((value) => ({ value, label: RANGO_LABEL[value] }));

export const TIPO_LABEL: Record<TipoContratoLicencia, string> = {
  GARANTIA: 'Garantía',
  CONTRATO_SOPORTE: 'Contrato de soporte',
  LICENCIA_SOFTWARE: 'Licencia de software'
};

const ICON_CLASS = 'mr-1 h-3.5 w-3.5';

function plural(n: number, one: string, many: string): string {
  return `${n} ${Math.abs(n) === 1 ? one : many}`;
}

export function vigenciaVisual(vigencia: RangoVigencia, dias: number): { severity: Severity; icon: React.ReactNode; text: string } {
  switch (vigencia) {
    case 'VENCIDO':
      return { severity: 'danger', icon: <XCircle aria-hidden="true" className={ICON_CLASS} />, text: `Vencido hace ${plural(Math.abs(dias), 'día', 'días')}` };
    case 'D30':
      return {
        severity: 'danger',
        icon: <AlertOctagon aria-hidden="true" className={ICON_CLASS} />,
        text: dias === 0 ? 'Vence hoy' : `Vence en ${plural(dias, 'día', 'días')}`
      };
    case 'D60':
      return { severity: 'warning', icon: <AlertTriangle aria-hidden="true" className={ICON_CLASS} />, text: `Vence en ${plural(dias, 'día', 'días')}` };
    case 'D90':
      return { severity: 'info', icon: <Clock aria-hidden="true" className={ICON_CLASS} />, text: `Vence en ${plural(dias, 'día', 'días')}` };
    default:
      return { severity: 'success', icon: <CheckCircle2 aria-hidden="true" className={ICON_CLASS} />, text: `Vigente · ${plural(dias, 'día', 'días')}` };
  }
}

export function VigenciaTag({ row }: { row: Pick<ContratoLicenciaDTO, 'vigencia' | 'dias_restantes'> }) {
  const v = vigenciaVisual(row.vigencia, row.dias_restantes);
  return (
    <Tag
      severity={v.severity}
      icon={v.icon}
      value={v.text}
      className="whitespace-nowrap text-xs font-semibold tabular-nums"
    />
  );
}

export function TipoTag({ tipo }: { tipo: TipoContratoLicencia }) {
  const icon =
    tipo === 'GARANTIA' ? (
      <ShieldCheck aria-hidden="true" className={ICON_CLASS} />
    ) : tipo === 'CONTRATO_SOPORTE' ? (
      <Wrench aria-hidden="true" className={ICON_CLASS} />
    ) : (
      <KeyRound aria-hidden="true" className={ICON_CLASS} />
    );
  return <Tag severity="secondary" icon={icon} value={TIPO_LABEL[tipo]} className="whitespace-nowrap text-xs font-medium" />;
}

/** Fecha ISO `YYYY-MM-DD` ↔ Date local (sin desfase de zona horaria). */
export function isoToDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function dateToIso(date: Date | null | undefined): string | null {
  if (!date) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const shortDate = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function formatIsoDate(value: string): string {
  const d = isoToDate(value);
  return d ? shortDate.format(d) : '—';
}
