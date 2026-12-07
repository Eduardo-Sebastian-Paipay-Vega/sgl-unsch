'use client';

import React from 'react';
import { SkeletonScreen, EmptyState, ErrorScreen } from '@/shared/system-states';
import { AcademicAdapterError } from '../../adapters/academic.adapter';
import type { SystemErrorCode } from '@/shared/system-states';

export function OpenLabLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonScreen variant="cards" rows={3} />
    </div>
  );
}

export function OpenLabEmptyState({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      variant="first-use"
      entityName="salas Open Lab"
      title="No hay salas de cómputo en horario de Open Lab en este momento"
      description="Las salas habilitadas para turnos libres aparecerán aquí según el cronograma académico."
      actionLabel="Actualizar disponibilidad"
      onAction={onRetry}
    />
  );
}

export function OpenLabErrorState({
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
          detail: 'No se pudo consultar la disponibilidad de Open Lab.'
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
