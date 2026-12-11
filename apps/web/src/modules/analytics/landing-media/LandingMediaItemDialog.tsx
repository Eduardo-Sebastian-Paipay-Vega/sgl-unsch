'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { FileUpload, type FileUploadSelectEvent } from 'primereact/fileupload';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';
import {
  LANDING_MEDIA_ACCEPTED_MIMES,
  LANDING_MEDIA_ALT_MAX,
  LANDING_MEDIA_AREAS,
  LANDING_MEDIA_AREA_DEFAULT_PATHS,
  LANDING_MEDIA_AREA_LABELS,
  LANDING_MEDIA_CAPTION_MAX,
  LANDING_MEDIA_PATH_MAX,
  type CreateLandingMediaItemDto,
  type LandingMediaArea,
  type LandingMediaCollectionDefinition,
  type LandingMediaItem,
  type LandingMediaItemUploadResultDto
} from '@sgl-unsch/contracts';
import { primeIcon } from '@/shared/components/prime-icon';
import { describeLandingMediaError, formatBytes, itemPreviewSrc, validateLandingImageFile } from './landing-media.adapter';

export type LandingMediaItemDialogMode = 'add' | 'edit' | 'replace';

export interface LandingMediaItemDialogState {
  mode: LandingMediaItemDialogMode;
  collection: LandingMediaCollectionDefinition;
  /** Imagen que se edita o cuyo archivo se reemplaza (no aplica a `add`). */
  item?: LandingMediaItem;
}

export interface LandingMediaItemSubmit {
  file?: File;
  fields?: CreateLandingMediaItemDto;
}

/** `conflict`: otro administrador cambió la sección (412); la pantalla ya avisó y recargó. */
export type LandingMediaItemOutcome =
  | { status: 'ok'; upload?: LandingMediaItemUploadResultDto }
  | { status: 'conflict' };

export interface LandingMediaItemDialogProps {
  state: LandingMediaItemDialogState | null;
  onHide: () => void;
  onSubmit: (state: LandingMediaItemDialogState, values: LandingMediaItemSubmit) => Promise<LandingMediaItemOutcome>;
}

type FieldName = 'archivo' | 'alt' | 'pie' | 'area' | 'ruta';

const AREA_OPTIONS = LANDING_MEDIA_AREAS.map((area) => ({ label: LANDING_MEDIA_AREA_LABELS[area], value: area }));

const TITLES: Record<LandingMediaItemDialogMode, string> = {
  add: 'Agregar imagen',
  edit: 'Editar datos',
  replace: 'Reemplazar archivo'
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <small id={id} role="alert" className="text-sm text-red-700">
      {message}
    </small>
  );
}

/** Alta, edición de textos y reemplazo de archivo de una imagen de colección (W9). */
export function LandingMediaItemDialog({ state, onHide, onSubmit }: LandingMediaItemDialogProps) {
  const uploadRef = useRef<FileUpload>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [alt, setAlt] = useState('');
  const [pie, setPie] = useState('');
  const [area, setArea] = useState<LandingMediaArea | null>(null);
  const [ruta, setRuta] = useState('');
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<LandingMediaItemUploadResultDto | null>(null);

  const mode = state?.mode;
  const item = state?.item;
  const itemId = item?.id;

  // Reinicia el formulario al abrirlo (otra imagen u otro modo); la edición parte de los datos vigentes.
  useEffect(() => {
    setFile(null);
    setDims(null);
    setFileError(null);
    setTouched({});
    setSubmitError(null);
    setResult(null);
    setAlt(item?.alt ?? '');
    setPie(item?.pie ?? '');
    setArea(item?.area ?? null);
    setRuta(item?.ruta ?? '');
    uploadRef.current?.clear();
    // `item` se lee solo al abrir; `mode` e `itemId` identifican la apertura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, itemId, state?.collection.id]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!state) return null;
  const { collection } = state;
  const needsFile = state.mode !== 'edit';
  const needsFields = state.mode !== 'replace';
  const idPrefix = `landing-item-${state.mode}`;

  const errors: Partial<Record<FieldName, string>> = {};
  if (needsFile && !file) errors.archivo = fileError ?? 'Selecciona una imagen.';
  if (needsFields) {
    if (!alt.trim()) errors.alt = 'El texto alternativo es obligatorio.';
    else if (alt.length > LANDING_MEDIA_ALT_MAX) errors.alt = `Máximo ${LANDING_MEDIA_ALT_MAX} caracteres.`;
    if (collection.requiresCaption && !pie.trim()) errors.pie = 'El pie de imagen es obligatorio en esta colección.';
    else if (pie.length > LANDING_MEDIA_CAPTION_MAX) errors.pie = `Máximo ${LANDING_MEDIA_CAPTION_MAX} caracteres.`;
    if (collection.requiresArea && !area) errors.area = 'Selecciona el área.';
    if (collection.allowsPath && ruta.length > LANDING_MEDIA_PATH_MAX) errors.ruta = `Máximo ${LANDING_MEDIA_PATH_MAX} caracteres.`;
  }
  const shown = (field: FieldName) => (touched[field] ? errors[field] : undefined);
  const touch = (field: FieldName) => setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  const hasErrors = Object.keys(errors).length > 0;

  const onSelect = (e: FileUploadSelectEvent) => {
    const selected = e.files[0];
    uploadRef.current?.clear();
    touch('archivo');
    if (!selected) return;
    const error = validateLandingImageFile(selected);
    setFileError(error);
    setSubmitError(null);
    setResult(null);
    setDims(null);
    setFile(error ? null : selected);
  };

  const close = () => {
    if (!isSubmitting) onHide();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ archivo: true, alt: true, pie: true, area: true, ruta: true });
    if (hasErrors || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const fields: CreateLandingMediaItemDto | undefined = needsFields
        ? {
            alt: alt.trim(),
            ...(pie.trim() ? { pie: pie.trim() } : {}),
            ...(collection.requiresArea && area ? { area } : {}),
            ...(collection.allowsPath && ruta.trim() ? { ruta: ruta.trim() } : {})
          }
        : undefined;
      const outcome = await onSubmit(state, { ...(needsFile && file ? { file } : {}), ...(fields ? { fields } : {}) });
      if (outcome.status === 'conflict') {
        onHide();
      } else if (outcome.upload) {
        setResult(outcome.upload);
      } else {
        onHide();
      }
    } catch (error) {
      setSubmitError(describeLandingMediaError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const titleId = `${idPrefix}-title`;
  const tooLarge = dims && (dims.width > collection.maxWidth || dims.height > collection.maxHeight);
  const submitLabel = state.mode === 'edit' ? 'Guardar cambios' : 'Optimizar y publicar';
  const defaultPath = area ? LANDING_MEDIA_AREA_DEFAULT_PATHS[area] : null;
  const previewSource = preview ?? (state.mode !== 'add' && item && !result ? itemPreviewSrc(item) : null);

  return (
    <Dialog
      visible
      onHide={close}
      header={
        <span id={titleId}>
          {TITLES[state.mode]}: {collection.label}
        </span>
      }
      aria-labelledby={titleId}
      modal
      draggable={false}
      resizable={false}
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      className="w-[95vw] max-w-[680px]"
      contentClassName="max-h-[80vh]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          {result ? (
            <Button type="button" label="Listo" icon={primeIcon('check')} onClick={onHide} autoFocus />
          ) : (
            <>
              <Button type="button" label="Cancelar" text severity="secondary" onClick={close} disabled={isSubmitting} />
              <Button
                type="submit"
                form={`${idPrefix}-form`}
                label={submitError ? 'Reintentar' : submitLabel}
                icon={primeIcon(state.mode === 'edit' ? 'save' : 'cloud-upload')}
                loading={isSubmitting}
                disabled={isSubmitting}
              />
            </>
          )}
        </div>
      }
    >
      <form id={`${idPrefix}-form`} onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-4">
        {needsFile && !result ? (
          <>
            <Message
              severity="info"
              text={`Se convertirá a WebP (calidad ${collection.quality}) y se reducirá a un máximo de ${collection.maxWidth} × ${collection.maxHeight} px (proporción recomendada ${collection.aspectRatio.toFixed(2)}:1), sin ampliar imágenes pequeñas. Formatos: JPG, PNG, WebP o AVIF, hasta 10 MB.`}
              className="w-full justify-start"
            />
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-gray-800" id={`${idPrefix}-archivo-label`}>
                Archivo de imagen <span aria-hidden="true">*</span>
              </span>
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
              <FieldError id={`${idPrefix}-archivo-error`} message={shown('archivo')} />
            </div>
          </>
        ) : null}

        {previewSource && !result ? (
          <figure className="flex flex-col gap-2">
            <div className="flex max-h-72 items-center justify-center overflow-hidden rounded-brand border border-gray-200 bg-[repeating-conic-gradient(#f1ece6_0%_25%,#faf7f3_0%_50%)] bg-[length:16px_16px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) o de R2 */}
              <img
                src={previewSource}
                alt={file ? `Imagen seleccionada: ${file.name}` : `Imagen actual: ${item?.alt ?? ''}`}
                style={{ aspectRatio: collection.aspectRatio }}
                className="max-h-72 max-w-full object-contain"
                onLoad={(e) =>
                  file ? setDims({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight }) : undefined
                }
              />
            </div>
            {file ? (
              <figcaption className="text-sm text-gray-600">
                {file.name} · {formatBytes(file.size)}
                {dims ? ` · ${dims.width} × ${dims.height} px` : ''}
                {tooLarge ? ' · se reducirá al tamaño máximo' : ''}
              </figcaption>
            ) : (
              <figcaption className="text-sm text-gray-600">Imagen actual de la colección.</figcaption>
            )}
          </figure>
        ) : null}

        {needsFields && !result ? (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${idPrefix}-alt`} className="text-sm font-medium text-gray-800">
                Texto alternativo <span aria-hidden="true">*</span>
              </label>
              <InputText
                id={`${idPrefix}-alt`}
                value={alt}
                maxLength={LANDING_MEDIA_ALT_MAX}
                onChange={(e) => setAlt(e.target.value)}
                onBlur={() => touch('alt')}
                invalid={Boolean(shown('alt'))}
                aria-required="true"
                aria-invalid={Boolean(shown('alt'))}
                aria-describedby={`${idPrefix}-alt-help ${idPrefix}-alt-error`}
                disabled={isSubmitting}
                className="min-h-11 w-full"
              />
              <small id={`${idPrefix}-alt-help`} className="text-xs text-gray-500">
                Describe la imagen para lectores de pantalla ({alt.length}/{LANDING_MEDIA_ALT_MAX}).
              </small>
              <FieldError id={`${idPrefix}-alt-error`} message={shown('alt')} />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor={`${idPrefix}-pie`} className="text-sm font-medium text-gray-800">
                Pie de imagen{collection.requiresCaption ? <span aria-hidden="true"> *</span> : ' (opcional)'}
              </label>
              <InputText
                id={`${idPrefix}-pie`}
                value={pie}
                maxLength={LANDING_MEDIA_CAPTION_MAX}
                onChange={(e) => setPie(e.target.value)}
                onBlur={() => touch('pie')}
                invalid={Boolean(shown('pie'))}
                aria-required={collection.requiresCaption}
                aria-invalid={Boolean(shown('pie'))}
                aria-describedby={`${idPrefix}-pie-help ${idPrefix}-pie-error`}
                disabled={isSubmitting}
                className="min-h-11 w-full"
              />
              <small id={`${idPrefix}-pie-help`} className="text-xs text-gray-500">
                Texto corto visible bajo la imagen ({pie.length}/{LANDING_MEDIA_CAPTION_MAX}).
              </small>
              <FieldError id={`${idPrefix}-pie-error`} message={shown('pie')} />
            </div>

            {collection.requiresArea ? (
              <div className="flex flex-col gap-1">
                <label htmlFor={`${idPrefix}-area`} className="text-sm font-medium text-gray-800">
                  Área <span aria-hidden="true">*</span>
                </label>
                <Dropdown
                  inputId={`${idPrefix}-area`}
                  value={area}
                  options={AREA_OPTIONS}
                  onChange={(e) => {
                    setArea(e.value as LandingMediaArea);
                    touch('area');
                  }}
                  onBlur={() => touch('area')}
                  placeholder="Selecciona el área"
                  invalid={Boolean(shown('area'))}
                  aria-required="true"
                  aria-describedby={`${idPrefix}-area-error`}
                  disabled={isSubmitting}
                  className="min-h-11 w-full"
                />
                <FieldError id={`${idPrefix}-area-error`} message={shown('area')} />
              </div>
            ) : null}

            {collection.allowsPath ? (
              <div className="flex flex-col gap-1">
                <label htmlFor={`${idPrefix}-ruta`} className="text-sm font-medium text-gray-800">
                  Ruta simulada (opcional)
                </label>
                <InputText
                  id={`${idPrefix}-ruta`}
                  value={ruta}
                  maxLength={LANDING_MEDIA_PATH_MAX}
                  onChange={(e) => setRuta(e.target.value)}
                  onBlur={() => touch('ruta')}
                  invalid={Boolean(shown('ruta'))}
                  aria-invalid={Boolean(shown('ruta'))}
                  aria-describedby={`${idPrefix}-ruta-help ${idPrefix}-ruta-error`}
                  placeholder={defaultPath ?? 'sgl.unsch.edu.pe/activos'}
                  disabled={isSubmitting}
                  className="min-h-11 w-full"
                />
                <small id={`${idPrefix}-ruta-help`} className="text-xs text-gray-500">
                  Barra de dirección de la laptop.
                  {defaultPath ? ` Si la dejas vacía se usa ${defaultPath}.` : ' Si la dejas vacía se usa la ruta por defecto del área.'}
                </small>
                <FieldError id={`${idPrefix}-ruta-error`} message={shown('ruta')} />
              </div>
            ) : null}
          </>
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
              {result.item.width} × {result.item.height} px. El portal público mostrará el cambio en menos de un minuto.
            </p>
          </section>
        ) : null}
      </form>
    </Dialog>
  );
}
