'use client';

/**
 * CMP-002 · PeriodAndScopeBar (SCR-012 · RF-069, RF-049).
 * Ejercicio fiscal (Dropdown editable, validación onBlur 2000–2100 y re-validación
 * onChange tras error) + laboratorio (Dropdown con filtro) + SelectButton de 5
 * estados de discrepancia (scroll horizontal táctil en móvil).
 */
import React, { useEffect, useId, useState } from 'react';
import { Dropdown } from 'primereact/dropdown';
import { SelectButton } from 'primereact/selectbutton';
import type { FiltroDiscrepancia, LaboratorioRefDTO } from '../adapters/assets-ops.types';
import { FILTRO_OPCIONES } from './reconciliation-visual';

export const AMBITO_INSTITUCIONAL = 'INST';

export interface PeriodAndScopeBarProps {
  ejercicio: number;
  ejerciciosSugeridos: number[];
  onEjercicioChange: (value: number) => void;
  laboratorioId: string | null;
  laboratorios: LaboratorioRefDTO[];
  laboratoriosLoading: boolean;
  onLaboratorioChange: (value: string | null) => void;
  tipo: FiltroDiscrepancia;
  onTipoChange: (value: FiltroDiscrepancia) => void;
  /** Deshabilita el filtro de tipo cuando no hay conteo cargado. */
  tipoDisabled?: boolean;
}

function validarEjercicio(raw: string): string | null {
  const v = raw.trim();
  if (!v) return 'Ingresa el ejercicio fiscal.';
  if (!/^\d{4}$/.test(v)) return 'El ejercicio fiscal debe tener 4 dígitos.';
  const n = Number(v);
  if (n < 2000 || n > 2100) return 'El ejercicio fiscal debe estar entre 2000 y 2100.';
  return null;
}

export function PeriodAndScopeBar({
  ejercicio,
  ejerciciosSugeridos,
  onEjercicioChange,
  laboratorioId,
  laboratorios,
  laboratoriosLoading,
  onLaboratorioChange,
  tipo,
  onTipoChange,
  tipoDisabled
}: PeriodAndScopeBarProps) {
  const baseId = useId();
  const yearId = `${baseId}-ejercicio`;
  const labId = `${baseId}-laboratorio`;
  const tipoLabelId = `${baseId}-tipo`;
  const [draft, setDraft] = useState(String(ejercicio));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(String(ejercicio));
  }, [ejercicio]);

  const yearOptions = ejerciciosSugeridos.map((y) => ({ label: String(y), value: String(y) }));
  const labOptions = [
    { label: 'Institucional (todos los laboratorios)', value: AMBITO_INSTITUCIONAL },
    ...laboratorios.map((l) => ({ label: `${l.codigo_sala} · ${l.nombre_lab}`, value: l.id }))
  ];

  const commit = (raw: string) => {
    const message = validarEjercicio(raw);
    setError(message);
    if (!message && Number(raw) !== ejercicio) onEjercicioChange(Number(raw));
  };

  return (
    <section
      aria-label="Período y ámbito de la conciliación"
      className="z-20 rounded-brand border border-gray-200 bg-card p-4 shadow-card md:sticky md:top-0"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-8 xl:grid-cols-12">
        <div className="flex flex-col gap-1.5 md:col-span-2">
          <label htmlFor={yearId} className="text-sm font-medium text-gray-800">
            Ejercicio fiscal <span className="text-utility-error" aria-hidden="true">*</span>
          </label>
          <Dropdown
            inputId={yearId}
            editable
            value={draft}
            options={yearOptions}
            onChange={(e) => {
              const next = String(e.value ?? '');
              setDraft(next);
              const fromList = yearOptions.some((o) => o.value === next);
              if (fromList) commit(next);
              else if (error) setError(validarEjercicio(next));
            }}
            onBlur={() => commit(draft)}
            invalid={Boolean(error)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${yearId}-error` : `${yearId}-help`}
            className="min-h-[44px] w-full [&_input]:text-base md:[&_input]:text-sm tabular-nums"
            placeholder="AAAA"
          />
          {error ? (
            <small id={`${yearId}-error`} className="text-utility-error" role="alert">
              {error}
            </small>
          ) : (
            <small id={`${yearId}-help`} className="text-gray-600">
              Elige o escribe un año (2000–2100).
            </small>
          )}
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-6 xl:col-span-4">
          <label htmlFor={labId} className="text-sm font-medium text-gray-800">
            Ámbito
          </label>
          <Dropdown
            inputId={labId}
            value={laboratorioId ?? AMBITO_INSTITUCIONAL}
            options={labOptions}
            onChange={(e) => onLaboratorioChange(e.value === AMBITO_INSTITUCIONAL ? null : (e.value as string))}
            filter
            filterBy="label"
            filterPlaceholder="Buscar laboratorio"
            emptyFilterMessage="Sin laboratorios que coincidan"
            loading={laboratoriosLoading}
            className="min-h-[44px] w-full text-base md:text-sm"
            panelClassName="max-w-[95vw]"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 md:col-span-8 xl:col-span-6">
          <span id={tipoLabelId} className="text-sm font-medium text-gray-800">
            Resultado del cruce
          </span>
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <SelectButton
              value={tipo}
              options={FILTRO_OPCIONES}
              onChange={(e) => {
                if (e.value) onTipoChange(e.value as FiltroDiscrepancia);
              }}
              allowEmpty={false}
              disabled={tipoDisabled}
              aria-labelledby={tipoLabelId}
              className="flex w-max [&_.p-button]:min-h-[44px] [&_.p-button]:whitespace-nowrap [&_.p-button]:text-sm"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
