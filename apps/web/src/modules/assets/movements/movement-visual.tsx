'use client';

/**
 * Presentación de estados de SCR-013 (modelos-estado.md §1 y §3).
 * Cada Tag combina icono + texto: el estado nunca depende solo del color.
 */
import React from 'react';
import { Tag } from 'primereact/tag';
import { ArrowRightLeft, Ban, Check, HelpCircle, Hourglass, ShieldCheck, Truck, Undo2, Wrench, X } from 'lucide-react';
import type { EstadoTraslado, EtapaBaja, ExpedienteBajaDTO, PrestamoDTO, SituacionPatrimonialOps } from '../adapters/assets-ops.types';

type Severity = 'success' | 'info' | 'warning' | 'danger' | 'secondary';
interface Visual {
  label: string;
  severity: Severity;
  icon: React.ReactNode;
}

const ICON = 'mr-1 h-3.5 w-3.5';

export const TRASLADO_VISUAL: Record<EstadoTraslado, Visual> = {
  PENDIENTE_APROBACION: { label: 'Pendiente de aprobación', severity: 'warning', icon: <Hourglass aria-hidden="true" className={ICON} /> },
  PENDIENTE_RECEPCION: { label: 'Pendiente de recepción', severity: 'info', icon: <Truck aria-hidden="true" className={ICON} /> },
  APLICADO: { label: 'Aplicado', severity: 'success', icon: <Check aria-hidden="true" className={ICON} /> },
  RECHAZADO: { label: 'Rechazado', severity: 'danger', icon: <X aria-hidden="true" className={ICON} /> },
  CANCELADO: { label: 'Cancelado', severity: 'secondary', icon: <Ban aria-hidden="true" className={ICON} /> }
};

export const SITUACION_VISUAL: Record<SituacionPatrimonialOps, Visual> = {
  ACTIVO: { label: 'Activo', severity: 'success', icon: <ShieldCheck aria-hidden="true" className={ICON} /> },
  BAJA_EN_TRAMITE: { label: 'Baja en trámite', severity: 'warning', icon: <Hourglass aria-hidden="true" className={ICON} /> },
  DE_BAJA: { label: 'De baja', severity: 'danger', icon: <Ban aria-hidden="true" className={ICON} /> }
};

/** Respaldo para un estado que no esté en el mapa: se muestra tal cual en lugar de romper la tabla. */
function unknownVisual(code: unknown): Visual {
  const text = code === null || code === undefined || String(code).trim() === '' ? 'Sin dato' : String(code);
  return { label: text, severity: 'secondary', icon: <HelpCircle aria-hidden="true" className={ICON} /> };
}

function StatusTag({ v, prefix }: { v: Visual; prefix: string }) {
  return (
    <Tag
      severity={v.severity}
      icon={v.icon}
      value={v.label}
      aria-label={`${prefix}: ${v.label}`}
      className="whitespace-nowrap text-xs font-semibold"
    />
  );
}

export function TrasladoTag({ estado }: { estado: EstadoTraslado }) {
  return <StatusTag v={TRASLADO_VISUAL[estado] ?? unknownVisual(estado)} prefix="Estado del traslado" />;
}

export function SituacionTag({ situacion }: { situacion: SituacionPatrimonialOps }) {
  return <StatusTag v={SITUACION_VISUAL[situacion] ?? unknownVisual(situacion)} prefix="Situación patrimonial" />;
}

export function PrestamoTag({ prestamo }: { prestamo: PrestamoDTO }) {
  if (!prestamo.devuelto_en) {
    return (
      <StatusTag
        v={{ label: 'Prestado', severity: 'info', icon: <ArrowRightLeft aria-hidden="true" className={ICON} /> }}
        prefix="Disponibilidad"
      />
    );
  }
  return prestamo.devuelto_con_danos ? (
    <StatusTag v={{ label: 'Devuelto con daños', severity: 'danger', icon: <Wrench aria-hidden="true" className={ICON} /> }} prefix="Préstamo" />
  ) : (
    <StatusTag v={{ label: 'Devuelto', severity: 'success', icon: <Undo2 aria-hidden="true" className={ICON} /> }} prefix="Préstamo" />
  );
}

/** Etapa derivada del expediente de baja (no es un estado nuevo). */
export function etapaBaja(b: ExpedienteBajaDTO): EtapaBaja {
  if (b.situacion_patrimonial === 'BAJA_EN_TRAMITE') return b.dictamen ? 'DICTAMEN' : 'SOLICITUD';
  return 'AUTORIZACION';
}

const ETAPAS: Array<{ key: EtapaBaja; label: string }> = [
  { key: 'SOLICITUD', label: 'Solicitud' },
  { key: 'DICTAMEN', label: 'Dictamen técnico' },
  { key: 'AUTORIZACION', label: 'Autorización' }
];

/** Indicador de las 3 etapas (solicitud → dictamen TECNICO → autorización ADMIN). */
export function EtapasBaja({ baja }: { baja: ExpedienteBajaDTO }) {
  const etapa = etapaBaja(baja);
  const completadas = baja.situacion_patrimonial === 'DE_BAJA' ? 3 : etapa === 'DICTAMEN' ? 2 : 1;
  const actual = ETAPAS[Math.min(completadas, 3) - 1];
  return (
    <div className="flex flex-col gap-1">
      <ol className="flex items-center gap-1" aria-label={`Etapa ${completadas} de 3: ${actual.label}`}>
        {ETAPAS.map((e, i) => (
          <li
            key={e.key}
            aria-hidden="true"
            className={`h-1.5 w-8 rounded-full ${i < completadas ? 'bg-brand-primary' : 'bg-gray-200'}`}
          />
        ))}
      </ol>
      <span className="whitespace-nowrap text-xs tabular-nums text-gray-700">
        Etapa {completadas}/3 · {actual.label}
      </span>
    </div>
  );
}
