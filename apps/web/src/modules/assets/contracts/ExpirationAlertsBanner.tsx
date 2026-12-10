'use client';

/**
 * CMP-002 ExpirationAlertsBanner (SCR-014 · RF-066, RF-067).
 * 3 tarjetas clicables por umbral (≤ 30 d peligro, 31–60 d advertencia,
 * 61–90 d informativo). El clic filtra la tabla de la pestaña activa por ese rango.
 */
import React from 'react';
import { Card } from 'primereact/card';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import { AlertOctagon, AlertTriangle, Clock, XCircle } from 'lucide-react';
import type { ConteoVencimientosDTO, RangoVigencia } from '../adapters/contracts-licenses.types';

interface Umbral {
  rango: Extract<RangoVigencia, 'D30' | 'D60' | 'D90'>;
  titulo: string;
  detalle: string;
  severity: 'danger' | 'warning' | 'info';
  border: string;
  ring: string;
  icon: React.ReactNode;
}

const UMBRALES: Umbral[] = [
  {
    rango: 'D30',
    titulo: '≤ 30 días',
    detalle: 'Vencen en los próximos 30 días',
    severity: 'danger',
    border: 'border-l-utility-error',
    ring: 'ring-utility-error',
    icon: <AlertOctagon aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
  },
  {
    rango: 'D60',
    titulo: '≤ 60 días',
    detalle: 'Vencen entre 31 y 60 días',
    severity: 'warning',
    border: 'border-l-utility-warning',
    ring: 'ring-utility-warning',
    icon: <AlertTriangle aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
  },
  {
    rango: 'D90',
    titulo: '≤ 90 días',
    detalle: 'Vencen entre 61 y 90 días',
    severity: 'info',
    border: 'border-l-utility-info',
    ring: 'ring-utility-info',
    icon: <Clock aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
  }
];

const TAG_TEXT: Record<Umbral['severity'], string> = {
  danger: 'Crítico',
  warning: 'Atención',
  info: 'Preventivo'
};

export function ExpirationAlertsBannerSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-hidden="true">
      {UMBRALES.map((u) => (
        <div key={u.rango} className="rounded-brand border border-gray-200 bg-card p-4">
          <Skeleton width="40%" height="0.75rem" />
          <Skeleton width="25%" height="2rem" className="mt-3" />
          <Skeleton width="70%" height="0.75rem" className="mt-3" />
        </div>
      ))}
    </div>
  );
}

export function ExpirationAlertsBanner({
  conteo,
  ambito,
  activo,
  onSelect
}: {
  conteo: ConteoVencimientosDTO;
  /** Texto de la pestaña activa (p. ej. «garantías y contratos»). */
  ambito: string;
  /** Rango aplicado actualmente como filtro. */
  activo: RangoVigencia | null | undefined;
  onSelect: (rango: RangoVigencia | null) => void;
}) {
  const valores: Record<Umbral['rango'], number> = { D30: conteo.d30, D60: conteo.d60, D90: conteo.d90 };
  const sinAlertas = conteo.total > 0 && conteo.d30 + conteo.d60 + conteo.d90 + conteo.vencidos === 0;
  return (
    <section aria-label={`Alertas de vencimiento de ${ambito}`} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {UMBRALES.map((u) => {
          const pressed = activo === u.rango;
          const n = valores[u.rango];
          return (
            <button
              key={u.rango}
              type="button"
              onClick={() => onSelect(pressed ? null : u.rango)}
              aria-pressed={pressed}
              aria-label={`${u.detalle}: ${n} ${n === 1 ? 'registro' : 'registros'} de ${ambito}. ${pressed ? 'Filtro aplicado; pulse para quitarlo.' : 'Pulse para filtrar la tabla.'}`}
              className={`min-h-[44px] rounded-brand text-left transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 ${pressed ? `ring-2 ${u.ring}` : ''}`}
            >
              <Card
                className={`h-full border-l-4 shadow-card hover:shadow-md ${u.border}`}
                pt={{ body: { className: 'p-4' }, content: { className: 'p-0' } }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">{u.titulo}</span>
                  <Tag severity={u.severity} icon={u.icon} value={TAG_TEXT[u.severity]} className="text-xs" />
                </div>
                <div className="mt-2 font-heading text-3xl font-bold tabular-nums text-gray-900">{n}</div>
                <p className="mt-1 text-xs text-gray-600">{u.detalle}</p>
                {pressed ? <p className="mt-2 text-xs font-semibold text-brand-primary">Filtro aplicado</p> : null}
              </Card>
            </button>
          );
        })}
      </div>
      {conteo.vencidos > 0 ? (
        <Message
          severity="error"
          className="w-full justify-start"
          content={
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-sm">
                <XCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>
                  <strong className="tabular-nums">{conteo.vencidos}</strong> {conteo.vencidos === 1 ? 'registro vencido' : 'registros vencidos'} en {ambito}.
                </span>
              </p>
              <button
                type="button"
                onClick={() => onSelect(activo === 'VENCIDO' ? null : 'VENCIDO')}
                aria-pressed={activo === 'VENCIDO'}
                className="min-h-[44px] text-left text-sm font-semibold text-link underline underline-offset-4 hover:text-link-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary sm:text-right"
              >
                {activo === 'VENCIDO' ? 'Quitar filtro de vencidos' : 'Ver vencidos'}
              </button>
            </div>
          }
        />
      ) : null}
      {sinAlertas ? (
        <Message severity="success" text={`Sin vencimientos en los próximos 90 días para ${ambito}.`} className="w-full justify-start" />
      ) : null}
    </section>
  );
}
