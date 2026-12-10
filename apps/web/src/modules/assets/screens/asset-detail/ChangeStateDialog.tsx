'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-004 (Dialog transaccional) — RF-014.
 * `PATCH /activos/:id/estado` con `If-Match: version`. Destino limitado a
 * `TRANSICIONES_MANUALES`, motivo obligatorio 10–500 (INV-ACT-07), validación
 * onBlur → onChange tras error, unsaved guard al cerrar, anti-double-submit.
 * 412: Message en el diálogo + "Recargar versión actual" (aplica `detail.actual` a la
 * ficha y conserva el motivo escrito). 422: transición ilegal / DE_BAJA explicada.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputTextarea } from 'primereact/inputtextarea';
import { Message } from 'primereact/message';
import { type AdapterError, isAdapterError } from '../../adapters/adapter-core';
import {
  assetsAdapter,
  type ActivoDetalleDTO,
  type ConflictoVersionDetalle
} from '../../adapters/assets.adapter';
import { AssetStateTag } from '../../components/AssetStateTags';
import { CONDICION_VISUAL, TRANSICIONES_MANUALES } from '../../lib/asset-state';
import { useFieldValidation, useUnsavedChangesGuard } from '../../lib/hooks';

interface FormValues {
  destino: string | null;
  motivo: string;
}

const EMPTY: FormValues = { destino: null, motivo: '' };
const MOTIVO_MIN = 10;
const MOTIVO_MAX = 500;

const validate = (v: FormValues): Partial<Record<keyof FormValues, string>> => {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  if (!v.destino) errors.destino = 'Selecciona la condición técnica de destino.';
  const len = v.motivo.trim().length;
  if (len === 0) errors.motivo = 'El motivo es obligatorio: queda en el historial auditable (INV-ACT-07).';
  else if (len < MOTIVO_MIN) errors.motivo = `El motivo debe tener al menos ${MOTIVO_MIN} caracteres.`;
  else if (len > MOTIVO_MAX) errors.motivo = `El motivo no puede superar ${MOTIVO_MAX} caracteres.`;
  return errors;
};

export interface ChangeStateDialogProps {
  visible: boolean;
  activo: ActivoDetalleDTO;
  onHide: () => void;
  /** Respuesta 200: la ficha adopta la nueva versión. */
  onApplied: (actualizado: ActivoDetalleDTO, resumen: string) => void;
  /** 412: aplica la versión vigente del servidor a la ficha. */
  onReloadVersion: (actual: ActivoDetalleDTO) => void;
  /** Errores no recuperables en el diálogo (red, 500, 403): Toast sticky. */
  onActionError: (error: unknown) => void;
}

export function ChangeStateDialog({
  visible,
  activo,
  onHide,
  onApplied,
  onReloadVersion,
  onActionError
}: ChangeStateDialogProps) {
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState<AdapterError<ConflictoVersionDetalle> | null>(null);
  const [illegal, setIllegal] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const { errorOf, onBlur, onChangeValidate, validateAll, reset } = useFieldValidation(values, validate);

  const deBaja = activo.situacion_patrimonial === 'DE_BAJA';
  const opciones = useMemo(
    () =>
      (TRANSICIONES_MANUALES.condicion_tecnica[activo.condicion_tecnica] ?? []).map((v) => ({
        value: v,
        label: CONDICION_VISUAL[v as keyof typeof CONDICION_VISUAL]?.label ?? v
      })),
    [activo.condicion_tecnica]
  );

  // Si la versión recargada cambia el origen, el destino elegido puede dejar de ser válido.
  useEffect(() => {
    if (values.destino && !opciones.some((o) => o.value === values.destino)) {
      setValues((v) => ({ ...v, destino: null }));
    }
  }, [opciones, values.destino]);

  const isDirty = values.destino !== null || values.motivo.trim().length > 0;
  useUnsavedChangesGuard(visible && isDirty);

  const clearAndHide = useCallback(() => {
    setValues(EMPTY);
    setConflict(null);
    setIllegal(null);
    reset();
    onHide();
  }, [onHide, reset]);

  const requestClose = useCallback(() => {
    if (submittingRef.current) return;
    if (!isDirty) {
      clearAndHide();
      return;
    }
    confirmDialog({
      header: 'Descartar cambios',
      message: 'Escribiste un motivo o elegiste un destino. ¿Cerrar sin aplicar el cambio de estado?',
      icon: primeIcon('pi pi-exclamation-triangle'),
      acceptLabel: 'Descartar',
      rejectLabel: 'Seguir editando',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: clearAndHide
    });
  }, [clearAndHide, isDirty]);

  const submit = async () => {
    if (submittingRef.current || deBaja) return;
    setIllegal(null);
    if (!validateAll()) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const actualizado = await assetsAdapter.cambiarEstado(
        activo.id,
        { eje: 'condicion_tecnica', valor: values.destino!, motivo: values.motivo.trim() },
        { ifMatch: activo.version }
      );
      const label = CONDICION_VISUAL[actualizado.condicion_tecnica]?.label ?? actualizado.condicion_tecnica;
      onApplied(actualizado, `Condición técnica: ${label} · v${actualizado.version}`);
      clearAndHide();
    } catch (error) {
      // Nunca se resetea el formulario en catch: el motivo escrito se preserva.
      if (isAdapterError(error) && error.status === 412) {
        setConflict(error as AdapterError<ConflictoVersionDetalle>);
      } else if (isAdapterError(error) && error.status === 422) {
        setIllegal(error.message);
      } else {
        onActionError(error);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const reloadVersion = () => {
    const actual = conflict?.detail?.actual;
    if (actual) onReloadVersion(actual);
    setConflict(null);
  };

  const motivoErr = errorOf('motivo');
  const destinoErr = errorOf('destino');
  const motivoLen = values.motivo.trim().length;

  const footer = (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        label="Cancelar"
        outlined
        severity="secondary"
        disabled={submitting}
        className="m-0 min-h-11 md:min-h-0"
        onClick={requestClose}
      />
      <Button
        type="submit"
        form="change-state-form"
        label="Confirmar cambio de estado"
        icon={primeIcon('pi pi-check')}
        loading={submitting}
        disabled={deBaja || !!conflict}
        className="m-0 min-h-11 md:min-h-0"
      />
    </div>
  );

  return (
    <Dialog
      visible={visible}
      onHide={requestClose}
      header="Cambiar condición técnica"
      modal
      dismissableMask={false}
      closeOnEscape={!submitting}
      closable={!submitting}
      footer={footer}
      className="w-full max-w-lg"
      breakpoints={{ '767px': '95vw' }}
      blockScroll
    >
      <form
        id="change-state-form"
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Estado actual:</span>
          <AssetStateTag eje="condicion_tecnica" valor={activo.condicion_tecnica} />
          <span className="font-mono text-xs tabular-nums">v{activo.version}</span>
        </div>

        {deBaja && (
          <Message severity="warn" className="w-full justify-start" text="Activo DE_BAJA: no admite transiciones (INV-ACT-01)." />
        )}

        {conflict && (
          <div role="alert" className="flex flex-col items-start gap-2">
            <Message
              severity="warn"
              className="w-full justify-start"
              content={
                <div className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold">Conflicto de versión (HTTP 412)</span>
                  <span>
                    {conflict.message} Tu versión v{activo.version}
                    {conflict.detail?.actual ? `; vigente v${conflict.detail.actual.version}` : ''}. Tu motivo se conserva.
                  </span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">traceId: {conflict.traceId}</span>
                </div>
              }
            />
            <Button
              type="button"
              label="Recargar versión actual"
              icon={primeIcon('pi pi-refresh')}
              size="small"
              outlined
              className="min-h-11 md:min-h-0"
              onClick={reloadVersion}
            />
          </div>
        )}

        {illegal && (
          <Message
            severity="error"
            role="alert"
            className="w-full justify-start"
            text={`Transición no permitida (HTTP 422 ILLEGAL_STATE_TRANSITION): ${illegal}`}
          />
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="cs-destino" className="text-sm font-medium text-foreground">
            Condición de destino <span className="text-destructive" aria-hidden="true">*</span>
          </label>
          <Dropdown
            inputId="cs-destino"
            value={values.destino}
            options={opciones}
            optionLabel="label"
            optionValue="value"
            placeholder="Selecciona el destino"
            disabled={deBaja || submitting}
            invalid={!!destinoErr}
            aria-invalid={!!destinoErr}
            aria-describedby={destinoErr ? 'cs-destino-error' : undefined}
            className="w-full text-base md:text-sm"
            onChange={(e) => {
              const next = { ...values, destino: e.value as string };
              setValues(next);
              onChangeValidate('destino', next);
            }}
            onBlur={() => onBlur('destino')}
          />
          {destinoErr && (
            <small id="cs-destino-error" className="text-destructive">
              {destinoErr}
            </small>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="cs-motivo" className="text-sm font-medium text-foreground">
            Motivo del cambio <span className="text-destructive" aria-hidden="true">*</span>
          </label>
          <InputTextarea
            id="cs-motivo"
            value={values.motivo}
            rows={4}
            maxLength={MOTIVO_MAX}
            autoResize
            disabled={deBaja || submitting}
            invalid={!!motivoErr}
            aria-invalid={!!motivoErr}
            aria-describedby={motivoErr ? 'cs-motivo-error' : 'cs-motivo-help'}
            className="w-full text-base md:text-sm"
            onChange={(e) => {
              const next = { ...values, motivo: e.target.value };
              setValues(next);
              onChangeValidate('motivo', next);
            }}
            onBlur={() => onBlur('motivo')}
          />
          <div className="flex items-start justify-between gap-4">
            {motivoErr ? (
              <small id="cs-motivo-error" className="text-destructive">
                {motivoErr}
              </small>
            ) : (
              <small id="cs-motivo-help" className="text-muted-foreground">
                Entre {MOTIVO_MIN} y {MOTIVO_MAX} caracteres. Queda registrado en el historial.
              </small>
            )}
            <small className="shrink-0 tabular-nums text-muted-foreground">
              {motivoLen}/{MOTIVO_MAX}
            </small>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
