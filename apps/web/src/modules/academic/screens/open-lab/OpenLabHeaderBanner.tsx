'use client';

import React from 'react';
import { Tag } from 'primereact/tag';
import { Message } from 'primereact/message';
import { CheckCircle2, Clock } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import { formatDateTime24 } from '../../lib/hooks';
import type { OpenLabTurnDTO } from '../../adapters/academic.adapter';

export interface OpenLabHeaderBannerProps {
  activeTurn: OpenLabTurnDTO | null;
}

export function OpenLabHeaderBanner({ activeTurn }: OpenLabHeaderBannerProps) {
  return (
    <PageHeader
      title="Portal Open Lab · Turnos Libres"
      subtitle="Asignación supervisada de estaciones disponibles para estudio e investigación."
      badges={
        <Tag
          value="RF-083 · Autoservicio JIT @unsch.edu.pe"
          severity="info"
        />
      }
    >
      <div className="space-y-3">
        <Message
          severity="info"
          className="w-full"
          text="Autoservicio habilitado para ESTUDIANTE, DOCENTE y ADMIN mediante acceso JIT @unsch.edu.pe. Los turnos libres respetan la prioridad de sesiones curriculares (RN-STU-02)."
        />

        {activeTurn && (
          <div
            role="status"
            aria-live="polite"
            className="bg-accent-ivory border border-brand-primary/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="w-5 h-5 text-utility-success shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">
                  Turno Activo: {activeTurn.laboratorio_codigo} · Puesto{' '}
                  <span className="font-mono tabular-nums">
                    {activeTurn.puesto_asignado}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {activeTurn.codigo_estudiante} — {activeTurn.nombre_estudiante}
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground tabular-nums bg-card px-3 py-1.5 rounded-lg border border-border">
              <Clock className="w-4 h-4 text-brand-primary" aria-hidden="true" />
              <span>
                {formatDateTime24(activeTurn.fecha_inicio)} ({activeTurn.duracion_horas}h)
              </span>
            </div>
          </div>
        )}
      </div>
    </PageHeader>
  );
}
