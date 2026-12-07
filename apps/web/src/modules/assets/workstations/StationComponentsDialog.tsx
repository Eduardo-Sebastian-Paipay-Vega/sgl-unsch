'use client';

/**
 * CMP-005 StationComponentsDialog (SCR-016 · RF-053 · R3 · CU-ACT-53).
 * Configura el puesto, vincula el activo de cómputo y edita componentes.
 * Solo RESPONSABLE_LAB y ADMIN (el padre no lo monta para otros roles).
 * Validación onBlur + onChange tras error; conserva valores ante fallo de red.
 */
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import type { Toast } from 'primereact/toast';
import { workstationsTelemetryAdapter } from '../adapters/workstations-telemetry.adapter';
import { isAdapterError } from '../adapters/adapter-core';
import type {
  CondicionPuesto,
  ConfigurarEstacionInput,
  TelemetriaEstacionDTO
} from '../adapters/workstations-telemetry.types';
import { ErrorPanel, FormField, ReleaseNote, describedBy, showErrorToast } from '../ops-shared/components';
import { useAsyncQuery, useFieldValidation, useUnsavedChangesGuard } from '../ops-shared/hooks';
import { DiscardChangesDialog } from '../contracts/DiscardChangesDialog';

type Field = 'condicion' | 'activo_id' | 'monitor_codigo' | 'perifericos';
const FIELDS: readonly Field[] = ['condicion', 'activo_id', 'monitor_codigo', 'perifericos'];

interface FormState {
  condicion: CondicionPuesto;
  activo_id: string | null;
  monitor_codigo: string;
  perifericos: string;
}

const CONDICION_OPTIONS: Array<{ label: string; value: CondicionPuesto }> = [
  { label: 'Habilitado', value: 'HABILITADO' },
  { label: 'Inhabilitado', value: 'INHABILITADO' }
];

const INPUT_CLASS = 'min-h-[48px] w-full text-base md:min-h-[44px] md:text-sm';

function fromDTO(t: TelemetriaEstacionDTO | null): FormState {
  return {
    condicion: t?.condicion ?? 'HABILITADO',
    activo_id: t?.activo?.id ?? null,
    monitor_codigo: t?.componentes.monitor_codigo ?? '',
    perifericos: t?.componentes.perifericos ?? ''
  };
}

export function StationComponentsDialog({
  visible,
  laboratorioId,
  estacion,
  toast,
  onHide,
  onSaved
}: {
  visible: boolean;
  laboratorioId: string;
  estacion: TelemetriaEstacionDTO | null;
  toast: React.RefObject<Toast | null>;
  onHide: () => void;
  onSaved: (dto: TelemetriaEstacionDTO) => void;
}) {
  const uid = useId();
  const id = (f: Field) => `${uid}-${f}`;
  const [form, setForm] = useState<FormState>(() => fromDTO(estacion));
  const [initial, setInitial] = useState(() => JSON.stringify(fromDTO(estacion)));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const formRef = useRef(form);
  formRef.current = form;

  const activos = useAsyncQuery((signal) => workstationsTelemetryAdapter.listarActivosComputo(laboratorioId, signal), [laboratorioId, visible], {
    enabled: visible
  });

  useEffect(() => {
    if (!visible) return;
    const s = fromDTO(estacion);
    setForm(s);
    setInitial(JSON.stringify(s));
    setSubmitError(null);
    setServerErrors({});
  }, [visible, estacion]);

  const { errors, onBlur, onChangeRevalidate, validateAll, reset } = useFieldValidation<Field>((field) => {
    const f = formRef.current;
    switch (field) {
      case 'condicion':
        return f.condicion ? null : 'Seleccione la condición del puesto.';
      case 'activo_id':
        return f.condicion === 'HABILITADO' && !f.activo_id ? 'Un puesto habilitado requiere un equipo de cómputo vinculado.' : null;
      case 'monitor_codigo': {
        const v = f.monitor_codigo.trim();
        return v && !/^[A-Z0-9][A-Z0-9-]{2,49}$/.test(v) ? 'Use el código institucional en mayúsculas (3–50 caracteres: letras, dígitos y guiones).' : null;
      }
      case 'perifericos':
        return f.perifericos.trim().length > 200 ? 'Máximo 200 caracteres.' : null;
    }
  });

  const isDirty = visible && JSON.stringify(form) !== initial;
  useUnsavedChangesGuard(isDirty);
  const errorOf = (f: Field) => errors[f] ?? serverErrors[f];

  function update<K extends Field>(field: K, value: FormState[K]) {
    formRef.current = { ...formRef.current, [field]: value };
    setForm(formRef.current);
    setServerErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    onChangeRevalidate(field);
    if (field === 'condicion') onChangeRevalidate('activo_id');
  }

  function close(force = false) {
    if (isSubmitting) return;
    if (!force && isDirty) {
      setConfirmDiscard(true);
      return;
    }
    reset();
    onHide();
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!estacion || isSubmitting) return;
    if (!validateAll(FIELDS)) return;
    const f = formRef.current;
    const input: ConfigurarEstacionInput = {
      condicion: f.condicion,
      activo_id: f.activo_id,
      monitor_codigo: f.monitor_codigo.trim() || null,
      perifericos: f.perifericos.trim() || null
    };
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const dto = await workstationsTelemetryAdapter.configurarEstacion(estacion.puesto_id, input);
      reset();
      onSaved(dto);
    } catch (error) {
      if (isAdapterError(error) && error.field && (FIELDS as readonly string[]).includes(error.field)) {
        setServerErrors({ [error.field as Field]: error.message });
      } else {
        setSubmitError(isAdapterError(error) ? error.message : 'No se pudo guardar la configuración.');
      }
      showErrorToast(toast, error, 'No se pudo configurar el puesto');
    } finally {
      setIsSubmitting(false);
    }
  }

  const activoOptions = useMemo(
    () =>
      (activos.data ?? []).map((a) => ({
        value: a.id,
        label: `${a.codigo_institucional} · ${a.marca} ${a.modelo}${a.puesto_codigo_actual && a.puesto_codigo_actual !== estacion?.codigo_puesto ? ` (en ${a.puesto_codigo_actual})` : ''}`
      })),
    [activos.data, estacion?.codigo_puesto]
  );
  const selectedElsewhere = (activos.data ?? []).find(
    (a) => a.id === form.activo_id && a.puesto_codigo_actual && a.puesto_codigo_actual !== estacion?.codigo_puesto
  );
  const formId = `${uid}-form`;

  return (
    <>
      <Dialog
        visible={visible}
        onHide={() => close()}
        header={`Configurar puesto ${estacion?.codigo_puesto ?? ''}`.trim()}
        modal
        dismissableMask={false}
        closeOnEscape={!isSubmitting}
        closable={!isSubmitting}
        draggable={false}
        resizable={false}
        blockScroll
        className="w-[95vw] max-w-[560px]"
        contentClassName="max-h-[75vh]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button type="button" label="Cancelar" text severity="secondary" onClick={() => close()} disabled={isSubmitting} />
            <Button type="submit" form={formId} label="Guardar configuración" loading={isSubmitting} disabled={activos.status !== 'success'} />
          </div>
        }
      >
        <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4" aria-busy={isSubmitting}>
          <ReleaseNote release="R3">RF-053 (configuración de estaciones y componentes) pertenece al Release 3; disponible solo para RESPONSABLE_LAB y ADMIN.</ReleaseNote>
          {submitError ? <Message severity="error" text={submitError} className="w-full justify-start" /> : null}

          <FormField id={id('condicion')} label="Condición del puesto" required error={errorOf('condicion')}>
            <Dropdown
              inputId={id('condicion')}
              value={form.condicion}
              options={CONDICION_OPTIONS}
              onChange={(e) => update('condicion', e.value as CondicionPuesto)}
              onBlur={() => onBlur('condicion')}
              invalid={Boolean(errorOf('condicion'))}
              aria-describedby={describedBy(id('condicion'), errorOf('condicion'))}
              disabled={isSubmitting}
              className="min-h-[48px] w-full md:min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
            />
          </FormField>

          {activos.status === 'loading' ? (
            <div role="status" aria-label="Cargando equipos de la sala">
              <Skeleton height="2.75rem" />
            </div>
          ) : activos.status === 'error' ? (
            <ErrorPanel error={activos.error} onRetry={activos.reload} title="No se pudieron cargar los equipos de la sala" />
          ) : (
            <FormField
              id={id('activo_id')}
              label="Equipo de cómputo vinculado"
              required={form.condicion === 'HABILITADO'}
              error={errorOf('activo_id')}
              help={selectedElsewhere ? `Se intercambiará con el equipo actual de ${selectedElsewhere.puesto_codigo_actual}.` : 'Activo de la sala (activos.puesto_id).'}
            >
              <Dropdown
                inputId={id('activo_id')}
                value={form.activo_id}
                options={activoOptions}
                onChange={(e) => update('activo_id', (e.value as string | null) ?? null)}
                onBlur={() => onBlur('activo_id')}
                filter
                filterBy="label"
                showClear
                placeholder="Seleccione un equipo"
                emptyFilterMessage="Ningún equipo coincide"
                invalid={Boolean(errorOf('activo_id'))}
                aria-describedby={describedBy(id('activo_id'), errorOf('activo_id'), true)}
                disabled={isSubmitting}
                className="min-h-[48px] w-full md:min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
                panelClassName="max-w-[95vw]"
              />
            </FormField>
          )}

          <FormField id={id('monitor_codigo')} label="Monitor (código institucional)" error={errorOf('monitor_codigo')} help="Opcional. Ej. UNSCH-IS-101-MON0001.">
            <InputText
              id={id('monitor_codigo')}
              value={form.monitor_codigo}
              onChange={(e) => update('monitor_codigo', e.target.value.toUpperCase())}
              onBlur={() => onBlur('monitor_codigo')}
              maxLength={50}
              autoComplete="off"
              spellCheck={false}
              invalid={Boolean(errorOf('monitor_codigo'))}
              aria-invalid={Boolean(errorOf('monitor_codigo'))}
              aria-describedby={describedBy(id('monitor_codigo'), errorOf('monitor_codigo'), true)}
              disabled={isSubmitting}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </FormField>

          <FormField id={id('perifericos')} label="Periféricos" error={errorOf('perifericos')} help={`Opcional. ${form.perifericos.length}/200 caracteres.`}>
            <InputText
              id={id('perifericos')}
              value={form.perifericos}
              onChange={(e) => update('perifericos', e.target.value)}
              onBlur={() => onBlur('perifericos')}
              maxLength={200}
              autoComplete="off"
              invalid={Boolean(errorOf('perifericos'))}
              aria-invalid={Boolean(errorOf('perifericos'))}
              aria-describedby={describedBy(id('perifericos'), errorOf('perifericos'), true)}
              disabled={isSubmitting}
              className={INPUT_CLASS}
            />
          </FormField>
        </form>
      </Dialog>
      <DiscardChangesDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          close(true);
        }}
      />
    </>
  );
}
