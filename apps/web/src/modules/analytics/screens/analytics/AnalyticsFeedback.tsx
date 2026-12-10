'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { ProgressBar } from 'primereact/progressbar';
import { Skeleton } from 'primereact/skeleton';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';
import type { SystemErrorCode } from '@/shared/system-states/types';

export interface AnalyticsFeedbackProps {
  isLoading: boolean;
  isAnalyzing: boolean;
  isEmptyData: boolean;
  errorState: {
    code: SystemErrorCode;
    message: string;
    traceId?: string;
  } | null;
  onRetry: () => void;
  onExpandScope: () => void;
}

export function AnalyticsFeedback({
  isLoading,
  isAnalyzing,
  isEmptyData,
  errorState,
  onRetry,
  onExpandScope
}: AnalyticsFeedbackProps) {
  if (isAnalyzing) {
    return (
      <Card className="border border-brand-primary/30 bg-accent-ivory shadow-sm">
        <div className="space-y-2" role="status" aria-live="polite">
          <p className="text-xs font-semibold text-brand-primary">
            Ejecutando motor de evaluación analítica bajo demanda...
          </p>
          <ProgressBar mode="indeterminate" className="h-2" />
        </div>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Cargando tablero analítico">
        <Card className="border border-border shadow-sm">
          <div className="space-y-3">
            <Skeleton width="35%" height="1.25rem" />
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} width="100%" height="2.75rem" borderRadius="8px" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (errorState) {
    return (
      <ErrorScreen
        code={errorState.code}
        description={errorState.message}
        traceId={errorState.traceId}
        onRetry={onRetry}
      />
    );
  }

  if (isEmptyData) {
    return (
      <Card className="border border-border shadow-sm">
        <EmptyState
          variant="first-use"
          title="No se registran suficientes datos históricos para el cálculo de TCO"
          description="Amplía el rango temporal o selecciona un ámbito institucional más amplio para generar indicadores."
          actionLabel="Ampliar a toda la UNSCH"
          onAction={onExpandScope}
        />
      </Card>
    );
  }

  return null;
}
