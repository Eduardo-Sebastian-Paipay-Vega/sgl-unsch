'use client';

import React from 'react';
import { ProgressBar } from 'primereact/progressbar';
import { SystemStateLayout } from './SystemStateLayout';

export interface BackgroundProcessingStateProps {
  jobName: string;
  estimatedNote?: string;
  /**
   * Progreso real (0-100). Si es null/undefined, se muestra indeterminado.
   */
  progress?: number | null;
  onContinueWorking?: () => void;
  continueHref?: string;
  onViewQueue?: () => void;
  queueHref?: string;
}

export function BackgroundProcessingState({
  jobName,
  estimatedNote = 'Puedes seguir trabajando en otros módulos; te avisaremos al finalizar.',
  progress = null,
  onContinueWorking,
  continueHref = '/',
  onViewQueue,
  queueHref
}: BackgroundProcessingStateProps) {
  const hasRealProgress =
    typeof progress === 'number' && Number.isFinite(progress);
  const clamped = hasRealProgress
    ? Math.max(0, Math.min(100, Math.round(progress)))
    : undefined;

  return (
    <SystemStateLayout
      compact
      role="status"
      ariaLive="polite"
      illustration="background-processing"
      badgeText="En segundo plano"
      badgeSeverity="info"
      title={`Procesando: ${jobName}`}
      description={estimatedNote}
      primaryAction={{
        label: 'Seguir trabajando',
        onClick: onContinueWorking,
        href: onContinueWorking ? undefined : continueHref
      }}
      secondaryAction={
        onViewQueue || queueHref
          ? {
              label: 'Ver cola de tareas',
              onClick: onViewQueue,
              href: onViewQueue ? undefined : queueHref
            }
          : undefined
      }
    >
      <div className="w-full">
        {hasRealProgress ? (
          <ProgressBar
            value={clamped}
            mode="determinate"
            showValue
            style={{ height: '0.75rem' }}
          />
        ) : (
          <ProgressBar
            mode="indeterminate"
            showValue={false}
            style={{ height: '0.5rem' }}
          />
        )}
      </div>
    </SystemStateLayout>
  );
}
