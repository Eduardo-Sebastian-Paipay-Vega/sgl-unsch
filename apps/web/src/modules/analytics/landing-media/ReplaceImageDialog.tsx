'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { FileUpload, type FileUploadSelectEvent } from 'primereact/fileupload';
import { Message } from 'primereact/message';
import {
  LANDING_MEDIA_ACCEPTED_MIMES,
  type LandingMediaSlotStatusDto,
  type LandingMediaUploadResultDto
} from '@sgl-unsch/contracts';
import { primeIcon } from '@/shared/components/prime-icon';
import {
  describeLandingMediaError,
  formatBytes,
  landingMediaAdapter,
  validateLandingImageFile
} from './landing-media.adapter';

export interface ReplaceImageDialogProps {
  slot: LandingMediaSlotStatusDto | null;
  onHide: () => void;
  onReplaced: (result: LandingMediaUploadResultDto) => void;
}

/** Selección, conversión a WebP en el servidor y comparación de peso antes/después. */
export function ReplaceImageDialog({ slot, onHide, onReplaced }: ReplaceImageDialogProps) {
  const uploadRef = useRef<FileUpload>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<LandingMediaUploadResultDto | null>(null);

  // Reinicia el diálogo al abrirlo para otro slot.
  useEffect(() => {
    setFile(null);
    setDims(null);
    setValidationError(null);
    setSubmitError(null);
    setResult(null);
    uploadRef.current?.clear();
  }, [slot?.id]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!slot) return null;

  const onSelect = (e: FileUploadSelectEvent) => {
    const selected = e.files[0];
    uploadRef.current?.clear();
    if (!selected) return;
    const error = validateLandingImageFile(selected);
    setValidationError(error);
    setSubmitError(null);
    setResult(null);
    setDims(null);
    setFile(error ? null : selected);
  };

  const close = () => {
    if (!isSubmitting) onHide();
  };

  const submit = async () => {
    if (!file) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await landingMediaAdapter.reemplazar(slot.id, file);
      setResult(res);
      onReplaced(res);
    } catch (error) {
      setSubmitError(describeLandingMediaError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const titleId = `replace-image-${slot.id}`;
  const tooLarge = dims && (dims.width > slot.maxWidth || dims.height > slot.maxHeight);

  return (
    <Dialog
      visible={Boolean(slot)}
      onHide={close}
      header={<span id={titleId}>Reemplazar: {slot.label}</span>}
      aria-labelledby={titleId}
      modal
      draggable={false}
      resizable={false}
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      className="w-[95vw] max-w-[640px]"
      contentClassName="max-h-[80vh]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          {result ? (
            <Button type="button" label="Listo" icon={primeIcon('check')} onClick={onHide} autoFocus />
          ) : (
            <>
              <Button type="button" label="Cancelar" text severity="secondary" onClick={close} disabled={isSubmitting} />
              <Button
                type="button"
                label={submitError ? 'Reintentar' : 'Optimizar y publicar'}
                icon={primeIcon('cloud-upload')}
                onClick={submit}
                loading={isSubmitting}
                disabled={!file || isSubmitting}
              />
            </>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-600">
          <span className="font-medium text-gray-800">Ubicación:</span> {slot.ubicacion}
        </p>
        <Message
          severity="info"
          text={`Se convertirá a WebP (calidad ${slot.quality}) y se reducirá a un máximo de ${slot.maxWidth} × ${slot.maxHeight} px, sin ampliar imágenes pequeñas. Formatos: JPG, PNG, WebP o AVIF, hasta 10 MB.`}
          className="w-full justify-start"
        />

        {!result ? (
          <FileUpload
            ref={uploadRef}
            mode="basic"
            name="archivo"
            accept={LANDING_MEDIA_ACCEPTED_MIMES.join(',')}
            customUpload
            auto={false}
            uploadHandler={() => undefined}
            onSelect={onSelect}
            disabled={isSubmitting}
            chooseLabel={file ? 'Elegir otra imagen' : 'Seleccionar imagen'}
            chooseOptions={{ icon: primeIcon('image'), className: 'min-h-11 w-full md:w-auto' }}
          />
        ) : null}

        {validationError ? <Message severity="error" text={validationError} className="w-full justify-start" /> : null}

        {preview && file && !result ? (
          <figure className="flex flex-col gap-2">
            <div className="flex max-h-72 items-center justify-center overflow-hidden rounded-brand border border-gray-200 bg-[repeating-conic-gradient(#f1ece6_0%_25%,#faf7f3_0%_50%)] bg-[length:16px_16px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) */}
              <img
                src={preview}
                alt={`Imagen seleccionada: ${file.name}`}
                className="max-h-72 max-w-full object-contain"
                onLoad={(e) => setDims({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
              />
            </div>
            <figcaption className="text-sm text-gray-600">
              {file.name} · {formatBytes(file.size)}
              {dims ? ` · ${dims.width} × ${dims.height} px` : ''}
              {tooLarge ? ' · se reducirá al tamaño máximo' : ''}
            </figcaption>
          </figure>
        ) : null}

        {submitError ? <Message severity="error" text={submitError} className="w-full justify-start" /> : null}

        {result ? (
          <section aria-live="polite" className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-accent-ivory p-4">
            <h3 className="text-sm font-semibold text-gray-900">Imagen publicada</h3>
            <dl className="grid grid-cols-3 gap-2 text-center">
              <div>
                <dt className="text-xs text-gray-500">Antes</dt>
                <dd className="text-lg font-semibold text-gray-900">{formatBytes(result.originalBytes)}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Después (WebP)</dt>
                <dd className="text-lg font-semibold text-gray-900">{formatBytes(result.optimizedBytes)}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Ahorro</dt>
                <dd className="text-lg font-semibold text-gray-900">
                  {result.savingsPercent > 0 ? `−${result.savingsPercent}%` : `${Math.abs(result.savingsPercent)}% más`}
                </dd>
              </div>
            </dl>
            <p className="text-sm text-gray-600">
              {result.entry.width} × {result.entry.height} px. El portal público mostrará la nueva imagen en menos de un minuto.
            </p>
          </section>
        ) : null}
      </div>
    </Dialog>
  );
}
