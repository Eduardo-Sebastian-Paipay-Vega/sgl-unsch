'use client';

/**
 * CMP-005 ContractLicenseFormDialog (SCR-014 · RF-066, RF-067).
 * Alta/edición de garantía, contrato de soporte o paquete de licencias.
 * Validación onBlur inicial + onChange tras error; conserva los valores si falla
 * la red; confirma antes de cerrar con cambios; `dismissableMask={false}`.
 */
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Message } from 'primereact/message';
import type { Toast } from 'primereact/toast';
import { CalendarDays } from 'lucide-react';
import { contractsLicensesAdapter } from '../adapters/contracts-licenses.adapter';
import { isAdapterError } from '../adapters/adapter-core';
import type {
  ContratoLicenciaDTO,
  GuardarContratoLicenciaInput,
  PestanaContratos,
  TipoContratoLicencia
} from '../adapters/contracts-licenses.types';
import { FormField, describedBy, showErrorToast } from '../ops-shared/components';
import { useFieldValidation, useIsMobile, useUnsavedChangesGuard } from '../ops-shared/hooks';
import { TIPO_LABEL, dateToIso, isoToDate } from './contract-visuals';
import { DiscardChangesDialog } from './DiscardChangesDialog';

type Field = 'tipo' | 'nombre' | 'proveedor' | 'cantidad_licencias' | 'fecha_inicio' | 'fecha_vencimiento';
const FIELDS: readonly Field[] = ['tipo', 'nombre', 'proveedor', 'cantidad_licencias', 'fecha_inicio', 'fecha_vencimiento'];

interface FormState {
  tipo: TipoContratoLicencia | null;
  nombre: string;
  proveedor: string;
  cantidad_licencias: number | null;
  fecha_inicio: Date | null;
  fecha_vencimiento: Date | null;
}

function initialState(pestana: PestanaContratos, row: ContratoLicenciaDTO | null): FormState {
  if (row) {
    return {
      tipo: row.tipo,
      nombre: row.nombre,
      proveedor: row.proveedor,
      cantidad_licencias: row.cantidad_licencias,
      fecha_inicio: isoToDate(row.fecha_inicio),
      fecha_vencimiento: isoToDate(row.fecha_vencimiento)
    };
  }
  return {
    tipo: pestana === 'licencias' ? 'LICENCIA_SOFTWARE' : null,
    nombre: '',
    proveedor: '',
    cantidad_licencias: null,
    fecha_inicio: null,
    fecha_vencimiento: null
  };
}

function snapshot(s: FormState): string {
  return JSON.stringify({ ...s, fecha_inicio: dateToIso(s.fecha_inicio), fecha_vencimiento: dateToIso(s.fecha_vencimiento) });
}

const TIPO_CONTRATO_OPTIONS = [
  { label: TIPO_LABEL.GARANTIA, value: 'GARANTIA' },
  { label: TIPO_LABEL.CONTRATO_SOPORTE, value: 'CONTRATO_SOPORTE' }
];

const INPUT_CLASS = 'min-h-[48px] w-full text-base md:min-h-[44px] md:text-sm';

export function ContractLicenseFormDialog({
  visible,
  pestana,
  row,
  toast,
  onHide,
  onSaved
}: {
  visible: boolean;
  pestana: PestanaContratos;
  /** null = alta. */
  row: ContratoLicenciaDTO | null;
  toast: React.RefObject<Toast | null>;
  onHide: () => void;
  onSaved: (dto: ContratoLicenciaDTO, mode: 'create' | 'edit') => void;
}) {
  const uid = useId();
  const id = (f: Field) => `${uid}-${f}`;
  const isMobile = useIsMobile();
  const [form, setForm] = useState<FormState>(() => initialState(pestana, row));
  const [initial, setInitial] = useState<string>(() => snapshot(initialState(pestana, row)));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const nombreRef = useRef<HTMLInputElement>(null);
  const formRef = useRef(form);
  formRef.current = form;

  useEffect(() => {
    if (!visible) return;
    const s = initialState(pestana, row);
    setForm(s);
    setInitial(snapshot(s));
    setSubmitError(null);
    setServerErrors({});
  }, [visible, pestana, row]);

  const { errors, onBlur, onChangeRevalidate, validateAll, reset } = useFieldValidation<Field>((field) => {
    const f = formRef.current;
    switch (field) {
      case 'tipo':
        return f.tipo ? null : 'Seleccione el tipo de registro.';
      case 'nombre': {
        const n = f.nombre.trim().length;
        if (n === 0) return 'Ingrese el nombre.';
        return n < 2 || n > 100 ? 'El nombre debe tener entre 2 y 100 caracteres.' : null;
      }
      case 'proveedor': {
        const n = f.proveedor.trim().length;
        if (n === 0) return 'Ingrese el proveedor.';
        return n < 2 || n > 100 ? 'El proveedor debe tener entre 2 y 100 caracteres.' : null;
      }
      case 'cantidad_licencias': {
        const v = f.cantidad_licencias;
        if (v === null) return 'Ingrese la cantidad.';
        if (!Number.isInteger(v) || v <= 0) return 'Debe ser un número entero mayor que 0.';
        if (row && v < row.asientos_usados) return `Ya hay ${row.asientos_usados} activos asignados; no puede ser menor.`;
        return null;
      }
      case 'fecha_inicio':
        return f.fecha_inicio ? null : 'Seleccione la fecha de inicio.';
      case 'fecha_vencimiento':
        if (!f.fecha_vencimiento) return 'Seleccione la fecha de vencimiento.';
        if (f.fecha_inicio && f.fecha_vencimiento <= f.fecha_inicio) {
          return 'La fecha de vencimiento debe ser posterior a la fecha de inicio.';
        }
        return null;
    }
  });

  const isDirty = visible && snapshot(form) !== initial;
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
    if (field === 'fecha_inicio') onChangeRevalidate('fecha_vencimiento');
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
    if (isSubmitting) return;
    if (!validateAll(FIELDS)) return;
    const f = formRef.current;
    const input: GuardarContratoLicenciaInput = {
      tipo: f.tipo as TipoContratoLicencia,
      nombre: f.nombre.trim(),
      proveedor: f.proveedor.trim(),
      cantidad_licencias: f.cantidad_licencias as number,
      fecha_inicio: dateToIso(f.fecha_inicio) as string,
      fecha_vencimiento: dateToIso(f.fecha_vencimiento) as string
    };
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const dto = row
        ? await contractsLicensesAdapter.actualizar(row.id, input, row.version)
        : await contractsLicensesAdapter.crear(input);
      reset();
      onSaved(dto, row ? 'edit' : 'create');
    } catch (error) {
      // Se conservan los valores del formulario para reintentar.
      if (isAdapterError(error) && error.field && (FIELDS as readonly string[]).includes(error.field)) {
        setServerErrors({ [error.field as Field]: error.message });
      } else {
        setSubmitError(isAdapterError(error) ? error.message : 'No se pudo guardar el registro.');
      }
      showErrorToast(toast, error, 'No se pudo guardar');
    } finally {
      setIsSubmitting(false);
    }
  }

  const minVencimiento = useMemo(() => {
    if (!form.fecha_inicio) return undefined;
    const d = new Date(form.fecha_inicio);
    d.setDate(d.getDate() + 1);
    return d;
  }, [form.fecha_inicio]);

  const isLic = pestana === 'licencias';
  const header = row
    ? `Editar ${isLic ? 'licencia de software' : 'garantía o contrato'}`
    : `Registrar ${isLic ? 'licencia de software' : 'garantía o contrato de soporte'}`;
  const formId = `${uid}-form`;

  return (
    <>
      <Dialog
        visible={visible}
        onHide={() => close()}
        header={header}
        modal
        dismissableMask={false}
        closeOnEscape={!isSubmitting}
        closable={!isSubmitting}
        draggable={false}
        resizable={false}
        blockScroll
        className="w-[95vw] max-w-[560px]"
        contentClassName="max-h-[75vh]"
        onShow={() => nombreRef.current?.focus()}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button type="button" label="Cancelar" text severity="secondary" onClick={() => close()} disabled={isSubmitting} />
            <Button type="submit" form={formId} label={row ? 'Guardar cambios' : 'Registrar'} loading={isSubmitting} />
          </div>
        }
      >
        <form id={formId} noValidate onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy={isSubmitting}>
          {submitError ? (
            <Message severity="error" text={submitError} className="w-full justify-start md:col-span-2" />
          ) : null}

          {isLic ? (
            <div className="md:col-span-2">
              <span className="text-sm font-medium text-gray-800">Tipo</span>
              <p className="mt-1 text-sm text-gray-700">{TIPO_LABEL.LICENCIA_SOFTWARE}</p>
            </div>
          ) : (
            <FormField id={id('tipo')} label="Tipo" required error={errorOf('tipo')} className="md:col-span-2">
              <Dropdown
                inputId={id('tipo')}
                value={form.tipo}
                options={TIPO_CONTRATO_OPTIONS}
                onChange={(e) => update('tipo', e.value as TipoContratoLicencia)}
                onBlur={() => onBlur('tipo')}
                placeholder="Seleccione"
                invalid={Boolean(errorOf('tipo'))}
                aria-describedby={describedBy(id('tipo'), errorOf('tipo'))}
                disabled={isSubmitting}
                className="min-h-[48px] w-full md:min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
              />
            </FormField>
          )}

          <FormField id={id('nombre')} label={isLic ? 'Nombre del software' : 'Nombre de la garantía o contrato'} required error={errorOf('nombre')} help="Entre 2 y 100 caracteres." className="md:col-span-2">
            <InputText
              id={id('nombre')}
              ref={nombreRef}
              value={form.nombre}
              onChange={(e) => update('nombre', e.target.value)}
              onBlur={() => onBlur('nombre')}
              maxLength={100}
              autoComplete="off"
              invalid={Boolean(errorOf('nombre'))}
              aria-invalid={Boolean(errorOf('nombre'))}
              aria-required
              aria-describedby={describedBy(id('nombre'), errorOf('nombre'), true)}
              disabled={isSubmitting}
              className={INPUT_CLASS}
            />
          </FormField>

          <FormField id={id('proveedor')} label="Proveedor" required error={errorOf('proveedor')} help="Entre 2 y 100 caracteres." className="md:col-span-2">
            <InputText
              id={id('proveedor')}
              value={form.proveedor}
              onChange={(e) => update('proveedor', e.target.value)}
              onBlur={() => onBlur('proveedor')}
              maxLength={100}
              autoComplete="organization"
              invalid={Boolean(errorOf('proveedor'))}
              aria-invalid={Boolean(errorOf('proveedor'))}
              aria-required
              aria-describedby={describedBy(id('proveedor'), errorOf('proveedor'), true)}
              disabled={isSubmitting}
              className={INPUT_CLASS}
            />
          </FormField>

          <FormField
            id={id('cantidad_licencias')}
            label={isLic ? 'Cantidad de licencias (asientos)' : 'Equipos cubiertos'}
            required
            error={errorOf('cantidad_licencias')}
            help={row ? `Asignados actualmente: ${row.asientos_usados}.` : 'Número entero mayor que 0.'}
            className="md:col-span-2"
          >
            <InputNumber
              inputId={id('cantidad_licencias')}
              value={form.cantidad_licencias}
              onValueChange={(e) => update('cantidad_licencias', typeof e.value === 'number' ? e.value : null)}
              onBlur={() => onBlur('cantidad_licencias')}
              useGrouping={false}
              min={1}
              max={100000}
              maxFractionDigits={0}
              invalid={Boolean(errorOf('cantidad_licencias'))}
              aria-describedby={describedBy(id('cantidad_licencias'), errorOf('cantidad_licencias'), true)}
              disabled={isSubmitting}
              className="w-full"
              inputClassName={`${INPUT_CLASS} tabular-nums text-right`}
            />
          </FormField>

          <FormField id={id('fecha_inicio')} label="Fecha de inicio" required error={errorOf('fecha_inicio')}>
            <Calendar
              inputId={id('fecha_inicio')}
              value={form.fecha_inicio}
              onChange={(e) => update('fecha_inicio', (e.value as Date | null) ?? null)}
              onBlur={() => onBlur('fecha_inicio')}
              onHide={() => onBlur('fecha_inicio')}
              dateFormat="dd/mm/yy"
              showIcon
              icon={<CalendarDays aria-hidden="true" className="h-4 w-4" />}
              touchUI={isMobile}
              invalid={Boolean(errorOf('fecha_inicio'))}
              aria-describedby={describedBy(id('fecha_inicio'), errorOf('fecha_inicio'))}
              disabled={isSubmitting}
              className="w-full"
              inputClassName={`${INPUT_CLASS} tabular-nums`}
            />
          </FormField>

          <FormField id={id('fecha_vencimiento')} label="Fecha de vencimiento" required error={errorOf('fecha_vencimiento')} help="Posterior a la fecha de inicio.">
            <Calendar
              inputId={id('fecha_vencimiento')}
              value={form.fecha_vencimiento}
              onChange={(e) => update('fecha_vencimiento', (e.value as Date | null) ?? null)}
              onBlur={() => onBlur('fecha_vencimiento')}
              onHide={() => onBlur('fecha_vencimiento')}
              minDate={minVencimiento}
              dateFormat="dd/mm/yy"
              showIcon
              icon={<CalendarDays aria-hidden="true" className="h-4 w-4" />}
              touchUI={isMobile}
              invalid={Boolean(errorOf('fecha_vencimiento'))}
              aria-describedby={describedBy(id('fecha_vencimiento'), errorOf('fecha_vencimiento'), true)}
              disabled={isSubmitting}
              className="w-full"
              inputClassName={`${INPUT_CLASS} tabular-nums`}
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
