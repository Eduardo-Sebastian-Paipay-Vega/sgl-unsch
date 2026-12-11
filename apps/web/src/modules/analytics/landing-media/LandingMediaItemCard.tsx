'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import {
  LANDING_MEDIA_AREA_LABELS,
  type LandingMediaCollectionDefinition,
  type LandingMediaItem
} from '@sgl-unsch/contracts';
import { primeIcon } from '@/shared/components/prime-icon';
import { formatBytes, itemPreviewSrc } from './landing-media.adapter';

export interface LandingMediaItemCardProps {
  collection: LandingMediaCollectionDefinition;
  item: LandingMediaItem;
  /** Posición (1..n) en el carrusel completo. */
  position: number;
  total: number;
  /** Hay una operación en curso: se deshabilitan las acciones. */
  disabled: boolean;
  /** Con el filtro por área activo no se reordena (la posición visible no es la real). */
  reorderLocked: boolean;
  onEdit: (item: LandingMediaItem) => void;
  onReplaceFile: (item: LandingMediaItem) => void;
  onMove: (item: LandingMediaItem, direction: -1 | 1) => void;
  onDelete: (item: LandingMediaItem) => void;
}

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });

/** Tarjeta de una imagen de colección: miniatura, área, pie, peso, fecha y acciones. */
export function LandingMediaItemCard({
  collection,
  item,
  position,
  total,
  disabled,
  reorderLocked,
  onEdit,
  onReplaceFile,
  onMove,
  onDelete
}: LandingMediaItemCardProps) {
  const headingId = `landing-media-item-${item.id}`;
  const label = `imagen ${position} de ${collection.label}`;
  const lockedHint = reorderLocked ? 'Quita el filtro por área para reordenar' : undefined;

  return (
    <article
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col overflow-hidden rounded-brand border border-gray-200 bg-card"
      data-testid={`landing-media-item-${item.id}`}
    >
      <div className="relative flex aspect-[16/10] items-center justify-center bg-[repeating-conic-gradient(#f1ece6_0%_25%,#faf7f3_0%_50%)] bg-[length:16px_16px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- vista previa de origen variable (R2) */}
        <img
          src={itemPreviewSrc(item)}
          alt={item.alt}
          loading="lazy"
          decoding="async"
          className="max-h-full max-w-full object-contain"
        />
        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
          {position} / {total}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 id={headingId} className="min-w-0 break-words text-base font-semibold text-gray-900">
            {item.pie ?? `Imagen ${position}`}
          </h3>
          {item.area ? <Tag value={LANDING_MEDIA_AREA_LABELS[item.area]} severity="info" /> : null}
        </div>
        <p className="break-words text-sm text-gray-600">
          <span className="font-medium text-gray-700">Texto alternativo:</span> {item.alt}
        </p>
        {item.ruta ? (
          <p className="break-all text-sm text-gray-600">
            <span className="font-medium text-gray-700">Ruta simulada:</span> {item.ruta}
          </p>
        ) : null}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-gray-500">Dimensiones</dt>
          <dd className="text-right font-medium text-gray-900">
            {item.width} × {item.height} px
          </dd>
          <dt className="text-gray-500">Peso (WebP)</dt>
          <dd className="text-right font-medium text-gray-900">{formatBytes(item.bytes)}</dd>
        </dl>
        <p className="text-xs text-gray-500">
          Actualizada el {dateFormat.format(new Date(item.updatedAt))}
          {item.updatedBy ? ` por ${item.updatedBy}` : ''}.
        </p>

        <div className="mt-auto flex flex-wrap gap-2 pt-1 [&_.p-button]:min-h-[44px] [&_.p-button]:min-w-[44px]">
          <Button
            type="button"
            label="Editar datos"
            icon={primeIcon('pencil')}
            size="small"
            outlined
            onClick={() => onEdit(item)}
            disabled={disabled}
            aria-label={`Editar datos de la ${label}`}
          />
          <Button
            type="button"
            label="Reemplazar archivo"
            icon={primeIcon('upload')}
            size="small"
            outlined
            onClick={() => onReplaceFile(item)}
            disabled={disabled}
            aria-label={`Reemplazar el archivo de la ${label}`}
          />
          <span className="inline-flex" title={lockedHint}>
            <Button
              type="button"
              icon={<ChevronUp aria-hidden="true" className="h-4 w-4" />}
              size="small"
              outlined
              severity="secondary"
              onClick={() => onMove(item, -1)}
              disabled={disabled || reorderLocked || position === 1}
              aria-label={`Subir la ${label}`}
            />
          </span>
          <span className="inline-flex" title={lockedHint}>
            <Button
              type="button"
              icon={<ChevronDown aria-hidden="true" className="h-4 w-4" />}
              size="small"
              outlined
              severity="secondary"
              onClick={() => onMove(item, 1)}
              disabled={disabled || reorderLocked || position === total}
              aria-label={`Bajar la ${label}`}
            />
          </span>
          <Button
            type="button"
            label="Eliminar"
            icon={primeIcon('trash')}
            size="small"
            severity="danger"
            outlined
            onClick={() => onDelete(item)}
            disabled={disabled}
            aria-label={`Eliminar la ${label}`}
          />
        </div>
      </div>
    </article>
  );
}
