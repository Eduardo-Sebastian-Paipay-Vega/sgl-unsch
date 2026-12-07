'use client';

import React, { useState } from 'react';
import { Card } from 'primereact/card';
import { Dropdown } from 'primereact/dropdown';
import { SelectButton } from 'primereact/selectbutton';
import { InputNumber } from 'primereact/inputnumber';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Activity, ShieldAlert, Sparkles } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import type {
  ScopeOptionDTO,
  TimeRangeFilter
} from '@/modules/analytics/adapters/analytics.adapter';

export type AnalyticsTabKey = 'tco' | 'riesgo' | 'fallas' | 'anomalias';

export interface AnalyticsHeaderFilterBarProps {
  scopes: ScopeOptionDTO[];
  ambitoId: string;
  rango: TimeRangeFilter;
  umbralPct: number;
  activeTab: AnalyticsTabKey;
  isLoading: boolean;
  isAnalyzing: boolean;
  ambitoLabel?: string;
  onScopeChange: (ambitoId: string) => void;
  onRangeChange: (rango: TimeRangeFilter) => void;
  onThresholdChange: (umbralPct: number) => void;
  onPrimaryAction: () => void;
}

const RANGE_OPTIONS: { label: string; value: TimeRangeFilter }[] = [
  { label: 'Hoy', value: 'HOY' },
  { label: 'Semana', value: 'SEMANA' },
  { label: 'Mes', value: 'MES' },
  { label: 'Semestre', value: 'SEMESTRE' }
];

function getContextualActionConfig(tab: AnalyticsTabKey) {
  switch (tab) {
    case 'riesgo':
      return {
        label: 'Evaluar impacto',
        icon: <ShieldAlert className="w-4 h-4 mr-1.5" aria-hidden="true" />
      };
    case 'anomalias':
      return {
        label: 'Analizar anomalías',
        icon: <Activity className="w-4 h-4 mr-1.5" aria-hidden="true" />
      };
    default:
      return {
        label: 'Recalcular TCO',
        icon: <Sparkles className="w-4 h-4 mr-1.5" aria-hidden="true" />
      };
  }
}

export function AnalyticsHeaderFilterBar({
  scopes,
  ambitoId,
  rango,
  umbralPct,
  activeTab,
  isLoading,
  isAnalyzing,
  ambitoLabel,
  onScopeChange,
  onRangeChange,
  onThresholdChange,
  onPrimaryAction
}: AnalyticsHeaderFilterBarProps) {
  const [draftThreshold, setDraftThreshold] = useState<number | null>(umbralPct);
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [hasValidatedThreshold, setHasValidatedThreshold] = useState<boolean>(false);

  const validateThreshold = (val: number | null): string | null => {
    if (val === null || Number.isNaN(val)) {
      return 'Ingresa un porcentaje entre 10% y 100%.';
    }
    if (val < 10 || val > 100) {
      return 'El umbral permitido debe estar entre 10% y 100%.';
    }
    return null;
  };

  const handleThresholdValueChange = (val: number | null) => {
    setDraftThreshold(val);
    if (hasValidatedThreshold) {
      const err = validateThreshold(val);
      setThresholdError(err);
      if (!err && val !== null) {
        onThresholdChange(val);
      }
    }
  };

  const handleThresholdBlur = () => {
    setHasValidatedThreshold(true);
    const err = validateThreshold(draftThreshold);
    setThresholdError(err);
    if (!err && draftThreshold !== null && draftThreshold !== umbralPct) {
      onThresholdChange(draftThreshold);
    }
  };

  const handleActionClick = () => {
    setHasValidatedThreshold(true);
    const err = validateThreshold(draftThreshold);
    setThresholdError(err);
    if (err) return;
    if (draftThreshold !== null && draftThreshold !== umbralPct) {
      onThresholdChange(draftThreshold);
    }
    onPrimaryAction();
  };

  const actionConfig = getContextualActionConfig(activeTab);

  return (
    <PageHeader
      title="Analítica Económica (TCO), Riesgo y Anomalías"
      subtitle="Evaluación de costo total de propiedad, matriz de riesgo 5×5, fallas recurrentes y telemetría."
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
      <Card className="border border-border shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-4 flex flex-col gap-1.5">
            <label
              htmlFor="analytics-scope-dropdown"
              className="text-xs font-semibold text-foreground"
            >
              Facultad / Laboratorio
            </label>
            <Dropdown
              inputId="analytics-scope-dropdown"
              value={ambitoId}
              options={scopes}
              optionLabel="label"
              optionValue="id"
              filter
              filterPlaceholder="Buscar ámbito..."
              placeholder="Seleccionar ámbito"
              disabled={isLoading || isAnalyzing}
              onChange={(e) => onScopeChange(String(e.value))}
              className="w-full min-h-[44px] text-base sm:text-sm"
            />
          </div>

          <div className="xl:col-span-3 flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-foreground">
              Rango temporal
            </span>
            <SelectButton
              value={rango}
              options={RANGE_OPTIONS}
              allowEmpty={false}
              disabled={isLoading || isAnalyzing}
              onChange={(e) => {
                if (e.value) onRangeChange(e.value as TimeRangeFilter);
              }}
              aria-label="Rango temporal de análisis"
              className="w-full flex"
              pt={{
                button: { className: 'flex-1 min-h-[44px] text-xs sm:text-sm justify-center' }
              }}
            />
          </div>

          <div className="xl:col-span-3 flex flex-col gap-1.5">
            <label
              htmlFor="analytics-threshold-input"
              className="text-xs font-semibold text-foreground"
            >
              Umbral costo / reposición (%)
            </label>
            <InputNumber
              inputId="analytics-threshold-input"
              value={draftThreshold}
              onValueChange={(e) => handleThresholdValueChange(e.value ?? null)}
              onBlur={handleThresholdBlur}
              suffix="%"
              min={10}
              max={100}
              showButtons
              disabled={isLoading || isAnalyzing}
              className="w-full"
              inputClassName={`w-full min-h-[44px] text-base sm:text-sm tabular-nums ${
                thresholdError ? 'p-invalid' : ''
              }`}
              aria-describedby={
                thresholdError ? 'analytics-threshold-error' : 'analytics-threshold-help'
              }
            />
            {thresholdError ? (
              <small
                id="analytics-threshold-error"
                role="alert"
                className="text-xs text-utility-error font-medium"
              >
                {thresholdError}
              </small>
            ) : (
              <small id="analytics-threshold-help" className="text-xs text-muted-foreground">
                Rango permitido: 10% a 100%.
              </small>
            )}
          </div>

          <div className="xl:col-span-2 flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-transparent select-none hidden xl:block">
              Acción
            </span>
            <Button
              type="button"
              label={actionConfig.label}
              icon={actionConfig.icon}
              loading={isAnalyzing}
              disabled={isLoading}
              onClick={handleActionClick}
              className="w-full min-h-[44px] justify-center whitespace-nowrap"
            />
          </div>
        </div>
      </Card>
    </PageHeader>
  );
}
