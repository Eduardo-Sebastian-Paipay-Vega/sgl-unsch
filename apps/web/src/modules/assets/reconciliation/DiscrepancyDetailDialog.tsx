'use client';

/**
 * Detalle y regularización de una discrepancia (SCR-012 · CMP-004, acción de fila).
 * Formulario con validación onBlur → onChange tras error, anti doble envío,
 * preservación del texto ante fallo de red y confirmación al cerrar con cambios.
 */
import React, { useEffect, useId, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { Message } from 'primereact/message';
import { confirmDialog } from 'primereact/confirmdialog';
import { describeError } from '../adapters/adapter-core';
import type { DiscrepanciaDTO } from '../adapters/assets-ops.types';
import { FormField, describedBy, formatDateTime } from '../ops-shared/components';
import { useFieldValidation, useUnsavedChangesGuard } from '../ops-shared/hooks';
import { DiscrepanciaTag } from './reconciliation-visual';

export interface DiscrepancyDetailDialogProps {
  discrepancia: DiscrepanciaDTO | null;
  mode: 'regularizar' | 'ver';
  onHide: () => void;
  onSubmit: (observacion: string) => Promise<void>;
}

function Dato({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-600">{label}</dt>
      <dd className="text-sm text-gray-900">{children}</dd>
    </div>
  );
}

export function DiscrepancyDetailDialog({ discrepancia, mode, onHide, onSubmit }: DiscrepancyDetailDialogProps) {
  const id = useId();
  const obsId = `${id}-obs`;
  const [observacion, setObservacion] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const editable = mode === 'regularizar';
  const isDirty = editable && observacion.trim().length > 0;
  useUnsavedChangesGuard(isDirty);

  const { errors, onBlur, onChangeRevalidate, validateAll, reset } = useFieldValidation<'observacion'>(() =>
    observacion.trim().length < 10 ? 'Describe la regularización (mínimo 10 caracteres).' : null
  );

  // Re-validación onChange (solo si el campo ya mostró error) con el valor ya aplicado.
  useEffect(() => {
    onChangeRevalidate('observacion');
  }, [observacion, onChangeRevalidate]);

  useEffect(() => {
    if (!discrepancia) {
      setObservacion('');
      setSubmitError(null);
      reset();
    }
  }, [discrepancia, reset]);

  const close = () => {
    if (isSubmitting) return;
    if (isDirty) {
      confirmDialog({
        header: 'Descartar cambios',
        message: 'La observación escrita se perderá. ¿Deseas cerrar de todos modos?',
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
    if (!validateAll(['observacion'])) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(observacion.trim());
      setObservacion('');
    } catch (error) {
      setSubmitError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const d = discrepancia;
  const err = submitError ? describeError(submitError) : null;

  return (
    <Dialog
      visible={Boolean(d)}
      onHide={close}
      header={editable ? 'Regularizar discrepancia' : 'Detalle de la discrepancia'}
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      draggable={false}
      resizable={false}
      modal
      className="w-[95vw] max-w-[560px]"
      contentClassName="max-h-[75vh]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button type="button" label={editable ? 'Cancelar' : 'Cerrar'} text severity="secondary" onClick={close} disabled={isSubmitting} />
          {editable ? (
            <Button type="button" label="Marcar como regularizada" onClick={submit} loading={isSubmitting} disabled={isSubmitting} />
          ) : null}
        </div>
      }
    >
      {d ? (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Dato label="Código institucional">
              <span className="font-mono tabular-nums">{d.codigo_institucional}</span>
            </Dato>
            <Dato label="Código SBN">
              <span className="font-mono tabular-nums">{d.codigo_patrimonial_sbn ?? 'Sin código'}</span>
            </Dato>
            <Dato label="Descripción">
              <span className="break-words">{d.descripcion}</span>
            </Dato>
            <Dato label="Marca / Modelo">
              {d.marca} · {d.modelo}
            </Dato>
            <Dato label="Laboratorio esperado">{d.laboratorio_esperado ? `${d.laboratorio_esperado.codigo_sala} · ${d.laboratorio_esperado.nombre_lab}` : 'Sin registro contable'}</Dato>
            <Dato label="Laboratorio hallado">{d.laboratorio_hallado ? `${d.laboratorio_hallado.codigo_sala} · ${d.laboratorio_hallado.nombre_lab}` : 'No hallado en el conteo'}</Dato>
            <Dato label="Resultado del cruce">
              <DiscrepanciaTag tipo={d.tipo} />
            </Dato>
            {d.regularizada ? (
              <Dato label="Regularizada">
                <span className="tabular-nums">{formatDateTime(d.regularizada_en)}</span>
              </Dato>
            ) : null}
          </dl>
          {d.observacion_regularizacion ? (
            <p className="rounded-brand bg-accent-ivory p-3 text-sm text-gray-800">{d.observacion_regularizacion}</p>
          ) : null}
          {editable ? (
            <>
              <p className="text-sm text-gray-700">
                La regularización documenta la acción tomada (alta de sobrante, ubicación corregida o inicio de trámite). Los traslados y
                bajas definitivas se gestionan en <strong>Movimientos patrimoniales</strong>.
              </p>
              <FormField id={obsId} label="Observación de regularización" required error={errors.observacion} help="Mínimo 10 caracteres.">
                <InputTextarea
                  id={obsId}
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  onBlur={() => onBlur('observacion')}
                  rows={4}
                  autoResize
                  maxLength={500}
                  invalid={Boolean(errors.observacion)}
                  aria-invalid={Boolean(errors.observacion)}
                  aria-describedby={describedBy(obsId, errors.observacion, true)}
                  disabled={isSubmitting}
                  className="w-full text-base md:text-sm"
                />
              </FormField>
              {err ? (
                <Message
                  severity="error"
                  className="w-full justify-start"
                  text={`${err.summary}: ${err.detail}${err.traceId ? ` · correlationId ${err.traceId}` : ''}`}
                />
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
