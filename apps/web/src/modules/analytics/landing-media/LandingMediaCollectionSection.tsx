'use client';

import { useMemo, useState } from 'react';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { Message } from 'primereact/message';
import {
  LANDING_MEDIA_AREAS,
  LANDING_MEDIA_AREA_LABELS,
  type LandingMediaArea,
  type LandingMediaCollectionStatusDto,
  type LandingMediaItem
} from '@sgl-unsch/contracts';
import { primeIcon } from '@/shared/components/prime-icon';
import { LandingMediaItemCard } from './LandingMediaItemCard';

export interface LandingMediaCollectionSectionProps {
  collection: LandingMediaCollectionStatusDto;
  /** Hay una operación en curso en cualquier colección (la revisión del manifiesto es una sola). */
  busy: boolean;
  onAdd: () => void;
  onEdit: (item: LandingMediaItem) => void;
  onReplaceFile: (item: LandingMediaItem) => void;
  onMove: (item: LandingMediaItem, direction: -1 | 1) => void;
  onDelete: (item: LandingMediaItem) => void;
}

const AREA_FILTER_OPTIONS = [
  { label: 'Todas las áreas', value: 'todas' },
  ...LANDING_MEDIA_AREAS.map((area) => ({ label: LANDING_MEDIA_AREA_LABELS[area], value: area }))
];

/** Dónde se ve la colección en el portal público (la caché del manifiesto es de 30 s). */
function portalHref(id: LandingMediaCollectionStatusDto['id']): string {
  return id === 'hero' ? '/' : '/#modulos';
}

/** Sección de una colección: contador, alta, filtro por área y grilla de imágenes con sus acciones. */
export function LandingMediaCollectionSection({
  collection,
  busy,
  onAdd,
  onEdit,
  onReplaceFile,
  onMove,
  onDelete
}: LandingMediaCollectionSectionProps) {
  const [areaFilter, setAreaFilter] = useState<LandingMediaArea | 'todas'>('todas');
  const { items, maxItems } = collection;
  const isFull = items.length >= maxItems;
  const isEmpty = items.length === 0;
  const filterable = collection.id === 'capturas-escritorio' && !isEmpty;
  const filtering = filterable && areaFilter !== 'todas';

  const visible = useMemo(
    () => items.map((item, index) => ({ item, position: index + 1 })).filter(({ item }) => !filtering || item.area === areaFilter),
    [items, filtering, areaFilter]
  );

  return (
    <section aria-label={collection.label} className="flex flex-col gap-4" data-testid={`landing-media-section-${collection.id}`}>
      <p className="text-sm text-gray-600">{collection.ubicacion}</p>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-sm font-medium text-gray-800" aria-live="polite" data-testid={`landing-media-count-${collection.id}`}>
          {items.length} / {maxItems} imágenes
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {filterable ? (
            <Dropdown
              value={areaFilter}
              options={AREA_FILTER_OPTIONS}
              onChange={(e) => setAreaFilter(e.value as LandingMediaArea | 'todas')}
              aria-label="Filtrar capturas por área"
              className="min-h-[44px] w-full sm:w-56"
            />
          ) : null}
          <Button
            type="button"
            label="Agregar imagen"
            icon={primeIcon('plus')}
            onClick={onAdd}
            disabled={busy || isFull}
            className="min-h-[44px]"
          />
          <a
            href={portalHref(collection.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center text-sm font-medium text-primary underline-offset-2 hover:underline"
          >
            Ver en el portal
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        </div>
      </div>

      {isFull ? (
        <Message
          severity="warn"
          text={`Alcanzaste el máximo de ${maxItems} imágenes. Elimina una para agregar otra.`}
          className="w-full justify-start"
        />
      ) : null}

      {isEmpty ? (
        <div className="flex flex-col gap-4 rounded-brand border border-dashed border-gray-300 bg-accent-ivory p-4">
          <Message
            severity="info"
            text="Usando imágenes por defecto. Agrega una imagen para reemplazarlas."
            className="w-full justify-start"
          />
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4" aria-label="Imágenes por defecto">
            {collection.defaults.map((d) => (
              <li key={d.src} className="flex min-w-0 flex-col gap-1 text-xs text-gray-600">
                {/* eslint-disable-next-line @next/next/no-img-element -- imagen empaquetada en public/brand */}
                <img
                  src={d.src}
                  alt={d.alt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full rounded-brand border border-gray-200 bg-white object-contain"
                />
                {d.pie ? <span>{d.pie}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!isEmpty ? (
        <>
          {filtering && visible.length === 0 ? (
            <Message
              severity="info"
              text={`No hay capturas del área ${LANDING_MEDIA_AREA_LABELS[areaFilter as LandingMediaArea]}.`}
              className="w-full justify-start"
            />
          ) : null}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map(({ item, position }) => (
              <LandingMediaItemCard
                key={item.id}
                collection={collection}
                item={item}
                position={position}
                total={items.length}
                disabled={busy}
                reorderLocked={Boolean(filtering)}
                onEdit={onEdit}
                onReplaceFile={onReplaceFile}
                onMove={onMove}
                onDelete={onDelete}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
