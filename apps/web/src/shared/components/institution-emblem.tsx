'use client';

import React, { useEffect, useState } from 'react';
import { useInstitution } from '@/shared/providers/institution-provider';

export interface InstitutionEmblemProps {
  alt?: string;
  className?: string;
  imgClassName?: string;
  fallbackClassName?: string;
  /**
   * `ink` (por defecto): escudo UNSCH en trazo negro sobre fondos claros; en modo oscuro se
   * invierte a blanco. `light`: escudo claro para fondos borgoña u oscuros fijos.
   */
  tone?: 'ink' | 'light';
}

const DEFAULT_LOGO_URLS = new Set(['/emblema-unsch.webp', '/emblema-unsch.png']);

const EMBLEM_SOURCES = {
  ink: { webp: '/emblema-unsch-negro.webp', png: '/emblema-unsch-negro.png' },
  light: { webp: '/emblema-unsch.webp', png: '/emblema-unsch.png' }
} as const;

/**
 * Escudo institucional sin contenedor (sin círculo ni recuadro de color).
 * Para el escudo UNSCH por defecto usa `<picture>` con `.webp` y fallback `.png`;
 * con un logo white-label (`config.logoUrl`) lo muestra tal cual.
 * Si no hay logo o falla la carga, muestra `config.acronym`.
 */
export function InstitutionEmblem({
  alt = '',
  className,
  imgClassName,
  fallbackClassName,
  tone = 'ink'
}: InstitutionEmblemProps) {
  const { config } = useInstitution();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [config.logoUrl, tone]);

  if (!config.logoUrl || hasError) {
    return <span className={fallbackClassName}>{config.acronym}</span>;
  }

  const toneClass = tone === 'ink' ? ' dark:invert' : '';
  const resolvedImgClass = imgClassName ?? `w-full h-full object-contain select-none${toneClass}`;

  if (DEFAULT_LOGO_URLS.has(config.logoUrl)) {
    const sources = EMBLEM_SOURCES[tone];
    return (
      <picture className={className ?? 'inline-flex items-center justify-center w-full h-full'}>
        <source srcSet={sources.webp} type="image/webp" />
        <img
          src={sources.png}
          alt={alt}
          decoding="async"
          draggable={false}
          onError={() => setHasError(true)}
          className={resolvedImgClass}
        />
      </picture>
    );
  }

  return (
    <img
      src={config.logoUrl}
      alt={alt}
      decoding="async"
      draggable={false}
      onError={() => setHasError(true)}
      className={imgClassName ?? 'w-full h-full object-contain select-none'}
    />
  );
}
