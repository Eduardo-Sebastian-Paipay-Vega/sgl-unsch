'use client';

/**
 * CMP-005 · ApprovalAndDictamenDialog (SCR-013 · RF-042, RF-043, RF-048).
 * Gestiona las transiciones de estado con validación onBlur → onChange tras error:
 *  - APROBAR traslado inter-facultad (ADMIN, documento_sustento INV-TRA-02)
 *  - RECIBIR traslado en destino (ADMIN / RESPONSABLE_LAB destino, INV-TRA-04)
 *  - CANCELAR traslado (ADMIN / RESPONSABLE_LAB origen, motivo ≥10 chars, INV-TRA-05)
 *  - DICTAMEN técnico de baja (TECNICO, informe + texto ≥20 chars)
 *  - AUTORIZAR baja definitiva (ADMIN, TypedConfirmDialog escribiendo "AUTORIZAR BAJA")
 *  - DEVOLUCION de préstamo (ADMIN / RESPONSABLE_LAB, con_danos → EN_FALLA)
 */
import React, { useEffect, useId, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { confirmDialog } from 'primereact/confirmdialog';
import type { Toast } from 'primereact/toast';
import { describeError } from '../adapters/adapter-core';
import { assetsOpsAdapter } from '../adapters/assets-ops.adapter';
import type { ExpedienteBajaDTO, PrestamoDTO, TrasladoDTO } from '../adapters/assets-ops.types';
import { describedBy, FormField, TypedConfirmDialog, showErrorToast } from '../ops-shared/components';
import { useFieldValidation, useUnsavedChangesGuard } from '../ops-shared/hooks';

export type MovementActionTarget =
  | { kind: 'APROBAR'; traslado: TrasladoDTO }
  | { kind: 'RECIBIR'; traslado: TrasladoDTO }
  | { kind: 'CANCELAR'; traslado: TrasladoDTO }
  | { kind: 'DICTAMEN'; baja: ExpedienteBajaDTO }
  | { kind: 'AUTORIZAR'; baja: ExpedienteBajaDTO }
  | { kind: 'DEVOLUCION'; prestamo: PrestamoDTO };

type Field = 'doc' | 'texto' | 'motivo' | 'resolucion';

export function ApprovalAndDictamenDialog({
  target,
  onHide,
  toast,
  onCompleted
}: {
  target: MovementActionTarget | null;
  onHide: () => void;
  toast: React.RefObject<Toast | null>;
  onCompleted: (summary: string, detail: string) => void;
}) {
  const baseId = useId();
  const id = (k: string) => `${baseId}-${k}`;
  const [doc, setDoc] = useState('');
  const [texto, setTexto] = useState('');
  const [motivo, setMotivo] = useState('');
  const [resolucion, setResolucion] = useState('');
  const [conDanos, setConDanos] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);

  useEffect(() => {
    setDoc('');
    setTexto('');
    setMotivo('');
    setResolucion('');
    setConDanos(false);
    setSubmitError(null);
  }, [target]);

  const kind = target?.kind ?? null;

  const validate = (field: Field): string | null => {
    if (field === 'doc') {
      if (kind === 'APROBAR' && doc.trim().length < 4) return 'Indica el número del documento de sustento (INV-TRA-02).';
      if (kind === 'DICTAMEN' && doc.trim().length < 4) return 'Indica el número del informe técnico.';
    }
    if (field === 'texto' && kind === 'DICTAMEN' && texto.trim().length < 20) {
      return 'El dictamen técnico debe tener al menos 20 caracteres.';
    }
    if (field === 'motivo' && kind === 'CANCELAR' && motivo.trim().length < 10) {
      return 'El motivo de cancelación debe tener al menos 10 caracteres.';
    }
    if (field === 'resolucion' && kind === 'AUTORIZAR' && resolucion.trim().length < 4) {
      return 'Indica el número de la resolución de autoridad.';
    }
    return null;
  };

  const { errors, onBlur, onChangeRevalidate, validateAll, reset } = useFieldValidation<Field>(validate);

  useEffect(() => {
    onChangeRevalidate('doc');
    onChangeRevalidate('texto');
    onChangeRevalidate('motivo');
    onChangeRevalidate('resolucion');
  }, [doc, texto, motivo, resolucion, onChangeRevalidate]);

  const isDirty = Boolean(target) && (doc.trim() !== '' || texto.trim() !== '' || motivo.trim() !== '' || resolucion.trim() !== '' || conDanos);
  useUnsavedChangesGuard(isDirty);

  const close = () => {
    if (isSubmitting) return;
    const doClose = () => {
      reset();
      onHide();
    };
    if (isDirty) {
      confirmDialog({
        header: 'Descartar cambios',
        message: 'Los datos ingresados se perderán. ¿Deseas cerrar de todos modos?',
        acceptLabel: 'Descartar',
        rejectLabel: 'Seguir editando',
        defaultFocus: 'reject',
        acceptClassName: 'p-button-danger',
        accept: doClose
      });
      return;
    }
    doClose();
  };

  const submit = async () => {
    if (!target) return;
    const requiredFields: Field[] =
      target.kind === 'APROBAR'
        ? ['doc']
        : target.kind === 'DICTAMEN'
          ? ['doc', 'texto']
          : target.kind === 'CANCELAR'
            ? ['motivo']
            : target.kind === 'AUTORIZAR'
              ? ['resolucion']
              : [];
    if (requiredFields.length > 0 && !validateAll(requiredFields)) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      switch (target.kind) {
        case 'APROBAR': {
          const res = await assetsOpsAdapter.aprobarTraslado(target.traslado.id, {
            documento_sustento: doc.trim(),
            observacion: texto.trim() || undefined
          });
          onCompleted('Traslado aprobado', `${res.codigo_solicitud} pasó a pendiente de recepción.`);
          break;
        }
        case 'RECIBIR': {
          const res = await assetsOpsAdapter.recibirTraslado(target.traslado.id, {
            observacion: texto.trim() || undefined
          });
          onCompleted('Recepción confirmada', `${res.codigo_solicitud} aplicado en ${res.laboratorio_destino.codigo_sala}.`);
          break;
        }
        case 'CANCELAR': {
          const res = await assetsOpsAdapter.cancelarTraslado(target.traslado.id, { motivo: motivo.trim() });
          onCompleted('Traslado cancelado', `${res.codigo_solicitud} · el bien volvió a DISPONIBLE.`);
          break;
        }
        case 'DICTAMEN': {
          const res = await assetsOpsAdapter.emitirDictamen(target.baja.id, {
            numero_informe: doc.trim(),
            texto: texto.trim()
          });
          onCompleted('Dictamen técnico emitido', `${res.codigo_expediente} listo para autorización de ADMIN.`);
          break;
        }
        case 'AUTORIZAR': {
          const res = await assetsOpsAdapter.autorizarBaja(target.baja.id, {
            numero_resolucion: resolucion.trim()
          });
          onCompleted('Baja definitiva autorizada', `${res.codigo_expediente} · ${res.activo.codigo_institucional} pasó a DE_BAJA.`);
          break;
        }
        case 'DEVOLUCION': {
          const res = await assetsOpsAdapter.registrarDevolucion(target.prestamo.id, {
            con_danos: conDanos,
            observacion: texto.trim() || undefined
          });
          onCompleted(
            'Devolución registrada',
            conDanos
              ? `${res.codigo_prestamo} · el activo pasó a EN_FALLA.`
              : `${res.codigo_prestamo} · el activo volvió a DISPONIBLE.`
          );
          break;
        }
      }
      reset();
    } catch (error) {
      setSubmitError(error);
      showErrorToast(toast, error, 'No se pudo completar la acción');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!target) return null;
  const err = submitError ? describeError(submitError) : null;

  if (target.kind === 'AUTORIZAR') {
    const b = target.baja;
    return (
      <TypedConfirmDialog
        visible
        onHide={close}
        header={`Autorizar baja definitiva · ${b.codigo_expediente}`}
        phrase="AUTORIZAR BAJA"
        confirmLabel="Autorizar baja definitiva"
        onConfirm={() => void submit()}
        isSubmitting={isSubmitting}
        severity="danger"
        extraValid={resolucion.trim().length >= 4}
      >
        <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3 text-sm">
          <p className="font-semibold text-gray-900">
            {b.activo.codigo_institucional} · {b.activo.descripcion}
          </p>
          <p className="mt-1 text-xs text-gray-700">
            Dictamen técnico: <strong className="tabular-nums">{b.dictamen?.numero_informe ?? 'Pendiente'}</strong> —{' '}
            {b.dictamen?.texto ?? 'Sin dictamen'}
          </p>
        </div>
        <Message
          severity="warn"
          className="w-full justify-start"
          text="El estado DE_BAJA es terminal e irreversible (INV-ACT-01): el bien no volverá a estar disponible para traslados ni préstamos."
        />
        <FormField id={id('res')} label="Número de resolución" required error={errors.resolucion}>
          <InputText
            id={id('res')}
            value={resolucion}
            onChange={(e) => setResolucion(e.target.value)}
            onBlur={() => onBlur('resolucion')}
            placeholder="Ej. RES-R-2026-0412"
            invalid={Boolean(errors.resolucion)}
            aria-invalid={Boolean(errors.resolucion)}
            aria-describedby={describedBy(id('res'), errors.resolucion)}
            className="min-h-[44px] w-full text-base md:text-sm"
            disabled={isSubmitting}
          />
        </FormField>
        {err ? (
          <Message
            severity="error"
            className="w-full justify-start"
            text={`${err.summary}: ${err.detail}${err.traceId ? ` · correlationId ${err.traceId}` : ''}`}
          />
        ) : null}
      </TypedConfirmDialog>
    );
  }

  const headers: Record<Exclude<MovementActionTarget['kind'], 'AUTORIZAR'>, string> = {
    APROBAR: `Aprobar traslado · ${target.kind === 'APROBAR' ? target.traslado.codigo_solicitud : ''}`,
    RECIBIR: `Confirmar recepción · ${target.kind === 'RECIBIR' ? target.traslado.codigo_solicitud : ''}`,
    CANCELAR: `Cancelar solicitud · ${target.kind === 'CANCELAR' ? target.traslado.codigo_solicitud : ''}`,
    DICTAMEN: `Emitir dictamen técnico · ${target.kind === 'DICTAMEN' ? target.baja.codigo_expediente : ''}`,
    DEVOLUCION: `Registrar devolución · ${target.kind === 'DEVOLUCION' ? target.prestamo.codigo_prestamo : ''}`
  };

  const confirmLabels: Record<Exclude<MovementActionTarget['kind'], 'AUTORIZAR'>, string> = {
    APROBAR: 'Aprobar traslado',
    RECIBIR: 'Confirmar recepción',
    CANCELAR: 'Cancelar solicitud',
    DICTAMEN: 'Emitir dictamen',
    DEVOLUCION: 'Registrar devolución'
  };

  return (
    <Dialog
      visible
      onHide={close}
      header={headers[target.kind]}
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
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button type="button" label="Cancelar" text severity="secondary" onClick={close} disabled={isSubmitting} />
          <Button
            type="button"
            label={confirmLabels[target.kind]}
            severity={target.kind === 'CANCELAR' ? 'danger' : undefined}
            onClick={() => void submit()}
            loading={isSubmitting}
            disabled={isSubmitting}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {err ? (
          <Message
            severity="error"
            className="w-full justify-start"
            text={`${err.summary}: ${err.detail}${err.traceId ? ` · correlationId ${err.traceId}` : ''}`}
          />
        ) : null}

        {target.kind === 'APROBAR' ? (
          <>
            <p className="text-sm text-gray-700">
              Bien <strong>{target.traslado.activo.codigo_institucional}</strong> ·{' '}
              {target.traslado.laboratorio_origen.codigo_sala} → {target.traslado.laboratorio_destino.codigo_sala}
            </p>
            <FormField id={id('doc-ap')} label="Documento de sustento (INV-TRA-02)" required error={errors.doc}>
              <InputText
                id={id('doc-ap')}
                value={doc}
                onChange={(e) => setDoc(e.target.value)}
                onBlur={() => onBlur('doc')}
                placeholder="Ej. MEMO-045-2026-OCP"
                invalid={Boolean(errors.doc)}
                aria-describedby={describedBy(id('doc-ap'), errors.doc)}
                className="min-h-[44px] w-full text-base md:text-sm"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField id={id('obs-ap')} label="Observación (opcional)">
              <InputTextarea id={id('obs-ap')} value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} className="w-full text-base md:text-sm" disabled={isSubmitting} />
            </FormField>
          </>
        ) : null}

        {target.kind === 'RECIBIR' ? (
          <>
            <Message
              severity="info"
              className="w-full justify-start"
              text={`Al confirmar la recepción, el activo ${target.traslado.activo.codigo_institucional} pasará a ${target.traslado.laboratorio_destino.codigo_sala} conservando su código institucional (INV-TRA-07).`}
            />
            <FormField id={id('obs-rec')} label="Observación de recepción (opcional)">
              <InputTextarea id={id('obs-rec')} value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} className="w-full text-base md:text-sm" disabled={isSubmitting} />
            </FormField>
          </>
        ) : null}

        {target.kind === 'CANCELAR' ? (
          <>
            <p className="text-sm text-gray-700">
              Al cancelar <strong>{target.traslado.codigo_solicitud}</strong>, el bien volverá a estado <strong>DISPONIBLE</strong> en{' '}
              {target.traslado.laboratorio_origen.codigo_sala} (INV-TRA-05).
            </p>
            <FormField id={id('mot-can')} label="Motivo de cancelación" required error={errors.motivo} help="Mínimo 10 caracteres">
              <InputTextarea
                id={id('mot-can')}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                onBlur={() => onBlur('motivo')}
                rows={3}
                invalid={Boolean(errors.motivo)}
                aria-describedby={describedBy(id('mot-can'), errors.motivo, true)}
                className="w-full text-base md:text-sm"
                disabled={isSubmitting}
              />
            </FormField>
          </>
        ) : null}

        {target.kind === 'DICTAMEN' ? (
          <>
            <p className="text-sm text-gray-700">
              Bien <strong>{target.baja.activo.codigo_institucional}</strong> · {target.baja.activo.descripcion}
            </p>
            <FormField id={id('inf-dic')} label="Número de informe técnico" required error={errors.doc}>
              <InputText
                id={id('inf-dic')}
                value={doc}
                onChange={(e) => setDoc(e.target.value)}
                onBlur={() => onBlur('doc')}
                placeholder="Ej. INF-TEC-2026-089"
                invalid={Boolean(errors.doc)}
                aria-describedby={describedBy(id('inf-dic'), errors.doc)}
                className="min-h-[44px] w-full text-base md:text-sm"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField id={id('txt-dic')} label="Evaluación y diagnóstico técnico" required error={errors.texto} help="Mínimo 20 caracteres">
              <InputTextarea
                id={id('txt-dic')}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onBlur={() => onBlur('texto')}
                rows={4}
                invalid={Boolean(errors.texto)}
                aria-describedby={describedBy(id('txt-dic'), errors.texto, true)}
                className="w-full text-base md:text-sm"
                disabled={isSubmitting}
              />
            </FormField>
          </>
        ) : null}

        {target.kind === 'DEVOLUCION' ? (
          <>
            <p className="text-sm text-gray-700">
              Préstamo <strong>{target.prestamo.codigo_prestamo}</strong> · Prestatario: {target.prestamo.prestatario}
            </p>
            <label htmlFor={id('danos')} className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-brand border border-gray-200 p-3">
              <Checkbox inputId={id('danos')} checked={conDanos} onChange={(e) => setConDanos(Boolean(e.checked))} disabled={isSubmitting} />
              <span className="text-sm text-gray-900">El equipo presenta daños físicos o falla técnica (pasará a EN_FALLA)</span>
            </label>
            <FormField id={id('obs-dev')} label="Observaciones de retorno (opcional)">
              <InputTextarea id={id('obs-dev')} value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} className="w-full text-base md:text-sm" disabled={isSubmitting} />
            </FormField>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
