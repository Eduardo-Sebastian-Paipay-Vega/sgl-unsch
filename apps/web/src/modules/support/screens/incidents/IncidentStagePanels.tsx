'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Card } from 'primereact/card';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputNumber } from 'primereact/inputnumber';
import { InputSwitch } from 'primereact/inputswitch';
import { RadioButton } from 'primereact/radiobutton';
import { FileUpload, type FileUploadHandlerEvent } from 'primereact/fileupload';
import { Image } from 'primereact/image';
import { Galleria } from 'primereact/galleria';
import { Dialog } from 'primereact/dialog';
import { Tag } from 'primereact/tag';
import { Message } from 'primereact/message';
import type { Toast } from 'primereact/toast';
import {
  CheckCircle2,
  FileText,
  Images,
  RotateCcw,
  UserCheck,
  Wrench
} from 'lucide-react';
import {
  SUPPORT_TECNICOS,
  type SupportSessionDTO,
  type SupportTecnicoCatalogDTO
} from '../../adapters/support-core';
import {
  supportIncidentsAdapter,
  type DiagnosticoIncidenciaDTO,
  type EvidenciaIncidenciaDTO,
  type MantenimientoCorrectivoDTO,
  type TicketDetalle360DTO,
  type TicketIncidenciaDTO
} from '../../adapters/support-incidents.adapter';
import {
  SupportFormField,
  fieldDescribedBy,
  formatDateTimePE,
  showSupportErrorToast,
  showSupportSuccessToast
} from '../../shared/support-ui';

/* ------------------------------ CMP-002: Asignación de Técnico ------------------------------ */

export function AsignacionTecnicoPanel({
  ticket,
  sesion,
  onUpdated,
  toastRef
}: {
  ticket: TicketIncidenciaDTO;
  sesion: SupportSessionDTO;
  onUpdated: (detalle: TicketDetalle360DTO) => void;
  toastRef: React.RefObject<Toast | null>;
}) {
  const [tecnicoId, setTecnicoId] = useState<string>('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const activeTecnicos = useMemo(
    () => SUPPORT_TECNICOS.filter((t) => t.activo),
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!tecnicoId) {
      setError('Selecciona un técnico activo para asignar el ticket.');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await supportIncidentsAdapter.asignarTecnico(
        ticket.id,
        { tecnicoId, version: ticket.version },
        { nombre: sesion.nombre, rol: sesion.rol }
      );
      showSupportSuccessToast(
        toastRef,
        'Técnico asignado',
        `Ticket ${ticket.codigoTicket} pasó a estado ASIGNADA.`
      );
      onUpdated(updated);
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'Error al asignar técnico');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      className="border border-gray-200 shadow-card"
      pt={{ body: { className: 'p-5' }, content: { className: 'p-0' } }}
    >
      <div className="flex items-center gap-2 mb-3">
        <UserCheck className="h-5 w-5 text-brand-primary" aria-hidden="true" />
        <h2 className="font-heading text-lg font-semibold text-gray-900">
          Asignación de técnico especialista
        </h2>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        Asigna un técnico habilitado para iniciar el diagnóstico del activo{' '}
        <span className="font-mono font-semibold text-gray-800 tabular-nums">
          {ticket.codigoPatrimonial}
        </span>
        .
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-end" noValidate>
        <SupportFormField
          id="asig-tecnico"
          label="Técnico responsable"
          required
          error={error}
          className="flex-1"
        >
          <Dropdown
            inputId="asig-tecnico"
            value={tecnicoId}
            options={activeTecnicos}
            optionLabel="nombreCompleto"
            optionValue="id"
            filter
            placeholder="Selecciona un técnico"
            itemTemplate={(t: SupportTecnicoCatalogDTO) => (
              <div className="py-0.5">
                <p className="text-sm font-medium text-gray-900">{t.nombreCompleto}</p>
                <p className="text-xs text-gray-600">{t.especialidad}</p>
              </div>
            )}
            onChange={(e) => {
              const v = e.value ?? '';
              setTecnicoId(v);
              if (touched || error) {
                setError(v ? undefined : 'Selecciona un técnico activo para asignar el ticket.');
              }
            }}
            onBlur={() => {
              setTouched(true);
              if (!tecnicoId) setError('Selecciona un técnico activo para asignar el ticket.');
            }}
            invalid={Boolean(error)}
            aria-describedby={fieldDescribedBy('asig-tecnico', error)}
            className="w-full"
          />
        </SupportFormField>

        <Button
          type="submit"
          label="Asignar técnico"
          loading={submitting}
          disabled={submitting}
          className="min-h-[44px] shrink-0"
        />
      </form>
    </Card>
  );
}

/* ------------------------------ CMP-003: Diagnóstico Append-Only ------------------------------ */

export function DiagnosticoAppendForm({
  ticket,
  diagnosticos,
  canEdit,
  sesion,
  onUpdated,
  toastRef
}: {
  ticket: TicketIncidenciaDTO;
  diagnosticos: DiagnosticoIncidenciaDTO[];
  canEdit: boolean;
  sesion: SupportSessionDTO;
  onUpdated: (detalle: TicketDetalle360DTO) => void;
  toastRef: React.RefObject<Toast | null>;
}) {
  const [causaRaiz, setCausaRaiz] = useState('');
  const [accionPropuesta, setAccionPropuesta] = useState('');
  const [tiempoEstimado, setTiempoEstimado] = useState<number>(45);
  const [requiereRepuestos, setRequiereRepuestos] = useState(false);
  const [detalleRepuestos, setDetalleRepuestos] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const validateField = (
    field: string,
    vals: {
      causaRaiz: string;
      accionPropuesta: string;
      tiempoEstimado: number;
      requiereRepuestos: boolean;
      detalleRepuestos: string;
    }
  ): string | undefined => {
    if (field === 'causaRaiz') {
      return vals.causaRaiz.trim().length >= 8
        ? undefined
        : 'Ingresa la causa raíz (mínimo 8 caracteres).';
    }
    if (field === 'accionPropuesta') {
      return vals.accionPropuesta.trim().length >= 8
        ? undefined
        : 'Ingresa la acción correctiva propuesta (mínimo 8 caracteres).';
    }
    if (field === 'tiempoEstimado') {
      return vals.tiempoEstimado >= 5
        ? undefined
        : 'El tiempo estimado debe ser al menos 5 minutos.';
    }
    if (field === 'detalleRepuestos' && vals.requiereRepuestos) {
      return vals.detalleRepuestos.trim().length >= 4
        ? undefined
        : 'Especifica los repuestos o insumos requeridos.';
    }
    return undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const state = {
      causaRaiz,
      accionPropuesta,
      tiempoEstimado,
      requiereRepuestos,
      detalleRepuestos
    };
    const fields = ['causaRaiz', 'accionPropuesta', 'tiempoEstimado', 'detalleRepuestos'];
    const nextErrors: Record<string, string | undefined> = {};
    const nextTouched: Record<string, boolean> = {};
    for (const f of fields) {
      nextTouched[f] = true;
      nextErrors[f] = validateField(f, state);
    }
    setTouched(nextTouched);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const updated = await supportIncidentsAdapter.registrarDiagnostico(
        ticket.id,
        {
          causaRaiz,
          accionPropuesta,
          tiempoEstimadoMinutos: tiempoEstimado,
          requiereRepuestos,
          detalleRepuestos: requiereRepuestos ? detalleRepuestos : undefined,
          version: ticket.version
        },
        { id: sesion.usuarioId, nombre: sesion.nombre, rol: sesion.rol }
      );
      showSupportSuccessToast(
        toastRef,
        'Diagnóstico registrado',
        requiereRepuestos
          ? 'El ticket permanece en EN_DIAGNOSTICO por espera de repuestos.'
          : 'El ticket avanzó a estado EN_ATENCION.'
      );
      setCausaRaiz('');
      setAccionPropuesta('');
      setDetalleRepuestos('');
      setRequiereRepuestos(false);
      setTouched({});
      setErrors({});
      onUpdated(updated);
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'Error al registrar diagnóstico');
    } finally {
      setSubmitting(false);
    }
  };

  if (!canEdit && diagnosticos.length === 0) return null;

  return (
    <Card
      className="border border-gray-200 shadow-card"
      pt={{ body: { className: 'p-5' }, content: { className: 'p-0' } }}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-brand-primary" aria-hidden="true" />
          <h2 className="font-heading text-lg font-semibold text-gray-900">
            Diagnóstico técnico (Append-only)
          </h2>
        </div>
        <Tag severity="secondary" value={`${diagnosticos.length} registro(s)`} />
      </div>

      {diagnosticos.length > 0 ? (
        <div className="space-y-3 mb-5">
          {diagnosticos.map((d) => (
            <div
              key={d.id}
              className="rounded-brand border border-gray-200 bg-accent-ivory p-3.5 text-sm space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-gray-900">{d.tecnicoNombre}</span>
                <span className="text-xs text-gray-600 tabular-nums">
                  {formatDateTimePE(d.registradoEn)} · {d.tiempoEstimadoMinutos} min est.
                </span>
              </div>
              <p className="text-gray-800">
                <strong>Causa raíz:</strong> {d.causaRaiz}
              </p>
              <p className="text-gray-700">
                <strong>Acción propuesta:</strong> {d.accionPropuesta}
              </p>
              {d.requiereRepuestos ? (
                <p className="text-xs font-medium text-utility-warning">
                  Requiere repuestos: {d.detalleRepuestos ?? 'Pendiente de especificar'}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {canEdit ? (
        <form onSubmit={handleSubmit} className="space-y-4 border-t border-gray-200 pt-4" noValidate>
          <SupportFormField
            id="diag-causa"
            label="Causa raíz identificada"
            required
            error={errors.causaRaiz}
          >
            <InputTextarea
              id="diag-causa"
              value={causaRaiz}
              rows={2}
              autoResize
              placeholder="Ej. Degradación en celdas de batería o falla de módulo SFP..."
              onChange={(e) => {
                const v = e.target.value;
                setCausaRaiz(v);
                if (touched.causaRaiz || errors.causaRaiz) {
                  setErrors((prev) => ({
                    ...prev,
                    causaRaiz: validateField('causaRaiz', {
                      causaRaiz: v,
                      accionPropuesta,
                      tiempoEstimado,
                      requiereRepuestos,
                      detalleRepuestos
                    })
                  }));
                }
              }}
              onBlur={() => {
                setTouched((t) => ({ ...t, causaRaiz: true }));
                setErrors((prev) => ({
                  ...prev,
                  causaRaiz: validateField('causaRaiz', {
                    causaRaiz,
                    accionPropuesta,
                    tiempoEstimado,
                    requiereRepuestos,
                    detalleRepuestos
                  })
                }));
              }}
              invalid={Boolean(errors.causaRaiz)}
              aria-describedby={fieldDescribedBy('diag-causa', errors.causaRaiz)}
              className="w-full"
            />
          </SupportFormField>

          <SupportFormField
            id="diag-accion"
            label="Acción técnica propuesta"
            required
            error={errors.accionPropuesta}
          >
            <InputTextarea
              id="diag-accion"
              value={accionPropuesta}
              rows={2}
              autoResize
              placeholder="Ej. Reemplazo de banco de baterías y calibración de carga..."
              onChange={(e) => {
                const v = e.target.value;
                setAccionPropuesta(v);
                if (touched.accionPropuesta || errors.accionPropuesta) {
                  setErrors((prev) => ({
                    ...prev,
                    accionPropuesta: validateField('accionPropuesta', {
                      causaRaiz,
                      accionPropuesta: v,
                      tiempoEstimado,
                      requiereRepuestos,
                      detalleRepuestos
                    })
                  }));
                }
              }}
              onBlur={() => {
                setTouched((t) => ({ ...t, accionPropuesta: true }));
                setErrors((prev) => ({
                  ...prev,
                  accionPropuesta: validateField('accionPropuesta', {
                    causaRaiz,
                    accionPropuesta,
                    tiempoEstimado,
                    requiereRepuestos,
                    detalleRepuestos
                  })
                }));
              }}
              invalid={Boolean(errors.accionPropuesta)}
              aria-describedby={fieldDescribedBy('diag-accion', errors.accionPropuesta)}
              className="w-full"
            />
          </SupportFormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SupportFormField
              id="diag-tiempo"
              label="Tiempo estimado (minutos)"
              required
              error={errors.tiempoEstimado}
            >
              <InputNumber
                inputId="diag-tiempo"
                value={tiempoEstimado}
                min={5}
                max={1440}
                onValueChange={(e) => {
                  const v = e.value ?? 0;
                  setTiempoEstimado(v);
                  if (touched.tiempoEstimado || errors.tiempoEstimado) {
                    setErrors((prev) => ({
                      ...prev,
                      tiempoEstimado: validateField('tiempoEstimado', {
                        causaRaiz,
                        accionPropuesta,
                        tiempoEstimado: v,
                        requiereRepuestos,
                        detalleRepuestos
                      })
                    }));
                  }
                }}
                onBlur={() => setTouched((t) => ({ ...t, tiempoEstimado: true }))}
                invalid={Boolean(errors.tiempoEstimado)}
                className="w-full"
              />
            </SupportFormField>

            <div className="flex flex-col justify-center rounded-brand border border-gray-200 bg-gray-100 p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="diag-repuestos" className="text-sm font-medium text-gray-800">
                  ¿Requiere repuestos?
                </label>
                <InputSwitch
                  inputId="diag-repuestos"
                  checked={requiereRepuestos}
                  onChange={(e) => {
                    const checked = Boolean(e.value);
                    setRequiereRepuestos(checked);
                    if (!checked) {
                      setErrors((prev) => ({ ...prev, detalleRepuestos: undefined }));
                    }
                  }}
                />
              </div>
              <span className="mt-1 text-xs text-gray-600">
                Si requiere repuestos, permanece en EN_DIAGNOSTICO.
              </span>
            </div>
          </div>

          {requiereRepuestos ? (
            <SupportFormField
              id="diag-detalle-rep"
              label="Detalle de repuestos o insumos requeridos"
              required
              error={errors.detalleRepuestos}
            >
              <InputTextarea
                id="diag-detalle-rep"
                value={detalleRepuestos}
                rows={2}
                autoResize
                placeholder="Código o descripción del repuesto requerido..."
                onChange={(e) => {
                  const v = e.target.value;
                  setDetalleRepuestos(v);
                  if (touched.detalleRepuestos || errors.detalleRepuestos) {
                    setErrors((prev) => ({
                      ...prev,
                      detalleRepuestos: validateField('detalleRepuestos', {
                        causaRaiz,
                        accionPropuesta,
                        tiempoEstimado,
                        requiereRepuestos,
                        detalleRepuestos: v
                      })
                    }));
                  }
                }}
                onBlur={() => {
                  setTouched((t) => ({ ...t, detalleRepuestos: true }));
                  setErrors((prev) => ({
                    ...prev,
                    detalleRepuestos: validateField('detalleRepuestos', {
                      causaRaiz,
                      accionPropuesta,
                      tiempoEstimado,
                      requiereRepuestos,
                      detalleRepuestos
                    })
                  }));
                }}
                invalid={Boolean(errors.detalleRepuestos)}
                aria-describedby={fieldDescribedBy('diag-detalle-rep', errors.detalleRepuestos)}
                className="w-full"
              />
            </SupportFormField>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="submit"
              label="Asentar diagnóstico"
              loading={submitting}
              disabled={submitting}
              className="min-h-[44px]"
            />
          </div>
        </form>
      ) : null}
    </Card>
  );
}

/* ------------------------------ CMP-004: Mantenimiento Correctivo ------------------------------ */

export function MantenimientoCorrectivoForm({
  ticket,
  correctivos,
  canEdit,
  sesion,
  onUpdated,
  toastRef
}: {
  ticket: TicketIncidenciaDTO;
  correctivos: MantenimientoCorrectivoDTO[];
  canEdit: boolean;
  sesion: SupportSessionDTO;
  onUpdated: (detalle: TicketDetalle360DTO) => void;
  toastRef: React.RefObject<Toast | null>;
}) {
  const [acciones, setAcciones] = useState('');
  const [resultado, setResultado] = useState<'EXITOSO' | 'FALLIDO'>('EXITOSO');
  const [duracion, setDuracion] = useState<number>(40);
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (acciones.trim().length < 8) {
      setError('Describe las acciones realizadas (mínimo 8 caracteres).');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await supportIncidentsAdapter.registrarCorrectivo(
        ticket.id,
        {
          accionesRealizadas: acciones,
          resultado,
          duracionMinutos: Math.max(1, duracion),
          observaciones: observaciones.trim() || undefined,
          version: ticket.version
        },
        { id: sesion.usuarioId, nombre: sesion.nombre, rol: sesion.rol }
      );
      showSupportSuccessToast(
        toastRef,
        resultado === 'EXITOSO'
          ? 'Correctivo EXITOSO — Ticket RESUELTA'
          : 'Correctivo FALLIDO — Ticket permanece EN_ATENCION',
        resultado === 'EXITOSO'
          ? 'El activo pasó a OPERATIVO y espera conformidad del laboratorio.'
          : 'El activo se mantiene EN_FALLA para nueva intervención.'
      );
      setAcciones('');
      setObservaciones('');
      setTouched(false);
      setError(undefined);
      onUpdated(updated);
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'Error al registrar correctivo');
    } finally {
      setSubmitting(false);
    }
  };

  if (!canEdit && correctivos.length === 0) return null;

  return (
    <Card
      className="border border-gray-200 shadow-card"
      pt={{ body: { className: 'p-5' }, content: { className: 'p-0' } }}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-brand-primary" aria-hidden="true" />
          <h2 className="font-heading text-lg font-semibold text-gray-900">
            Mantenimiento correctivo
          </h2>
        </div>
        <Tag severity="secondary" value={`${correctivos.length} intervención(es)`} />
      </div>

      {correctivos.length > 0 ? (
        <div className="space-y-3 mb-5">
          {correctivos.map((c) => (
            <div
              key={c.id}
              className="rounded-brand border border-gray-200 bg-accent-ivory p-3.5 text-sm space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-gray-900">{c.tecnicoNombre}</span>
                <div className="flex items-center gap-2">
                  <Tag
                    severity={c.resultado === 'EXITOSO' ? 'success' : 'danger'}
                    value={c.resultado}
                  />
                  <span className="text-xs text-gray-600 tabular-nums">
                    {formatDateTimePE(c.ejecutadoEn)} · {c.duracionMinutos} min
                  </span>
                </div>
              </div>
              <p className="text-gray-800">{c.accionesRealizadas}</p>
              {c.observaciones ? (
                <p className="text-xs text-gray-600">Obs.: {c.observaciones}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {canEdit ? (
        <form onSubmit={handleSubmit} className="space-y-4 border-t border-gray-200 pt-4" noValidate>
          <SupportFormField
            id="corr-acciones"
            label="Acciones correctivas ejecutadas"
            required
            error={error}
          >
            <InputTextarea
              id="corr-acciones"
              value={acciones}
              rows={3}
              autoResize
              placeholder="Detalla el procedimiento técnico ejecutado y las pruebas de verificación..."
              onChange={(e) => {
                const v = e.target.value;
                setAcciones(v);
                if (touched || error) {
                  setError(
                    v.trim().length >= 8
                      ? undefined
                      : 'Describe las acciones realizadas (mínimo 8 caracteres).'
                  );
                }
              }}
              onBlur={() => {
                setTouched(true);
                if (acciones.trim().length < 8) {
                  setError('Describe las acciones realizadas (mínimo 8 caracteres).');
                }
              }}
              invalid={Boolean(error)}
              aria-describedby={fieldDescribedBy('corr-acciones', error)}
              className="w-full"
            />
          </SupportFormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-sm font-medium text-gray-800">
                Resultado de la intervención <span className="text-utility-error">*</span>
              </span>
              <div className="flex flex-col gap-2 rounded-brand border border-gray-200 bg-card p-3">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-800">
                  <RadioButton
                    inputId="corr-res-ok"
                    name="resultado"
                    value="EXITOSO"
                    checked={resultado === 'EXITOSO'}
                    onChange={() => setResultado('EXITOSO')}
                  />
                  <span>EXITOSO (pasa a RESUELTA)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-800">
                  <RadioButton
                    inputId="corr-res-fail"
                    name="resultado"
                    value="FALLIDO"
                    checked={resultado === 'FALLIDO'}
                    onChange={() => setResultado('FALLIDO')}
                  />
                  <span>FALLIDO (permanece EN_ATENCION)</span>
                </label>
              </div>
            </div>

            <SupportFormField id="corr-dur" label="Duración real (minutos)" required>
              <InputNumber
                inputId="corr-dur"
                value={duracion}
                min={1}
                max={1440}
                onValueChange={(e) => setDuracion(e.value ?? 1)}
                className="w-full"
              />
            </SupportFormField>
          </div>

          <SupportFormField id="corr-obs" label="Observaciones adicionales">
            <InputTextarea
              id="corr-obs"
              value={observaciones}
              rows={2}
              autoResize
              placeholder="Notas complementarias o recomendaciones al responsable de laboratorio..."
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full"
            />
          </SupportFormField>

          <div className="flex justify-end">
            <Button
              type="submit"
              label="Registrar mantenimiento correctivo"
              loading={submitting}
              disabled={submitting}
              className="min-h-[44px]"
            />
          </div>
        </form>
      ) : null}
    </Card>
  );
}

/* ------------------------------ CMP-005: Evidencias (FileUpload + Image + Galleria) ------------------------------ */

export function EvidenciasPanel({
  ticket,
  evidencias,
  canUpload,
  sesion,
  onUpdated,
  toastRef
}: {
  ticket: TicketIncidenciaDTO;
  evidencias: EvidenciaIncidenciaDTO[];
  canUpload: boolean;
  sesion: SupportSessionDTO;
  onUpdated: (detalle: TicketDetalle360DTO) => void;
  toastRef: React.RefObject<Toast | null>;
}) {
  const uploadRef = useRef<FileUpload | null>(null);
  const galleriaRef = useRef<Galleria | null>(null);
  const [uploading, setUploading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const imageEvidences = useMemo(
    () => evidencias.filter((e) => e.tipoMime !== 'application/pdf'),
    [evidencias]
  );

  const handleCustomUpload = async (event: FileUploadHandlerEvent) => {
    const file = event.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const urlPreview = await new Promise<string>((resolve) => {
        if (file.type === 'application/pdf') {
          resolve('');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });

      const updated = await supportIncidentsAdapter.subirEvidencia(
        ticket.id,
        {
          name: file.name,
          type: file.type,
          size: file.size,
          urlPreview
        },
        { nombre: sesion.nombre, rol: sesion.rol }
      );
      showSupportSuccessToast(toastRef, 'Evidencia adjuntada', file.name);
      onUpdated(updated);
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'No se pudo adjuntar la evidencia');
    } finally {
      uploadRef.current?.clear();
      setUploading(false);
    }
  };

  return (
    <Card
      className="border border-gray-200 shadow-card"
      pt={{ body: { className: 'p-5' }, content: { className: 'p-0' } }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Images className="h-5 w-5 text-brand-primary" aria-hidden="true" />
          <h2 className="font-heading text-lg font-semibold text-gray-900">
            Evidencias fotográficas y actas
          </h2>
        </div>
        {imageEvidences.length > 0 ? (
          <Button
            type="button"
            label={`Ver galería (${imageEvidences.length})`}
            outlined
            size="small"
            onClick={() => {
              setActiveIndex(0);
              galleriaRef.current?.show();
            }}
            className="min-h-[40px]"
          />
        ) : null}
      </div>

      {canUpload ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-brand border border-dashed border-gray-300 bg-accent-ivory p-3.5">
          <FileUpload
            ref={uploadRef}
            mode="basic"
            name="evidencia"
            accept="image/jpeg,image/png,application/pdf"
            maxFileSize={5242880}
            customUpload
            auto
            disabled={uploading}
            chooseLabel={uploading ? 'Subiendo…' : 'Adjuntar evidencia (JPG, PNG, PDF)'}
            uploadHandler={handleCustomUpload}
          />
          <span className="text-xs text-gray-600">
            Tamaño máximo: 5 MB por archivo.
          </span>
        </div>
      ) : null}

      {evidencias.length === 0 ? (
        <p className="text-sm text-gray-600">
          No hay evidencias adjuntas en este ticket.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {evidencias.map((ev) => {
            const imgIndex = imageEvidences.findIndex((x) => x.id === ev.id);
            return (
              <div
                key={ev.id}
                className="flex items-start gap-3 rounded-brand border border-gray-200 bg-card p-3"
              >
                {ev.tipoMime === 'application/pdf' ? (
                  <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-brand border border-gray-200 bg-accent-ivory text-brand-primary">
                    <FileText className="h-8 w-8" aria-hidden="true" />
                  </div>
                ) : (
                  <Image
                    src={ev.urlPreview}
                    alt={ev.nombreArchivo}
                    preview
                    width="96"
                    imageClassName="h-20 w-24 object-cover rounded-brand border border-gray-200"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-medium text-gray-900" title={ev.nombreArchivo}>
                    {ev.nombreArchivo}
                  </p>
                  <p className="text-xs text-gray-600 tabular-nums">
                    {Math.max(1, Math.round(ev.tamanoBytes / 1024))} KB · {ev.subidoPorNombre}
                  </p>
                  <p className="text-xs text-gray-500 tabular-nums">
                    {formatDateTimePE(ev.subidoEn)}
                  </p>
                  {imgIndex >= 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveIndex(imgIndex);
                        galleriaRef.current?.show();
                      }}
                      className="text-xs font-medium text-link hover:text-link-hover hover:underline"
                    >
                      Abrir en galería
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Galleria
        ref={galleriaRef}
        value={imageEvidences}
        activeIndex={activeIndex}
        onItemChange={(e) => setActiveIndex(e.index)}
        numVisible={5}
        circular
        fullScreen
        showItemNavigators
        showThumbnails={false}
        item={(item: EvidenciaIncidenciaDTO) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.urlPreview}
            alt={item.nombreArchivo}
            className="max-h-[75vh] w-auto object-contain"
          />
        )}
        caption={(item: EvidenciaIncidenciaDTO) => (
          <div className="text-sm">
            <p className="font-semibold">{item.nombreArchivo}</p>
            <p className="text-xs opacity-80">
              {item.subidoPorNombre} · {formatDateTimePE(item.subidoEn)}
            </p>
          </div>
        )}
      />
    </Card>
  );
}

/* ------------------------------ CMP-006: Conformidad de Cierre Dual ------------------------------ */

export function ConformidadCierrePanel({
  ticket,
  sesion,
  onUpdated,
  toastRef
}: {
  ticket: TicketIncidenciaDTO;
  sesion: SupportSessionDTO;
  onUpdated: (detalle: TicketDetalle360DTO) => void;
  toastRef: React.RefObject<Toast | null>;
}) {
  const [approving, setApproving] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [observacion, setObservacion] = useState('');
  const [reopenError, setReopenError] = useState<string | undefined>(undefined);
  const [reopenTouched, setReopenTouched] = useState(false);
  const [reopening, setReopening] = useState(false);

  const handleApprove = async () => {
    setApproving(true);
    try {
      const updated = await supportIncidentsAdapter.registrarConformidad(
        ticket.id,
        { decision: 'APROBAR_CIERRE', version: ticket.version },
        { nombre: sesion.nombre, rol: sesion.rol }
      );
      showSupportSuccessToast(
        toastRef,
        'Cierre aprobado',
        `El ticket ${ticket.codigoTicket} pasó a estado CERRADA.`
      );
      onUpdated(updated);
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'Error al aprobar cierre');
    } finally {
      setApproving(false);
    }
  };

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReopenTouched(true);
    if (observacion.trim().length < 10) {
      setReopenError('Ingresa una observación técnica de al menos 10 caracteres.');
      return;
    }
    setReopening(true);
    try {
      const updated = await supportIncidentsAdapter.registrarConformidad(
        ticket.id,
        {
          decision: 'REABRIR',
          observacionReapertura: observacion,
          version: ticket.version
        },
        { nombre: sesion.nombre, rol: sesion.rol }
      );
      showSupportSuccessToast(
        toastRef,
        'Ticket reabierto',
        'El ticket regresó a EN_ATENCION y el activo volvió a EN_FALLA (INV-INC-04).'
      );
      setReopenOpen(false);
      setObservacion('');
      setReopenError(undefined);
      setReopenTouched(false);
      onUpdated(updated);
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'Error al reabrir incidencia');
    } finally {
      setReopening(false);
    }
  };

  return (
    <>
      <Card
        className="border border-utility-success bg-accent-ivory shadow-card"
        pt={{ body: { className: 'p-5' }, content: { className: 'p-0' } }}
      >
        <h2 className="font-heading text-lg font-semibold text-gray-900 mb-2">
          Conformidad del responsable de laboratorio
        </h2>
        <p className="text-sm text-gray-700 mb-4">
          Verifica el funcionamiento del equipo tras el mantenimiento correctivo. Puedes aprobar el cierre definitivo o reabrir el ticket por disconformidad.
        </p>

        <Message
          severity="info"
          className="w-full justify-start mb-4"
          text="Si no se registra conformidad en 7 días calendario desde la resolución, el sistema ejecutará el cierre tácito automático."
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button
            type="button"
            label="Reabrir por disconformidad"
            icon={<RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />}
            severity="danger"
            outlined
            disabled={approving}
            onClick={() => {
              setObservacion('');
              setReopenError(undefined);
              setReopenTouched(false);
              setReopenOpen(true);
            }}
          />
          <Button
            type="button"
            label="Aprobar cierre"
            icon={<CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />}
            severity="success"
            loading={approving}
            disabled={approving}
            onClick={handleApprove}
          />
        </div>
      </Card>

      <Dialog
        visible={reopenOpen}
        onHide={() => {
          if (!reopening) setReopenOpen(false);
        }}
        header="Reabrir incidencia por disconformidad"
        dismissableMask={false}
        modal
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[500px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              onClick={() => setReopenOpen(false)}
              disabled={reopening}
            />
            <Button
              type="submit"
              form="reabrir-incidencia-form"
              label="Confirmar reapertura"
              severity="danger"
              loading={reopening}
              disabled={reopening}
            />
          </div>
        }
      >
        <form id="reabrir-incidencia-form" onSubmit={handleReopenSubmit} className="space-y-4 pt-1" noValidate>
          <Message
            severity="warn"
            className="w-full justify-start"
            text="Al reabrir, el ticket retornará a EN_ATENCION y el activo volverá a condición EN_FALLA (INV-INC-04)."
          />
          <SupportFormField
            id="reopen-obs"
            label="Observación técnica de disconformidad"
            required
            error={reopenError}
            help="Mínimo 10 caracteres."
          >
            <InputTextarea
              id="reopen-obs"
              value={observacion}
              rows={3}
              autoResize
              placeholder="Describe por qué la falla persiste o qué pruebas fallaron..."
              onChange={(e) => {
                const v = e.target.value;
                setObservacion(v);
                if (reopenTouched || reopenError) {
                  setReopenError(
                    v.trim().length >= 10
                      ? undefined
                      : 'Ingresa una observación técnica de al menos 10 caracteres.'
                  );
                }
              }}
              onBlur={() => {
                setReopenTouched(true);
                if (observacion.trim().length < 10) {
                  setReopenError('Ingresa una observación técnica de al menos 10 caracteres.');
                }
              }}
              invalid={Boolean(reopenError)}
              aria-describedby={fieldDescribedBy('reopen-obs', reopenError, true)}
              className="w-full"
            />
          </SupportFormField>
        </form>
      </Dialog>
    </>
  );
}
