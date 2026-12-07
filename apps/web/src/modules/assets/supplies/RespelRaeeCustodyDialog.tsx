'use client';

/**
 * CMP-006 — RespelRaeeCustodyDialog (RF-081 · CU-ACT-81, RF-086 · CU-ACT-86) · Alcance R2.
 *  - RESPEL: hoja de seguridad MSDS vigente OBLIGATORIA (guardar deshabilitado + mensaje;
 *    el adaptador también rechaza con 422).
 *  - RAEE: código institucional del activo vinculado obligatorio.
 *  - CUSTODIA: evento de entrega / recepción de muestra con fecha y hora (Calendar).
 * Validación onBlur → onChange tras error; isSubmitting; conserva valores ante error;
 * confirmación al cerrar con cambios; dismissableMask={false}; 1 botón primario.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { confirmDialog } from 'primereact/confirmdialog';
import type { Toast } from 'primereact/toast';
import { FileWarning, TriangleAlert } from 'lucide-react';
import { createIdempotencyKey, describeError, isAdapterError } from '../adapters/adapter-core';
import type {
  HojaSeguridadMsdsDTO,
  RegistrarCustodiaInput,
  RegistrarResiduoInput,
  TipoEventoCustodia,
  TipoResiduo
} from '../adapters/supplies-kardex.types';
import { describedBy, FormField, showErrorToast } from '../ops-shared/components';
import { useFieldValidation, useUnsavedChangesGuard } from '../ops-shared/hooks';

export type RegistroAmbientalModo = 'RESIDUO' | 'CUSTODIA';

type Field =
  | 'tipoResiduo'
  | 'descripcion'
  | 'msds'
  | 'codigoActivo'
  | 'cantidad'
  | 'unidad'
  | 'fecha'
  | 'codigoMuestra'
  | 'tipoEvento'
  | 'entregadoPor'
  | 'recibidoPor'
  | 'precinto'
  | 'observaciones';

const RESIDUO_FIELDS: readonly Field[] = ['tipoResiduo', 'descripcion', 'msds', 'codigoActivo', 'cantidad', 'unidad', 'fecha', 'observaciones'];
const CUSTODIA_FIELDS: readonly Field[] = ['codigoMuestra', 'tipoEvento', 'entregadoPor', 'recibidoPor', 'fecha', 'precinto', 'observaciones'];

const UNIDADES_RESPEL = ['kg', 'g', 'L', 'mL'];
const CODIGO_ACTIVO_RE = /^[A-Z0-9][A-Z0-9-]{3,49}$/;

interface FormState {
  tipoResiduo: TipoResiduo | null;
  descripcion: string;
  msdsId: string | null;
  codigoActivo: string;
  cantidad: number | null;
  unidad: string | null;
  fecha: Date | null;
  codigoMuestra: string;
  tipoEvento: TipoEventoCustodia | null;
  entregadoPor: string;
  recibidoPor: string;
  precinto: string;
  observaciones: string;
}

function emptyForm(): FormState {
  return {
    tipoResiduo: null,
    descripcion: '',
    msdsId: null,
    codigoActivo: '',
    cantidad: null,
    unidad: null,
    fecha: new Date(),
    codigoMuestra: '',
    tipoEvento: null,
    entregadoPor: '',
    recibidoPor: '',
    precinto: '',
    observaciones: ''
  };
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function RespelRaeeCustodyDialog({
  visible,
  modo,
  onHide,
  laboratorioId,
  hojasMsds,
  msdsLoading,
  onSubmitResiduo,
  onSubmitCustodia,
  onSaved,
  toast
}: {
  visible: boolean;
  modo: RegistroAmbientalModo;
  onHide: () => void;
  laboratorioId: string;
  hojasMsds: readonly HojaSeguridadMsdsDTO[];
  msdsLoading: boolean;
  onSubmitResiduo: (input: RegistrarResiduoInput, idempotencyKey: string) => Promise<unknown>;
  onSubmitCustodia: (input: RegistrarCustodiaInput, idempotencyKey: string) => Promise<unknown>;
  onSaved: (modo: RegistroAmbientalModo) => void;
  toast: React.RefObject<Toast | null>;
}) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const idemKeyRef = useRef<string | null>(null);

  useUnsavedChangesGuard(visible && isDirty);

  useEffect(() => {
    if (visible) {
      setForm(emptyForm());
      setIsDirty(false);
      setServerError(null);
      setServerFieldErrors({});
      idemKeyRef.current = null;
    }
  }, [visible, modo]);

  const msdsVigentes = hojasMsds.filter((h) => h.vigente);
  const isRespel = modo === 'RESIDUO' && form.tipoResiduo === 'RESPEL';
  const isRaee = modo === 'RESIDUO' && form.tipoResiduo === 'RAEE';
  const msdsFaltante = isRespel && !form.msdsId;
  const fields = modo === 'RESIDUO' ? RESIDUO_FIELDS : CUSTODIA_FIELDS;

  const validate = (field: Field): string | null => {
    const now = Date.now();
    switch (field) {
      case 'tipoResiduo':
        return modo === 'RESIDUO' && !form.tipoResiduo ? 'Seleccione RESPEL o RAEE.' : null;
      case 'descripcion':
        if (modo !== 'RESIDUO') return null;
        if (!form.descripcion.trim()) return 'Describa el residuo generado.';
        return form.descripcion.trim().length > 250 ? 'Máximo 250 caracteres.' : null;
      case 'msds':
        if (!isRespel) return null;
        if (!form.msdsId) return 'RESPEL exige vincular una hoja de seguridad MSDS vigente.';
        return msdsVigentes.some((h) => h.id === form.msdsId) ? null : 'La hoja MSDS seleccionada no está vigente.';
      case 'codigoActivo':
        if (!isRaee) return null;
        if (!form.codigoActivo.trim()) return 'RAEE exige el código institucional del activo.';
        return CODIGO_ACTIVO_RE.test(form.codigoActivo.trim()) ? null : 'Formato inválido (p. ej. UNSCH-QUI-0042).';
      case 'cantidad':
        if (modo !== 'RESIDUO') return null;
        if (form.cantidad === null) return 'Ingrese la cantidad.';
        if (!(form.cantidad > 0)) return 'La cantidad debe ser mayor que cero.';
        if (isRaee && !Number.isInteger(form.cantidad)) return 'En RAEE la cantidad se expresa en unidades enteras.';
        return null;
      case 'unidad':
        return isRespel && !form.unidad ? 'Seleccione la unidad de medida.' : null;
      case 'fecha':
        if (!form.fecha) return modo === 'RESIDUO' ? 'Indique la fecha de generación.' : 'Indique la fecha y hora del evento.';
        return form.fecha.getTime() > now + 60_000 ? 'La fecha no puede ser futura.' : null;
      case 'codigoMuestra':
        if (modo !== 'CUSTODIA') return null;
        if (!form.codigoMuestra.trim()) return 'Ingrese el código de la muestra.';
        return form.codigoMuestra.trim().length > 40 ? 'Máximo 40 caracteres.' : null;
      case 'tipoEvento':
        return modo === 'CUSTODIA' && !form.tipoEvento ? 'Seleccione entrega o recepción.' : null;
      case 'entregadoPor':
        return modo === 'CUSTODIA' && !form.entregadoPor.trim() ? 'Indique quién entrega la muestra.' : null;
      case 'recibidoPor':
        if (modo !== 'CUSTODIA') return null;
        if (!form.recibidoPor.trim()) return 'Indique quién recibe la muestra.';
        return form.recibidoPor.trim().toLowerCase() === form.entregadoPor.trim().toLowerCase()
          ? 'Quien recibe debe ser distinto de quien entrega.'
          : null;
      case 'precinto':
        return form.precinto.length > 40 ? 'Máximo 40 caracteres.' : null;
      case 'observaciones':
        return form.observaciones.length > 500 ? 'Máximo 500 caracteres.' : null;
      default:
        return null;
    }
  };
  const { errors, onBlur, onChangeRevalidate, validateAll, reset } = useFieldValidation<Field>(validate);
  useEffect(() => {
    for (const f of fields) onChangeRevalidate(f);
  }, [form, fields, onChangeRevalidate]);

  const update = (patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
    idemKeyRef.current = null;
    setServerFieldErrors({});
  };
  const fieldError = (f: Field) => errors[f] ?? serverFieldErrors[f];

  const requestClose = () => {
    if (isSubmitting) return;
    if (!isDirty) {
      reset();
      onHide();
      return;
    }
    confirmDialog({
      header: 'Descartar el registro',
      message: 'Hay datos sin guardar. ¿Desea descartarlos?',
      icon: <TriangleAlert className="h-6 w-6 text-utility-warning" aria-hidden="true" />,
      acceptLabel: 'Descartar cambios',
      rejectLabel: 'Seguir editando',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: () => {
        reset();
        setIsDirty(false);
        onHide();
      }
    });
  };

  const submit = async () => {
    setServerError(null);
    if (!validateAll(fields) || !form.fecha) return;
    idemKeyRef.current ??= createIdempotencyKey();
    setIsSubmitting(true);
    try {
      if (modo === 'RESIDUO' && form.tipoResiduo && form.cantidad !== null) {
        await onSubmitResiduo(
          {
            laboratorio_id: laboratorioId,
            tipo_residuo: form.tipoResiduo,
            descripcion: form.descripcion.trim(),
            hoja_msds_id: isRespel ? form.msdsId : null,
            codigo_activo: isRaee ? form.codigoActivo.trim().toUpperCase() : null,
            cantidad: form.cantidad,
            unidad_medida: isRaee ? 'unidad' : form.unidad ?? 'kg',
            fecha_generacion: toIsoDate(form.fecha),
            observaciones: form.observaciones.trim() || null
          },
          idemKeyRef.current
        );
      } else if (modo === 'CUSTODIA' && form.tipoEvento) {
        await onSubmitCustodia(
          {
            laboratorio_id: laboratorioId,
            codigo_muestra: form.codigoMuestra.trim().toUpperCase(),
            tipo_evento: form.tipoEvento,
            entregado_por: form.entregadoPor.trim(),
            recibido_por: form.recibidoPor.trim(),
            fecha_evento: form.fecha.toISOString(),
            precinto: form.precinto.trim() || null,
            observaciones: form.observaciones.trim() || null
          },
          idemKeyRef.current
        );
      } else {
        return;
      }
      setIsDirty(false);
      reset();
      onSaved(modo);
    } catch (error) {
      setServerError(error);
      showErrorToast(toast, error, modo === 'RESIDUO' ? 'No se registró el residuo' : 'No se registró el evento de custodia');
      if (isAdapterError(error) && error.status === 422 && error.field) {
        const map: Record<string, Field> = {
          hoja_msds_id: 'msds',
          codigo_activo: 'codigoActivo',
          descripcion: 'descripcion',
          cantidad: 'cantidad',
          codigo_muestra: 'codigoMuestra',
          entregado_por: 'entregadoPor',
          recibido_por: 'recibidoPor',
          fecha_evento: 'fecha'
        };
        const f = map[error.field];
        if (f) setServerFieldErrors({ [f]: error.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const header = modo === 'RESIDUO' ? 'Registrar residuo RESPEL / RAEE' : 'Registrar evento de cadena de custodia';
  const primaryLabel = modo === 'RESIDUO' ? 'Registrar residuo' : 'Registrar evento';
  const dropdownCls = 'w-full min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm';
  const inputCls = 'min-h-[44px] w-full text-base md:text-sm';
  const errorInfo = serverError ? describeError(serverError) : null;
  const showGeneralError = serverError && !(isAdapterError(serverError) && serverError.status === 422 && serverError.field);

  return (
    <Dialog
      visible={visible}
      onHide={requestClose}
      header={header}
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      modal
      draggable={false}
      resizable={false}
      className="w-[95vw] max-w-[560px]"
      contentClassName="max-h-[75vh]"
      ariaCloseIconLabel="Cerrar"
      footer={
        <div className="flex flex-col gap-2">
          {msdsFaltante ? (
            <p id={id('save-blocked')} className="flex items-center gap-2 text-left text-sm text-utility-error sm:justify-end" role="status">
              <FileWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
              No se puede guardar un RESPEL sin hoja de seguridad MSDS.
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button type="button" label="Cancelar" text severity="secondary" onClick={requestClose} disabled={isSubmitting} />
            <Button
              type="button"
              label={primaryLabel}
              onClick={() => void submit()}
              loading={isSubmitting}
              disabled={isSubmitting || msdsFaltante}
              aria-describedby={msdsFaltante ? id('save-blocked') : undefined}
            />
          </div>
        </div>
      }
    >
      <form
        className="flex flex-col gap-4"
        noValidate
        aria-busy={isSubmitting}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {showGeneralError && errorInfo ? (
          <Message
            severity="error"
            className="w-full justify-start"
            content={
              <div role="alert" className="text-sm">
                <p className="font-semibold">
                  {errorInfo.summary}: {errorInfo.detail}
                </p>
                {errorInfo.traceId ? (
                  <p className="text-xs tabular-nums">
                    correlationId: <code>{errorInfo.traceId}</code>
                  </p>
                ) : null}
                <p className="text-xs">Sus datos se conservaron; puede reintentar.</p>
              </div>
            }
          />
        ) : null}

        {modo === 'RESIDUO' ? (
          <>
            <FormField id={id('tipo')} label="Tipo de residuo" required error={fieldError('tipoResiduo')}>
              <Dropdown
                inputId={id('tipo')}
                value={form.tipoResiduo}
                options={[
                  { label: 'RESPEL — residuo peligroso (requiere MSDS)', value: 'RESPEL' },
                  { label: 'RAEE — residuo de aparato eléctrico o electrónico', value: 'RAEE' }
                ]}
                onChange={(e) => update({ tipoResiduo: e.value as TipoResiduo, unidad: e.value === 'RAEE' ? 'unidad' : null })}
                onBlur={() => onBlur('tipoResiduo')}
                placeholder="Seleccione"
                invalid={!!fieldError('tipoResiduo')}
                aria-describedby={describedBy(id('tipo'), fieldError('tipoResiduo'))}
                className={dropdownCls}
                disabled={isSubmitting}
              />
            </FormField>

            <FormField id={id('desc')} label="Descripción del residuo" required error={fieldError('descripcion')}>
              <InputText
                id={id('desc')}
                value={form.descripcion}
                onChange={(e) => update({ descripcion: e.target.value })}
                onBlur={() => onBlur('descripcion')}
                maxLength={250}
                invalid={!!fieldError('descripcion')}
                aria-invalid={!!fieldError('descripcion')}
                aria-describedby={describedBy(id('desc'), fieldError('descripcion'))}
                className={inputCls}
                disabled={isSubmitting}
              />
            </FormField>

            {isRespel ? (
              <FormField
                id={id('msds')}
                label="Hoja de seguridad MSDS"
                required
                error={fieldError('msds')}
                help="Solo se listan hojas vigentes (hojas_seguridad_msds)."
              >
                <Dropdown
                  inputId={id('msds')}
                  value={form.msdsId}
                  options={msdsVigentes.map((h) => ({ label: `${h.codigo_sustancia} — ${h.nombre_sustancia} (v${h.version})`, value: h.id }))}
                  onChange={(e) => update({ msdsId: e.value as string })}
                  onBlur={() => onBlur('msds')}
                  filter
                  filterBy="label"
                  placeholder={msdsLoading ? 'Cargando hojas MSDS…' : 'Seleccione la hoja MSDS'}
                  emptyMessage="No hay hojas MSDS vigentes registradas"
                  emptyFilterMessage="Ninguna hoja coincide"
                  invalid={!!fieldError('msds') || msdsFaltante}
                  aria-required
                  aria-describedby={describedBy(id('msds'), fieldError('msds'), true)}
                  className={dropdownCls}
                  panelClassName="max-w-[90vw]"
                  disabled={isSubmitting || msdsLoading}
                />
              </FormField>
            ) : null}

            {isRaee ? (
              <FormField id={id('activo')} label="Código institucional del activo" required error={fieldError('codigoActivo')} help="Bien patrimonial dado de baja que origina el RAEE.">
                <InputText
                  id={id('activo')}
                  value={form.codigoActivo}
                  onChange={(e) => update({ codigoActivo: e.target.value.toUpperCase() })}
                  onBlur={() => onBlur('codigoActivo')}
                  maxLength={50}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="UNSCH-QUI-0042"
                  invalid={!!fieldError('codigoActivo')}
                  aria-invalid={!!fieldError('codigoActivo')}
                  aria-describedby={describedBy(id('activo'), fieldError('codigoActivo'), true)}
                  className={`${inputCls} tabular-nums`}
                  disabled={isSubmitting}
                />
              </FormField>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id={id('cant')} label="Cantidad" required error={fieldError('cantidad')}>
                <InputNumber
                  inputId={id('cant')}
                  value={form.cantidad}
                  onValueChange={(e) => update({ cantidad: e.value ?? null })}
                  onBlur={() => onBlur('cantidad')}
                  mode="decimal"
                  locale="es-PE"
                  minFractionDigits={0}
                  maxFractionDigits={isRaee ? 0 : 3}
                  min={0}
                  invalid={!!fieldError('cantidad')}
                  aria-describedby={describedBy(id('cant'), fieldError('cantidad'))}
                  className="w-full"
                  inputClassName={`${inputCls} text-right tabular-nums`}
                  disabled={isSubmitting}
                />
              </FormField>
              <FormField id={id('unidad')} label="Unidad de medida" required={!isRaee} error={fieldError('unidad')}>
                <Dropdown
                  inputId={id('unidad')}
                  value={isRaee ? 'unidad' : form.unidad}
                  options={isRaee ? ['unidad'] : UNIDADES_RESPEL}
                  onChange={(e) => update({ unidad: e.value as string })}
                  onBlur={() => onBlur('unidad')}
                  placeholder="Seleccione"
                  invalid={!!fieldError('unidad')}
                  aria-describedby={describedBy(id('unidad'), fieldError('unidad'))}
                  className={dropdownCls}
                  disabled={isSubmitting || isRaee}
                />
              </FormField>
            </div>

            <FormField id={id('fecha')} label="Fecha de generación" required error={fieldError('fecha')}>
              <Calendar
                inputId={id('fecha')}
                value={form.fecha}
                onChange={(e) => update({ fecha: (e.value as Date | null) ?? null })}
                onBlur={() => onBlur('fecha')}
                maxDate={new Date()}
                dateFormat="dd/mm/yy"
                showIcon
                appendTo="self"
                invalid={!!fieldError('fecha')}
                aria-describedby={describedBy(id('fecha'), fieldError('fecha'))}
                className="w-full"
                inputClassName={inputCls}
                disabled={isSubmitting}
              />
            </FormField>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id={id('muestra')} label="Código de la muestra" required error={fieldError('codigoMuestra')}>
                <InputText
                  id={id('muestra')}
                  value={form.codigoMuestra}
                  onChange={(e) => update({ codigoMuestra: e.target.value.toUpperCase() })}
                  onBlur={() => onBlur('codigoMuestra')}
                  maxLength={40}
                  autoComplete="off"
                  placeholder="MU-2026-0001"
                  invalid={!!fieldError('codigoMuestra')}
                  aria-invalid={!!fieldError('codigoMuestra')}
                  aria-describedby={describedBy(id('muestra'), fieldError('codigoMuestra'))}
                  className={`${inputCls} tabular-nums`}
                  disabled={isSubmitting}
                />
              </FormField>
              <FormField id={id('evento')} label="Tipo de evento" required error={fieldError('tipoEvento')}>
                <Dropdown
                  inputId={id('evento')}
                  value={form.tipoEvento}
                  options={[
                    { label: 'RECEPCIÓN de muestra', value: 'RECEPCION' },
                    { label: 'ENTREGA de muestra', value: 'ENTREGA' }
                  ]}
                  onChange={(e) => update({ tipoEvento: e.value as TipoEventoCustodia })}
                  onBlur={() => onBlur('tipoEvento')}
                  placeholder="Seleccione"
                  invalid={!!fieldError('tipoEvento')}
                  aria-describedby={describedBy(id('evento'), fieldError('tipoEvento'))}
                  className={dropdownCls}
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id={id('entrega')} label="Entregado por" required error={fieldError('entregadoPor')}>
                <InputText
                  id={id('entrega')}
                  value={form.entregadoPor}
                  onChange={(e) => update({ entregadoPor: e.target.value })}
                  onBlur={() => onBlur('entregadoPor')}
                  maxLength={150}
                  invalid={!!fieldError('entregadoPor')}
                  aria-invalid={!!fieldError('entregadoPor')}
                  aria-describedby={describedBy(id('entrega'), fieldError('entregadoPor'))}
                  className={inputCls}
                  disabled={isSubmitting}
                />
              </FormField>
              <FormField id={id('recibe')} label="Recibido por" required error={fieldError('recibidoPor')}>
                <InputText
                  id={id('recibe')}
                  value={form.recibidoPor}
                  onChange={(e) => update({ recibidoPor: e.target.value })}
                  onBlur={() => onBlur('recibidoPor')}
                  maxLength={150}
                  invalid={!!fieldError('recibidoPor')}
                  aria-invalid={!!fieldError('recibidoPor')}
                  aria-describedby={describedBy(id('recibe'), fieldError('recibidoPor'))}
                  className={inputCls}
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id={id('fechaev')} label="Fecha y hora del evento" required error={fieldError('fecha')}>
                <Calendar
                  inputId={id('fechaev')}
                  value={form.fecha}
                  onChange={(e) => update({ fecha: (e.value as Date | null) ?? null })}
                  onBlur={() => onBlur('fecha')}
                  maxDate={new Date()}
                  showTime
                  hourFormat="24"
                  dateFormat="dd/mm/yy"
                  showIcon
                  appendTo="self"
                  invalid={!!fieldError('fecha')}
                  aria-describedby={describedBy(id('fechaev'), fieldError('fecha'))}
                  className="w-full"
                  inputClassName={inputCls}
                  disabled={isSubmitting}
                />
              </FormField>
              <FormField id={id('precinto')} label="N.º de precinto (opcional)" error={fieldError('precinto')}>
                <InputText
                  id={id('precinto')}
                  value={form.precinto}
                  onChange={(e) => update({ precinto: e.target.value.toUpperCase() })}
                  onBlur={() => onBlur('precinto')}
                  maxLength={40}
                  autoComplete="off"
                  invalid={!!fieldError('precinto')}
                  aria-invalid={!!fieldError('precinto')}
                  aria-describedby={describedBy(id('precinto'), fieldError('precinto'))}
                  className={`${inputCls} tabular-nums`}
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          </>
        )}

        <FormField
          id={id('obs')}
          label={modo === 'RESIDUO' ? 'Observaciones (opcional)' : 'Condición de la muestra / observaciones (opcional)'}
          error={fieldError('observaciones')}
          help={`${form.observaciones.length}/500 caracteres`}
        >
          <InputTextarea
            id={id('obs')}
            value={form.observaciones}
            onChange={(e) => update({ observaciones: e.target.value.slice(0, 500) })}
            onBlur={() => onBlur('observaciones')}
            rows={3}
            autoResize
            invalid={!!fieldError('observaciones')}
            aria-invalid={!!fieldError('observaciones')}
            aria-describedby={describedBy(id('obs'), fieldError('observaciones'), true)}
            className="w-full text-base md:text-sm"
            disabled={isSubmitting}
          />
        </FormField>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Dialog>
  );
}
