'use client';

/**
 * Componentes compartidos del módulo M3 (`support`, SCR-017..024).
 * PrimeReact 10.9.9 (styled, tema unsch-lara.css) + tokens de globals.css / tailwind.config.ts.
 * Cero hex hardcoded: solo clases de tokens institucionales UNSCH.
 */

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import type { Toast } from 'primereact/toast';
import { PageHeader } from '@/shared/components/page-header';
import { KpiCard as SharedKpiCard, type KpiIconTone } from '@/shared/components/kpi-card';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  PlayCircle,
  RotateCcw,
  SearchX,
  ShieldAlert,
  Wrench,
  XCircle,
  HelpCircle
} from 'lucide-react';
import { describeSupportError } from '../adapters/support-core';
import type { IncidentPriority, IncidentStatus } from '../adapters/support-incidents.adapter';
import type {
  PreventiveOrderStatus,
  StockNivel,
  VigenciaMetrologica
} from '../adapters/support-maintenance.adapter';
import type { EstadoOperativoSst, PrestamoKitEstado } from '../adapters/support-sst-loans.adapter';

/* ------------------------------ Hooks utilitarios ------------------------------ */

export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * Resaltado de fila abierta (/resaltar-fila-abierta):
 * mantiene destacada la fila sobre la cual se abrió un diálogo o detalle.
 */
export function useOpenRowHighlight() {
  const [activeRowId, setActiveRowId] = useState<string | null>(null);
  const rowClassName = (row: { id: string }) =>
    row.id === activeRowId
      ? 'bg-accent-ivory ring-1 ring-inset ring-brand-accent/60 font-medium'
      : '';
  return { activeRowId, setActiveRowId, rowClassName };
}

/* ------------------------------ Formateadores ------------------------------ */

const dateFmtPE = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

const dateTimeFmtPE = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

export function formatDatePE(iso: string | null | undefined): string {
  if (!iso) return '—';
  // Evitar desfase UTC en fechas YYYY-MM-DD
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? '—' : dateFmtPE.format(d);
}

export function formatDateTimePE(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateTimeFmtPE.format(d);
}

export function formatNumPE(n: number): string {
  return n.toLocaleString('es-PE');
}

/* ------------------------------ PageHeader ------------------------------ */

export interface SupportCrumb {
  label: string;
  href?: string;
}

export function SupportPageHeader({
  crumbs,
  title,
  subtitle,
  trace,
  actions,
  badges,
  isLive,
  lastUpdatedLabel,
  onRefresh,
  isRefreshing,
  refreshDisabled,
  toolbarLeft,
  toolbarRight,
  children
}: {
  crumbs?: SupportCrumb[];
  title: string;
  subtitle?: React.ReactNode;
  trace?: string;
  actions?: React.ReactNode;
  badges?: React.ReactNode;
  isLive?: boolean;
  lastUpdatedLabel?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  refreshDisabled?: boolean;
  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <PageHeader
      testId={trace}
      crumbs={crumbs}
      title={title}
      subtitle={subtitle}
      actions={actions}
      badges={badges}
      isLive={isLive}
      lastUpdatedLabel={lastUpdatedLabel}
      onRefresh={onRefresh}
      isRefreshing={isRefreshing}
      refreshDisabled={refreshDisabled}
      toolbarLeft={toolbarLeft}
      toolbarRight={toolbarRight}
    >
      {children}
    </PageHeader>
  );
}

/* ------------------------------ KPI Cards ------------------------------ */

export type SupportKpiTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

const SUPPORT_TO_SHARED_TONE: Record<SupportKpiTone, KpiIconTone> = {
  neutral: 'zinc',
  success: 'emerald',
  warning: 'amber',
  danger: 'rose',
  info: 'sky',
  brand: 'brand'
};

export function SupportKpiCard({
  label,
  value,
  hint,
  tone = 'neutral',
  active = false,
  onClick,
  icon
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: SupportKpiTone;
  active?: boolean;
  onClick?: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <SharedKpiCard
      title={label}
      value={value}
      subtitle={hint}
      icon={icon}
      iconTone={SUPPORT_TO_SHARED_TONE[tone]}
      active={active}
      onClick={onClick}
    />
  );
}

export function SupportKpiSkeleton({ count = 4 }: { count?: number }) {
  const gridCols =
    count === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';
  return (
    <div className={`grid gap-4 ${gridCols}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <SharedKpiCard key={i} title="" value="" loading />
      ))}
    </div>
  );
}

/* ------------------------------ Skeletons ------------------------------ */

export function SupportTableSkeleton({
  rows = 6,
  columns = 5,
  label = 'Cargando registros'
}: {
  rows?: number;
  columns?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="rounded-brand border border-border bg-card"
    >
      <span className="sr-only">{label}…</span>
      <div className="flex gap-4 border-b border-border px-4 py-3" aria-hidden="true">
        {Array.from({ length: columns }, (_, c) => (
          <Skeleton key={c} height="0.75rem" className="flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          className="flex h-12 items-center gap-4 border-b border-border/60 px-4 last:border-b-0"
          aria-hidden="true"
        >
          {Array.from({ length: columns }, (_, c) => (
            <Skeleton key={c} height="0.875rem" className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SupportCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando tarjetas"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      <span className="sr-only">Cargando tarjetas…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-brand border border-border bg-card p-4 space-y-3" aria-hidden="true">
          <Skeleton width="40%" height="0.75rem" />
          <Skeleton width="85%" height="1.25rem" />
          <Skeleton width="100%" height="2.5rem" />
          <div className="flex gap-2">
            <Skeleton width="4rem" height="1.5rem" />
            <Skeleton width="4rem" height="1.5rem" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ Empty / Error / Forbidden ------------------------------ */

export function SupportEmptyPanel({
  variant,
  title,
  description,
  action
}: {
  variant: 'first-use' | 'no-results';
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const Icon = variant === 'first-use' ? Inbox : SearchX;
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 rounded-brand border border-dashed border-gray-300 bg-accent-ivory px-6 py-12 text-center"
    >
      <Icon aria-hidden="true" className="h-10 w-10 text-gray-500" strokeWidth={1.5} />
      <h2 className="font-heading text-lg font-semibold text-gray-900">{title}</h2>
      {description ? <p className="max-w-prose text-sm text-gray-600">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function SupportErrorPanel({
  error,
  onRetry,
  title = 'No se pudo cargar la información'
}: {
  error: unknown;
  onRetry: () => void;
  title?: string;
}) {
  const info = describeSupportError(error);
  return (
    <Message
      severity="error"
      className="w-full justify-start"
      content={
        <div
          className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm">
                {info.summary}: {info.detail}
              </p>
              {info.traceId ? (
                <p className="mt-1 text-xs tabular-nums">
                  traceId: <code>{info.traceId}</code>
                </p>
              ) : null}
            </div>
          </div>
          <Button
            type="button"
            label="Reintentar"
            icon={<RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />}
            severity="danger"
            outlined
            onClick={onRetry}
            className="min-h-[44px] shrink-0"
          />
        </div>
      }
    />
  );
}

export function SupportForbiddenPanel({
  rol,
  recurso
}: {
  rol: string;
  recurso: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-brand border border-utility-warning bg-accent-ivory px-6 py-12 text-center"
    >
      <ShieldAlert aria-hidden="true" className="h-10 w-10 text-utility-error" />
      <h2 className="font-heading text-lg font-semibold text-gray-900">
        Acceso restringido por ámbito RBAC (403)
      </h2>
      <p className="max-w-prose text-sm text-gray-700">
        El rol vigente <strong>{rol}</strong> no está habilitado para operar en{' '}
        <strong>{recurso}</strong> según la matriz de permisos institucional.
      </p>
      <Link href="/incidencias">
        <Button type="button" label="Volver a Incidencias" outlined className="min-h-[44px]" />
      </Link>
    </div>
  );
}

/* ------------------------------ Toasts ------------------------------ */

export function showSupportErrorToast(
  toast: React.RefObject<Toast | null>,
  error: unknown,
  summaryOverride?: string
): void {
  const info = describeSupportError(error);
  toast.current?.show({
    severity: 'error',
    summary: summaryOverride ?? info.summary,
    detail: info.traceId ? `${info.detail} · traceId ${info.traceId}` : info.detail,
    sticky: true
  });
}

export function showSupportSuccessToast(
  toast: React.RefObject<Toast | null>,
  summary: string,
  detail?: string
): void {
  toast.current?.show({
    severity: 'success',
    summary,
    detail,
    life: 4500
  });
}

/* ------------------------------ Form Helpers & Unsaved Guard ------------------------------ */

export function SupportFormField({
  id,
  label,
  required,
  error,
  help,
  children,
  className
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  help?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <label htmlFor={id} className="text-sm font-medium text-gray-800">
        {label}
        {required ? (
          <span className="text-utility-error" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <small id={`${id}-error`} className="text-utility-error" role="alert">
          {error}
        </small>
      ) : help ? (
        <small id={`${id}-help`} className="text-gray-600">
          {help}
        </small>
      ) : null}
    </div>
  );
}

export function fieldDescribedBy(id: string, error?: string, hasHelp?: boolean): string | undefined {
  if (error) return `${id}-error`;
  if (hasHelp) return `${id}-help`;
  return undefined;
}

export function DiscardUnsavedDialog({
  visible,
  onKeepEditing,
  onDiscard
}: {
  visible: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}) {
  return (
    <Dialog
      visible={visible}
      onHide={onKeepEditing}
      header="Cambios sin guardar"
      dismissableMask={false}
      modal
      draggable={false}
      resizable={false}
      className="w-[94vw] max-w-[400px]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button type="button" label="Seguir editando" outlined onClick={onKeepEditing} />
          <Button type="button" label="Descartar cambios" severity="danger" onClick={onDiscard} />
        </div>
      }
    >
      <p className="text-sm text-gray-700">
        Tienes datos ingresados sin guardar. Si cierras ahora, perderás el avance del formulario.
      </p>
    </Dialog>
  );
}

/* ------------------------------ Tags semánticos WCAG (icono + texto) ------------------------------ */

type TagSeverity = 'success' | 'info' | 'warning' | 'danger' | 'secondary' | 'contrast' | null | undefined;

type StatusMeta = { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> };

/**
 * Respaldo para un código que la API envíe y no esté en el mapa (valor nuevo, nulo o con otro
 * formato desde un Worker): se muestra el código tal cual en lugar de romper la pantalla.
 */
function unknownStatusMeta(code: unknown): StatusMeta {
  const text = code === null || code === undefined || String(code).trim() === '' ? 'Sin dato' : String(code);
  return { label: text, severity: 'secondary', Icon: HelpCircle };
}

const INCIDENT_STATUS_META: Record<
  IncidentStatus,
  { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> }
> = {
  REGISTRADA: { label: 'Registrada', severity: 'info', Icon: Clock },
  ASIGNADA: { label: 'Asignada', severity: 'info', Icon: PlayCircle },
  EN_DIAGNOSTICO: { label: 'En diagnóstico', severity: 'warning', Icon: Wrench },
  EN_ATENCION: { label: 'En atención', severity: 'warning', Icon: Wrench },
  RESUELTA: { label: 'Resuelta', severity: 'success', Icon: CheckCircle2 },
  CERRADA: { label: 'Cerrada', severity: 'secondary', Icon: CheckCircle2 },
  CANCELADA: { label: 'Cancelada', severity: 'danger', Icon: XCircle }
};

export function IncidentStatusTag({ status }: { status: IncidentStatus }) {
  const meta = INCIDENT_STATUS_META[status] ?? unknownStatusMeta(status);
  const Icon = meta.Icon;
  return (
    <Tag
      severity={meta.severity}
      value={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      }
    />
  );
}

const PRIORITY_META: Record<
  IncidentPriority,
  { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> }
> = {
  BAJA: { label: 'Baja', severity: 'secondary', Icon: Clock },
  MEDIA: { label: 'Media', severity: 'info', Icon: AlertTriangle },
  ALTA: { label: 'Alta', severity: 'warning', Icon: AlertTriangle },
  CRITICA: { label: 'Crítica', severity: 'danger', Icon: AlertOctagon }
};

export function IncidentPriorityTag({ priority }: { priority: IncidentPriority }) {
  const meta = PRIORITY_META[priority] ?? unknownStatusMeta(priority);
  const Icon = meta.Icon;
  return (
    <Tag
      severity={meta.severity}
      value={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      }
    />
  );
}

const PREVENTIVE_META: Record<
  PreventiveOrderStatus,
  { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> }
> = {
  PROGRAMADO: { label: 'Programado', severity: 'info', Icon: Clock },
  EN_EJECUCION: { label: 'En ejecución', severity: 'warning', Icon: Wrench },
  COMPLETADO: { label: 'Completado', severity: 'success', Icon: CheckCircle2 },
  CANCELADO: { label: 'Cancelado', severity: 'danger', Icon: XCircle }
};

export function PreventiveStatusTag({ status }: { status: PreventiveOrderStatus }) {
  const meta = PREVENTIVE_META[status] ?? unknownStatusMeta(status);
  const Icon = meta.Icon;
  return (
    <Tag
      severity={meta.severity}
      value={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      }
    />
  );
}

const VIGENCIA_META: Record<
  VigenciaMetrologica,
  { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> }
> = {
  VIGENTE: { label: 'Vigente', severity: 'success', Icon: CheckCircle2 },
  POR_VENCER: { label: 'Por vencer', severity: 'warning', Icon: AlertTriangle },
  VENCIDO: { label: 'Vencido', severity: 'danger', Icon: AlertOctagon }
};

export function MetrologyVigenciaTag({ vigencia }: { vigencia: VigenciaMetrologica }) {
  const meta = VIGENCIA_META[vigencia] ?? unknownStatusMeta(vigencia);
  const Icon = meta.Icon;
  return (
    <Tag
      severity={meta.severity}
      value={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      }
    />
  );
}

const STOCK_META: Record<
  StockNivel,
  { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> }
> = {
  NORMAL: { label: 'Normal', severity: 'success', Icon: CheckCircle2 },
  CRITICO: { label: 'Stock crítico', severity: 'warning', Icon: AlertTriangle },
  AGOTADO: { label: 'Agotado', severity: 'danger', Icon: XCircle }
};

export function StockNivelTag({ nivel }: { nivel: StockNivel }) {
  const meta = STOCK_META[nivel] ?? unknownStatusMeta(nivel);
  const Icon = meta.Icon;
  return (
    <Tag
      severity={meta.severity}
      value={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      }
    />
  );
}

const SST_META: Record<
  EstadoOperativoSst,
  { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> }
> = {
  VIGENTE: { label: 'Vigente', severity: 'success', Icon: CheckCircle2 },
  OBSERVADO: { label: 'Observado', severity: 'warning', Icon: AlertTriangle },
  VENCIDO: { label: 'Vencido', severity: 'danger', Icon: AlertOctagon }
};

export function SstEstadoTag({ estado }: { estado: EstadoOperativoSst }) {
  const meta = SST_META[estado] ?? unknownStatusMeta(estado);
  const Icon = meta.Icon;
  return (
    <Tag
      severity={meta.severity}
      value={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      }
    />
  );
}

const LOAN_META: Record<
  PrestamoKitEstado,
  { label: string; severity: TagSeverity; Icon: React.ComponentType<{ className?: string }> }
> = {
  ABIERTO: { label: 'Abierto', severity: 'warning', Icon: Clock },
  DEVUELTO: { label: 'Devuelto', severity: 'success', Icon: CheckCircle2 },
  DEVUELTO_CON_OBSERVACION: { label: 'Con observación', severity: 'danger', Icon: AlertTriangle }
};

export function LoanStatusTag({ estado }: { estado: PrestamoKitEstado }) {
  const meta = LOAN_META[estado] ?? unknownStatusMeta(estado);
  const Icon = meta.Icon;
  return (
    <Tag
      severity={meta.severity}
      value={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      }
    />
  );
}
