'use client';

/**
 * CMP-004 · MovementRequestDialog (SCR-013 · RF-042, RF-043, RF-048).
 * Registro atómico de traslado, solicitud de baja o préstamo.
 * - RadioButton (TRASLADO / BAJA / PRESTAMO) habilitado según rol.
 * - AutoComplete solo con activos DISPONIBLE y ≠ DE_BAJA (PRESTAMO: OPERATIVO).
 * - Traslado: anticipa si nace en PENDIENTE_RECEPCION (misma facultad) o
 *   PENDIENTE_APROBACION (entre facultades, INV-TRA-01).
 * - Motivo ≥ 10 caracteres; FileUpload PDF ≤ 10 MB.
 * - Validación onBlur → onChange tras error; loading anti doble envío; datos
 *   preservados ante fallo; confirmación al cerrar con cambios; dismissableMask={false}.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { RadioButton } from 'primereact/radiobutton';
import { AutoComplete, type AutoCompleteCompleteEvent } from 'primereact/autocomplete';
import { Dropdown } from 'primereact/dropdown';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputText } from 'primereact/inputtext';
import { Calendar } from 'primereact/calendar';
import { FileUpload, type FileUploadHandlerEvent } from 'primereact/fileupload';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import { confirmDialog } from 'primereact/confirmdialog';
import { FileText, Hourglass, Paperclip, Truck, X } from 'lucide-react';
import { createIdempotencyKey, describeError } from '../adapters/adapter-core';
import { assetsOpsAdapter } from '../adapters/assets-ops.adapter';
import type { RolOps } from '../adapters/ops-session.adapter';
import type { ActivoOpsDTO, LaboratorioRefDTO, RegistrarMovimientoResult, TipoMovimiento } from '../adapters/assets-ops.types';
import { FormField, ReleaseNote, describedBy } from '../ops-shared/components';
import { useFieldValidation, useUnsavedChangesGuard } from '../ops-shared/hooks';

type Field = 'activo' | 'laboratorio_destino_id' | 'motivo' | 'prestatario' | 'devolucion_prevista' | 'adjunto';

const MAX_PDF = 10 * 1024 * 1024;

export const TIPO_ROLES: Record<TipoMovimiento, RolOps[]> = {
  TRASLADO: ['ADMIN', 'RESPONSABLE_LAB'],
  BAJA: ['RESPONSABLE_LAB'],
  PRESTAMO: ['ADMIN', 'RESPONSABLE_LAB']
};

const TIPO_LABEL: Record<TipoMovimiento, { label: string; help: string }> = {
  TRASLADO: { label: 'Traslado', help: 'Reubicar el bien a otro laboratorio (RF-042).' },
  BAJA: { label: 'Solicitud de baja', help: 'Iniciar la desincorporación patrimonial (RF-043).' },
  PRESTAMO: { label: 'Préstamo externo', help: 'Préstamo a una entidad externa (RF-048, R3).' }
};

export interface MovementRequestDialogProps {
  visible: boolean;
  onHide: () => void;
  rol: RolOps;
  defaultTipo: TipoMovimiento;
  laboratorios: LaboratorioRefDTO[];
  onRegistered: (result: RegistrarMovimientoResult) => void;
}

function tomorrow(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d;
}

export function MovementRequestDialog({ visible, onHide, rol, defaultTipo, laboratorios, onRegistered }: MovementRequestDialogProps) {
  const id = useId();
  const ids = {
    tipo: `${id}-tipo`,
    activo: `${id}-activo`,
    destino: `${id}-destino`,
    motivo: `${id}-motivo`,
    prestatario: `${id}-prestatario`,
    devolucion: `${id}-devolucion`,
    adjunto: `${id}-adjunto`
  };
  const permitidos = (Object.keys(TIPO_ROLES) as TipoMovimiento[]).filter((t) => TIPO_ROLES[t].includes(rol));
  const tipoInicial = permitidos.includes(defaultTipo) ? defaultTipo : permitidos[0] ?? 'TRASLADO';

  const [tipo, setTipo] = useState<TipoMovimiento>(tipoInicial);
  const [activoInput, setActivoInput] = useState<ActivoOpsDTO | string>('');
  const [sugerencias, setSugerencias] = useState<ActivoOpsDTO[]>([]);
  const [destinoId, setDestinoId] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('');
  const [prestatario, setPrestatario] = useState('');
  const [devolucion, setDevolucion] = useState<Date | null>(null);
  const [adjunto, setAdjunto] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [adjuntoRechazo, setAdjuntoRechazo] = useState<string | null>(null);
  const searchAbort = useRef<AbortController | null>(null);
  const uploadRef = useRef<FileUpload>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  // Nueva Idempotency-Key en cada apertura; los reintentos de la misma apertura la reutilizan.
  useEffect(() => {
    if (visible) setIdempotencyKey(createIdempotencyKey());
  }, [visible]);

  const activo = typeof activoInput === 'object' ? activoInput : null;
  const origen = activo ? laboratorios.find((l) => l.id === activo.laboratorio_id) ?? null : null;
  const destino = destinoId ? laboratorios.find((l) => l.id === destinoId) ?? null : null;
  const interFacultad = Boolean(origen && destino && origen.facultad !== destino.facultad);

  const isDirty =
    (typeof activoInput === 'string' ? activoInput.trim() !== '' : true) ||
    Boolean(destinoId) ||
    motivo.trim() !== '' ||
    prestatario.trim() !== '' ||
    Boolean(devolucion) ||
    Boolean(adjunto);
  useUnsavedChangesGuard(visible && isDirty);

  const camposActivos: Field[] = [
    'activo',
    'motivo',
    'adjunto',
    ...(tipo === 'TRASLADO' ? (['laboratorio_destino_id'] as Field[]) : []),
    ...(tipo === 'PRESTAMO' ? (['prestatario', 'devolucion_prevista'] as Field[]) : [])
  ];

  const { errors, onBlur, onChangeRevalidate, validateAll, reset } = useFieldValidation<Field>((field) => {
    switch (field) {
      case 'activo':
        return activo ? null : 'Selecciona un activo de la lista de sugerencias.';
      case 'laboratorio_destino_id':
        if (!destinoId) return 'Selecciona el laboratorio de destino.';
        return activo && destinoId === activo.laboratorio_id ? 'El destino debe ser distinto del laboratorio de origen.' : null;
      case 'motivo':
        return motivo.trim().length < 10 ? 'Describe el motivo (mínimo 10 caracteres).' : null;
      case 'prestatario':
        return prestatario.trim().length < 3 ? 'Indica la entidad o persona prestataria.' : null;
      case 'devolucion_prevista':
        return devolucion ? null : 'Indica la fecha prevista de devolución.';
      case 'adjunto':
        if (!adjunto) return null;
        if (!adjunto.name.toLowerCase().endsWith('.pdf')) return 'El sustento debe ser un PDF.';
        return adjunto.size > MAX_PDF ? 'El PDF supera el máximo de 10 MB.' : null;
      default:
        return null;
    }
  });

  // Re-validación onChange (solo campos que ya mostraron error), con valores aplicados.
  useEffect(() => onChangeRevalidate('activo'), [activoInput, onChangeRevalidate]);
  useEffect(() => onChangeRevalidate('laboratorio_destino_id'), [destinoId, activoInput, onChangeRevalidate]);
  useEffect(() => onChangeRevalidate('motivo'), [motivo, onChangeRevalidate]);
  useEffect(() => onChangeRevalidate('prestatario'), [prestatario, onChangeRevalidate]);
  useEffect(() => onChangeRevalidate('devolucion_prevista'), [devolucion, onChangeRevalidate]);
  useEffect(() => onChangeRevalidate('adjunto'), [adjunto, onChangeRevalidate]);

  useEffect(() => {
    if (visible) {
      setTipo(tipoInicial);
      return;
    }
    searchAbort.current?.abort();
    setActivoInput('');
    setSugerencias([]);
    setDestinoId(null);
    setMotivo('');
    setPrestatario('');
    setDevolucion(null);
    setAdjunto(null);
    setSubmitError(null);
    setSearchError(null);
    setAdjuntoRechazo(null);
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const cambiarTipo = (next: TipoMovimiento) => {
    if (next === tipo) return;
    setTipo(next);
    // La elegibilidad del activo depende del tipo: se reinicia la selección.
    setActivoInput('');
    setSugerencias([]);
    setDestinoId(null);
    reset();
  };

  const buscar = async (e: AutoCompleteCompleteEvent) => {
    searchAbort.current?.abort();
    const controller = new AbortController();
    searchAbort.current = controller;
    try {
      const res = await assetsOpsAdapter.buscarActivosElegibles(tipo, e.query, controller.signal);
      if (!controller.signal.aborted) {
        setSugerencias(res);
        setSearchError(null);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setSugerencias([]);
      setSearchError(describeError(error).detail);
    }
  };

  const close = () => {
    if (isSubmitting) return;
    if (isDirty) {
      confirmDialog({
        header: 'Descartar solicitud',
        message: 'Los datos ingresados se perderán. ¿Deseas cerrar de todos modos?',
        acceptLabel: 'Descartar',
        rejectLabel: 'Seguir editando',
        defaultFocus: 'reject',
        acceptClassName: 'p-button-danger',
        accept: onHide
      });
      return;
    }
    onHide();
  };

  const submit = async () => {
    if (!validateAll(camposActivos) || !activo) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const result = await assetsOpsAdapter.registrarMovimiento(
        {
          tipo,
          activo_id: activo.id,
          motivo: motivo.trim(),
          laboratorio_destino_id: tipo === 'TRASLADO' ? destinoId ?? undefined : undefined,
          prestatario: tipo === 'PRESTAMO' ? prestatario.trim() : undefined,
          devolucion_prevista: tipo === 'PRESTAMO' && devolucion ? devolucion.toISOString() : undefined,
          adjunto
        },
        idempotencyKey
      );
      onRegistered(result);
    } catch (error) {
      setSubmitError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const err = submitError ? describeError(submitError) : null;
  const destinoOptions = laboratorios
    .filter((l) => !activo || l.id !== activo.laboratorio_id)
    .map((l) => ({ label: `${l.codigo_sala} · ${l.nombre_lab}`, value: l.id }));

  return (
    <Dialog
      visible={visible}
      onHide={close}
      header="Registrar movimiento patrimonial"
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      draggable={false}
      resizable={false}
      modal
      className="w-[95vw] max-w-[760px]"
      contentClassName="max-h-[80vh]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button type="button" label="Cancelar" text severity="secondary" onClick={close} disabled={isSubmitting} />
          <Button
            type="button"
            label={submitError ? 'Reintentar registro' : 'Registrar movimiento'}
            onClick={submit}
            loading={isSubmitting}
            disabled={isSubmitting || permitidos.length === 0}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend id={ids.tipo} className="mb-2 text-sm font-medium text-gray-800">
            Tipo de movimiento <span className="text-utility-error" aria-hidden="true">*</span>
          </legend>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3" role="radiogroup" aria-labelledby={ids.tipo}>
            {(Object.keys(TIPO_LABEL) as TipoMovimiento[]).map((t) => {
              const enabled = permitidos.includes(t);
              const rid = `${ids.tipo}-${t}`;
              return (
                <label
                  key={t}
                  htmlFor={rid}
                  className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-brand border p-3 ${
                    tipo === t ? 'border-brand-primary bg-accent-ivory' : 'border-gray-200'
                  } ${enabled ? '' : 'cursor-not-allowed opacity-60'}`}
                >
                  <RadioButton
                    inputId={rid}
                    name={`${id}-tipo-radio`}
                    value={t}
                    checked={tipo === t}
                    onChange={() => cambiarTipo(t)}
                    disabled={!enabled || isSubmitting}
                  />
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold text-gray-900">{TIPO_LABEL[t].label}</span>
                    <span className="text-xs text-gray-600">
                      {enabled ? TIPO_LABEL[t].help : t === 'BAJA' ? 'La solicita el Responsable de Laboratorio.' : 'No disponible para tu rol.'}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {tipo === 'PRESTAMO' ? <ReleaseNote release="R3">los préstamos externos (RF-048) están diferidos por la decisión P-09; el registro opera en modo de demostración.</ReleaseNote> : null}
        {tipo === 'BAJA' ? (
          <Message
            severity="info"
            className="w-full justify-start"
            text="Flujo de 3 etapas: solicitud (Responsable de Laboratorio) → dictamen técnico (TECNICO) → autorización definitiva (ADMIN). El activo pasa a BAJA_EN_TRAMITE."
          />
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            id={ids.activo}
            label="Activo"
            required
            error={errors.activo ?? searchError ?? undefined}
            help={tipo === 'PRESTAMO' ? 'Solo activos DISPONIBLE, ACTIVO y OPERATIVO.' : 'Solo activos DISPONIBLE y no dados de baja.'}
            className="md:col-span-2"
          >
            <AutoComplete
              inputId={ids.activo}
              value={activoInput}
              suggestions={sugerencias}
              completeMethod={buscar}
              field="codigo_institucional"
              onChange={(e) => setActivoInput(e.value as ActivoOpsDTO | string)}
              onBlur={() => onBlur('activo')}
              forceSelection
              dropdown
              delay={300}
              placeholder="Código institucional, SBN, marca o modelo"
              itemTemplate={(a: ActivoOpsDTO) => (
                <div className="flex min-w-0 flex-col py-0.5">
                  <span className="font-mono text-xs font-semibold tabular-nums">{a.codigo_institucional}</span>
                  <span className="truncate text-xs text-gray-600">
                    {a.descripcion} · {laboratorios.find((l) => l.id === a.laboratorio_id)?.codigo_sala ?? ''}
                  </span>
                </div>
              )}
              invalid={Boolean(errors.activo)}
              aria-invalid={Boolean(errors.activo)}
              aria-describedby={describedBy(ids.activo, errors.activo ?? searchError ?? undefined, true)}
              disabled={isSubmitting}
              className="w-full [&_.p-autocomplete-dropdown]:min-h-[44px]"
              inputClassName="min-h-[44px] w-full text-base md:text-sm"
              panelClassName="max-w-[95vw]"
            />
          </FormField>

          {activo ? (
            <p className="text-sm text-gray-700 md:col-span-2">
              <span className="font-medium">{activo.descripcion}</span> · Origen:{' '}
              <span className="tabular-nums">{origen ? `${origen.codigo_sala} (${origen.facultad})` : '—'}</span>
            </p>
          ) : null}

          {tipo === 'TRASLADO' ? (
            <FormField id={ids.destino} label="Laboratorio de destino" required error={errors.laboratorio_destino_id} className="md:col-span-2">
              <Dropdown
                inputId={ids.destino}
                value={destinoId}
                options={destinoOptions}
                onChange={(e) => setDestinoId(e.value as string)}
                onBlur={() => onBlur('laboratorio_destino_id')}
                filter
                filterBy="label"
                placeholder="Selecciona el destino"
                emptyFilterMessage="Sin laboratorios que coincidan"
                invalid={Boolean(errors.laboratorio_destino_id)}
                aria-invalid={Boolean(errors.laboratorio_destino_id)}
                aria-describedby={describedBy(ids.destino, errors.laboratorio_destino_id)}
                disabled={isSubmitting}
                className="min-h-[44px] w-full text-base md:text-sm"
                panelClassName="max-w-[95vw]"
              />
            </FormField>
          ) : null}

          {tipo === 'TRASLADO' && origen && destino && destino.id !== origen.id ? (
            <div className="flex flex-wrap items-center gap-2 rounded-brand border border-gray-200 bg-accent-ivory p-3 text-sm md:col-span-2" aria-live="polite">
              <Tag
                severity={interFacultad ? 'warning' : 'info'}
                icon={interFacultad ? <Hourglass aria-hidden="true" className="mr-1 h-3.5 w-3.5" /> : <Truck aria-hidden="true" className="mr-1 h-3.5 w-3.5" />}
                value={interFacultad ? 'Nacerá en PENDIENTE_APROBACION' : 'Nacerá en PENDIENTE_RECEPCION'}
                className="text-xs font-semibold"
              />
              <span className="text-gray-700">
                {interFacultad
                  ? 'Entre facultades: requiere aprobación de Control Patrimonial (INV-TRA-01, INV-TRA-02).'
                  : 'Misma facultad: pasa directo a recepción del laboratorio de destino.'}
              </span>
            </div>
          ) : null}

          {tipo === 'PRESTAMO' ? (
            <>
              <FormField id={ids.prestatario} label="Prestatario (entidad externa)" required error={errors.prestatario}>
                <InputText
                  id={ids.prestatario}
                  value={prestatario}
                  onChange={(e) => setPrestatario(e.target.value)}
                  onBlur={() => onBlur('prestatario')}
                  maxLength={150}
                  invalid={Boolean(errors.prestatario)}
                  aria-invalid={Boolean(errors.prestatario)}
                  aria-describedby={describedBy(ids.prestatario, errors.prestatario)}
                  disabled={isSubmitting}
                  className="min-h-[44px] w-full text-base md:text-sm"
                />
              </FormField>
              <FormField id={ids.devolucion} label="Devolución prevista" required error={errors.devolucion_prevista}>
                <Calendar
                  inputId={ids.devolucion}
                  value={devolucion}
                  onChange={(e) => setDevolucion((e.value as Date | null) ?? null)}
                  onBlur={() => onBlur('devolucion_prevista')}
                  minDate={tomorrow()}
                  dateFormat="dd/mm/yy"
                  readOnlyInput
                  invalid={Boolean(errors.devolucion_prevista)}
                  aria-invalid={Boolean(errors.devolucion_prevista)}
                  aria-describedby={describedBy(ids.devolucion, errors.devolucion_prevista)}
                  disabled={isSubmitting}
                  className="w-full"
                  inputClassName="min-h-[44px] w-full text-base md:text-sm tabular-nums"
                />
              </FormField>
            </>
          ) : null}

          <FormField
            id={ids.motivo}
            label="Motivo"
            required
            error={errors.motivo}
            help={<span className="tabular-nums">Mínimo 10 caracteres · {motivo.trim().length}/500</span>}
            className="md:col-span-2"
          >
            <InputTextarea
              id={ids.motivo}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              onBlur={() => onBlur('motivo')}
              rows={3}
              autoResize
              maxLength={500}
              invalid={Boolean(errors.motivo)}
              aria-invalid={Boolean(errors.motivo)}
              aria-describedby={describedBy(ids.motivo, errors.motivo, true)}
              disabled={isSubmitting}
              className="w-full text-base md:text-sm"
            />
          </FormField>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <span className="text-sm font-medium text-gray-800">Documento de sustento (PDF, opcional)</span>
            <FileUpload
              ref={uploadRef}
              mode="basic"
              name="sustento"
              accept="application/pdf,.pdf"
              maxFileSize={MAX_PDF}
              customUpload
              auto
              uploadHandler={(e: FileUploadHandlerEvent) => {
                setAdjunto(e.files[0] ?? null);
                setAdjuntoRechazo(null);
                uploadRef.current?.clear();
              }}
              onValidationFail={() => {
                setAdjunto(null);
                setAdjuntoRechazo('El PDF supera el máximo de 10 MB.');
              }}
              chooseLabel={adjunto ? 'Cambiar PDF' : 'Adjuntar PDF'}
              chooseOptions={{ icon: <Paperclip aria-hidden="true" className="mr-2 h-4 w-4" /> }}
              disabled={isSubmitting}
              className="[&_.p-button]:min-h-[44px] [&_.p-button]:w-full sm:[&_.p-button]:w-auto"
            />
            {errors.adjunto || adjuntoRechazo ? (
              <small id={`${ids.adjunto}-error`} className="text-utility-error" role="alert">
                {errors.adjunto ?? adjuntoRechazo}
              </small>
            ) : (
              <small className="text-gray-600">Máximo 10 MB.</small>
            )}
            {adjunto ? (
              <div className="flex items-center justify-between gap-3 rounded-brand border border-gray-200 bg-accent-ivory px-3 py-2">
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-600" />
                  <span className="truncate">{adjunto.name}</span>
                </span>
                <Button
                  type="button"
                  text
                  severity="secondary"
                  icon={<X aria-hidden="true" className="h-4 w-4" />}
                  aria-label="Quitar PDF adjunto"
                  onClick={() => setAdjunto(null)}
                  disabled={isSubmitting}
                  className="min-h-[44px] min-w-[44px]"
                />
              </div>
            ) : null}
          </div>
        </div>

        {err ? (
          <Message
            severity="error"
            className="w-full justify-start"
            text={`${err.summary}: ${err.detail}${err.traceId ? ` · correlationId ${err.traceId}` : ''}. Tus datos se conservaron; puedes reintentar.`}
          />
        ) : null}
      </div>
    </Dialog>
  );
}
