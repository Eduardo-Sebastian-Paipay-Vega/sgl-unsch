'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { Skeleton } from 'primereact/skeleton';
import { ProgressBar } from 'primereact/progressbar';
import { Message } from 'primereact/message';
import { GraduationCap } from 'lucide-react';
import { EmptyState } from '@/shared/components/empty-state';

export function AccreditationLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando evaluación de acreditación">
      <Card className="border border-border shadow-sm">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton width="45%" height="1.25rem" />
            <Skeleton width="20%" height="1.5rem" />
          </div>
          <Skeleton width="100%" height="0.85rem" borderRadius="8px" />
          <Skeleton width="100%" height="3.5rem" borderRadius="8px" />
        </div>
      </Card>

      <div className="space-y-3">
        <Skeleton width="35%" height="1.25rem" />
        <Skeleton width="100%" height="3.5rem" borderRadius="10px" />
        <Skeleton width="100%" height="3.5rem" borderRadius="10px" />
        <Skeleton width="100%" height="3.5rem" borderRadius="10px" />
      </div>
    </div>
  );
}

export interface AccreditationCompileProgressProps {
  progressPct: number;
}

export function AccreditationCompileProgress({
  progressPct
}: AccreditationCompileProgressProps) {
  return (
    <Card className="border border-border shadow-sm bg-accent-ivory">
      <div className="space-y-3" role="status" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-foreground">
            Compilando dossier oficial foliado y calculando SHA-256...
          </span>
          <span className="text-sm font-bold text-brand-primary tabular-nums">
            {progressPct}%
          </span>
        </div>
        <ProgressBar
          value={progressPct}
          showValue={false}
          aria-label={`Progreso de compilación del dossier: ${progressPct}%`}
          className="h-3"
        />
        <Message
          severity="info"
          text="No cierres esta ventana mientras se sella el registro inmutable en dossiers_acreditacion."
          className="w-full"
        />
      </div>
    </Card>
  );
}

export function AccreditationInitialEmpty() {
  return (
    <div className="bg-card border border-border rounded-brand p-6 shadow-sm">
      <EmptyState
        variant="first-use"
        title="Selecciona un programa académico para evaluar el dossier"
        description="Elige una escuela profesional, el período académico y el estándar (SUNEDU, ICACIT o AMBOS) para calcular el cumplimiento y verificar evidencias."
        icon={<GraduationCap className="w-8 h-8 stroke-[1.5]" aria-hidden="true" />}
      />
    </div>
  );
}
