'use client';

import { Pause, Play } from 'lucide-react';
import type { LandingCarouselImage } from '../media';
import { LandingCarousel } from './LandingCarousel';
import { useCarousel } from './useCarousel';
import c from './carousel.module.css';

const HERO_INTERVAL_MS = 7000;

/**
 * Fondo del hero (C1): carrusel con fundido. Es decorativo (alt vacío, sin foco): el titular lleva el mensaje.
 * Solo la 1.ª imagen es `priority` (LCP); las demás se piden justo antes de su turno.
 * Como el fondo cambia solo durante más de 5 s junto al texto, lleva un botón Pausar/Reanudar (WCAG 2.2.2);
 * el botón es hermano (no hijo) de la foto para quedar por encima de la sombra y no escalar con el zoom del story.
 */
export function HeroBackdrop({ images, imageClassName, photoClassName }: { images: readonly LandingCarouselImage[]; imageClassName?: string; photoClassName?: string }) {
  const carousel = useCarousel({ count: images.length, intervalMs: HERO_INTERVAL_MS });
  const { userPaused, togglePlay, reduced, multiple } = carousel;
  return (
    <>
      <div className={photoClassName} data-story-photo>
        <LandingCarousel images={images} carousel={carousel} label="Imágenes de portada" sizes="100vw" imageClassName={imageClassName} decorative priorityFirst />
      </div>
      {multiple && !reduced ? (
        <button type="button" className={c.heroToggle} onClick={togglePlay} aria-pressed={userPaused} aria-label={userPaused ? 'Reanudar el cambio automático de imágenes de portada' : 'Pausar el cambio automático de imágenes de portada'}>
          {userPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      ) : null}
    </>
  );
}
