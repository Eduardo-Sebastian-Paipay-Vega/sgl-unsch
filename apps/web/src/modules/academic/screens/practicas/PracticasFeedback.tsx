'use client';

import React from 'react';
import { SkeletonScreen, EmptyState, ErrorScreen } from '@/shared/system-states';
import { AcademicAdapterError } from '../../adapters/academic.adapter';
import type { SystemErrorCode } from '@/shared/system-states';

export function PracticasLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonScreen variant="cards" rows={2} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <SkeletonScreen variant="cards" rows={4} />
        </div>
        <div className="lg:col-span-7">
          <SkeletonScreen variant="table" rows={6} />
        </div>
      </div>
    </div>
  );
}

export function PracticasEmptyState({
  variant,
  onAction
}: {
  variant: 'first-use' | 'no-results';
  onAction: () => void;
}) {
  if (variant === 'no-results') {
    return (
      <EmptyState
        variant="no-results"
        title="Sin coincidencias en el grupo actual"
        description="No encontramos estudiantes o puestos que coincidan con tu búsqueda."
        actionLabel="Limpiar búsqueda"
        onAction={onAction}
      />
    );
  }

  return (
    <EmptyState
      variant="first-use"
      entityName="grupos de práctica"
      title="Aún no hay grupos asignados a este laboratorio"
      description="Selecciona otro laboratorio o recarga la consulta para verificar grupos disponibles."
      actionLabel="Recargar vista"
      onAction={onAction}
    />
  );
}

export function PracticasErrorState({
  error,
  onRetry
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const err =
    error instanceof AcademicAdapterError
      ? error
      : new AcademicAdapterError({
          status: 500,
          code: 'UNKNOWN',
          detail: 'No se pudo cargar el módulo de prácticas.'
        });

  const validCodes: SystemErrorCode[] = [400, 401, 403, 404, 429, 500, 502, 503, 504];
  const code: SystemErrorCode = validCodes.includes(err.status as SystemErrorCode)
    ? (err.status as SystemErrorCode)
    : 500;

  return (
    <ErrorScreen
      code={code}
      description={err.detail}
      traceId={err.status >= 500 ? err.correlationId : undefined}
      retryAfterSeconds={err.retryAfterSeconds}
      onRetry={onRetry}
    />
  );
}
