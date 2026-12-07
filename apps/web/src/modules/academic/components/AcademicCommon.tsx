'use client';

import React from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import type { Toast } from 'primereact/toast';
import { AlertTriangle } from 'lucide-react';
import { AcademicAdapterError } from '../adapters/academic.adapter';

export interface AcademicBreadcrumbProps {
  currentLabel: string;
}

/**
 * Miga de pan delegada al Topbar global único (`AppTopbar`).
 */
export function AcademicBreadcrumb(_props: AcademicBreadcrumbProps) {
  return null;
}

export interface AcademicFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

/**
 * Contenedor accesible de campo de formulario con etiqueta asociada, marcador
 * obligatorio y mensaje de error enlazado mediante `aria-describedby`.
 */
export function AcademicField({
  id,
  label,
  required = false,
  error,
  hint,
  children
}: AcademicFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-sm font-medium text-foreground flex items-center gap-1"
      >
        <span>{label}</span>
        {required && (
          <span className="text-utility-error" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <small id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </small>
      )}
      {error && (
        <small
          id={`${id}-error`}
          role="alert"
          className="text-xs text-utility-error font-medium"
        >
          {error}
        </small>
      )}
    </div>
  );
}

export interface UnsavedChangesDialogProps {
  visible: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}

/**
 * Diálogo de confirmación cuando el usuario intenta cerrar un formulario con `isDirty === true`.
 */
export function UnsavedChangesDialog({
  visible,
  onKeepEditing,
  onDiscard
}: UnsavedChangesDialogProps) {
  return (
    <Dialog
      visible={visible}
      onHide={onKeepEditing}
      header="Cambios sin guardar"
      dismissableMask={false}
      modal
      className="w-[95vw] max-w-[420px]"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            label="Seguir editando"
            outlined
            onClick={onKeepEditing}
            className="min-h-[44px]"
          />
          <Button
            type="button"
            label="Descartar cambios"
            severity="danger"
            onClick={onDiscard}
            className="min-h-[44px]"
          />
        </div>
      }
    >
      <div className="flex items-start gap-3 py-2">
        <AlertTriangle
          className="w-5 h-5 text-utility-warning shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="text-sm text-foreground leading-relaxed">
          Tienes información pendiente de guardar en este formulario. Si cierras ahora, se perderán los datos ingresados.
        </p>
      </div>
    </Dialog>
  );
}

/**
 * Muestra un Toast persistente (`sticky: true`) alineado a RFC 9457.
 * Expone `correlationId` únicamente cuando `status >= 500`.
 */
export function showAcademicErrorToast(
  toastRef: React.RefObject<Toast | null>,
  error: unknown,
  fallbackSummary = 'No se pudo completar la operación'
): void {
  if (!toastRef.current) return;

  if (error instanceof AcademicAdapterError) {
    const showTrace = error.status >= 500;
    const detail = showTrace
      ? `${error.detail} (Ref: ${error.correlationId})`
      : error.detail;
    toastRef.current.show({
      severity: 'error',
      summary: `${fallbackSummary} (${error.status})`,
      detail,
      sticky: true
    });
    return;
  }

  const message =
    error instanceof Error
      ? error.message
      : 'Ocurrió un error inesperado. Intenta nuevamente.';
  toastRef.current.show({
    severity: 'error',
    summary: fallbackSummary,
    detail: message,
    sticky: true
  });
}
