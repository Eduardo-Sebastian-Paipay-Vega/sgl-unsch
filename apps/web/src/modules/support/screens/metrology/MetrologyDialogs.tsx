'use client';

import React, { useEffect, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Calendar } from 'primereact/calendar';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import { FileUpload, type FileUploadSelectEvent } from 'primereact/fileupload';
import type { Toast } from 'primereact/toast';
import { FileCheck2, Gauge } from 'lucide-react';
import { isSupportAdapterError, type SupportRole } from '../../adapters/support-core';
import {
  supportMaintenanceAdapter,
  type InstrumentoMetrologiaDTO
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

/* ============================================================================
 * CMP-005: RegistrarCalibracionDialog
 * ============================================================================ */

export function RegistrarCalibracionDialog({
  visible,
  instrumento,
  rol,
  onHide,
  onSaved,
  toast
}: {
  visible: boolean;
  instrumento: InstrumentoMetrologiaDTO | null;
  rol: SupportRole;
  onHide: () => void;
  onSaved: (updated: InstrumentoMetrologiaDTO) => void;
  toast: React.RefObject<Toast | null>;
}) {
  const [fechaCalibracion, setFechaCalibracion] = useState<Date | null>(null);
  const [fechaProxima, setFechaProxima] = useState<Date | null>(null);
  const [incertidumbre, setIncertidumbre] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible && instrumento) {
      setFechaCalibracion(new Date('2026-11-25T12:00:00'));
      setFechaProxima(null);
      setIncertidumbre(instrumento.incertidumbreExpandida ?? '');
      setObservaciones('');
      setErrors({});
      setSubmitting(false);
      setIsDirty(false);
      setConfirmDiscard(false);
    }
  }, [visible, instrumento]);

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
    if (!fechaCalibracion) next.fechaCalibracion = 'Ingresa la fecha de calibración.';
    if (!fechaProxima) {
      next.fechaProximaCalibracion = 'Ingresa la próxima fecha de calibración.';
    } else if (fechaCalibracion && toIsoDate(fechaProxima) <= toIsoDate(fechaCalibracion)) {
      next.fechaProximaCalibracion =
        'La próxima calibración debe ser posterior a la fecha de calibración.';
    }
    if (!incertidumbre.trim()) {
      next.incertidumbreExpandida = 'Especifica la incertidumbre expandida (k=2).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instrumento || !validate() || !fechaCalibracion || !fechaProxima) return;
    setSubmitting(true);
    try {
      const updated = await supportMaintenanceAdapter.registrarCalibracion(
        {
          instrumentoId: instrumento.id,
          fechaCalibracion: toIsoDate(fechaCalibracion),
          fechaProximaCalibracion: toIsoDate(fechaProxima),
          incertidumbreExpandida: incertidumbre.trim(),
          observaciones: observaciones.trim() || undefined
        },
        rol
      );
      showSupportSuccessToast(
        toast,
        'Calibración registrada',
        `${updated.denominacion} actualizado a vigencia VIGENTE.`
      );
      onSaved(updated);
      onHide();
    } catch (err) {
      if (isSupportAdapterError(err) && err.field) {
        setErrors((prev) => ({ ...prev, [err.field!]: err.message }));
      }
      showSupportErrorToast(toast, err, 'No se pudo registrar la calibración');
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
            <Gauge className="h-5 w-5" aria-hidden="true" />
            <span>Registrar Calibración Metrológica</span>
          </div>
        }
        dismissableMask={false}
        modal
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[560px]"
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
              form="registrar-calibracion-form"
              label="Guardar calibración"
              loading={submitting}
            />
          </div>
        }
      >
        {instrumento ? (
          <form id="registrar-calibracion-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Instrumento
              </p>
              <p className="text-sm font-semibold text-gray-900">{instrumento.denominacion}</p>
              <p className="text-xs text-gray-600 tabular-nums">
                {instrumento.codigoPatrimonial} · {instrumento.marcaModelo}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SupportFormField
                id="cal-fecha"
                label="Fecha de calibración"
                required
                error={errors.fechaCalibracion}
              >
                <Calendar
                  inputId="cal-fecha"
                  value={fechaCalibracion}
                  onChange={(e) => {
                    setFechaCalibracion((e.value as Date | null) ?? null);
                    setIsDirty(true);
                    setErrors((prev) => ({ ...prev, fechaCalibracion: '' }));
                  }}
                  dateFormat="dd/mm/yy"
                  showIcon
                  readOnlyInput
                  className="w-full"
                  disabled={submitting}
                  aria-describedby={fieldDescribedBy('cal-fecha', errors.fechaCalibracion)}
                />
              </SupportFormField>

              <SupportFormField
                id="cal-proxima"
                label="Próxima calibración"
                required
                error={errors.fechaProximaCalibracion}
              >
                <Calendar
                  inputId="cal-proxima"
                  value={fechaProxima}
                  onChange={(e) => {
                    setFechaProxima((e.value as Date | null) ?? null);
                    setIsDirty(true);
                    setErrors((prev) => ({ ...prev, fechaProximaCalibracion: '' }));
                  }}
                  dateFormat="dd/mm/yy"
                  showIcon
                  readOnlyInput
                  placeholder="dd/mm/aaaa"
                  className="w-full"
                  disabled={submitting}
                  aria-describedby={fieldDescribedBy(
                    'cal-proxima',
                    errors.fechaProximaCalibracion
                  )}
                />
              </SupportFormField>
            </div>

            <SupportFormField
              id="cal-incertidumbre"
              label="Incertidumbre expandida"
              required
              error={errors.incertidumbreExpandida}
              help="Ej. ± 0.0002 g (k=2) según ISO/IEC 17025."
            >
              <InputText
                id="cal-incertidumbre"
                value={incertidumbre}
                onChange={(e) => {
                  setIncertidumbre(e.target.value);
                  setIsDirty(true);
                  setErrors((prev) => ({ ...prev, incertidumbreExpandida: '' }));
                }}
                className="w-full"
                disabled={submitting}
                aria-describedby={fieldDescribedBy(
                  'cal-incertidumbre',
                  errors.incertidumbreExpandida,
                  true
                )}
              />
            </SupportFormField>

            <SupportFormField id="cal-obs" label="Observaciones de ensayo">
              <InputTextarea
                id="cal-obs"
                value={observaciones}
                onChange={(e) => {
                  setObservaciones(e.target.value);
                  setIsDirty(true);
                }}
                rows={3}
                autoResize
                placeholder="Condiciones ambientales, patrón utilizado o notas de ajuste…"
                className="w-full"
                disabled={submitting}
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

/* ============================================================================
 * CMP-006: CertificadoMetrologicoDialog
 * ============================================================================ */

export function CertificadoMetrologicoDialog({
  visible,
  instrumento,
  rol,
  onHide,
  onSaved,
  toast
}: {
  visible: boolean;
  instrumento: InstrumentoMetrologiaDTO | null;
  rol: SupportRole;
  onHide: () => void;
  onSaved: (updated: InstrumentoMetrologiaDTO) => void;
  toast: React.RefObject<Toast | null>;
}) {
  const [numeroCertificado, setNumeroCertificado] = useState('');
  const [laboratorioCalibrador, setLaboratorioCalibrador] = useState('');
  const [fechaEmision, setFechaEmision] = useState<Date | null>(null);
  const [archivoNombre, setArchivoNombre] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible && instrumento) {
      setNumeroCertificado('');
      setLaboratorioCalibrador('');
      setFechaEmision(new Date('2026-11-25T12:00:00'));
      setArchivoNombre('');
      setErrors({});
      setSubmitting(false);
      setIsDirty(false);
      setConfirmDiscard(false);
    }
  }, [visible, instrumento]);

  const handleRequestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  };

  const handleFileSelect = (e: FileUploadSelectEvent) => {
    const file = e.files?.[0];
    if (!file) return;
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrors((prev) => ({ ...prev, archivoNombre: 'Solo se admiten certificados en formato PDF.' }));
      return;
    }
    setArchivoNombre(file.name);
    setIsDirty(true);
    setErrors((prev) => ({ ...prev, archivoNombre: '' }));
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const num = numeroCertificado.trim();
    if (num.length < 3 || num.length > 50) {
      next.numeroCertificado = 'El número de certificado debe tener entre 3 y 50 caracteres.';
    }
    if (!laboratorioCalibrador.trim()) {
      next.laboratorioCalibrador = 'Indica el laboratorio o entidad acreditada.';
    }
    if (!fechaEmision) {
      next.fechaEmision = 'Indica la fecha de emisión del certificado.';
    }
    if (!archivoNombre) {
      next.archivoNombre = 'Adjunta el archivo PDF del certificado metrológico.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instrumento || !validate() || !fechaEmision) return;
    setSubmitting(true);
    try {
      const updated = await supportMaintenanceAdapter.registrarCertificadoMetrologico(
        {
          instrumentoId: instrumento.id,
          numeroCertificado: numeroCertificado.trim(),
          laboratorioCalibrador: laboratorioCalibrador.trim(),
          fechaEmision: toIsoDate(fechaEmision),
          archivoNombre
        },
        rol
      );
      showSupportSuccessToast(
        toast,
        'Certificado adjuntado',
        `Certificado ${updated.ultimoCertificado?.numeroCertificado ?? ''} vinculado a ${updated.denominacion}.`
      );
      onSaved(updated);
      onHide();
    } catch (err) {
      if (isSupportAdapterError(err) && err.field) {
        setErrors((prev) => ({ ...prev, [err.field!]: err.message }));
      }
      showSupportErrorToast(toast, err, 'No se pudo registrar el certificado');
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
            <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            <span>Adjuntar Certificado Metrológico</span>
          </div>
        }
        dismissableMask={false}
        modal
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[560px]"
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
              form="certificado-metrologia-form"
              label="Registrar certificado"
              loading={submitting}
            />
          </div>
        }
      >
        {instrumento ? (
          <form id="certificado-metrologia-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Instrumento
              </p>
              <p className="text-sm font-semibold text-gray-900">{instrumento.denominacion}</p>
              <p className="text-xs text-gray-600 tabular-nums">{instrumento.codigoPatrimonial}</p>
            </div>

            <SupportFormField
              id="cert-numero"
              label="Número de certificado"
              required
              error={errors.numeroCertificado}
              help="Entre 3 y 50 caracteres (ej. INACAL-LM-2026-0912)."
            >
              <InputText
                id="cert-numero"
                value={numeroCertificado}
                onChange={(e) => {
                  setNumeroCertificado(e.target.value);
                  setIsDirty(true);
                  setErrors((prev) => ({ ...prev, numeroCertificado: '' }));
                }}
                maxLength={50}
                placeholder="INACAL-LM-2026-XXXX"
                className="w-full"
                disabled={submitting}
                aria-describedby={fieldDescribedBy(
                  'cert-numero',
                  errors.numeroCertificado,
                  true
                )}
              />
            </SupportFormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SupportFormField
                id="cert-entidad"
                label="Laboratorio calibrador"
                required
                error={errors.laboratorioCalibrador}
              >
                <InputText
                  id="cert-entidad"
                  value={laboratorioCalibrador}
                  onChange={(e) => {
                    setLaboratorioCalibrador(e.target.value);
                    setIsDirty(true);
                    setErrors((prev) => ({ ...prev, laboratorioCalibrador: '' }));
                  }}
                  placeholder="Ej. INACAL / MetroCal Perú"
                  className="w-full"
                  disabled={submitting}
                  aria-describedby={fieldDescribedBy('cert-entidad', errors.laboratorioCalibrador)}
                />
              </SupportFormField>

              <SupportFormField
                id="cert-fecha"
                label="Fecha de emisión"
                required
                error={errors.fechaEmision}
              >
                <Calendar
                  inputId="cert-fecha"
                  value={fechaEmision}
                  onChange={(e) => {
                    setFechaEmision((e.value as Date | null) ?? null);
                    setIsDirty(true);
                    setErrors((prev) => ({ ...prev, fechaEmision: '' }));
                  }}
                  dateFormat="dd/mm/yy"
                  showIcon
                  readOnlyInput
                  className="w-full"
                  disabled={submitting}
                  aria-describedby={fieldDescribedBy('cert-fecha', errors.fechaEmision)}
                />
              </SupportFormField>
            </div>

            <SupportFormField
              id="cert-archivo"
              label="Archivo PDF del certificado"
              required
              error={errors.archivoNombre}
              help="Formato PDF hasta 10 MB."
            >
              <div className="flex flex-wrap items-center gap-3">
                <FileUpload
                  mode="basic"
                  name="certificadoPdf"
                  accept="application/pdf,.pdf"
                  maxFileSize={10_000_000}
                  auto={false}
                  customUpload
                  onSelect={handleFileSelect}
                  chooseLabel={archivoNombre ? 'Cambiar PDF' : 'Seleccionar PDF'}
                  disabled={submitting}
                />
                {archivoNombre ? (
                  <span className="inline-flex items-center gap-1.5 rounded-brand border border-gray-200 bg-accent-ivory px-3 py-1.5 text-xs font-medium text-gray-800">
                    <FileCheck2 className="h-4 w-4 text-utility-success" aria-hidden="true" />
                    <span className="max-w-[240px] truncate">{archivoNombre}</span>
                  </span>
                ) : (
                  <span className="text-xs text-gray-500">Ningún archivo seleccionado</span>
                )}
              </div>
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
