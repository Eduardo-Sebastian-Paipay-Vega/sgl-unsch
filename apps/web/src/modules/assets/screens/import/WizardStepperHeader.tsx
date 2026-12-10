'use client';

/**
 * SCR-011 · `/activos/importar` · RF-041 · CMP-001 WizardStepperHeader (`BreadCrumb` + `Steps`)
 * `Steps` de 3 ítems `readOnly` con `activeIndex` controlado (la navegación la hacen los
 * botones del wizard: no se puede saltar al Paso 3 sin prevalidación 100 % válida).
 * Móvil: títulos de los pasos ocultos + indicador compacto "Paso X de 3".
 * Los enlaces del BreadCrumb pasan por `onNavigate` (Unsaved Changes Guard).
 */
import React from 'react';
import { Steps } from 'primereact/steps';
import { PageHeader } from '@/shared/components/page-header';

export const PASOS = ['Archivo y destino', 'Prevalidación', 'Confirmación'] as const;

export interface WizardStepperHeaderProps {
  activeIndex: number;
  onNavigate: (href: string) => void;
}

export function WizardStepperHeader({ activeIndex, onNavigate }: WizardStepperHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        testId="SCR-011"
        onNavigate={onNavigate}
        title="Importación masiva atómica de activos"
        subtitle="Carga un lote .xlsx o .csv, revisa la prevalidación todo-o-nada y confirma la importación en una sola transacción."
      />
      <nav aria-label="Progreso de la importación" className="rounded-brand border border-border bg-card p-4">
        <Steps
          model={PASOS.map((label) => ({ label }))}
          activeIndex={activeIndex}
          readOnly
          pt={{ label: { className: 'hidden md:inline' } }}
        />
        <p className="mt-2 text-center text-sm font-medium text-foreground md:hidden" aria-live="polite">
          Paso {activeIndex + 1} de {PASOS.length}: {PASOS[activeIndex]}
        </p>
      </nav>
    </div>
  );
}
