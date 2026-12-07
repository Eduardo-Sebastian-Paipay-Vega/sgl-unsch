'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-002 · `/qr/[codigo]` · RF-059 (CU-MNT-59) · CMP-004 GuidedIncidentDialog
 * `Dialog` + `Dropdown` + `InputTextarea` + `InputText` + `FileUpload` + `Button`.
 *  - `dismissableMask={false}`, `closeOnEscape`, contenido con scroll (máx. 90vh),
 *    pantalla completa bajo 640 px; foco al primer campo al abrir.
 *  - Validación onBlur → onChange tras error (`useFieldValidation`).
 *  - Unsaved guard (`confirmDialog`) al cerrar con Esc / Cancelar / X si hay cambios.
 *  - `Idempotency-Key` única por intento lógico (se reutiliza al reintentar el mismo
 *    contenido tras red/5xx/429; se regenera si cambia el contenido o tras el éxito).
 *  - Éxito: confirmación con `codigo_ticket` grande, estado REGISTRADA y "Copiar código".
 *  - 422 ASSET_DECOMMISSIONED → Message en el diálogo · 429 → cuenta regresiva ·
 *    red/5xx → Toast sticky con traceId y formulario intacto.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputText } from 'primereact/inputtext';
import { FileUpload, type FileUploadSelectEvent } from 'primereact/fileupload';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import { confirmDialog } from 'primereact/confirmdialog';
import type { Toast } from 'primereact/toast';
import { createIdempotencyKey, isAdapterError } from '../../adapters/adapter-core';
import {
  qrPublicAdapter,
  type ReporteIncidenciaResultado,
  type TipoFalla
} from '../../adapters/qr-public.adapter';
import { useCountdown, useFieldValidation, useUnsavedChangesGuard, type Validator } from '../../lib/hooks';
import { formatBytes } from '../../lib/files';
import { RateLimitNotice } from './RateLimitNotice';

const TIPO_FALLA_OPCIONES: Array<{ label: string; value: TipoFalla }> = [
  { label: 'Hardware (equipo, piezas, periféricos)', value: 'HARDWARE' },
  { label: 'Software (sistema operativo, programas)', value: 'SOFTWARE' },
  { label: 'Conectividad (red, internet)', value: 'CONECTIVIDAD' },
  { label: 'Eléctrico (encendido, cables, energía)', value: 'ELECTRICO' }
];

const DESC_MIN = 10;
const DESC_MAX = 500;
const FOTO_MAX_BYTES = 5 * 1024 * 1024;
const FOTO_TIPOS = ['image/jpeg', 'image/png'];
const CORREO_RX = /^[^\s@]+@unsch\.edu\.pe$/i;

interface FormValues {
  tipo_falla: TipoFalla | null;
  descripcion_falla: string;
  correo_reportante: string;
}

const INITIAL: FormValues = { tipo_falla: null, descripcion_falla: '', correo_reportante: '' };

const validate: Validator<FormValues> = (v) => {
  const e: Partial<Record<keyof FormValues, string>> = {};
  if (!v.tipo_falla) e.tipo_falla = 'Selecciona el tipo de falla.';
  const d = v.descripcion_falla.trim().length;
  if (d < DESC_MIN) e.descripcion_falla = `Describe la falla con al menos ${DESC_MIN} caracteres.`;
  else if (d > DESC_MAX) e.descripcion_falla = `La descripción admite como máximo ${DESC_MAX} caracteres.`;
  const c = v.correo_reportante.trim();
  if (c && !CORREO_RX.test(c)) e.correo_reportante = 'Usa un correo institucional que termine en @unsch.edu.pe.';
  return e;
};

type InlineError =
  | { kind: 'decommissioned'; message: string; traceId: string }
  | { kind: 'rate'; retryAt: number; traceId: string }
  | { kind: 'network'; message: string; traceId: string }
  | null;

export interface GuidedIncidentDialogProps {
  visible: boolean;
  token: string;
  codigoInstitucional: string;
  toast: React.RefObject<Toast | null>;
  onClose: () => void;
}

export function GuidedIncidentDialog({ visible, token, codigoInstitucional, toast, onClose }: GuidedIncidentDialogProps) {
  const [values, setValues] = useState<FormValues>(INITIAL);
  const [foto, setFoto] = useState<File | null>(null);
  const [fotoError, setFotoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [inlineError, setInlineError] = useState<InlineError>(null);
  const [result, setResult] = useState<ReporteIncidenciaResultado | null>(null);

  const { errorOf, onBlur, onChangeValidate, validateAll, setServerError, reset } = useFieldValidation(values, validate);
  const rateSeconds = useCountdown(inlineError?.kind === 'rate' ? inlineError.retryAt : null);

  const idemRef = useRef<{ key: string; fingerprint: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileUploadRef = useRef<FileUpload>(null);
  const tipoRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const correoRef = useRef<HTMLInputElement>(null);

  const isDirty = useMemo(
    () =>
      !result &&
      (values.tipo_falla !== null || values.descripcion_falla.trim() !== '' || values.correo_reportante.trim() !== '' || foto !== null),
    [foto, result, values]
  );
  useUnsavedChangesGuard(visible && isDirty);

  useEffect(() => () => abortRef.current?.abort(), []);

  const resetAll = useCallback(() => {
    abortRef.current?.abort();
    setValues(INITIAL);
    setFoto(null);
    setFotoError(null);
    setInlineError(null);
    setResult(null);
    setSubmitting(false);
    idemRef.current = null;
    reset();
  }, [reset]);

  const closeAndReset = useCallback(() => {
    onClose();
    // Se limpia tras la animación de salida para no mostrar el formulario vacío al cerrar.
    setTimeout(resetAll, 200);
  }, [onClose, resetAll]);

  const requestClose = useCallback(() => {
    if (submitting) return;
    if (!isDirty) {
      closeAndReset();
      return;
    }
    confirmDialog({
      header: '¿Descartar el reporte?',
      message: 'Perderás los datos que ingresaste en el formulario de reporte.',
      icon: primeIcon('pi pi-exclamation-triangle'),
      acceptLabel: 'Descartar reporte',
      rejectLabel: 'Seguir editando',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: closeAndReset
    });
  }, [closeAndReset, isDirty, submitting]);

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    const next = { ...values, [field]: value };
    setValues(next);
    onChangeValidate(field, next);
  };

  const onFotoSelect = (e: FileUploadSelectEvent) => {
    const file = e.files[0] as File | undefined;
    // Se limpia el control para que el estado viva solo aquí (vista propia de nombre/tamaño).
    setTimeout(() => fileUploadRef.current?.clear(), 0);
    if (!file) return;
    if (!FOTO_TIPOS.includes(file.type)) {
      setFotoError('Formato no admitido: adjunta una imagen JPG o PNG.');
      return;
    }
    if (file.size > FOTO_MAX_BYTES) {
      setFotoError(`La foto pesa ${formatBytes(file.size)}; el máximo es 5 MB.`);
      return;
    }
    setFotoError(null);
    setFoto(file);
  };

  const fingerprint = () =>
    JSON.stringify([
      values.tipo_falla,
      values.descripcion_falla.trim(),
      values.correo_reportante.trim().toLowerCase(),
      foto ? [foto.name, foto.size, foto.lastModified] : null
    ]);

  const focusFirstInvalid = () => {
    const errs = validate(values);
    if (errs.tipo_falla) tipoRef.current?.focus();
    else if (errs.descripcion_falla) descRef.current?.focus();
    else if (errs.correo_reportante) correoRef.current?.focus();
  };

  const submit = async () => {
    if (submitting) return; // anti double-tap
    if (rateSeconds > 0) return;
    if (!validateAll()) {
      focusFirstInvalid();
      return;
    }
    const fp = fingerprint();
    if (!idemRef.current || idemRef.current.fingerprint !== fp) {
      idemRef.current = { key: createIdempotencyKey(), fingerprint: fp };
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setSubmitting(true);
    setInlineError(null);
    try {
      const res = await qrPublicAdapter.reportarIncidencia(
        {
          token_qr: token,
          tipo_falla: values.tipo_falla as TipoFalla,
          descripcion_falla: values.descripcion_falla.trim(),
          correo_reportante: values.correo_reportante.trim() || null,
          evidencia_foto: foto
        },
        { idempotencyKey: idemRef.current.key, signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      idemRef.current = null; // regenerar tras éxito
      setResult(res);
      toast.current?.show({
        severity: 'success',
        summary: 'Reporte registrado',
        detail: `Ticket ${res.codigo_ticket} en estado REGISTRADA.`,
        life: 4500
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      if (isAdapterError(err)) {
        if (err.status === 422 && err.code === 'ASSET_DECOMMISSIONED') {
          idemRef.current = null;
          setInlineError({ kind: 'decommissioned', message: err.message, traceId: err.traceId });
          return;
        }
        if (err.status === 429) {
          // Mismo contenido → misma clave al reintentar.
          setInlineError({ kind: 'rate', retryAt: Date.now() + (err.retryAfterSeconds ?? 60) * 1000, traceId: err.traceId });
          return;
        }
        if (err.status === 400 && err.field && err.field in INITIAL) {
          idemRef.current = null;
          setServerError(err.field as keyof FormValues, err.message);
          return;
        }
      }
      // Red / 5xx / otros: datos intactos y la misma Idempotency-Key para reintentar.
      const traceId = isAdapterError(err) ? err.traceId : 'sin-trace';
      const summary = isAdapterError(err) ? (err.status === 0 ? 'Sin conexión' : `Error ${err.status}`) : 'Error inesperado';
      const message = err instanceof Error ? err.message : 'No se pudo enviar el reporte.';
      setInlineError({ kind: 'network', message, traceId });
      toast.current?.show({
        severity: 'error',
        summary: `${summary}: no se envió el reporte`,
        detail: `${message} Tus datos se conservaron; vuelve a pulsar «Enviar reporte». traceId: ${traceId}`,
        sticky: true
      });
    } finally {
      if (!controller.signal.aborted) setSubmitting(false);
    }
  };

  const copiarCodigo = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.codigo_ticket);
      toast.current?.show({ severity: 'info', summary: 'Código copiado', detail: result.codigo_ticket, life: 3000 });
    } catch {
      toast.current?.show({
        severity: 'warn',
        summary: 'No se pudo copiar',
        detail: `Anota el código manualmente: ${result.codigo_ticket}`,
        life: 6000
      });
    }
  };

  const descLen = values.descripcion_falla.length;
  const rateBlocked = rateSeconds > 0;
  const describedBy = (id: string, err?: string, help?: string) => [err ? `${id}-error` : null, help ?? null].filter(Boolean).join(' ') || undefined;

  const footer = result ? (
    <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
      <Button type="button" label="Cerrar" icon={primeIcon('pi pi-check')} onClick={closeAndReset} className="min-h-12 w-full text-base sm:w-auto" />
    </div>
  ) : (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        label="Cancelar"
        severity="secondary"
        outlined
        disabled={submitting}
        onClick={requestClose}
        className="min-h-12 w-full text-base sm:w-auto"
      />
      <Button
        type="submit"
        form="qr-reporte-form"
        label="Enviar reporte"
        icon={primeIcon('pi pi-send')}
        loading={submitting}
        disabled={submitting || rateBlocked || inlineError?.kind === 'decommissioned'}
        className="min-h-12 w-full text-base sm:w-auto"
      />
    </div>
  );

  return (
    <Dialog
      visible={visible}
      onHide={requestClose}
      header={result ? 'Reporte registrado' : 'Reportar avería o incidencia'}
      modal
      dismissableMask={false}
      closeOnEscape
      blockScroll
      draggable={false}
      resizable={false}
      focusOnShow={false}
      onShow={() => (result ? undefined : tipoRef.current?.focus())}
      footer={footer}
      breakpoints={{ '640px': '100vw' }}
      className="w-[560px] max-h-[90vh]"
      contentClassName="overflow-y-auto"
      ariaCloseIconLabel="Cerrar el reporte"
    >
      {result ? (
        <div className="flex flex-col items-start gap-4" role="status" aria-live="polite">
          <p className="text-base text-foreground">
            Tu reporte del bien <span className="font-mono font-semibold">{codigoInstitucional}</span> fue registrado. Guarda
            este código para hacer seguimiento con la mesa de ayuda:
          </p>
          <div className="w-full rounded-brand border border-border bg-muted p-4">
            <p className="text-sm text-muted-foreground">Código de ticket</p>
            <p className="break-all font-mono text-3xl font-bold text-foreground">{result.codigo_ticket}</p>
            <Tag className="mt-2" severity="info" icon={primeIcon('pi pi-inbox')} value={`Estado: ${result.estado}`} />
          </div>
          <Button
            type="button"
            label="Copiar código"
            icon={primeIcon('pi pi-copy')}
            severity="secondary"
            outlined
            onClick={copiarCodigo}
            className="min-h-12 w-full text-base sm:w-auto"
          />
        </div>
      ) : (
        <form
          id="qr-reporte-form"
          noValidate
          className="flex flex-col gap-6"
          aria-busy={submitting}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <p className="text-sm text-muted-foreground">
            Bien <span className="font-mono font-semibold text-foreground">{codigoInstitucional}</span>. Los campos con * son
            obligatorios.
          </p>

          {inlineError?.kind === 'decommissioned' && (
            <Message
              severity="error"
              className="w-full justify-start"
              text={`Error 422: ${inlineError.message} (traceId: ${inlineError.traceId})`}
            />
          )}
          {inlineError?.kind === 'rate' && (
            <RateLimitNotice retryAt={inlineError.retryAt} traceId={inlineError.traceId} />
          )}
          {inlineError?.kind === 'network' && (
            <Message
              severity="error"
              className="w-full justify-start"
              text={`No se pudo enviar: ${inlineError.message} Tus datos siguen aquí; pulsa «Enviar reporte» para reintentar. (traceId: ${inlineError.traceId})`}
            />
          )}

          <div className="flex flex-col gap-2">
            <label htmlFor="qr-tipo-falla" className="text-base font-medium text-foreground">
              Tipo de falla *
            </label>
            <Dropdown
              inputId="qr-tipo-falla"
              focusInputRef={tipoRef}
              value={values.tipo_falla}
              options={TIPO_FALLA_OPCIONES}
              onChange={(e) => setField('tipo_falla', e.value as TipoFalla)}
              onBlur={() => onBlur('tipo_falla')}
              placeholder="Selecciona el tipo de falla"
              invalid={!!errorOf('tipo_falla')}
              aria-invalid={!!errorOf('tipo_falla')}
              aria-describedby={describedBy('qr-tipo-falla', errorOf('tipo_falla'))}
              aria-required="true"
              className="h-12 w-full items-center text-base"
              panelClassName="text-base"
            />
            {errorOf('tipo_falla') && (
              <small id="qr-tipo-falla-error" className="text-destructive">
                {errorOf('tipo_falla')}
              </small>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="qr-descripcion" className="text-base font-medium text-foreground">
              Descripción de la falla *
            </label>
            <InputTextarea
              id="qr-descripcion"
              ref={descRef}
              value={values.descripcion_falla}
              onChange={(e) => setField('descripcion_falla', e.target.value)}
              onBlur={() => onBlur('descripcion_falla')}
              rows={4}
              autoResize
              maxLength={DESC_MAX}
              placeholder="¿Qué ocurre? Ej.: la pantalla no enciende desde esta mañana."
              invalid={!!errorOf('descripcion_falla')}
              aria-invalid={!!errorOf('descripcion_falla')}
              aria-describedby={describedBy('qr-descripcion', errorOf('descripcion_falla'), 'qr-descripcion-contador')}
              aria-required="true"
              className="w-full text-base"
            />
            <div className="flex items-start justify-between gap-2">
              {errorOf('descripcion_falla') ? (
                <small id="qr-descripcion-error" className="text-destructive">
                  {errorOf('descripcion_falla')}
                </small>
              ) : (
                <small className="text-muted-foreground">Entre {DESC_MIN} y {DESC_MAX} caracteres.</small>
              )}
              <small id="qr-descripcion-contador" className="shrink-0 tabular-nums text-muted-foreground" aria-live="polite">
                {descLen}/{DESC_MAX}
              </small>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="qr-correo" className="text-base font-medium text-foreground">
              Correo institucional (opcional)
            </label>
            <InputText
              id="qr-correo"
              ref={correoRef}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={values.correo_reportante}
              onChange={(e) => setField('correo_reportante', e.target.value)}
              onBlur={() => onBlur('correo_reportante')}
              placeholder="opcional@unsch.edu.pe"
              invalid={!!errorOf('correo_reportante')}
              aria-invalid={!!errorOf('correo_reportante')}
              aria-describedby={describedBy('qr-correo', errorOf('correo_reportante'), 'qr-correo-ayuda')}
              className="h-12 w-full text-base"
            />
            {errorOf('correo_reportante') ? (
              <small id="qr-correo-error" className="text-destructive">
                {errorOf('correo_reportante')}
              </small>
            ) : (
              <small id="qr-correo-ayuda" className="text-muted-foreground">
                Te avisaremos del avance si dejas tu correo @unsch.edu.pe.
              </small>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span id="qr-foto-label" className="text-base font-medium text-foreground">
              Foto de evidencia (opcional)
            </span>
            <div role="group" aria-labelledby="qr-foto-label" aria-describedby={fotoError ? 'qr-foto-error' : undefined}>
              {foto ? (
                <div className="flex min-h-12 items-center gap-2 rounded-brand border border-border bg-muted px-4 py-2">
                  <PrimeIcon name="pi-image" className="w-4 h-4 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{foto.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(foto.size)}</p>
                  </div>
                  <Button
                    type="button"
                    icon={primeIcon('pi pi-trash')}
                    rounded
                    text
                    severity="danger"
                    aria-label={`Quitar la foto ${foto.name}`}
                    onClick={() => setFoto(null)}
                    className="h-12 w-12 shrink-0"
                  />
                </div>
              ) : (
                <FileUpload
                  ref={fileUploadRef}
                  mode="basic"
                  name="evidencia_foto"
                  accept="image/jpeg,image/png"
                  customUpload
                  auto={false}
                  chooseLabel="Adjuntar foto (JPG o PNG, máx. 5 MB)"
                  chooseOptions={{ icon: primeIcon('pi pi-camera'), className: 'min-h-12 w-full text-base sm:w-auto' }}
                  onSelect={onFotoSelect}
                />
              )}
            </div>
            {fotoError && (
              <small id="qr-foto-error" className="text-destructive" role="alert">
                {fotoError}
              </small>
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
}
