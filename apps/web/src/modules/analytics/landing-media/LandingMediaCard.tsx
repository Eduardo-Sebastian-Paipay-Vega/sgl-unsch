'use client';

import { useEffect, useState } from 'react';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import type { LandingMediaSlotStatusDto } from '@sgl-unsch/contracts';
import { primeIcon } from '@/shared/components/prime-icon';
import { formatBytes, landingMediaAdapter, previewSrc } from './landing-media.adapter';

export interface LandingMediaCardProps {
  slot: LandingMediaSlotStatusDto;
  busy: boolean;
  onReplace: (slot: LandingMediaSlotStatusDto) => void;
  onRestore: (slot: LandingMediaSlotStatusDto) => void;
}

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });

/** Tarjeta de un slot: vista previa, ubicación en el landing, dimensiones, peso y acciones. */
export function LandingMediaCard({ slot, busy, onReplace, onRestore }: LandingMediaCardProps) {
  const src = previewSrc(slot);
  const current = slot.current;
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [defaultBytes, setDefaultBytes] = useState<number | null>(null);

  // Las imágenes empaquetadas no traen metadatos: se miden en el navegador.
  useEffect(() => {
    if (current) return;
    let alive = true;
    void landingMediaAdapter.pesoImagen(slot.defaultSrc).then((bytes) => {
      if (alive) setDefaultBytes(bytes);
    });
    return () => {
      alive = false;
    };
  }, [current, slot.defaultSrc]);

  const width = current?.width ?? natural?.width;
  const height = current?.height ?? natural?.height;
  const bytes = current?.bytes ?? defaultBytes;
  const headingId = `landing-media-${slot.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col overflow-hidden rounded-brand border border-gray-200 bg-card"
      data-testid={`landing-media-card-${slot.id}`}
    >
      <div className="relative flex aspect-[16/10] items-center justify-center bg-[repeating-conic-gradient(#f1ece6_0%_25%,#faf7f3_0%_50%)] bg-[length:16px_16px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- vista previa de origen variable (R2 o public/) */}
        <img
          src={src}
          alt={`Vista previa: ${slot.label}`}
          loading="lazy"
          decoding="async"
          className="max-h-full max-w-full object-contain"
          onLoad={(e) => setNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 id={headingId} className="text-base font-semibold text-gray-900">
            {slot.label}
          </h2>
          {current ? (
            <Tag value="Personalizada" severity="success" />
          ) : (
            <Tag value="Original" severity="secondary" />
          )}
        </div>
        <p className="text-sm text-gray-600">{slot.ubicacion}</p>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-gray-500">Dimensiones</dt>
          <dd className="text-right font-medium text-gray-900">{width && height ? `${width} × ${height} px` : '—'}</dd>
          <dt className="text-gray-500">Peso</dt>
          <dd className="text-right font-medium text-gray-900">{bytes ? formatBytes(bytes) : '—'}</dd>
          <dt className="text-gray-500">Formato</dt>
          <dd className="text-right font-medium text-gray-900">
            {current ? 'WebP' : (slot.defaultSrc.split('.').pop() ?? '').toUpperCase()}
          </dd>
          {current ? (
            <>
              <dt className="text-gray-500">Original subido</dt>
              <dd className="text-right font-medium text-gray-900">{formatBytes(current.originalBytes)}</dd>
            </>
          ) : null}
        </dl>
        {current ? (
          <p className="text-xs text-gray-500">
            Actualizada el {dateFormat.format(new Date(current.updatedAt))}
            {current.updatedBy ? ` por ${current.updatedBy}` : ''}.
          </p>
        ) : null}

        <div className="mt-auto flex flex-col gap-2 pt-1 sm:flex-row [&_.p-button]:min-h-[44px]">
          <Button
            type="button"
            label="Reemplazar"
            icon={primeIcon('upload')}
            onClick={() => onReplace(slot)}
            disabled={busy}
            className="flex-1"
            aria-label={`Reemplazar ${slot.label}`}
          />
          {current ? (
            <Button
              type="button"
              label="Restaurar"
              icon={primeIcon('replay')}
              severity="secondary"
              outlined
              onClick={() => onRestore(slot)}
              disabled={busy}
              className="flex-1"
              aria-label={`Restaurar la imagen original de ${slot.label}`}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
