'use client';

import React, { useCallback, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { RadioButton } from 'primereact/radiobutton';
import { Calendar } from 'primereact/calendar';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { ensureSpanishPrimeLocale } from '../../lib/prime-locale';
import { AcademicField } from '../../components/AcademicCommon';
import { useFieldValidation } from '../../lib/hooks';
import type { OpenLabAvailabilityDTO } from '../../adapters/academic.adapter';

ensureSpanishPrimeLocale();

export interface ReserveTurnDialogProps {
  lab: OpenLabAvailabilityDTO | null;
  loading: boolean;
  onHide: () => void;
  onSubmit: (payload: {
    laboratorioId: string;
    codigoEstudiante: string;
    nombreEstudiante: string;
    fechaInicio: string;
    duracionHoras: 1 | 2;
  }) => Promise<void>;
}

type TurnField = 'codigoEstudiante' | 'nombreEstudiante' | 'fechaInicio';

export function ReserveTurnDialog({
  lab,
  loading,
  onHide,
  onSubmit
}: ReserveTurnDialogProps) {
  const [duracionHoras, setDuracionHoras] = useState<1 | 2>(1);
  const [codigoEstudiante, setCodigoEstudiante] = useState('');
  const [nombreEstudiante, setNombreEstudiante] = useState('');
  const [fechaInicio, setFechaInicio] = useState<Date | null>(() => new Date());

  const validateField = useCallback(
    (field: TurnField, value: unknown): string | undefined => {
      if (field === 'codigoEstudiante') {
        if (!/^\d{6,10}$/.test(String(value ?? '').trim())) {
          return 'Ingresa un código universitario válido (6 a 10 dígitos).';
        }
      }
      if (field === 'nombreEstudiante') {
        if (String(value ?? '').trim().length < 5) {
          return 'Ingresa los apellidos y nombres del estudiante.';
        }
      }
      if (field === 'fechaInicio' && !(value instanceof Date)) {
        return 'Selecciona fecha y hora de inicio del turno.';
      }
      return undefined;
    },
    []
  );

  const { errors, onBlur, onChange, validateAll, reset } =
    useFieldValidation<TurnField>(validateField);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lab) return;
    const ok = validateAll({
      codigoEstudiante,
      nombreEstudiante,
      fechaInicio
    });
    if (!ok || !fechaInicio) return;

    await onSubmit({
      laboratorioId: lab.laboratorio_id,
      codigoEstudiante: codigoEstudiante.trim(),
      nombreEstudiante: nombreEstudiante.trim(),
      fechaInicio: fechaInicio.toISOString(),
      duracionHoras
    });
    setCodigoEstudiante('');
    setNombreEstudiante('');
    reset();
    onHide();
  };

  return (
    <Dialog
      visible={Boolean(lab)}
      onHide={onHide}
      header={lab ? `Reservar Turno · ${lab.codigo}` : 'Reservar Turno'}
      dismissableMask={false}
      modal
      className="w-[95vw] max-w-[400px]"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            label="Cancelar"
            outlined
            disabled={loading}
            onClick={onHide}
            className="min-h-[48px]"
          />
          <Button
            type="submit"
            form="open-lab-turn-form"
            label="Confirmar Turno"
            loading={loading}
            className="min-h-[48px]"
          />
        </div>
      }
    >
      <form
        id="open-lab-turn-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 pt-1"
      >
        <AcademicField
          id="ol-codigo"
          label="Código de estudiante (supervisado)"
          required
          error={errors.codigoEstudiante}
        >
          <InputText
            id="ol-codigo"
            value={codigoEstudiante}
            onChange={(e) => {
              setCodigoEstudiante(e.target.value);
              onChange('codigoEstudiante', e.target.value);
            }}
            onBlur={() => onBlur('codigoEstudiante', codigoEstudiante)}
            placeholder="Ej. 20230188"
            className="w-full min-h-[48px] text-base md:text-sm tabular-nums"
          />
        </AcademicField>

        <AcademicField
          id="ol-nombre"
          label="Apellidos y nombres"
          required
          error={errors.nombreEstudiante}
        >
          <InputText
            id="ol-nombre"
            value={nombreEstudiante}
            onChange={(e) => {
              setNombreEstudiante(e.target.value);
              onChange('nombreEstudiante', e.target.value);
            }}
            onBlur={() => onBlur('nombreEstudiante', nombreEstudiante)}
            placeholder="Ej. Huamán Soto, Luis Miguel"
            className="w-full min-h-[48px] text-base md:text-sm"
          />
        </AcademicField>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Duración del turno libre
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <label
              htmlFor="duracion-1h"
              className="flex items-center gap-2 border border-border rounded-xl px-3 min-h-[48px] cursor-pointer hover:border-brand-primary"
            >
              <RadioButton
                inputId="duracion-1h"
                name="duracionHoras"
                value={1}
                checked={duracionHoras === 1}
                onChange={() => setDuracionHoras(1)}
              />
              <span className="text-sm font-medium">1 hora</span>
            </label>
            <label
              htmlFor="duracion-2h"
              className="flex items-center gap-2 border border-border rounded-xl px-3 min-h-[48px] cursor-pointer hover:border-brand-primary"
            >
              <RadioButton
                inputId="duracion-2h"
                name="duracionHoras"
                value={2}
                checked={duracionHoras === 2}
                onChange={() => setDuracionHoras(2)}
              />
              <span className="text-sm font-medium">2 horas</span>
            </label>
          </div>
        </fieldset>

        <AcademicField
          id="ol-inicio"
          label="Fecha y hora de inicio (24h)"
          required
          error={errors.fechaInicio}
        >
          <Calendar
            inputId="ol-inicio"
            value={fechaInicio}
            onChange={(e) => {
              const v = (e.value as Date | null) ?? null;
              setFechaInicio(v);
              onChange('fechaInicio', v);
            }}
            onBlur={() => onBlur('fechaInicio', fechaInicio)}
            showTime
            hourFormat="24"
            minDate={new Date()}
            dateFormat="dd/mm/yy"
            locale="es"
            inputClassName="min-h-[48px] text-base md:text-sm w-full tabular-nums"
            className="w-full"
          />
        </AcademicField>
      </form>
    </Dialog>
  );
}
