'use client';

/**
 * Componentes compartidos del Lote 3 de M2 (SCR-012..016, SCR-037).
 * PrimeReact 10.9.9 (styled, tema unsch-lara.css) + tokens de globals.css /
 * tailwind.config.ts. Cero hex: solo clases de tokens (brand-*, utility-*, gray-*).
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import type { Toast } from 'primereact/toast';
import { AlertTriangle, Inbox, RotateCcw, SearchX } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import { KpiCard as SharedKpiCard, type KpiIconTone } from '@/shared/components/kpi-card';
import { describeError } from '../adapters/adapter-core';

/* ------------------------------ PageHeader ------------------------------ */

export interface Crumb {
  label: string;
  href?: string;
}

export function OpsPageHeader({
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
  crumbs?: Crumb[];
  title: string;
  subtitle?: React.ReactNode;
  /** Trazabilidad en atributo data-testid. */
  trace?: string;
  /** Acciones (máximo 1 botón primario). */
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

/* ------------------------------ KPI Card ------------------------------ */

export type KpiTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

const OPS_TO_SHARED_TONE: Record<KpiTone, KpiIconTone> = {
  neutral: 'zinc',
  success: 'emerald',
  warning: 'amber',
  danger: 'rose',
  info: 'sky',
  brand: 'brand'
};

export function KpiCard({
  label,
  value,
  hint,
  tone = 'neutral',
  icon,
  progress,
  progressLabel,
  footer
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: KpiTone;
  icon?: React.ReactNode;
  /** 0–100 */
  progress?: number;
  progressLabel?: string;
  footer?: React.ReactNode;
}) {
  return (
    <SharedKpiCard
      title={label}
      value={value}
      subtitle={hint}
      icon={icon}
      iconTone={OPS_TO_SHARED_TONE[tone]}
      progress={
        typeof progress === 'number'
          ? { value: progress, ariaLabel: progressLabel ?? label, showBar: true }
          : undefined
      }
      footer={footer}
    />
  );
}

export function KpiGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <SharedKpiCard key={i} title="" value="" loading />
      ))}
    </div>
  );
}

/* ------------------------------ Table skeleton ------------------------------ */

export function TableSkeleton({ rows = 6, columns = 5, label = 'Cargando registros' }: { rows?: number; columns?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="rounded-brand border border-border bg-card">
      <span className="sr-only">{label}…</span>
      <div className="flex gap-4 border-b border-border px-4 py-3" aria-hidden="true">
        {Array.from({ length: columns }, (_, c) => (
          <Skeleton key={c} height="0.75rem" className="flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex h-12 items-center gap-4 border-b border-gray-100 px-4 last:border-b-0" aria-hidden="true">
          {Array.from({ length: columns }, (_, c) => (
            <Skeleton key={c} height="0.875rem" className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ Empty / Error ------------------------------ */

export function EmptyPanel({
  variant,
  title,
  description,
  action
}: {
  /** first-use: aún no hay datos · no-results: los filtros no devolvieron filas. */
  variant: 'first-use' | 'no-results';
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const Icon = variant === 'first-use' ? Inbox : SearchX;
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 rounded-brand border border-dashed border-gray-300 bg-accent-ivory px-6 py-12 text-center">
      <Icon aria-hidden="true" className="h-10 w-10 text-gray-500" strokeWidth={1.5} />
      <h2 className="font-heading text-lg font-semibold text-gray-900">{title}</h2>
      {description ? <p className="max-w-prose text-sm text-gray-600">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorPanel({ error, onRetry, title = 'No se pudo cargar la información' }: { error: unknown; onRetry: () => void; title?: string }) {
  const info = describeError(error);
  return (
    <Message
      severity="error"
      className="w-full justify-start"
      content={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm">
                {info.summary}: {info.detail}
              </p>
              {info.traceId ? (
                <p className="mt-1 text-xs tabular-nums">
                  correlationId: <code>{info.traceId}</code>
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

/** Toast de error persistente (sticky) con traceId — UI-STD-001. */
export function showErrorToast(toast: React.RefObject<Toast | null>, error: unknown, summaryOverride?: string): void {
  const info = describeError(error);
  toast.current?.show({
    severity: 'error',
    summary: summaryOverride ?? info.summary,
    detail: info.traceId ? `${info.detail} · correlationId ${info.traceId}` : info.detail,
    sticky: true
  });
}

export function showSuccessToast(toast: React.RefObject<Toast | null>, summary: string, detail?: string): void {
  toast.current?.show({ severity: 'success', summary, detail, life: 4500 });
}

/* ------------------------------ Typed confirmation ------------------------------ */

/**
 * Confirmación activa para acciones irreversibles: el botón destructivo solo se
 * habilita al escribir exactamente `phrase` (p. ej. "SUSCRIBIR", "AUTORIZAR BAJA").
 * dismissableMask={false} y closable mientras no se esté enviando.
 */
export function TypedConfirmDialog({
  visible,
  onHide,
  header,
  phrase,
  confirmLabel,
  onConfirm,
  isSubmitting,
  children,
  severity = 'danger',
  extraValid = true
}: {
  visible: boolean;
  onHide: () => void;
  header: string;
  phrase: string;
  confirmLabel: string;
  onConfirm: () => void;
  isSubmitting: boolean;
  children?: React.ReactNode;
  severity?: 'danger' | 'warning' | undefined;
  /** Validaciones adicionales del formulario del diálogo. */
  extraValid?: boolean;
}) {
  const [typed, setTyped] = useState('');
  const [touched, setTouched] = useState(false);
  const inputId = useId();
  const errId = `${inputId}-err`;
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!visible) {
      setTyped('');
      setTouched(false);
    }
  }, [visible]);
  const matches = typed === phrase;
  const showError = touched && typed.length > 0 && !matches;
  return (
    <Dialog
      visible={visible}
      onHide={() => {
        if (!isSubmitting) onHide();
      }}
      header={header}
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      modal
      draggable={false}
      resizable={false}
      className="w-[95vw] max-w-[560px]"
      contentClassName="max-h-[75vh]"
      onShow={() => inputRef.current?.focus()}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button type="button" label="Cancelar" text severity="secondary" onClick={onHide} disabled={isSubmitting} />
          <Button
            type="button"
            label={confirmLabel}
            severity={severity}
            onClick={onConfirm}
            disabled={!matches || !extraValid || isSubmitting}
            loading={isSubmitting}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {children}
        <div className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-sm font-medium text-gray-800">
            Para confirmar, escriba <strong className="tabular-nums tracking-wide">{phrase}</strong>
          </label>
          <InputText
            id={inputId}
            ref={inputRef}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onBlur={() => setTouched(true)}
            autoComplete="off"
            spellCheck={false}
            invalid={showError}
            aria-invalid={showError}
            aria-describedby={showError ? errId : undefined}
            className="min-h-[44px] text-base md:text-sm"
            disabled={isSubmitting}
          />
          {showError ? (
            <small id={errId} className="text-utility-error">
              El texto debe coincidir exactamente con «{phrase}» (mayúsculas incluidas).
            </small>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}

/* ------------------------------ Release badge ------------------------------ */

export function ReleaseNote({ release, children }: { release: 'R2' | 'R3'; children: React.ReactNode }) {
  return (
    <Message
      severity="info"
      className="w-full justify-start"
      content={
        <p className="text-sm">
          <strong>Alcance {release}:</strong> {children}
        </p>
      }
    />
  );
}

/* ------------------------------ Field ------------------------------ */

/** Contenedor de campo de formulario con label, ayuda y error accesibles. */
export function FormField({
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
            {' '}*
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

/** aria-describedby coherente con FormField. */
export function describedBy(id: string, error?: string, hasHelp?: boolean): string | undefined {
  if (error) return `${id}-error`;
  if (hasHelp) return `${id}-help`;
  return undefined;
}

/* ------------------------------ Formatters ------------------------------ */

const dateFmt = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateFmt.format(d);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateTimeFmt.format(d);
}

export function formatQty(n: number, decimals = 3): string {
  return n.toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: decimals });
}
