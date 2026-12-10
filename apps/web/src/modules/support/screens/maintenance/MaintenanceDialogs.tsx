'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { InputSwitch } from 'primereact/inputswitch';
import { RadioButton } from 'primereact/radiobutton';
import { InputTextarea } from 'primereact/inputtextarea';
import { Message } from 'primereact/message';
import type { Toast } from 'primereact/toast';
import { CheckCircle2, ClipboardCheck, Wrench } from 'lucide-react';
import {
  SUPPORT_ASSETS,
  SUPPORT_LABS,
  SUPPORT_TECNICOS,
  isSupportAdapterError,
  type SupportRole
} from '../../adapters/support-core';
import {
  CHECKLIST_TEMPLATES,
  supportMaintenanceAdapter,
  type ChecklistItemDTO,
  type OrdenPreventivoDTO
} from '../../adapters/support-maintenance.adapter';
import {
  DiscardUnsavedDialog,
  SupportFormField,
  fieldDescribedBy,
  showSupportErrorToast,
  showSupportSuccessToast
} from '../../shared/support-ui';

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const TEMPLATE_LABELS: Record<string, string> = {
  COMPUTO: 'Cómputo y Estaciones de Trabajo',
  INSTRUMENTAL: 'Instrumental Analítico y Óptico',
  REDES_ENERGIA: 'Redes, Servidores y Energía (UPS)'
};

/* ============================================================================
 * CMP-006: ProgramarOrdenDialog
 * ============================================================================ */

export function ProgramarOrdenDialog({
  visible,
  rol,
  onHide,
  onCreated,
  toast
}: {
  visible: boolean;
  rol: SupportRole;
  onHide: () => void;
  onCreated: (orden: OrdenPreventivoDTO) => void;
  toast: React.RefObject<Toast | null>;
}) {
  const [laboratorioId, setLaboratorioId] = useState<string>('');
  const [activoId, setActivoId] = useState<string>('');
  const [tecnicoAsignadoId, setTecnicoAsignadoId] = useState<string>('');
  const [fechaProgramada, setFechaProgramada] = useState<Date | null>(null);
  const [templateKey, setTemplateKey] = useState<string>('COMPUTO');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty = Boolean(
    laboratorioId || activoId || tecnicoAsignadoId || fechaProgramada || templateKey !== 'COMPUTO'
  );

  useEffect(() => {
    if (visible) {
      setLaboratorioId('');
      setActivoId('');
      setTecnicoAsignadoId('');
      setFechaProgramada(null);
      setTemplateKey('COMPUTO');
      setErrors({});
      setSubmitting(false);
      setConfirmDiscard(false);
    }
  }, [visible]);

  const assetOptions = useMemo(() => {
    const base = laboratorioId
      ? SUPPORT_ASSETS.filter((a) => a.laboratorioId === laboratorioId)
      : SUPPORT_ASSETS;
    return base.map((a) => ({
      value: a.id,
      label: `${a.codigoPatrimonial} · ${a.denominacion}${
        a.situacionPatrimonial === 'DE_BAJA' ? ' (DE BAJA)' : ''
      }`,
      situacionPatrimonial: a.situacionPatrimonial,
      laboratorioId: a.laboratorioId
    }));
  }, [laboratorioId]);

  const tecnicoOptions = useMemo(() => {
    const base = laboratorioId
      ? SUPPORT_TECNICOS.filter((t) => t.activo && t.laboratorioIds.includes(laboratorioId))
      : SUPPORT_TECNICOS.filter((t) => t.activo);
    return base.map((t) => ({
      value: t.id,
      label: `${t.nombreCompleto} — ${t.especialidad}`
    }));
  }, [laboratorioId]);

  const templateOptions = useMemo(
    () =>
      Object.keys(CHECKLIST_TEMPLATES).map((key) => ({
        value: key,
        label: TEMPLATE_LABELS[key] ?? key
      })),
    []
  );

  const checklistItems = CHECKLIST_TEMPLATES[templateKey] ?? [];

  const handleRequestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!laboratorioId) next.laboratorioId = 'Selecciona un laboratorio.';
    if (!activoId) next.activoId = 'Selecciona un activo único para la orden (RN-MNT-30).';
    if (!tecnicoAsignadoId) next.tecnicoAsignadoId = 'Asigna un técnico responsable.';
    if (!fechaProgramada) next.fechaProgramada = 'Indica la fecha programada.';
    if (checklistItems.length === 0) next.templateKey = 'Selecciona una plantilla de checklist.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !fechaProgramada) return;
    setSubmitting(true);
    try {
      const created = await supportMaintenanceAdapter.programarOrden(
        {
          laboratorioId,
          activoId,
          tecnicoAsignadoId,
          fechaProgramada: toIsoDate(fechaProgramada),
          checklistItems
        },
        rol
      );
      showSupportSuccessToast(
        toast,
        'Mantenimiento programado',
        `Se registró la orden ${created.codigoOrden} para ${created.activoDenominacion}.`
      );
      onCreated(created);
      onHide();
    } catch (err) {
      if (isSupportAdapterError(err) && err.field) {
        setErrors((prev) => ({ ...prev, [err.field!]: err.message }));
      }
      showSupportErrorToast(toast, err, 'No se pudo programar la orden');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        visible={visible}
        onHide={handleRequestClose}
        header={
          <div className="flex items-center gap-2 text-brand-secondary">
            <Wrench className="h-5 w-5" aria-hidden="true" />
            <span>Programar Mantenimiento Preventivo</span>
          </div>
        }
        dismissableMask={false}
        modal
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[600px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={submitting}
              onClick={handleRequestClose}
            />
            <Button
              type="submit"
              form="programar-orden-form"
              label="Programar orden"
              loading={submitting}
            />
          </div>
        }
      >
        <form id="programar-orden-form" onSubmit={handleSubmit} className="space-y-4">
          <Message
            severity="info"
            className="w-full justify-start"
            text="Regla RN-MNT-30: Cada orden preventiva corresponde a un único activo patrimonial."
          />

          <SupportFormField
            id="prog-lab"
            label="Laboratorio"
            required
            error={errors.laboratorioId}
          >
            <Dropdown
              inputId="prog-lab"
              value={laboratorioId}
              options={SUPPORT_LABS.map((l) => ({
                value: l.id,
                label: `${l.codigoSala} — ${l.nombre}`
              }))}
              onChange={(e) => {
                const nextLab = (e.value as string) ?? '';
                setLaboratorioId(nextLab);
                setActivoId('');
                setTecnicoAsignadoId('');
                setErrors((prev) => ({ ...prev, laboratorioId: '' }));
              }}
              placeholder="Selecciona un laboratorio"
              className="w-full"
              disabled={submitting}
              aria-describedby={fieldDescribedBy('prog-lab', errors.laboratorioId)}
            />
          </SupportFormField>

          <SupportFormField
            id="prog-activo"
            label="Activo patrimonial"
            required
            error={errors.activoId}
            help="Solo activos vigentes (los activos DE_BAJA serán rechazados)."
          >
            <Dropdown
              inputId="prog-activo"
              value={activoId}
              options={assetOptions}
              onChange={(e) => {
                const nextAssetId = (e.value as string) ?? '';
                setActivoId(nextAssetId);
                const asset = SUPPORT_ASSETS.find((a) => a.id === nextAssetId);
                if (asset && !laboratorioId) {
                  setLaboratorioId(asset.laboratorioId);
                }
                setErrors((prev) => ({ ...prev, activoId: '' }));
              }}
              placeholder="Selecciona el activo a intervenir"
              filter
              className="w-full"
              disabled={submitting}
              aria-describedby={fieldDescribedBy('prog-activo', errors.activoId, true)}
            />
          </SupportFormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SupportFormField
              id="prog-tecnico"
              label="Técnico asignado"
              required
              error={errors.tecnicoAsignadoId}
            >
              <Dropdown
                inputId="prog-tecnico"
                value={tecnicoAsignadoId}
                options={tecnicoOptions}
                onChange={(e) => {
                  setTecnicoAsignadoId((e.value as string) ?? '');
                  setErrors((prev) => ({ ...prev, tecnicoAsignadoId: '' }));
                }}
                placeholder="Selecciona un técnico"
                className="w-full"
                disabled={submitting}
                aria-describedby={fieldDescribedBy('prog-tecnico', errors.tecnicoAsignadoId)}
              />
            </SupportFormField>

            <SupportFormField
              id="prog-fecha"
              label="Fecha programada"
              required
              error={errors.fechaProgramada}
            >
              <Calendar
                inputId="prog-fecha"
                value={fechaProgramada}
                onChange={(e) => {
                  setFechaProgramada((e.value as Date | null) ?? null);
                  setErrors((prev) => ({ ...prev, fechaProgramada: '' }));
                }}
                dateFormat="dd/mm/yy"
                showIcon
                readOnlyInput
                placeholder="dd/mm/aaaa"
                className="w-full"
                disabled={submitting}
                aria-describedby={fieldDescribedBy('prog-fecha', errors.fechaProgramada)}
              />
            </SupportFormField>
          </div>

          <SupportFormField
            id="prog-plantilla"
            label="Plantilla de checklist"
            required
            error={errors.templateKey}
          >
            <Dropdown
              inputId="prog-plantilla"
              value={templateKey}
              options={templateOptions}
              onChange={(e) => setTemplateKey((e.value as string) ?? 'COMPUTO')}
              className="w-full"
              disabled={submitting}
              aria-describedby={fieldDescribedBy('prog-plantilla', errors.templateKey)}
            />
          </SupportFormField>

          <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-700">
              Ítems incluidos en la plantilla ({checklistItems.length})
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-gray-800">
              {checklistItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </form>
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          onHide();
        }}
      />
    </>
  );
}

/* ============================================================================
 * CMP-007: EjecutarChecklistDialog
 * ============================================================================ */

export function EjecutarChecklistDialog({
  visible,
  orden,
  rol,
  onHide,
  onCompleted,
  toast
}: {
  visible: boolean;
  orden: OrdenPreventivoDTO | null;
  rol: SupportRole;
  onHide: () => void;
  onCompleted: (orden: OrdenPreventivoDTO) => void;
  toast: React.RefObject<Toast | null>;
}) {
  const [items, setItems] = useState<ChecklistItemDTO[]>([]);
  const [resultado, setResultado] = useState<'EXITOSO' | 'FALLIDO'>('EXITOSO');
  const [observaciones, setObservaciones] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (visible && orden) {
      const source = orden.checklistEjecutado ?? orden.checklistPlantilla;
      setItems(source.map((it) => ({ ...it })));
      setResultado(orden.resultado ?? 'EXITOSO');
      setObservaciones(orden.observaciones ?? '');
      setErrors({});
      setSubmitting(false);
      setConfirmDiscard(false);
      setIsDirty(false);
    }
  }, [visible, orden]);

  const completedCount = items.filter((i) => i.completado).length;

  const handleToggleItem = (id: string, checked: boolean) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, completado: checked } : it)));
    setIsDirty(true);
  };

  const handleRequestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (resultado === 'FALLIDO' && !observaciones.trim()) {
      next.observaciones = 'Describe el motivo de falla en observaciones.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orden || !validate()) return;
    setSubmitting(true);
    try {
      const updated = await supportMaintenanceAdapter.ejecutarOrdenPreventiva(
        orden.id,
        {
          checklistEjecutado: items,
          resultado,
          observaciones: observaciones.trim() || undefined,
          version: orden.version
        },
        rol
      );
      showSupportSuccessToast(
        toast,
        'Checklist completado',
        `Orden ${updated.codigoOrden} finalizada con resultado ${updated.resultado}.`
      );
      onCompleted(updated);
      onHide();
    } catch (err) {
      showSupportErrorToast(toast, err, 'No se pudo registrar la ejecución del checklist');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        visible={visible}
        onHide={handleRequestClose}
        header={
          <div className="flex items-center gap-2 text-brand-secondary">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            <span>
              Ejecutar Checklist Preventivo {orden ? `· ${orden.codigoOrden}` : ''}
            </span>
          </div>
        }
        dismissableMask={false}
        modal
        draggable={false}
        resizable={false}
        className="w-[95vw] max-w-[760px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={submitting}
              onClick={handleRequestClose}
            />
            <Button
              type="submit"
              form="ejecutar-checklist-form"
              label="Completar mantenimiento"
              loading={submitting}
            />
          </div>
        }
      >
        {orden ? (
          <form id="ejecutar-checklist-form" onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-brand border border-gray-200 bg-accent-ivory p-3 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Activo
                </p>
                <p className="text-sm font-semibold text-gray-900">{orden.activoDenominacion}</p>
                <p className="text-xs text-gray-600 tabular-nums">{orden.codigoPatrimonial}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Laboratorio
                </p>
                <p className="text-sm font-medium text-gray-900">{orden.laboratorioCodigo}</p>
                <p className="text-xs text-gray-600 truncate">{orden.laboratorioNombre}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Avance del checklist
                </p>
                <p className="text-sm font-bold text-brand-primary tabular-nums">
                  {completedCount} / {items.length} ítems
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">
                Verificación de actividades ({completedCount}/{items.length})
              </p>
              <div className="divide-y divide-gray-200 rounded-brand border border-gray-200 bg-card">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <label
                      htmlFor={`chk-switch-${item.id}`}
                      className="flex-1 cursor-pointer text-sm text-gray-800"
                    >
                      {item.etiqueta}
                    </label>
                    <InputSwitch
                      inputId={`chk-switch-${item.id}`}
                      checked={item.completado}
                      onChange={(e) => handleToggleItem(item.id, Boolean(e.value))}
                      disabled={submitting}
                    />
                  </div>
                ))}
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-gray-800">
                Resultado de la intervención <span className="text-utility-error">*</span>
              </legend>
              <div className="flex flex-wrap gap-6 pt-1">
                <div className="flex items-center gap-2">
                  <RadioButton
                    inputId="res-exitoso"
                    name="resultado"
                    value="EXITOSO"
                    checked={resultado === 'EXITOSO'}
                    onChange={() => {
                      setResultado('EXITOSO');
                      setIsDirty(true);
                      setErrors((prev) => ({ ...prev, observaciones: '' }));
                    }}
                    disabled={submitting}
                  />
                  <label htmlFor="res-exitoso" className="cursor-pointer text-sm font-medium text-gray-800">
                    EXITOSO (Activo operativo)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioButton
                    inputId="res-fallido"
                    name="resultado"
                    value="FALLIDO"
                    checked={resultado === 'FALLIDO'}
                    onChange={() => {
                      setResultado('FALLIDO');
                      setIsDirty(true);
                    }}
                    disabled={submitting}
                  />
                  <label htmlFor="res-fallido" className="cursor-pointer text-sm font-medium text-utility-error">
                    FALLIDO (Requiere atención correctiva)
                  </label>
                </div>
              </div>
            </fieldset>

            <SupportFormField
              id="exec-obs"
              label="Observaciones técnicas"
              required={resultado === 'FALLIDO'}
              error={errors.observaciones}
              help="Registra hallazgos, mediciones o insumos consumidos durante la intervención."
            >
              <InputTextarea
                id="exec-obs"
                value={observaciones}
                onChange={(e) => {
                  setObservaciones(e.target.value);
                  setIsDirty(true);
                  setErrors((prev) => ({ ...prev, observaciones: '' }));
                }}
                rows={3}
                autoResize
                placeholder="Ej. Limpieza completada, temperaturas dentro de rango normal…"
                className="w-full"
                disabled={submitting}
                aria-describedby={fieldDescribedBy('exec-obs', errors.observaciones, true)}
              />
            </SupportFormField>
          </form>
        ) : null}
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          onHide();
        }}
      />
    </>
  );
}
