'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-011 · `/activos/importar` · RF-041 · CMP-002 TemplateAndUploadStep
 * (`Card` + `Dropdown filter` + `FileUpload` + `Button`)
 *  - Laboratorio destino obligatorio (Dropdown con filtro).
 *  - Descarga de la plantilla oficial .xlsx / .csv (`descargarPlantilla` + `downloadBlob`).
 *  - Dropzone `FileUpload` advanced (`customUpload`, `auto={false}`, sin botón de subida
 *    propio): arrastrar o elegir; operable con teclado (botón "Seleccionar archivo").
 *    Valida formato y peso ≤ 15 MB en cliente (mensaje inline; Toast lo emite la pantalla).
 *  - Empty de primer uso: instrucciones de formato dentro del dropzone.
 *  - Con archivo: nombre, tamaño (`formatBytes`), huella SHA-256 (CMP-003) y "Cambiar archivo".
 */
import React, { useRef } from 'react';
import { Card } from 'primereact/card';
import { Dropdown } from 'primereact/dropdown';
import { FileUpload, type FileUploadSelectEvent } from 'primereact/fileupload';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import type { LaboratorioDTO } from '../../adapters/assets.adapter';
import { formatBytes } from '../../lib/files';
import { ACCEPT_IMPORT } from './import.utils';
import { HashPanel } from './HashAndValidationProgress';

export interface TemplateAndUploadStepProps {
  labs: LaboratorioDTO[] | null;
  labsError: { status: number; message: string; traceId?: string } | null;
  onRetryLabs: () => void;
  labId: string | null;
  labError?: string;
  onLabChange: (id: string | null) => void;
  onLabBlur: () => void;
  labInputRef: React.RefObject<HTMLInputElement | null>;
  downloading: 'xlsx' | 'csv' | null;
  onDownloadTemplate: (formato: 'xlsx' | 'csv') => void;
  file: File | null;
  fileError: string | null;
  onFileSelected: (file: File) => void;
  onClearFile: () => void;
  hashing: boolean;
  hashProgress: number;
  hash: string | null;
  onCopyHash: () => void;
  disabled: boolean;
}

export function TemplateAndUploadStep(props: TemplateAndUploadStepProps) {
  const {
    labs,
    labsError,
    onRetryLabs,
    labId,
    labError,
    onLabChange,
    onLabBlur,
    labInputRef,
    downloading,
    onDownloadTemplate,
    file,
    fileError,
    onFileSelected,
    onClearFile,
    hashing,
    hashProgress,
    hash,
    onCopyHash,
    disabled
  } = props;
  const uploadRef = useRef<FileUpload>(null);

  const onSelect = (e: FileUploadSelectEvent) => {
    const selected = e.files[0] as File | undefined;
    // El archivo vive en el estado de la pantalla; se limpia la lista interna del control.
    setTimeout(() => uploadRef.current?.clear(), 0);
    if (selected) onFileSelected(selected);
  };

  return (
    <Card className="rounded-brand border border-border shadow-card">
      <div className="flex flex-col gap-6">
        {/* Laboratorio destino */}
        <div className="flex flex-col gap-2">
          <label htmlFor="import-lab" className="text-sm font-medium text-foreground">
            Laboratorio destino *
          </label>
          {labsError ? (
            <Message
              severity="error"
              className="w-full justify-start"
              content={
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    {labsError.status === 0 ? 'Sin conexión' : `Error ${labsError.status}`}: {labsError.message}
                    {labsError.traceId && <span className="ml-1 font-mono text-xs">(traceId: {labsError.traceId})</span>}
                  </span>
                  <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} size="small" outlined severity="danger" onClick={onRetryLabs} className="min-h-11" />
                </div>
              }
            />
          ) : labs === null ? (
            <Skeleton height="2.75rem" className="w-full md:w-[28rem]" />
          ) : (
            <Dropdown
              inputId="import-lab"
              focusInputRef={labInputRef}
              value={labId}
              options={labs}
              optionLabel="nombre_lab"
              optionValue="id"
              filter
              filterBy="nombre_lab,codigo_sala,pabellon"
              filterPlaceholder="Buscar laboratorio"
              emptyFilterMessage="Ningún laboratorio coincide con la búsqueda"
              emptyMessage="No hay laboratorios en tu ámbito"
              placeholder="Selecciona el laboratorio destino"
              itemTemplate={(lab: LaboratorioDTO) => (
                <div className="flex flex-col">
                  <span className="font-medium">{lab.nombre_lab}</span>
                  <span className="text-xs text-muted-foreground">
                    {lab.codigo_sala} · {lab.pabellon} · Piso {lab.piso}
                  </span>
                </div>
              )}
              onChange={(e) => onLabChange((e.value as string | null) ?? null)}
              onBlur={onLabBlur}
              disabled={disabled}
              invalid={!!labError}
              aria-invalid={!!labError}
              aria-describedby={labError ? 'import-lab-error' : 'import-lab-ayuda'}
              aria-required="true"
              className="min-h-11 w-full items-center text-base md:w-[28rem] md:text-sm"
            />
          )}
          {labError ? (
            <small id="import-lab-error" className="text-destructive">
              {labError}
            </small>
          ) : (
            <small id="import-lab-ayuda" className="text-muted-foreground">
              Todos los activos del lote se registrarán en este laboratorio.
            </small>
          )}
        </div>

        {/* Plantilla oficial */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-foreground">Plantilla oficial</span>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              label="Descargar plantilla .xlsx"
              icon={primeIcon('pi pi-file-excel')}
              severity="secondary"
              outlined
              loading={downloading === 'xlsx'}
              disabled={downloading !== null}
              onClick={() => onDownloadTemplate('xlsx')}
              className="min-h-11"
            />
            <Button
              type="button"
              label="Descargar plantilla .csv"
              icon={primeIcon('pi pi-file')}
              severity="secondary"
              outlined
              loading={downloading === 'csv'}
              disabled={downloading !== null}
              onClick={() => onDownloadTemplate('csv')}
              className="min-h-11"
            />
          </div>
        </div>

        {/* Archivo fuente */}
        <div className="flex flex-col gap-2">
          <span id="import-file-label" className="text-sm font-medium text-foreground">
            Archivo del lote *
          </span>
          {file ? (
            <div className="flex flex-col gap-4">
              <div className="flex min-h-14 items-center gap-4 rounded-brand border border-border bg-card px-4 py-2">
                <PrimeIcon name="pi-file" className="w-4 h-4 text-xl text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                </div>
                <Button
                  type="button"
                  label="Cambiar archivo"
                  icon={primeIcon('pi pi-replay')}
                  size="small"
                  text
                  disabled={disabled || hashing}
                  onClick={onClearFile}
                  className="min-h-11 shrink-0"
                />
              </div>
              <div aria-live="polite">
                <HashPanel hashing={hashing} progress={hashProgress} hash={hash} onCopy={onCopyHash} />
              </div>
            </div>
          ) : (
            <div role="group" aria-labelledby="import-file-label" aria-describedby={fileError ? 'import-file-error' : 'import-file-ayuda'}>
              <FileUpload
                ref={uploadRef}
                name="archivo"
                mode="advanced"
                accept={ACCEPT_IMPORT}
                customUpload
                auto={false}
                multiple={false}
                disabled={disabled}
                chooseLabel="Seleccionar archivo"
                chooseOptions={{ icon: primeIcon('pi pi-folder-open'), className: 'min-h-11' }}
                headerTemplate={(opts) => <div className={opts.className}>{opts.chooseButton}</div>}
                onSelect={onSelect}
                emptyTemplate={
                  <div id="import-file-ayuda" className="flex flex-col items-center gap-2 py-6 text-center">
                    <PrimeIcon name="pi-cloud-upload" className="w-4 h-4 text-4xl text-muted-foreground" />
                    <p className="text-base font-semibold text-foreground">Arrastra aquí tu archivo o usa «Seleccionar archivo»</p>
                    <p className="max-w-md text-sm text-muted-foreground">
                      Formatos .xlsx o .csv (UTF-8), máximo 15 MB. Columnas: codigo_institucional, categoria, marca, modelo y
                      numero_serie. La importación es todo-o-nada: una sola fila con error bloquea el lote completo.
                    </p>
                  </div>
                }
              />
            </div>
          )}
          {fileError && (
            <small id="import-file-error" className="text-destructive" role="alert">
              <PrimeIcon name="pi-times-circle" className="w-4 h-4 mr-1" />
              {fileError}
            </small>
          )}
        </div>
      </div>
    </Card>
  );
}
