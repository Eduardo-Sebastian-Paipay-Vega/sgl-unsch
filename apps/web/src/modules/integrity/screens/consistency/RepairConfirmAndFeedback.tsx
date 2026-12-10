'use client';

import React, { useEffect, useState } from 'react';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { ProgressBar } from 'primereact/progressbar';
import { Message } from 'primereact/message';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';
import type { ConsistencyIssueDTO } from '@/modules/integrity/adapters/integrity-audit.adapter';

export interface RepairConfirmDialogProps {
  issue: ConsistencyIssueDTO | null;
  visible: boolean;
  isRepairing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function useIsMobileDialog(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isMobile;
}

/**
 * CMP-005 (ConfirmDialog) — Confirmación atómica de reparación con dismissableMask={false}
 * y verbo específico "Ejecutar Reparación".
 */
export function RepairConfirmDialog({
  issue,
  visible,
  isRepairing,
  onConfirm,
  onCancel
}: RepairConfirmDialogProps) {
  const isMobile = useIsMobileDialog();

  return (
    <ConfirmDialog
      visible={visible}
      onHide={onCancel}
      dismissableMask={false}
      style={{ width: isMobile ? '92vw' : '480px' }}
      header="Confirmar Regularización Atómica"
      acceptLabel={isRepairing ? 'Reparando...' : 'Ejecutar Reparación'}
      rejectLabel="Cancelar"
      acceptClassName="min-h-[44px]"
      rejectClassName="p-button-outlined p-button-secondary min-h-[44px]"
      accept={onConfirm}
      reject={onCancel}
      message={
        issue ? (
          <div className="space-y-3 text-sm">
            <p className="text-foreground">
              Se ejecutará una transacción atómica con registro inmutable WORM sobre el
              registro{' '}
              <span className="font-mono font-semibold">{issue.entidadCodigo}</span>.
            </p>
            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1 text-xs">
              <div>
                <span className="font-semibold text-muted-foreground">Regla: </span>
                <span className="font-mono text-foreground">{issue.reglaCodigo}</span>
              </div>
              <div>
                <span className="font-semibold text-muted-foreground">Acción: </span>
                <span className="text-foreground">{issue.sugerencia}</span>
              </div>
            </div>
          </div>
        ) : null
      }
    />
  );
}

/**
 * CMP-005 (ProgressBar) — Indicador durante diagnóstico de reglas cruzadas.
 */
export function DiagnosticProgressBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-border bg-card p-4 space-y-2 shadow-sm"
    >
      <p className="text-xs font-semibold text-foreground">
        Evaluando invariantes operacionales entre M1–M6...
      </p>
      <ProgressBar mode="indeterminate" style={{ height: '6px' }} />
    </div>
  );
}

/**
 * CMP-005 (Skeleton) — Skeleton inicial de 6 filas para SCR-032.
 */
export function ConsistencySkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando reporte de consistencia"
      className="space-y-4"
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Skeleton height="11rem" borderRadius="12px" className="xl:col-span-7" />
        <Skeleton height="11rem" borderRadius="12px" className="xl:col-span-5" />
      </div>
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="grid grid-cols-4 gap-3 py-1">
            <Skeleton height="2.25rem" borderRadius="6px" />
            <Skeleton height="2.25rem" borderRadius="6px" />
            <Skeleton height="2.25rem" borderRadius="6px" />
            <Skeleton height="2.25rem" borderRadius="6px" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * CMP-005 (Empty) — Empty State positivo (100% coherencia) o sin resultados por filtro.
 */
export function ConsistencyEmptyState({
  kind,
  onClearFilters
}: {
  kind: 'zero-issues' | 'no-results';
  onClearFilters: () => void;
}) {
  if (kind === 'zero-issues') {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <EmptyState
          variant="zero-inbox"
          title="100% de coherencia: cero inconsistencias detectadas"
          description="Todas las invariantes operacionales entre Identidad, Activos, Soporte y Académico se encuentran sincronizadas."
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <EmptyState
        variant="no-results"
        title="Sin resultados para los filtros aplicados"
        description="Ajusta la severidad, módulo o texto de búsqueda para visualizar las inconsistencias detectadas."
        actionLabel="Limpiar filtros"
        onAction={onClearFilters}
      />
    </div>
  );
}

/**
 * CMP-005 (Error) — Guardia 403 Forbidden (solo ADMIN) y error 500 con traceId.
 */
export function ConsistencyErrorFeedback({
  status,
  message,
  traceId,
  onRetry
}: {
  status: 403 | 500;
  message?: string;
  traceId?: string;
  onRetry?: () => void;
}) {
  if (status === 403) {
    return (
      <ErrorScreen
        code={403}
        title="Acceso restringido a Auditoría de Consistencia"
        description={
          message ??
          'El motor de auditoría de consistencia operacional está restringido exclusivamente al rol ADMIN.'
        }
        traceId={traceId}
      />
    );
  }

  return (
    <div className="space-y-4" aria-live="assertive">
      {message && (
        <Message
          severity="error"
          text={`${message}${traceId ? ` (Referencia: ${traceId})` : ''}`}
          className="w-full justify-start"
        />
      )}
      <ErrorScreen
        code={500}
        description={message}
        traceId={traceId}
        onRetry={onRetry}
      />
    </div>
  );
}
