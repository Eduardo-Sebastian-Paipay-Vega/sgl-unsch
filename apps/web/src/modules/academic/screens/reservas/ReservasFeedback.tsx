'use client';

import React from 'react';
import { SkeletonScreen, EmptyState, ErrorScreen } from '@/shared/system-states';
import { AcademicAdapterError } from '../../adapters/academic.adapter';
import type { SystemErrorCode } from '@/shared/system-states';

export function ReservasLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonScreen variant="cards" rows={2} />
      <SkeletonScreen variant="table" rows={6} />
    </div>
  );
}

export function ReservasEmptyState({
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
        title="No encontramos reservas para los filtros actuales"
        description="Ajusta la facultad, laboratorio o rango de fechas para visualizar otras franjas."
        actionLabel="Limpiar filtros"
        onAction={onAction}
      />
    );
  }

  return (
    <EmptyState
      variant="first-use"
      entityName="reservas"
      title="No hay reservas programadas para la semana"
      description="Registra una reserva extraordinaria para asignar un laboratorio fuera del horario regular."
      actionLabel="Nueva Reserva"
      onAction={onAction}
    />
  );
}

export function ReservasErrorState({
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
          detail: 'No se pudo cargar la agenda de reservas.'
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
