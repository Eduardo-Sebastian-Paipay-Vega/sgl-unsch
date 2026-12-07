'use client';

import React from 'react';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Clock, Play } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';

export interface ConsistencyHeaderRunBarProps {
  lastRunIso?: string | null;
  isRunning: boolean;
  onRunDiagnostic: () => void;
}

function formatRunDate(iso?: string | null): string {
  if (!iso) return 'Sin ejecución reciente';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-PE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date);
}

/**
 * CMP-001 — ConsistencyHeader & RunBar (SCR-032 /auditoria/consistencia, RF-052).
 * Muestra ruta, timestamp de la última corrida y el botón primario único
 * para ejecutar el diagnóstico cruzado de reglas de integridad.
 */
export function ConsistencyHeaderRunBar({
  lastRunIso,
  isRunning,
  onRunDiagnostic
}: ConsistencyHeaderRunBarProps) {
  return (
    <PageHeader
      testId="SCR-032"
      title="Auditoría de Consistencia Operacional"
      subtitle="Motor de invariantes entre módulos y verificación de cadena WORM · Exclusivo Administrador OTIC."
      badges={
        <Tag
          severity="secondary"
          value={`Última corrida: ${formatRunDate(lastRunIso)}`}
          icon={<Clock className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />}
          className="font-mono text-xs tabular-nums"
        />
      }
      actions={
        <Button
          type="button"
          label={isRunning ? 'Ejecutando diagnóstico...' : 'Ejecutar Diagnóstico de Reglas'}
          icon={<Play className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          loading={isRunning}
          disabled={isRunning}
          aria-busy={isRunning}
          onClick={onRunDiagnostic}
          className="w-full md:w-auto min-h-[40px]"
        />
      }
    />
  );
}
