'use client';

import React, { useCallback, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { InputTextarea } from 'primereact/inputtextarea';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import {
  AcademicField,
  UnsavedChangesDialog
} from '../../components/AcademicCommon';
import {
  useFieldValidation,
  useUnsavedChangesGuard
} from '../../lib/hooks';
import type { HighEndEquipmentDTO } from '../../adapters/academic.adapter';

export interface ExperimentRunDialogProps {
  visible: boolean;
  equipments: HighEndEquipmentDTO[];
  loading: boolean;
  onHide: () => void;
  onSubmit: (payload: {
    activoId: string;
    codigoProyectoVri: string;
    investigadorPrincipal: string;
    fechaCorrida: string;
    horasUso: number;
    temperaturaC: number;
    humedadRelativa: number;
    calibracionVerificada: boolean;
    observaciones: string;
  }) => Promise<void>;
}

type RunField =
  | 'activoId'
  | 'codigoProyectoVri'
  | 'investigadorPrincipal'
  | 'horasUso'
  | 'observaciones';

export function ExperimentRunDialog({
  visible,
  equipments,
  loading,
  onHide,
  onSubmit
}: ExperimentRunDialogProps) {
  const [activoId, setActivoId] = useState('');
  const [codigoProyectoVri, setCodigoProyectoVri] = useState('');
  const [investigadorPrincipal, setInvestigadorPrincipal] = useState('');
  const [horasUso, setHorasUso] = useState<number>(2);
  const [temperaturaC, setTemperaturaC] = useState<number>(20.5);
  const [humedadRelativa, setHumedadRelativa] = useState<number>(45);
  const [calibracionVerificada, setCalibracionVerificada] = useState(true);
  const [observaciones, setObservaciones] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty = Boolean(
    activoId ||
      codigoProyectoVri.trim() ||
      investigadorPrincipal.trim() ||
      observaciones.trim()
  );

  useUnsavedChangesGuard(visible && isDirty);

  const validateField = useCallback(
    (field: RunField, value: unknown): string | undefined => {
      if (field === 'activoId' && !value) {
        return 'Selecciona el equipo científico utilizado.';
      }
      if (field === 'codigoProyectoVri') {
        const val = String(value ?? '').trim();
        if (!/^VRI-UNSCH-\d{4}-\d{2,4}$/i.test(val)) {
          return 'Usa el formato VRI-UNSCH-YYYY-NNN (ej. VRI-UNSCH-2026-041).';
        }
      }
      if (field === 'investigadorPrincipal') {
        if (String(value ?? '').trim().length < 5) {
          return 'Ingresa el nombre del investigador principal.';
        }
      }
      if (field === 'horasUso') {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0) {
          return 'Las horas de uso deben ser mayores a 0.';
        }
      }
      if (field === 'observaciones') {
        if (String(value ?? '').trim().length < 8) {
          return 'Registra las observaciones técnicas (mínimo 8 caracteres).';
        }
      }
      return undefined;
    },
    []
  );

  const { errors, onBlur, onChange, validateAll, reset } =
    useFieldValidation<RunField>(validateField);

  const resetForm = () => {
    setActivoId('');
    setCodigoProyectoVri('');
    setInvestigadorPrincipal('');
    setHorasUso(2);
    setTemperaturaC(20.5);
    setHumedadRelativa(45);
    setCalibracionVerificada(true);
    setObservaciones('');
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
      activoId,
      codigoProyectoVri,
      investigadorPrincipal,
      horasUso,
      observaciones
    });
    if (!ok) return;

    await onSubmit({
      activoId,
      codigoProyectoVri,
      investigadorPrincipal,
      fechaCorrida: new Date().toISOString(),
      horasUso,
      temperaturaC,
      humedadRelativa,
      calibracionVerificada,
      observaciones
    });
    resetForm();
    onHide();
  };

  const equipmentOptions = equipments.map((e) => ({
    label: `${e.codigo_patrimonial} · ${e.nombre}`,
    value: e.id
  }));

  return (
    <>
      <Dialog
        visible={visible}
        onHide={requestClose}
        header="Registrar Corrida Experimental"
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
              form="experiment-run-form"
              label="Guardar Corrida"
              loading={loading}
              className="min-h-[44px]"
            />
          </div>
        }
      >
        <form
          id="experiment-run-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 pt-1"
        >
          <AcademicField
            id="run-activo"
            label="Equipo Científico de Alta Gama"
            required
            error={errors.activoId}
          >
            <Dropdown
              inputId="run-activo"
              value={activoId}
              options={equipmentOptions}
              filter
              filterPlaceholder="Buscar equipo..."
              placeholder="Seleccionar equipo"
              onChange={(e) => {
                const v = e.value as string;
                setActivoId(v);
                onChange('activoId', v);
              }}
              onBlur={() => onBlur('activoId', activoId)}
              className="w-full min-h-[44px] text-base md:text-sm"
            />
          </AcademicField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AcademicField
              id="run-vri"
              label="Código Proyecto VRI-UNSCH"
              required
              error={errors.codigoProyectoVri}
            >
              <InputText
                id="run-vri"
                value={codigoProyectoVri}
                onChange={(e) => {
                  setCodigoProyectoVri(e.target.value);
                  onChange('codigoProyectoVri', e.target.value);
                }}
                onBlur={() => onBlur('codigoProyectoVri', codigoProyectoVri)}
                placeholder="VRI-UNSCH-2026-041"
                className="w-full min-h-[44px] text-base md:text-sm font-mono tabular-nums"
              />
            </AcademicField>

            <AcademicField
              id="run-investigador"
              label="Investigador Principal"
              required
              error={errors.investigadorPrincipal}
            >
              <InputText
                id="run-investigador"
                value={investigadorPrincipal}
                onChange={(e) => {
                  setInvestigadorPrincipal(e.target.value);
                  onChange('investigadorPrincipal', e.target.value);
                }}
                onBlur={() =>
                  onBlur('investigadorPrincipal', investigadorPrincipal)
                }
                placeholder="Dra. Marisol Mendoza"
                className="w-full min-h-[44px] text-base md:text-sm"
              />
            </AcademicField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <AcademicField
              id="run-horas"
              label="Horas de uso"
              required
              error={errors.horasUso}
            >
              <InputNumber
                inputId="run-horas"
                value={horasUso}
                min={0.5}
                step={0.5}
                minFractionDigits={1}
                maxFractionDigits={2}
                onValueChange={(e) => {
                  const v = e.value ?? 0;
                  setHorasUso(v);
                  onChange('horasUso', v);
                }}
                onBlur={() => onBlur('horasUso', horasUso)}
                inputClassName="min-h-[44px] text-base md:text-sm tabular-nums w-full"
                className="w-full"
              />
            </AcademicField>

            <AcademicField id="run-temp" label="Temp. (°C)">
              <InputNumber
                inputId="run-temp"
                value={temperaturaC}
                minFractionDigits={1}
                maxFractionDigits={1}
                onValueChange={(e) => setTemperaturaC(e.value ?? 20)}
                inputClassName="min-h-[44px] text-base md:text-sm tabular-nums w-full"
                className="w-full"
              />
            </AcademicField>

            <AcademicField id="run-hr" label="Humedad (%)">
              <InputNumber
                inputId="run-hr"
                value={humedadRelativa}
                min={10}
                max={95}
                onValueChange={(e) => setHumedadRelativa(e.value ?? 45)}
                inputClassName="min-h-[44px] text-base md:text-sm tabular-nums w-full"
                className="w-full"
              />
            </AcademicField>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              inputId="run-calibracion"
              checked={calibracionVerificada}
              onChange={(e) => setCalibracionVerificada(Boolean(e.checked))}
            />
            <label
              htmlFor="run-calibracion"
              className="text-sm text-foreground cursor-pointer"
            >
              Calibración previa verificada conforme a bitácora del equipo
            </label>
          </div>

          <AcademicField
            id="run-obs"
            label="Observaciones y parámetros técnicos"
            required
            error={errors.observaciones}
          >
            <InputTextarea
              id="run-obs"
              value={observaciones}
              rows={3}
              onChange={(e) => {
                setObservaciones(e.target.value);
                onChange('observaciones', e.target.value);
              }}
              onBlur={() => onBlur('observaciones', observaciones)}
              placeholder="Condiciones de corrida, longitud de onda, muestras analizadas..."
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
