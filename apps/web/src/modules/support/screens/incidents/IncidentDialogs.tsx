'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputSwitch } from 'primereact/inputswitch';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Message } from 'primereact/message';
import type { Toast } from 'primereact/toast';
import {
  SUPPORT_ASSETS,
  SUPPORT_LABS,
  createIdempotencyKey,
  isSupportAdapterError,
  type SupportAssetCatalogDTO,
  type SupportSessionDTO
} from '../../adapters/support-core';
import {
  supportIncidentsAdapter,
  type IncidentCategory,
  type IncidentPriority,
  type TicketIncidenciaDTO
} from '../../adapters/support-incidents.adapter';
import {
  DiscardUnsavedDialog,
  SupportFormField,
  fieldDescribedBy,
  showSupportErrorToast,
  showSupportSuccessToast
} from '../../shared/support-ui';

const CATEGORY_OPTIONS: { label: string; value: IncidentCategory }[] = [
  { label: 'Hardware TI', value: 'HARDWARE' },
  { label: 'Software / Licencias', value: 'SOFTWARE' },
  { label: 'Redes y Conectividad', value: 'RED' },
  { label: 'Infraestructura Eléctrica / UPS', value: 'ELECTRICA' },
  { label: 'Instrumental de Laboratorio', value: 'INSTRUMENTAL' },
  { label: 'Otra Categoría', value: 'OTRA' }
];

const SEVERITY_OPTIONS: { label: string; value: IncidentPriority }[] = [
  { label: 'Baja', value: 'BAJA' },
  { label: 'Media', value: 'MEDIA' },
  { label: 'Alta', value: 'ALTA' },
  { label: 'Crítica', value: 'CRITICA' }
];

interface RegistroFormValues {
  laboratorioId: string;
  activoId: string;
  categoriaFalla: IncidentCategory | '';
  severidadReportada: IncidentPriority | '';
  tituloFalla: string;
  descripcion: string;
  afectaPracticaEnCurso: boolean;
}

type RegistroField = keyof Omit<RegistroFormValues, 'afectaPracticaEnCurso'>;

const INITIAL_REGISTRO_VALUES: RegistroFormValues = {
  laboratorioId: '',
  activoId: '',
  categoriaFalla: '',
  severidadReportada: '',
  tituloFalla: '',
  descripcion: '',
  afectaPracticaEnCurso: false
};

function validateRegistroField(field: RegistroField, values: RegistroFormValues): string | undefined {
  switch (field) {
    case 'laboratorioId':
      return values.laboratorioId ? undefined : 'Selecciona un laboratorio.';
    case 'activoId':
      return values.activoId ? undefined : 'Selecciona el activo afectado.';
    case 'categoriaFalla':
      return values.categoriaFalla ? undefined : 'Selecciona una categoría de falla.';
    case 'severidadReportada':
      return values.severidadReportada ? undefined : 'Selecciona la severidad reportada.';
    case 'tituloFalla': {
      const len = values.tituloFalla.trim().length;
      if (len === 0) return 'Ingresa un título breve para la falla.';
      if (len < 5) return 'El título debe tener al menos 5 caracteres.';
      if (len > 140) return 'El título no debe exceder 140 caracteres.';
      return undefined;
    }
    case 'descripcion': {
      const len = values.descripcion.trim().length;
      if (len === 0) return 'Describe los síntomas o el contexto de la falla.';
      if (len < 10) return 'La descripción debe tener al menos 10 caracteres.';
      return undefined;
    }
  }
}

export function RegistroIncidenciaDialog({
  visible,
  onHide,
  sesion,
  onCreated,
  toastRef
}: {
  visible: boolean;
  onHide: () => void;
  sesion: SupportSessionDTO;
  onCreated: (created: TicketIncidenciaDTO) => void;
  toastRef: React.RefObject<Toast | null>;
}) {
  const [values, setValues] = useState<RegistroFormValues>(INITIAL_REGISTRO_VALUES);
  const [errors, setErrors] = useState<Partial<Record<RegistroField, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<RegistroField, boolean>>>({});
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  useEffect(() => {
    if (visible) {
      setValues(INITIAL_REGISTRO_VALUES);
      setErrors({});
      setTouched({});
      setIdempotencyKey(createIdempotencyKey());
      setConfirmDiscardOpen(false);
    }
  }, [visible]);

  const isDirty = useMemo(
    () =>
      Boolean(
        values.laboratorioId ||
          values.activoId ||
          values.categoriaFalla ||
          values.severidadReportada ||
          values.tituloFalla.trim() ||
          values.descripcion.trim() ||
          values.afectaPracticaEnCurso
      ),
    [values]
  );

  const filteredAssets = useMemo(() => {
    if (!values.laboratorioId) return SUPPORT_ASSETS;
    return SUPPORT_ASSETS.filter((a) => a.laboratorioId === values.laboratorioId);
  }, [values.laboratorioId]);

  const updateField = <K extends keyof RegistroFormValues>(
    field: K,
    nextValue: RegistroFormValues[K]
  ) => {
    setValues((prev) => {
      const next = { ...prev, [field]: nextValue };
      if (field === 'laboratorioId') {
        const currentAsset = SUPPORT_ASSETS.find((a) => a.id === prev.activoId);
        if (currentAsset && nextValue && currentAsset.laboratorioId !== nextValue) {
          next.activoId = '';
        }
      }
      if (field !== 'afectaPracticaEnCurso') {
        const f = field as RegistroField;
        if (touched[f] || errors[f]) {
          const msg = validateRegistroField(f, next);
          setErrors((e) => ({ ...e, [f]: msg }));
        }
      }
      return next;
    });
  };

  const handleBlur = (field: RegistroField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateRegistroField(field, values);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const requestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscardOpen(true);
    } else {
      onHide();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fields: RegistroField[] = [
      'laboratorioId',
      'activoId',
      'categoriaFalla',
      'severidadReportada',
      'tituloFalla',
      'descripcion'
    ];
    const nextErrors: Partial<Record<RegistroField, string>> = {};
    const nextTouched: Partial<Record<RegistroField, boolean>> = {};
    for (const f of fields) {
      nextTouched[f] = true;
      const msg = validateRegistroField(f, values);
      if (msg) nextErrors[f] = msg;
    }
    setTouched(nextTouched);
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await supportIncidentsAdapter.registrar(
        {
          laboratorioId: values.laboratorioId,
          activoId: values.activoId,
          categoriaFalla: values.categoriaFalla as IncidentCategory,
          severidadReportada: values.severidadReportada as IncidentPriority,
          tituloFalla: values.tituloFalla,
          descripcion: values.descripcion,
          afectaPracticaEnCurso: values.afectaPracticaEnCurso,
          idempotencyKey
        },
        {
          id: sesion.usuarioId,
          nombre: sesion.nombre,
          rol: sesion.rol
        }
      );
      showSupportSuccessToast(
        toastRef,
        'Incidencia registrada',
        `Ticket ${created.codigoTicket} creado con prioridad ${created.prioridad}.`
      );
      onCreated(created);
      onHide();
    } catch (err) {
      if (isSupportAdapterError(err) && err.field) {
        const errField = err.field as RegistroField;
        setTouched((prev) => ({ ...prev, [errField]: true }));
        setErrors((prev) => ({ ...prev, [errField]: err.message }));
      }
      showSupportErrorToast(toastRef, err, 'No se pudo registrar la incidencia');
    } finally {
      setSubmitting(false);
    }
  };

  const assetItemTemplate = (option: SupportAssetCatalogDTO) => (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-gray-800 tabular-nums">
            {option.codigoPatrimonial}
          </span>
          <span className="truncate text-sm font-medium text-gray-900">{option.denominacion}</span>
        </div>
        <div className="text-xs text-gray-600">
          {option.marca} {option.modelo} · Condición: {option.condicionTecnica}
        </div>
      </div>
      {option.situacionPatrimonial === 'DE_BAJA' ? (
        <Tag severity="danger" value="DE_BAJA" className="shrink-0" />
      ) : null}
    </div>
  );

  const assetValueTemplate = (option: SupportAssetCatalogDTO | undefined, props: { placeholder?: string }) => {
    if (!option) return <span className="text-gray-500">{props.placeholder}</span>;
    return (
      <span className="inline-flex items-center gap-2 truncate">
        <span className="font-mono text-xs font-semibold tabular-nums">
          {option.codigoPatrimonial}
        </span>
        <span className="truncate">{option.denominacion}</span>
        {option.situacionPatrimonial === 'DE_BAJA' ? (
          <Tag severity="danger" value="DE_BAJA" />
        ) : null}
      </span>
    );
  };

  return (
    <>
      <Dialog
        visible={visible}
        onHide={requestClose}
        header="Registrar nueva incidencia"
        dismissableMask={false}
        modal
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[640px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              onClick={requestClose}
              disabled={submitting}
            />
            <Button
              type="submit"
              form="registro-incidencia-form"
              label="Registrar incidencia"
              loading={submitting}
              disabled={submitting}
            />
          </div>
        }
      >
        <form id="registro-incidencia-form" onSubmit={handleSubmit} className="space-y-4 pt-1" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SupportFormField
              id="inc-lab"
              label="Laboratorio"
              required
              error={errors.laboratorioId}
            >
              <Dropdown
                inputId="inc-lab"
                value={values.laboratorioId}
                options={SUPPORT_LABS}
                optionLabel="nombre"
                optionValue="id"
                filter
                placeholder="Selecciona un laboratorio"
                onChange={(e) => updateField('laboratorioId', e.value ?? '')}
                onBlur={() => handleBlur('laboratorioId')}
                invalid={Boolean(errors.laboratorioId)}
                aria-describedby={fieldDescribedBy('inc-lab', errors.laboratorioId)}
                className="w-full"
              />
            </SupportFormField>

            <SupportFormField
              id="inc-cat"
              label="Categoría de falla"
              required
              error={errors.categoriaFalla}
            >
              <Dropdown
                inputId="inc-cat"
                value={values.categoriaFalla}
                options={CATEGORY_OPTIONS}
                optionLabel="label"
                optionValue="value"
                placeholder="Selecciona categoría"
                onChange={(e) => updateField('categoriaFalla', e.value ?? '')}
                onBlur={() => handleBlur('categoriaFalla')}
                invalid={Boolean(errors.categoriaFalla)}
                aria-describedby={fieldDescribedBy('inc-cat', errors.categoriaFalla)}
                className="w-full"
              />
            </SupportFormField>
          </div>

          <SupportFormField
            id="inc-activo"
            label="Activo patrimonial afectado"
            required
            error={errors.activoId}
            help="Incluye código patrimonial. Los bienes DE_BAJA están bloqueados por regla INV-ACT-01 (422)."
          >
            <Dropdown
              inputId="inc-activo"
              value={values.activoId}
              options={filteredAssets}
              optionLabel="denominacion"
              optionValue="id"
              filter
              filterBy="codigoPatrimonial,denominacion,marca,modelo"
              itemTemplate={assetItemTemplate}
              valueTemplate={assetValueTemplate}
              placeholder="Busca por código patrimonial o denominación"
              onChange={(e) => updateField('activoId', e.value ?? '')}
              onBlur={() => handleBlur('activoId')}
              invalid={Boolean(errors.activoId)}
              aria-describedby={fieldDescribedBy('inc-activo', errors.activoId, true)}
              className="w-full"
            />
          </SupportFormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SupportFormField
              id="inc-sev"
              label="Severidad reportada"
              required
              error={errors.severidadReportada}
            >
              <Dropdown
                inputId="inc-sev"
                value={values.severidadReportada}
                options={SEVERITY_OPTIONS}
                optionLabel="label"
                optionValue="value"
                placeholder="Selecciona severidad"
                onChange={(e) => updateField('severidadReportada', e.value ?? '')}
                onBlur={() => handleBlur('severidadReportada')}
                invalid={Boolean(errors.severidadReportada)}
                aria-describedby={fieldDescribedBy('inc-sev', errors.severidadReportada)}
                className="w-full"
              />
            </SupportFormField>

            <div className="flex flex-col justify-center rounded-brand border border-gray-200 bg-accent-ivory p-3">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="inc-practica" className="text-sm font-medium text-gray-800">
                  ¿Afecta práctica en curso?
                </label>
                <InputSwitch
                  inputId="inc-practica"
                  checked={values.afectaPracticaEnCurso}
                  onChange={(e) => updateField('afectaPracticaEnCurso', Boolean(e.value))}
                />
              </div>
              <span className="mt-1 text-xs text-gray-600">
                Escala automáticamente la prioridad operativa del ticket.
              </span>
            </div>
          </div>

          <SupportFormField
            id="inc-titulo"
            label="Título de la falla"
            required
            error={errors.tituloFalla}
          >
            <InputText
              id="inc-titulo"
              value={values.tituloFalla}
              maxLength={140}
              placeholder="Ej. Pérdida de enlace troncal en rack principal"
              onChange={(e) => updateField('tituloFalla', e.target.value)}
              onBlur={() => handleBlur('tituloFalla')}
              invalid={Boolean(errors.tituloFalla)}
              aria-describedby={fieldDescribedBy('inc-titulo', errors.tituloFalla)}
              className="w-full"
            />
          </SupportFormField>

          <SupportFormField
            id="inc-desc"
            label="Descripción técnica y síntomas"
            required
            error={errors.descripcion}
          >
            <InputTextarea
              id="inc-desc"
              value={values.descripcion}
              rows={3}
              autoResize
              placeholder="Detalla mensajes de error, condiciones observadas e impacto en el laboratorio..."
              onChange={(e) => updateField('descripcion', e.target.value)}
              onBlur={() => handleBlur('descripcion')}
              invalid={Boolean(errors.descripcion)}
              aria-describedby={fieldDescribedBy('inc-desc', errors.descripcion)}
              className="w-full"
            />
          </SupportFormField>

          <Message
            severity="info"
            className="w-full justify-start"
            text={`Idempotency-Key activa: ${idempotencyKey.slice(0, 12)}… (previene duplicados en reintentos).`}
          />
        </form>
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscardOpen}
        onKeepEditing={() => setConfirmDiscardOpen(false)}
        onDiscard={() => {
          setConfirmDiscardOpen(false);
          onHide();
        }}
      />
    </>
  );
}

export function CancelarIncidenciaDialog({
  visible,
  ticket,
  onHide,
  sesion,
  onCancelled,
  toastRef
}: {
  visible: boolean;
  ticket: TicketIncidenciaDTO | null;
  onHide: () => void;
  sesion: SupportSessionDTO;
  onCancelled: (updated: TicketIncidenciaDTO) => void;
  toastRef: React.RefObject<Toast | null>;
}) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setMotivo('');
      setError(undefined);
      setTouched(false);
    }
  }, [visible, ticket?.id]);

  const validate = (val: string): string | undefined => {
    const trimmed = val.trim();
    if (!trimmed) return 'El motivo de cancelación es obligatorio.';
    if (trimmed.length < 5) return 'Ingresa un motivo de al menos 5 caracteres.';
    return undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    setTouched(true);
    const err = validate(motivo);
    setError(err);
    if (err) return;

    setSubmitting(true);
    try {
      const updated = await supportIncidentsAdapter.cancelar(
        ticket.id,
        { motivoCancelacion: motivo, version: ticket.version },
        { nombre: sesion.nombre, rol: sesion.rol }
      );
      showSupportSuccessToast(
        toastRef,
        'Incidencia cancelada',
        `El ticket ${updated.codigoTicket} pasó a estado CANCELADA.`
      );
      onCancelled(updated);
      onHide();
    } catch (errResponse) {
      showSupportErrorToast(toastRef, errResponse, 'No se pudo cancelar la incidencia');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      visible={visible}
      onHide={() => {
        if (!submitting) onHide();
      }}
      header="Cancelar incidencia"
      dismissableMask={false}
      modal
      draggable={false}
      resizable={false}
      className="w-[94vw] max-w-[480px]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button
            type="button"
            label="Volver"
            outlined
            onClick={onHide}
            disabled={submitting}
          />
          <Button
            type="submit"
            form="cancelar-incidencia-form"
            label="Confirmar cancelación"
            severity="danger"
            loading={submitting}
            disabled={submitting}
          />
        </div>
      }
    >
      <form id="cancelar-incidencia-form" onSubmit={handleSubmit} className="space-y-4 pt-1" noValidate>
        {ticket ? (
          <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3 text-sm">
            <p className="font-semibold text-gray-900 tabular-nums">{ticket.codigoTicket}</p>
            <p className="mt-0.5 text-gray-700">{ticket.tituloFalla}</p>
          </div>
        ) : null}

        <SupportFormField
          id="inc-motivo-cancel"
          label="Motivo de cancelación"
          required
          error={error}
          help="Quedará registrado en la bitácora inmutable de la incidencia."
        >
          <InputTextarea
            id="inc-motivo-cancel"
            value={motivo}
            rows={3}
            autoResize
            placeholder="Ej. Reporte duplicado o falla resuelta por reinicio eléctrico."
            onChange={(e) => {
              const v = e.target.value;
              setMotivo(v);
              if (touched || error) setError(validate(v));
            }}
            onBlur={() => {
              setTouched(true);
              setError(validate(motivo));
            }}
            invalid={Boolean(error)}
            aria-describedby={fieldDescribedBy('inc-motivo-cancel', error, true)}
            className="w-full"
          />
        </SupportFormField>
      </form>
    </Dialog>
  );
}
