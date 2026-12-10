'use client';

import React, { useState } from 'react';
import { Dropdown } from 'primereact/dropdown';
import type { DropdownChangeEvent } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { SelectButton } from 'primereact/selectbutton';
import type { SelectButtonChangeEvent } from 'primereact/selectbutton';
import { Button } from 'primereact/button';
import {
  Award,
  Calendar,
  FileCheck2,
  GraduationCap
} from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import type {
  AccreditationSchoolDTO,
  AccreditationStandard,
  CanonicalRole
} from '@/modules/analytics/adapters/analytics.adapter';

export const ACADEMIC_PERIOD_REGEX = /^\d{4}-(I|II|0)$/;

export interface AccreditationScopeBarProps {
  role: CanonicalRole;
  userName: string;
  schools: AccreditationSchoolDTO[];
  selectedSchoolId: string | null;
  onSchoolChange: (schoolId: string) => void;
  period: string;
  onPeriodChange: (period: string) => void;
  periodError: string | null;
  onPeriodErrorChange: (err: string | null) => void;
  standard: AccreditationStandard;
  onStandardChange: (standard: AccreditationStandard) => void;
  onCompileDossier: () => void;
  isCompiling: boolean;
  hasBlockingPending?: boolean;
}

const STANDARD_OPTIONS: { label: string; value: AccreditationStandard }[] = [
  { label: 'SUNEDU', value: 'SUNEDU' },
  { label: 'ICACIT', value: 'ICACIT' },
  { label: 'AMBOS', value: 'AMBOS' }
];

export function validateAcademicPeriod(value: string): string | null {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) {
    return 'El período académico es obligatorio (ejemplo: 2026-II).';
  }
  if (!ACADEMIC_PERIOD_REGEX.test(trimmed)) {
    return 'Formato inválido. Usa YYYY-I, YYYY-II o YYYY-0 (ejemplo: 2026-II).';
  }
  return null;
}

export function AccreditationScopeBar({
  schools,
  selectedSchoolId,
  onSchoolChange,
  period,
  onPeriodChange,
  periodError,
  onPeriodErrorChange,
  standard,
  onStandardChange,
  onCompileDossier,
  isCompiling,
  hasBlockingPending = false
}: AccreditationScopeBarProps) {
  const [periodTouched, setPeriodTouched] = useState<boolean>(false);

  const handlePeriodBlur = () => {
    setPeriodTouched(true);
    onPeriodErrorChange(validateAcademicPeriod(period));
  };

  const handlePeriodInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value.toUpperCase();
    onPeriodChange(nextVal);
    if (periodTouched || periodError !== null) {
      onPeriodErrorChange(validateAcademicPeriod(nextVal));
    }
  };

  const canCompile =
    Boolean(selectedSchoolId) &&
    validateAcademicPeriod(period) === null &&
    !isCompiling &&
    !hasBlockingPending;

  return (
    <PageHeader
      testId="SCR-029"
      title="Dossier de Acreditación Universitaria"
      subtitle="Evaluación de indicadores SUNEDU CBC IV e ICACIT Criterio 6 con verificación SHA-256."
    >
      <div className="bg-card border border-border rounded-2xl p-5 grid grid-cols-1 md:grid-cols-8 xl:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 xl:col-span-4 flex flex-col gap-1.5 min-w-0">
          <label
            htmlFor="accreditation-school-dropdown"
            className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-brand-primary" aria-hidden="true" />
            <span>Programa académico (Escuela)</span>
          </label>
          <Dropdown
            inputId="accreditation-school-dropdown"
            value={selectedSchoolId}
            options={schools}
            optionLabel="nombre"
            optionValue="id"
            filter
            filterPlaceholder="Buscar escuela profesional..."
            placeholder="Selecciona un programa académico"
            onChange={(e: DropdownChangeEvent) => {
              if (typeof e.value === 'string') {
                onSchoolChange(e.value);
              }
            }}
            className="w-full min-h-[44px] text-base sm:text-sm"
            aria-label="Seleccionar programa académico"
          />
        </div>

        <div className="md:col-span-4 xl:col-span-2 flex flex-col gap-1.5 min-w-0">
          <label
            htmlFor="accreditation-period-input"
            className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-brand-primary" aria-hidden="true" />
            <span>Período académico</span>
          </label>
          <InputText
            id="accreditation-period-input"
            value={period}
            onChange={handlePeriodInput}
            onBlur={handlePeriodBlur}
            placeholder="2026-II"
            aria-invalid={periodError !== null}
            aria-describedby={periodError ? 'accreditation-period-error' : undefined}
            className={`w-full min-h-[44px] text-base sm:text-sm tabular-nums ${
              periodError ? 'p-invalid' : ''
            }`}
          />
          {periodError && (
            <small
              id="accreditation-period-error"
              role="alert"
              className="text-xs text-utility-error font-medium"
            >
              {periodError}
            </small>
          )}
        </div>

        <div className="md:col-span-4 xl:col-span-3 flex flex-col gap-1.5 min-w-0">
          <span
            id="accreditation-standard-label"
            className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5"
          >
            <Award className="w-3.5 h-3.5 text-brand-primary" aria-hidden="true" />
            <span>Estándar normativo</span>
          </span>
          <SelectButton
            value={standard}
            options={STANDARD_OPTIONS}
            optionLabel="label"
            optionValue="value"
            allowEmpty={false}
            onChange={(e: SelectButtonChangeEvent) => {
              if (e.value) {
                onStandardChange(e.value as AccreditationStandard);
              }
            }}
            aria-labelledby="accreditation-standard-label"
            className="min-h-[44px] text-base sm:text-sm"
          />
        </div>

        <div className="md:col-span-4 xl:col-span-3 flex flex-col items-stretch xl:items-end">
          <Button
            type="button"
            label={isCompiling ? 'Compilando Dossier...' : 'Compilar Dossier Completo'}
            icon={<FileCheck2 className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            loading={isCompiling}
            disabled={!canCompile}
            onClick={onCompileDossier}
            className="min-h-[44px] min-w-[44px] w-full xl:w-auto"
            aria-label="Compilar dossier completo de acreditación con hash SHA-256"
          />
        </div>
      </div>
    </PageHeader>
  );
}
