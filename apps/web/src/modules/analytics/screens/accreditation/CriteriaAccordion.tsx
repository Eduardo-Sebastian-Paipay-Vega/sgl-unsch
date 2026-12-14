'use client';

import React, { useState } from 'react';
import { Accordion, AccordionTab } from 'primereact/accordion';
import { Tag } from 'primereact/tag';
import { Tooltip } from 'primereact/tooltip';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { AccreditationCriterionDTO } from '@/modules/analytics/adapters/analytics.adapter';
import { EvidenceDataTableDialog } from './EvidenceDataTableDialog';
import { fallbackLabel } from '@/shared/lib/status-fallback';

export interface CriteriaAccordionProps {
  criteria: AccreditationCriterionDTO[];
}

const CRITERION_STATUS_META: Record<
  AccreditationCriterionDTO['estadoCumplimiento'],
  { label: string; severity: 'success' | 'warning' | 'danger'; icon: React.ReactNode }
> = {
  CUMPLE: {
    label: 'Cumple',
    severity: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  PARCIAL: {
    label: 'Parcial',
    severity: 'warning',
    icon: <AlertTriangle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  PENDIENTE: {
    label: 'Pendiente',
    severity: 'danger',
    icon: <Clock className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  }
};

export function CriteriaAccordion({ criteria }: CriteriaAccordionProps) {
  const [activeIndex, setActiveIndex] = useState<number[]>([0]);

  return (
    <section aria-label="Criterios normativos de acreditación" className="space-y-3">
      <Tooltip target=".criterion-title-tooltip" position="top" />

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-foreground">
          Desglose por Criterio Normativo ({criteria.length})
        </h2>
        <span className="text-xs text-muted-foreground">
          Expande cada indicador para inspeccionar evidencias y verificar hashes SHA-256.
        </span>
      </div>

      <Accordion
        multiple
        activeIndex={activeIndex}
        onTabChange={(e) => {
          if (Array.isArray(e.index)) {
            setActiveIndex(e.index);
          } else if (typeof e.index === 'number') {
            setActiveIndex([e.index]);
          } else {
            setActiveIndex([]);
          }
        }}
        className="space-y-3"
      >
        {criteria.map((criterion) => {
          // Respaldo: un estado desconocido se muestra como pendiente con su código, sin romper la pantalla.
          const meta = CRITERION_STATUS_META[criterion.estadoCumplimiento] ?? {
            ...CRITERION_STATUS_META.PENDIENTE,
            label: fallbackLabel(criterion.estadoCumplimiento)
          };
          return (
            <AccordionTab
              key={criterion.id}
              header={
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full pr-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Tag
                      severity="info"
                      value={criterion.codigoNorma}
                      className="text-xs font-semibold shrink-0 tabular-nums"
                    />
                    <span
                      className="criterion-title-tooltip text-sm font-semibold text-foreground truncate"
                      data-pr-tooltip={criterion.titulo}
                    >
                      {criterion.titulo}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Tag
                      severity={meta.severity}
                      icon={meta.icon}
                      value={`${meta.label} (${criterion.porcentaje}%)`}
                      className="text-xs font-semibold tabular-nums"
                    />
                  </div>
                </div>
              }
            >
              <div className="space-y-4 pt-2">
                <p className="text-sm text-muted-foreground">{criterion.descripcion}</p>
                <EvidenceDataTableDialog evidences={criterion.evidencias} />
              </div>
            </AccordionTab>
          );
        })}
      </Accordion>
    </section>
  );
}
