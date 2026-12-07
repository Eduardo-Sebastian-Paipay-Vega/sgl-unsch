'use client';

import React from 'react';
import { SkeletonScreen, EmptyState, ErrorScreen } from '@/shared/system-states';
import { AcademicAdapterError } from '../../adapters/academic.adapter';
import type { SystemErrorCode } from '@/shared/system-states';

export function BitacoraLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonScreen variant="cards" rows={2} />
      <SkeletonScreen variant="table" rows={5} />
    </div>
  );
}

export function BitacoraEmptyState({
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
        title="Sin corridas para los filtros seleccionados"
        description="No hay corridas que coincidan con el equipo o código de proyecto VRI ingresado."
        actionLabel="Limpiar filtros"
        onAction={onAction}
      />
    );
  }

  return (
    <EmptyState
      variant="first-use"
      entityName="corridas experimentales"
      title="Aún no hay corridas registradas en la bitácora"
      description="Registra la primera corrida experimental para iniciar el conteo de horas de uso y trazabilidad VRI-UNSCH."
      actionLabel="Registrar Corrida"
      onAction={onAction}
    />
  );
}

export function BitacoraErrorState({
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
          detail: 'No se pudo cargar la bitácora de investigación.'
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
