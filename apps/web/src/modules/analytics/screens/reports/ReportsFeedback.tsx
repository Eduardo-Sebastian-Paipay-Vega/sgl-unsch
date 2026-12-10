'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { Skeleton } from 'primereact/skeleton';
import { Message } from 'primereact/message';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';
import type { SystemErrorCode } from '@/shared/system-states/types';

export interface ReportsFeedbackProps {
  isLoading: boolean;
  hasAttemptedPreview: boolean;
  isEmptyResults: boolean;
  isOverflowTruncated: boolean;
  totalCount: number;
  errorState: {
    code: SystemErrorCode;
    message: string;
    traceId?: string;
    isLimit100k?: boolean;
  } | null;
  onResetFilters: () => void;
  onRetry: () => void;
}

export function ReportsFeedback({
  isLoading,
  hasAttemptedPreview,
  isEmptyResults,
  isOverflowTruncated,
  totalCount,
  errorState,
  onResetFilters,
  onRetry
}: ReportsFeedbackProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4" aria-busy="true" aria-label="Cargando previsualización de reporte">
        <div className="xl:col-span-8">
          <Card className="border border-border shadow-sm">
            <div className="space-y-3">
              <Skeleton width="45%" height="1.25rem" />
              <Skeleton width="30%" height="0.85rem" />
              <div className="space-y-2 pt-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Skeleton key={idx} width="100%" height="2.75rem" borderRadius="8px" />
                ))}
              </div>
            </div>
          </Card>
        </div>
        <div className="xl:col-span-4">
          <Card className="border border-border shadow-sm">
            <Skeleton width="55%" height="1.25rem" className="mb-4" />
            <div className="flex justify-center py-6">
              <Skeleton shape="circle" size="10rem" />
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (errorState) {
    if (errorState.isLimit100k) {
      return (
        <div className="space-y-3" role="alert">
          <Message
            severity="error"
            className="w-full justify-start"
            text={`${errorState.message}${errorState.traceId ? ` (Ref: ${errorState.traceId})` : ''}`}
          />
          <EmptyState
            variant="no-results"
            title="Consulta excede el límite de 100,000 filas"
            description="Tus filtros se han preservado. Acota el rango de fechas o selecciona un laboratorio específico y vuelve a previsualizar."
            actionLabel="Limpiar filtros"
            onAction={onResetFilters}
          />
        </div>
      );
    }

    return (
      <ErrorScreen
        code={errorState.code}
        description={errorState.message}
        traceId={errorState.traceId}
        onRetry={onRetry}
      />
    );
  }

  if (!hasAttemptedPreview) {
    return (
      <Card className="border border-border shadow-sm">
        <EmptyState
          variant="first-use"
          title="Selecciona una plantilla o parámetros para previsualizar el reporte"
          description="Elige una de las 4 plantillas oficiales, define el rango de fechas y presiona Previsualizar para inspeccionar las primeras 50 filas."
        />
      </Card>
    );
  }

  if (isEmptyResults) {
    return (
      <Card className="border border-border shadow-sm">
        <EmptyState
          variant="no-results"
          title="Sin registros para los filtros seleccionados"
          description="No se encontraron coincidencias en el rango de fechas y ámbito indicados."
          actionLabel="Limpiar filtros"
          onAction={onResetFilters}
        />
      </Card>
    );
  }

  if (isOverflowTruncated) {
    return (
      <Message
        severity="info"
        className="w-full justify-start"
        text={`Mostrando las primeras 50 filas de ${totalCount.toLocaleString('es-PE')} registros totales; exporte el archivo para ver el conjunto completo.`}
      />
    );
  }

  return null;
}
