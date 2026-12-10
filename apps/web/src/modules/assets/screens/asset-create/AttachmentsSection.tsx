'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-008 · CMP-006 AttachmentsAndWarrantyCard — RF-046 (según 01_frontend.md), RF-007.
 * Fotografía del bien o ficha técnica PDF (JPG/PNG/PDF ≤ 5 MB, sin auto-upload: los archivos
 * viajan con el POST del alta) + fecha de fin de garantía.
 */
import { Button } from 'primereact/button';
import { Calendar } from 'primereact/calendar';
import { FileUpload, type FileUploadSelectEvent } from 'primereact/fileupload';
import { Message } from 'primereact/message';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { formatBytes } from '../../lib/files';
import { FormField, GRID_2, INPUT_CLASS, SectionCard, type AssetFormController } from '../asset-form';

export const MAX_ADJUNTO_BYTES = 5 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,application/pdf';
const TIPOS = ['image/jpeg', 'image/png', 'application/pdf'];
export const MAX_ADJUNTOS = 5;

export interface AttachmentsHandle {
  clear: () => void;
}

interface Props {
  form: AssetFormController;
  files: File[];
  onFilesChange: (files: File[]) => void;
  disabled?: boolean;
}

export const AttachmentsSection = forwardRef<AttachmentsHandle, Props>(function AttachmentsSection(
  { form, files, onFilesChange, disabled },
  ref
) {
  const uploadRef = useRef<FileUpload>(null);
  const [rechazos, setRechazos] = useState<string[]>([]);

  useImperativeHandle(ref, () => ({
    clear: () => {
      uploadRef.current?.clear();
      setRechazos([]);
    }
  }));

  const onSelect = (e: FileUploadSelectEvent) => {
    const nuevos: File[] = [];
    const errores: string[] = [];
    for (const f of e.files) {
      if (!TIPOS.includes(f.type)) errores.push(`${f.name}: formato no permitido (solo JPG, PNG o PDF).`);
      else if (f.size > MAX_ADJUNTO_BYTES) errores.push(`${f.name}: supera el máximo de 5 MB (${formatBytes(f.size)}).`);
      else if (!files.some((x) => x.name === f.name && x.size === f.size)) nuevos.push(f);
    }
    const total = [...files, ...nuevos];
    if (total.length > MAX_ADJUNTOS) errores.push(`Máximo ${MAX_ADJUNTOS} adjuntos por activo.`);
    setRechazos(errores);
    onFilesChange(total.slice(0, MAX_ADJUNTOS));
    // El control solo selecciona: la lista propia (abajo) es la fuente de verdad.
    uploadRef.current?.clear();
  };

  const quitar = (f: File) => onFilesChange(files.filter((x) => x !== f));

  return (
    <SectionCard
      id="asset-adjuntos"
      title="Adjuntos y garantía"
      subtitle="Opcional. Fotografía del bien o ficha técnica en PDF; se envían junto con el alta."
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span id="asset-adjuntos-label" className="text-sm font-medium text-foreground">
            Archivos adjuntos
          </span>
          <FileUpload
            ref={uploadRef}
            mode="basic"
            name="adjuntos"
            accept={ACCEPT}
            multiple
            customUpload
            auto={false}
            uploadHandler={() => undefined}
            onSelect={onSelect}
            disabled={disabled || files.length >= MAX_ADJUNTOS}
            chooseLabel="Seleccionar archivo"
            chooseOptions={{ icon: primeIcon('pi pi-paperclip'), className: 'min-h-11 w-full md:w-auto' }}
            aria-labelledby="asset-adjuntos-label"
          />
          <small id="asset-adjuntos-help" className="text-sm text-muted-foreground">
            JPG, PNG o PDF · máximo 5 MB por archivo · hasta {MAX_ADJUNTOS} archivos.
          </small>
        </div>

        {rechazos.length > 0 ? (
          <Message
            severity="error"
            className="w-full justify-start"
            content={
              <ul className="flex flex-col gap-2 text-sm" aria-live="polite">
                {rechazos.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            }
          />
        ) : null}

        {files.length > 0 ? (
          <ul className="flex flex-col gap-2" aria-label="Archivos seleccionados">
            {files.map((f) => (
              <li
                key={`${f.name}-${f.size}`}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-4 py-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <PrimeIcon name={f.type === 'application/pdf' ? 'file-pdf' : 'image'} className="w-4 h-4 shrink-0" />
                  <span className="truncate text-sm text-foreground" title={f.name}>
                    {f.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(f.size)}</span>
                </span>
                <Button
                  type="button"
                  icon={primeIcon('pi pi-times')}
                  rounded
                  text
                  severity="danger"
                  aria-label={`Quitar adjunto ${f.name}`}
                  onClick={() => quitar(f)}
                  disabled={disabled}
                  className="min-h-11 min-w-11"
                />
              </li>
            ))}
          </ul>
        ) : null}

        <div className={GRID_2}>
          <FormField
            id="asset-garantia"
            label="Garantía hasta"
            error={form.errorOf('garantia_hasta')}
            help="Fecha de fin de la garantía del fabricante o proveedor."
          >
            {(a11y) => (
              <Calendar
                inputId={a11y.id}
                value={form.values.garantia_hasta}
                onChange={(e) => form.setField('garantia_hasta', (e.value as Date | null | undefined) ?? null)}
                onBlur={() => form.blur('garantia_hasta')}
                minDate={form.values.fecha_adquisicion ?? undefined}
                dateFormat="dd/mm/yy"
                showIcon
                showButtonBar
                placeholder="dd/mm/aaaa"
                invalid={a11y['aria-invalid']}
                aria-invalid={a11y['aria-invalid']}
                aria-describedby={a11y['aria-describedby']}
                disabled={disabled}
                className="w-full"
                inputClassName={INPUT_CLASS}
              />
            )}
          </FormField>
        </div>
      </div>
    </SectionCard>
  );
});
