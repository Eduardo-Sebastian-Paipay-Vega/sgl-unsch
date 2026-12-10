'use client';

import React from 'react';
import { Skeleton } from 'primereact/skeleton';
import { Message } from 'primereact/message';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export interface AuditSkeletonProps {
  rows?: number;
}

/**
 * CMP-005 (Loading) — Skeleton estructurado de 10 filas para SCR-031 (/auditoria).
 */
export function AuditTableSkeleton({ rows = 10 }: AuditSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando registros de auditoría WORM"
      className="rounded-xl border border-border bg-card p-4 space-y-3"
    >
      <div className="grid grid-cols-5 gap-3 pb-2 border-b border-border">
        <Skeleton height="1.25rem" borderRadius="6px" />
        <Skeleton height="1.25rem" borderRadius="6px" />
        <Skeleton height="1.25rem" borderRadius="6px" />
        <Skeleton height="1.25rem" borderRadius="6px" />
        <Skeleton height="1.25rem" borderRadius="6px" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="grid grid-cols-5 gap-3 py-1">
          <Skeleton height="2.25rem" borderRadius="6px" />
          <Skeleton height="2.25rem" borderRadius="6px" />
          <Skeleton height="2.25rem" borderRadius="6px" />
          <Skeleton height="2.25rem" borderRadius="6px" />
          <Skeleton height="2.25rem" borderRadius="6px" />
        </div>
      ))}
    </div>
  );
}

export interface AuditEmptyStateProps {
  onClearFilters: () => void;
}

/**
 * CMP-005 (Empty) — Estado vacío cuando los filtros no arrojan eventos.
 */
export function AuditEmptyState({ onClearFilters }: AuditEmptyStateProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <EmptyState
        variant="no-results"
        title="No se encontraron eventos de auditoría para los criterios seleccionados"
        description="Ajusta la entidad, acción, texto o rango de fechas, o limpia los filtros activos para consultar la bóveda WORM."
        actionLabel="Limpiar filtros"
        onAction={onClearFilters}
      />
    </div>
  );
}

export interface AuditErrorFeedbackProps {
  status: 403 | 500;
  message?: string;
  traceId?: string;
  onRetry?: () => void;
}

/**
 * CMP-005 (Error) — Guardia 403 Forbidden (solo ADMIN) y recuperación 500 con traceId.
 */
export function AuditErrorFeedback({
  status,
  message,
  traceId,
  onRetry
}: AuditErrorFeedbackProps) {
  if (status === 403) {
    return (
      <ErrorScreen
        code={403}
        title="Acceso restringido a Auditoría WORM"
        description={
          message ??
          'La bóveda de pistas de auditoría inmutables está restringida exclusivamente al rol ADMIN.'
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
