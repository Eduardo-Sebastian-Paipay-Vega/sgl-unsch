'use client';

import React, { useState } from 'react';
import { Card } from 'primereact/card';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { MultiSelect } from 'primereact/multiselect';
import { Button } from 'primereact/button';
import { Filter, Play, RotateCcw } from 'lucide-react';
import type {
  ReportTemplateType,
  ScopeOptionDTO
} from '@/modules/analytics/adapters/analytics.adapter';

export interface ReportFilterValues {
  dateRange: [Date | null, Date | null] | null;
  ambitoId: string;
  categorias: string[];
  estados: string[];
}

export interface ReportFilterBuilderProps {
  tipoReporte: ReportTemplateType | null;
  scopes: ScopeOptionDTO[];
  values: ReportFilterValues;
  isPreviewLoading: boolean;
  onChange: (next: ReportFilterValues) => void;
  onPreview: () => void;
  onReset: () => void;
}

const CATEGORY_OPTIONS_BY_TEMPLATE: Record<
  ReportTemplateType,
  { label: string; value: string }[]
> = {
  INVENTARIO: [
    { label: 'Estaciones PC / Workstations', value: 'PC' },
    { label: 'Servidores y Racks', value: 'SERVIDOR' },
    { label: 'Redes y Conectividad', value: 'RED' },
    { label: 'Instrumental de Laboratorio', value: 'INSTRUMENTAL' }
  ],
  INCIDENCIAS: [
    { label: 'Hardware', value: 'HARDWARE' },
    { label: 'Software / Licencias', value: 'SOFTWARE' },
    { label: 'Conectividad / Red', value: 'RED' },
    { label: 'Climatización / Energía', value: 'INFRAESTRUCTURA' }
  ],
  MANTENIMIENTOS: [
    { label: 'Preventivo Programado', value: 'PREVENTIVO' },
    { label: 'Correctivo', value: 'CORRECTIVO' },
    { label: 'Calibración Metrológica', value: 'CALIBRACION' }
  ],
  DEPRECIACION: [
    { label: 'Cómputo TI (4 años)', value: 'TI_4' },
    { label: 'Redes y Telecom (5 años)', value: 'RED_5' },
    { label: 'Instrumental Científico (10 años)', value: 'INS_10' }
  ]
};

const STATE_OPTIONS_BY_TEMPLATE: Record<
  ReportTemplateType,
  { label: string; value: string }[]
> = {
  INVENTARIO: [
    { label: 'Operativo', value: 'OPERATIVO' },
    { label: 'En falla', value: 'EN_FALLA' },
    { label: 'En mantenimiento', value: 'EN_MANTENIMIENTO' },
    { label: 'Prestado', value: 'PRESTADO' }
  ],
  INCIDENCIAS: [
    { label: 'Registrada', value: 'REGISTRADA' },
    { label: 'Asignada', value: 'ASIGNADA' },
    { label: 'En diagnóstico', value: 'EN_DIAGNOSTICO' },
    { label: 'En atención', value: 'EN_ATENCION' },
    { label: 'Resuelta', value: 'RESUELTA' },
    { label: 'Cerrada', value: 'CERRADA' }
  ],
  MANTENIMIENTOS: [
    { label: 'Exitoso', value: 'EXITOSO' },
    { label: 'Fallido', value: 'FALLIDO' },
    { label: 'Reprogramado', value: 'REPROGRAMADO' }
  ],
  DEPRECIACION: [
    { label: 'Vigente', value: 'VIGENTE' },
    { label: 'Depreciado (Saldo S/ 1.00)', value: 'DEPRECIADO' }
  ]
};

export function ReportFilterBuilder({
  tipoReporte,
  scopes,
  values,
  isPreviewLoading,
  onChange,
  onPreview,
  onReset
}: ReportFilterBuilderProps) {
  const [dateError, setDateError] = useState<string | null>(null);
  const [hasValidatedDate, setHasValidatedDate] = useState<boolean>(false);

  const validateDateRange = (
    range: [Date | null, Date | null] | null
  ): string | null => {
    if (!range || !range[0] || !range[1]) {
      return 'Selecciona fecha de inicio y fecha de fin.';
    }
    const start = new Date(range[0].getFullYear(), range[0].getMonth(), range[0].getDate());
    const end = new Date(range[1].getFullYear(), range[1].getMonth(), range[1].getDate());
    if (end < start) {
      return 'La fecha de fin debe ser mayor o igual a la fecha de inicio.';
    }
    return null;
  };

  const handleDateChange = (rawValue: unknown) => {
    const nextRange = Array.isArray(rawValue)
      ? ([rawValue[0] ?? null, rawValue[1] ?? null] as [Date | null, Date | null])
      : null;
    onChange({ ...values, dateRange: nextRange });
    if (hasValidatedDate) {
      setDateError(validateDateRange(nextRange));
    }
  };

  const handleDateBlur = () => {
    setHasValidatedDate(true);
    setDateError(validateDateRange(values.dateRange));
  };

  const handlePreviewClick = () => {
    setHasValidatedDate(true);
    const err = validateDateRange(values.dateRange);
    setDateError(err);
    if (err || !tipoReporte) return;
    onPreview();
  };

  const activeTemplate: ReportTemplateType = tipoReporte ?? 'INVENTARIO';
  const categoryOptions = CATEGORY_OPTIONS_BY_TEMPLATE[activeTemplate];
  const stateOptions = STATE_OPTIONS_BY_TEMPLATE[activeTemplate];

  return (
    <Card className="border border-border shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-brand-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-foreground">
            2. Parámetros y filtros multicriterio
          </h2>
        </div>
        <Button
          type="button"
          text
          size="small"
          label="Limpiar"
          icon={<RotateCcw className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          onClick={() => {
            setDateError(null);
            setHasValidatedDate(false);
            onReset();
          }}
          disabled={isPreviewLoading}
          className="min-h-[44px]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-4 flex flex-col gap-1.5">
          <label
            htmlFor="report-date-range"
            className="text-xs font-semibold text-foreground"
          >
            Rango de fechas <span className="text-utility-error">*</span>
          </label>
          <Calendar
            inputId="report-date-range"
            value={values.dateRange ?? undefined}
            onChange={(e) => handleDateChange(e.value)}
            onBlur={handleDateBlur}
            selectionMode="range"
            readOnlyInput
            hideOnRangeSelection
            dateFormat="dd/mm/yy"
            placeholder="Seleccionar inicio — fin"
            showButtonBar
            disabled={isPreviewLoading}
            className="w-full"
            inputClassName={`w-full min-h-[44px] text-base sm:text-sm tabular-nums ${
              dateError ? 'p-invalid' : ''
            }`}
            aria-describedby={dateError ? 'report-date-error' : 'report-date-help'}
          />
          {dateError ? (
            <small
              id="report-date-error"
              role="alert"
              className="text-xs text-utility-error font-medium"
            >
              {dateError}
            </small>
          ) : (
            <small id="report-date-help" className="text-xs text-muted-foreground">
              Acota el período para optimizar la consulta síncrona.
            </small>
          )}
        </div>

        <div className="xl:col-span-3 flex flex-col gap-1.5">
          <label
            htmlFor="report-scope-dropdown"
            className="text-xs font-semibold text-foreground"
          >
            Ámbito (Facultad / Laboratorio)
          </label>
          <Dropdown
            inputId="report-scope-dropdown"
            value={values.ambitoId}
            options={scopes}
            optionLabel="label"
            optionValue="id"
            filter
            filterPlaceholder="Buscar ámbito..."
            placeholder="Seleccionar ámbito"
            disabled={isPreviewLoading}
            onChange={(e) => onChange({ ...values, ambitoId: String(e.value) })}
            className="w-full min-h-[44px] text-base sm:text-sm"
          />
        </div>

        <div className="xl:col-span-2 flex flex-col gap-1.5">
          <label
            htmlFor="report-categories-select"
            className="text-xs font-semibold text-foreground"
          >
            Categorías
          </label>
          <MultiSelect
            inputId="report-categories-select"
            value={values.categorias}
            options={categoryOptions}
            optionLabel="label"
            optionValue="value"
            placeholder="Todas"
            maxSelectedLabels={1}
            selectedItemsLabel="{0} selec."
            disabled={isPreviewLoading || !tipoReporte}
            onChange={(e) =>
              onChange({
                ...values,
                categorias: Array.isArray(e.value) ? (e.value as string[]) : []
              })
            }
            className="w-full min-h-[44px] text-base sm:text-sm"
          />
        </div>

        <div className="xl:col-span-3 flex flex-col gap-1.5">
          <label
            htmlFor="report-states-select"
            className="text-xs font-semibold text-foreground"
          >
            Estados
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <MultiSelect
              inputId="report-states-select"
              value={values.estados}
              options={stateOptions}
              optionLabel="label"
              optionValue="value"
              placeholder="Todos"
              maxSelectedLabels={1}
              selectedItemsLabel="{0} selec."
              disabled={isPreviewLoading || !tipoReporte}
              onChange={(e) =>
                onChange({
                  ...values,
                  estados: Array.isArray(e.value) ? (e.value as string[]) : []
                })
              }
              className="w-full min-h-[44px] text-base sm:text-sm"
            />
            <Button
              type="button"
              outlined
              label="Previsualizar"
              icon={<Play className="w-4 h-4 mr-1.5" aria-hidden="true" />}
              loading={isPreviewLoading}
              disabled={!tipoReporte}
              onClick={handlePreviewClick}
              className="min-h-[44px] shrink-0 whitespace-nowrap"
            />
          </div>
        </div>
      </div>
    </Card>
  );
}
