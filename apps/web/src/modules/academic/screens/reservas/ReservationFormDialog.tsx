'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { ensureSpanishPrimeLocale } from '../../lib/prime-locale';
import {
  AcademicField,
  UnsavedChangesDialog
} from '../../components/AcademicCommon';
import {
  useFieldValidation,
  useUnsavedChangesGuard
} from '../../lib/hooks';
import type {
  AcademicLabDTO,
  ReservaExtraordinariaDTO
} from '../../adapters/academic.adapter';

ensureSpanishPrimeLocale();

export interface ReservationFormDialogProps {
  visible: boolean;
  labs: AcademicLabDTO[];
  existingReservas: ReservaExtraordinariaDTO[];
  prefilledLabId?: string | null;
  loading: boolean;
  onHide: () => void;
  onSubmit: (payload: {
    laboratorioId: string;
    solicitanteNombre: string;
    escuela: string;
    motivo: string;
    fechaInicio: string;
    fechaFin: string;
    aforoRequerido: number;
  }) => Promise<void>;
}

type ResField =
  | 'laboratorioId'
  | 'solicitanteNombre'
  | 'escuela'
  | 'motivo'
  | 'fechaInicio'
  | 'fechaFin'
  | 'aforoRequerido';

export function ReservationFormDialog({
  visible,
  labs,
  existingReservas,
  prefilledLabId,
  loading,
  onHide,
  onSubmit
}: ReservationFormDialogProps) {
  const [laboratorioId, setLaboratorioId] = useState('');
  const [solicitanteNombre, setSolicitanteNombre] = useState('');
  const [escuela, setEscuela] = useState('EPIS');
  const [motivo, setMotivo] = useState('');
  const [fechaInicio, setFechaInicio] = useState<Date | null>(null);
  const [fechaFin, setFechaFin] = useState<Date | null>(null);
  const [aforoRequerido, setAforoRequerido] = useState<number>(12);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible && prefilledLabId) {
      setLaboratorioId(prefilledLabId);
    }
  }, [visible, prefilledLabId]);

  const selectedLab = labs.find((l) => l.id === laboratorioId);
  const isDirty = Boolean(
    laboratorioId ||
      solicitanteNombre.trim() ||
      motivo.trim() ||
      fechaInicio ||
      fechaFin
  );

  useUnsavedChangesGuard(visible && isDirty);

  const hasScheduleOverlap = Boolean(
    laboratorioId &&
      fechaInicio &&
      fechaFin &&
      fechaFin.getTime() > fechaInicio.getTime() &&
      existingReservas.some(
        (r) =>
          r.laboratorio_id === laboratorioId &&
          r.estado !== 'RECHAZADA' &&
          fechaInicio.getTime() < new Date(r.fecha_fin).getTime() &&
          fechaFin.getTime() > new Date(r.fecha_inicio).getTime()
      )
  );

  const validateField = useCallback(
    (field: ResField, value: unknown): string | undefined => {
      if (field === 'laboratorioId' && !value) {
        return 'Selecciona un laboratorio.';
      }
      if (field === 'solicitanteNombre' && String(value ?? '').trim().length < 4) {
        return 'Ingresa el nombre del docente o responsable solicitante.';
      }
      if (field === 'escuela' && String(value ?? '').trim().length < 2) {
        return 'Ingresa la escuela profesional.';
      }
      if (field === 'motivo' && String(value ?? '').trim().length < 5) {
        return 'Describe el motivo académico de la reserva.';
      }
      if (field === 'fechaInicio' && !(value instanceof Date)) {
        return 'Selecciona fecha y hora de inicio.';
      }
      if (field === 'fechaFin') {
        if (!(value instanceof Date)) return 'Selecciona fecha y hora de fin.';
        if (fechaInicio && value.getTime() <= fechaInicio.getTime()) {
          return 'La hora de fin debe ser posterior a la hora de inicio.';
        }
      }
      if (field === 'aforoRequerido') {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0) {
          return 'El aforo debe ser mayor a 0.';
        }
        if (selectedLab && n > selectedLab.capacidad_sala) {
          return `Supera la capacidad máxima de ${selectedLab.codigo} (${selectedLab.capacidad_sala} puestos).`;
        }
      }
      return undefined;
    },
    [fechaInicio, selectedLab]
  );

  const { errors, onBlur, onChange, validateAll, reset } =
    useFieldValidation<ResField>(validateField);

  const resetForm = () => {
    setLaboratorioId('');
    setSolicitanteNombre('');
    setEscuela('EPIS');
    setMotivo('');
    setFechaInicio(null);
    setFechaFin(null);
    setAforoRequerido(12);
    reset();
  };

  const requestClose = () => {
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      resetForm();
      onHide();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = validateAll({
      laboratorioId,
      solicitanteNombre,
      escuela,
      motivo,
      fechaInicio,
      fechaFin,
      aforoRequerido
    });
    if (!ok || hasScheduleOverlap || !fechaInicio || !fechaFin) return;

    await onSubmit({
      laboratorioId,
      solicitanteNombre,
      escuela,
      motivo,
      fechaInicio: fechaInicio.toISOString(),
      fechaFin: fechaFin.toISOString(),
      aforoRequerido
    });
    resetForm();
    onHide();
  };

  const labOptions = labs.map((l) => ({
    label: `${l.codigo} — ${l.nombre} (Cap: ${l.capacidad_sala})`,
    value: l.id
  }));

  return (
    <>
      <Dialog
        visible={visible}
        onHide={requestClose}
        header="Nueva Reserva Extraordinaria"
        dismissableMask={false}
        modal
        className="w-[95vw] max-w-[560px]"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={loading}
              onClick={requestClose}
              className="min-h-[44px]"
            />
            <Button
              type="submit"
              form="reservation-form"
              label="Registrar Reserva"
              loading={loading}
              disabled={hasScheduleOverlap}
              className="min-h-[44px]"
            />
          </div>
        }
      >
        <form
          id="reservation-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 pt-1"
        >
          {hasScheduleOverlap && (
            <Message
              severity="error"
              text="Traslape horario detectado: ya existe una reserva activa en esta sala para la franja elegida."
              className="w-full"
            />
          )}

          <AcademicField
            id="res-lab"
            label="Laboratorio"
            required
            error={errors.laboratorioId}
          >
            <Dropdown
              inputId="res-lab"
              value={laboratorioId}
              options={labOptions}
              filter
              filterPlaceholder="Buscar laboratorio..."
              placeholder="Seleccionar laboratorio"
              onChange={(e) => {
                const v = e.value as string;
                setLaboratorioId(v);
                onChange('laboratorioId', v);
              }}
              onBlur={() => onBlur('laboratorioId', laboratorioId)}
              className="w-full min-h-[44px] text-base md:text-sm"
            />
          </AcademicField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AcademicField
              id="res-solicitante"
              label="Docente / Solicitante"
              required
              error={errors.solicitanteNombre}
            >
              <InputText
                id="res-solicitante"
                value={solicitanteNombre}
                onChange={(e) => {
                  setSolicitanteNombre(e.target.value);
                  onChange('solicitanteNombre', e.target.value);
                }}
                onBlur={() => onBlur('solicitanteNombre', solicitanteNombre)}
                placeholder="Mg. Juan Pérez"
                className="w-full min-h-[44px] text-base md:text-sm"
              />
            </AcademicField>

            <AcademicField
              id="res-escuela"
              label="Escuela Profesional"
              required
              error={errors.escuela}
            >
              <InputText
                id="res-escuela"
                value={escuela}
                onChange={(e) => {
                  setEscuela(e.target.value);
                  onChange('escuela', e.target.value);
                }}
                onBlur={() => onBlur('escuela', escuela)}
                placeholder="EPIS / EPIQ / EPB"
                className="w-full min-h-[44px] text-base md:text-sm"
              />
            </AcademicField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AcademicField
              id="res-inicio"
              label="Inicio (24h)"
              required
              error={errors.fechaInicio}
            >
              <Calendar
                inputId="res-inicio"
                value={fechaInicio}
                onChange={(e) => {
                  const val = (e.value as Date | null) ?? null;
                  setFechaInicio(val);
                  onChange('fechaInicio', val);
                }}
                onBlur={() => onBlur('fechaInicio', fechaInicio)}
                showTime
                hourFormat="24"
                minDate={new Date()}
                dateFormat="dd/mm/yy"
                locale="es"
                inputClassName="min-h-[44px] text-base md:text-sm w-full tabular-nums"
                className="w-full"
              />
            </AcademicField>

            <AcademicField
              id="res-fin"
              label="Fin (24h)"
              required
              error={errors.fechaFin}
            >
              <Calendar
                inputId="res-fin"
                value={fechaFin}
                onChange={(e) => {
                  const val = (e.value as Date | null) ?? null;
                  setFechaFin(val);
                  onChange('fechaFin', val);
                }}
                onBlur={() => onBlur('fechaFin', fechaFin)}
                showTime
                hourFormat="24"
                minDate={fechaInicio ?? new Date()}
                dateFormat="dd/mm/yy"
                locale="es"
                inputClassName="min-h-[44px] text-base md:text-sm w-full tabular-nums"
                className="w-full"
              />
            </AcademicField>
          </div>

          <AcademicField
            id="res-aforo"
            label="Aforo requerido"
            required
            error={errors.aforoRequerido}
            hint={
              selectedLab
                ? `Capacidad máxima de ${selectedLab.codigo}: ${selectedLab.capacidad_sala} puestos`
                : undefined
            }
          >
            <InputNumber
              inputId="res-aforo"
              value={aforoRequerido}
              min={1}
              showButtons
              onValueChange={(e) => {
                const v = e.value ?? 0;
                setAforoRequerido(v);
                onChange('aforoRequerido', v);
              }}
              onBlur={() => onBlur('aforoRequerido', aforoRequerido)}
              inputClassName="min-h-[44px] text-base md:text-sm tabular-nums"
              className="w-full"
            />
          </AcademicField>

          <AcademicField
            id="res-motivo"
            label="Motivo de reserva extraordinaria"
            required
            error={errors.motivo}
          >
            <InputTextarea
              id="res-motivo"
              value={motivo}
              rows={2}
              onChange={(e) => {
                setMotivo(e.target.value);
                onChange('motivo', e.target.value);
              }}
              onBlur={() => onBlur('motivo', motivo)}
              placeholder="Ej. Recuperación de práctica calificada o taller ICPC..."
              className="w-full text-base md:text-sm"
            />
          </AcademicField>
        </form>
      </Dialog>

      <UnsavedChangesDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          resetForm();
          onHide();
        }}
      />
    </>
  );
}
