'use client';

/**
 * CMP-007 · LoadingSkeleton & Feedback (SCR-012 · RF-069, RF-049).
 * Skeleton estructural (4 KPIs + filas según breakpoint), aviso de acceso
 * restringido (solo ADMIN) y aviso de inmutabilidad del acta suscrita (RN-PAT-02).
 * Los errores usan ErrorPanel (Reintentar + correlationId) y Toast sticky.
 */
import React from 'react';
import { Message } from 'primereact/message';
import { Lock, ShieldAlert } from 'lucide-react';
import { KpiGridSkeleton, TableSkeleton, formatDateTime } from '../ops-shared/components';
import { useIsMobile } from '../ops-shared/hooks';

export function ReconciliationSkeleton({ tableOnly = false }: { tableOnly?: boolean }) {
  const isMobile = useIsMobile();
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      {tableOnly ? null : <KpiGridSkeleton count={4} />}
      <TableSkeleton rows={isMobile ? 4 : 8} columns={isMobile ? 3 : 6} label="Cargando discrepancias de la conciliación" />
    </div>
  );
}

export function ForbiddenNotice({ rol }: { rol: string }) {
  return (
    <Message
      severity="error"
      className="w-full justify-start"
      content={
        <div className="flex items-start gap-3" role="alert">
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">403 · Acceso restringido</p>
            <p className="text-sm">
              La conciliación patrimonial MEF (RF-069) solo está disponible para el rol <strong>ADMIN</strong> (Unidad de Control
              Patrimonial). Tu rol actual es <strong>{rol}</strong>.
            </p>
          </div>
        </div>
      }
    />
  );
}

export function ImmutableActNotice({ hash, suscritaEn, recien }: { hash: string | null; suscritaEn: string | null; recien?: boolean }) {
  return (
    <Message
      severity={recien ? 'success' : 'info'}
      className="w-full justify-start"
      content={
        <div className="flex min-w-0 items-start gap-3" aria-live="polite">
          <Lock aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold">
              {recien ? 'Acta suscrita correctamente' : 'Acta suscrita e inmutable'}
              <span className="font-normal tabular-nums"> · {formatDateTime(suscritaEn)}</span>
            </p>
            <p className="text-sm">
              Por RN-PAT-02 el acta no admite edición, eliminación ni nuevos conteos. Las acciones de regularización, importación y
              suscripción están deshabilitadas.
            </p>
            {hash ? (
              <p className="mt-1 text-xs">
                hash_acta (SHA-256): <code className="break-all font-mono tabular-nums">{hash}</code>
              </p>
            ) : null}
          </div>
        </div>
      }
    />
  );
}
