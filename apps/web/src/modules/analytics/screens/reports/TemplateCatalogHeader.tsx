'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Server,
  Wrench
} from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import type {
  ReportTemplateDTO,
  ReportTemplateType
} from '@/modules/analytics/adapters/analytics.adapter';

export interface TemplateCatalogHeaderProps {
  templates: ReportTemplateDTO[];
  selectedTemplate: ReportTemplateType | null;
  onSelectTemplate: (tipo: ReportTemplateType) => void;
  disabled?: boolean;
  ambitoLabel?: string;
}

function renderTemplateIcon(icono: string, isSelected: boolean) {
  const iconClass = `w-5 h-5 ${isSelected ? 'text-brand-primary' : 'text-muted-foreground'}`;
  switch (icono) {
    case 'server':
      return <Server className={iconClass} aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle className={iconClass} aria-hidden="true" />;
    case 'wrench':
      return <Wrench className={iconClass} aria-hidden="true" />;
    default:
      return <Calculator className={iconClass} aria-hidden="true" />;
  }
}

export function TemplateCatalogHeader({
  templates,
  selectedTemplate,
  onSelectTemplate,
  disabled = false,
  ambitoLabel
}: TemplateCatalogHeaderProps) {
  const handleCardKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    idx: number,
    tipo: ReportTemplateType
  ) => {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectTemplate(tipo);
      return;
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = templates[(idx + 1) % templates.length];
      if (next) onSelectTemplate(next.tipo);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = templates[(idx - 1 + templates.length) % templates.length];
      if (prev) onSelectTemplate(prev.tipo);
    }
  };

  return (
    <PageHeader
      title="Centro de Reportes Estructurados"
      subtitle="Previsualización acotada (máx. 50 filas) y exportación oficial foliada en XLSX, CSV o PDF."
      badges={
        ambitoLabel ? (
          <Tag
            severity="info"
            value={ambitoLabel}
            className="text-xs font-semibold"
          />
        ) : undefined
      }
    >
      <section aria-labelledby="catalogo-plantillas-titulo">
        <div className="flex items-center justify-between mb-2">
          <h2
            id="catalogo-plantillas-titulo"
            className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
          >
            1. Selecciona una plantilla oficial
          </h2>
          {selectedTemplate && (
            <span className="text-xs font-medium text-brand-primary">
              Plantilla activa: <strong>{selectedTemplate}</strong>
            </span>
          )}
        </div>

        <div
          role="radiogroup"
          aria-labelledby="catalogo-plantillas-titulo"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          {templates.map((tpl, idx) => {
            const isSelected = selectedTemplate === tpl.tipo;
            return (
              <div
                key={tpl.tipo}
                role="radio"
                aria-checked={isSelected}
                aria-disabled={disabled}
                tabIndex={disabled ? -1 : 0}
                onClick={() => {
                  if (!disabled) onSelectTemplate(tpl.tipo);
                }}
                onKeyDown={(e) => handleCardKeyDown(e, idx, tpl.tipo)}
                className={`rounded-brand transition-all duration-fast outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer card-hover-lift'
                }`}
              >
                <Card
                  className={`h-full border transition-colors ${
                    isSelected
                      ? 'border-brand-primary bg-accent-ivory ring-2 ring-brand-primary shadow-card'
                      : 'border-border bg-card hover:border-brand-accent'
                  }`}
                >
                  <div className="flex flex-col justify-between h-full gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`p-2 rounded-lg border ${
                          isSelected
                            ? 'bg-card border-brand-primary/30'
                            : 'bg-muted border-border'
                        }`}
                      >
                        {renderTemplateIcon(tpl.icono, isSelected)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Tag
                          value={tpl.rf}
                          severity={isSelected ? 'danger' : 'secondary'}
                          className="text-xs font-semibold tabular-nums"
                        />
                        {isSelected && (
                          <CheckCircle2
                            className="w-4 h-4 text-brand-primary shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        {tpl.titulo}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {tpl.descripcion}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                      <span>Base estimada</span>
                      <span className="font-bold text-foreground tabular-nums">
                        {tpl.totalEstimadoRegistros.toLocaleString('es-PE')} reg.
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </section>
    </PageHeader>
  );
}
