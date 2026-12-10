'use client';

/**
 * CMP-005 · PhysicalCountImportDialog (SCR-012 · RF-049 R2, RF-069).
 * Importa el conteo físico (CSV/XLSX ≤ 5 MB) y ejecuta el cruce automático.
 * - Bloqueado si el acta está SUSCRITA (RN-PAT-02).
 * - ProgressBar con aria-valuenow durante el procesamiento.
 * - Preserva el archivo elegido ante fallo de red y permite reintentar.
 * - dismissableMask={false}; confirma antes de cerrar con un archivo pendiente.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { FileUpload, type FileUploadHandlerEvent } from 'primereact/fileupload';
import { ProgressBar } from 'primereact/progressbar';
import { Message } from 'primereact/message';
import { confirmDialog } from 'primereact/confirmdialog';
import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { describeError } from '../adapters/adapter-core';
import { assetsOpsAdapter } from '../adapters/assets-ops.adapter';
import type { AmbitoConciliacion, ImportarConteoResult } from '../adapters/assets-ops.types';
import { ReleaseNote } from '../ops-shared/components';
import { useUnsavedChangesGuard } from '../ops-shared/hooks';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export interface PhysicalCountImportDialogProps {
  visible: boolean;
  onHide: () => void;
  ambito: AmbitoConciliacion;
  ambitoLabel: string;
  suscrita: boolean;
  onImported: (result: ImportarConteoResult) => void;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toLocaleString('es-PE', { maximumFractionDigits: 1 })} KB`;
  return `${(n / (1024 * 1024)).toLocaleString('es-PE', { maximumFractionDigits: 1 })} MB`;
}

export function PhysicalCountImportDialog({ visible, onHide, ambito, ambitoLabel, suscrita, onImported }: PhysicalCountImportDialogProps) {
  const id = useId();
  const fileHelpId = `${id}-file-help`;
  const fileErrId = `${id}-file-error`;
  const progressLabelId = `${id}-progress`;
  const uploadRef = useRef<FileUpload>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);

  const isDirty = Boolean(archivo) && !isSubmitting;
  useUnsavedChangesGuard(isDirty || isSubmitting);

  useEffect(() => {
    if (!visible) {
      setArchivo(null);
      setFileError(null);
      setProgress(0);
      setSubmitError(null);
    }
  }, [visible]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const close = () => {
    if (isSubmitting) return;
    if (isDirty) {
      confirmDialog({
        header: 'Descartar archivo',
        message: 'El archivo seleccionado aún no se ha procesado. ¿Deseas cerrar de todos modos?',
        acceptLabel: 'Descartar',
        rejectLabel: 'Seguir aquí',
        defaultFocus: 'reject',
        acceptClassName: 'p-button-danger',
        accept: onHide
      });
      return;
    }
    onHide();
  };

  const onChosen = (event: FileUploadHandlerEvent) => {
    const file = event.files[0];
    uploadRef.current?.clear();
    if (!file) return;
    const name = file.name.toLowerCase();
    if (!name.endsWith('.csv') && !name.endsWith('.xlsx')) {
      setFileError('Formato no admitido. Usa un archivo CSV o XLSX.');
      return;
    }
    setFileError(null);
    setSubmitError(null);
    setArchivo(file);
  };

  const submit = async () => {
    if (!archivo) {
      setFileError('Selecciona el archivo del conteo físico.');
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setIsSubmitting(true);
    setSubmitError(null);
    setProgress(0);
    try {
      const result = await assetsOpsAdapter.importarConteo({ ...ambito, archivo, onProgress: setProgress }, controller.signal);
      onImported(result);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setSubmitError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const err = submitError ? describeError(submitError) : null;

  return (
    <Dialog
      visible={visible}
      onHide={close}
      header="Importar conteo físico"
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      draggable={false}
      resizable={false}
      modal
      className="w-[95vw] max-w-[560px]"
      contentClassName="max-h-[90vh]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button type="button" label="Cancelar" text severity="secondary" onClick={close} disabled={isSubmitting} />
          <Button
            type="button"
            label={submitError ? 'Reintentar procesamiento' : 'Procesar conteo'}
            onClick={submit}
            loading={isSubmitting}
            disabled={suscrita || !archivo || isSubmitting}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-700">
          Ámbito: <strong>{ambitoLabel}</strong> · Ejercicio <strong className="tabular-nums">{ambito.ejercicio_fiscal}</strong>
        </p>

        {suscrita ? (
          <Message
            severity="warn"
            className="w-full justify-start"
            text="El acta de este ámbito está SUSCRITA y es inmutable (RN-PAT-02): no admite nuevos conteos."
          />
        ) : null}

        <ReleaseNote release="R2">
          la captura de jornadas de inventario con escaneo (RF-049) se habilita en Release 2. En el MVP se importa el archivo consolidado del
          conteo para ejecutar el cruce automático.
        </ReleaseNote>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-800">
            Archivo del conteo (CSV o XLSX) <span className="text-utility-error" aria-hidden="true">*</span>
          </span>
          <FileUpload
            ref={uploadRef}
            mode="basic"
            name="conteo"
            accept={ACCEPT}
            maxFileSize={MAX_BYTES}
            customUpload
            auto
            uploadHandler={onChosen}
            onValidationFail={() => setFileError('El archivo supera el máximo de 5 MB.')}
            chooseLabel={archivo ? 'Cambiar archivo' : 'Seleccionar archivo'}
            chooseOptions={{ icon: <Upload aria-hidden="true" className="mr-2 h-4 w-4" /> }}
            disabled={suscrita || isSubmitting}
            className="[&_.p-button]:min-h-[44px] [&_.p-button]:w-full sm:[&_.p-button]:w-auto"
            pt={{ input: { 'aria-describedby': fileError ? fileErrId : fileHelpId } as React.InputHTMLAttributes<HTMLInputElement> }}
          />
          {fileError ? (
            <small id={fileErrId} className="text-utility-error" role="alert">
              {fileError}
            </small>
          ) : (
            <small id={fileHelpId} className="text-gray-600">
              Columnas esperadas: codigo_institucional, codigo_patrimonial_sbn, codigo_sala_hallado. Máximo 5 MB.
            </small>
          )}
          {archivo ? (
            <div className="flex items-center justify-between gap-3 rounded-brand border border-gray-200 bg-accent-ivory px-3 py-2">
              <span className="flex min-w-0 items-center gap-2 text-sm">
                <FileSpreadsheet aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-600" />
                <span className="truncate" title={archivo.name}>
                  {archivo.name}
                </span>
                <span className="shrink-0 tabular-nums text-gray-600">({formatBytes(archivo.size)})</span>
              </span>
              <Button
                type="button"
                text
                severity="secondary"
                icon={<X aria-hidden="true" className="h-4 w-4" />}
                aria-label="Quitar archivo seleccionado"
                onClick={() => setArchivo(null)}
                disabled={isSubmitting}
                className="min-h-[44px] min-w-[44px]"
              />
            </div>
          ) : null}
        </div>

        {isSubmitting || progress > 0 ? (
          <div className="flex flex-col gap-1.5" aria-live="polite">
            <span id={progressLabelId} className="text-sm text-gray-700">
              {isSubmitting ? 'Procesando cruce físico vs. contable…' : 'Procesamiento detenido'}{' '}
              <span className="tabular-nums">{progress} %</span>
            </span>
            <ProgressBar
              value={progress}
              showValue={false}
              className="h-2"
              aria-labelledby={progressLabelId}
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        ) : null}

        {err ? (
          <Message
            severity="error"
            className="w-full justify-start"
            text={`${err.summary}: ${err.detail}${err.traceId ? ` · correlationId ${err.traceId}` : ''}. El archivo se conserva para reintentar.`}
          />
        ) : null}
      </div>
    </Dialog>
  );
}
