'use client';

import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { LandingCarouselImage } from '../media';
import { LandingCarousel } from './LandingCarousel';
import { useCarousel } from './useCarousel';
import c from './carousel.module.css';

const HERO_INTERVAL_MS = 7000;

/**
 * Fondo del hero (C1): carrusel con fundido y acercamiento lento. Es decorativo (alt vacío, sin foco): el titular lleva el mensaje.
 * Solo la 1.ª imagen es `priority` (LCP); las demás se piden justo antes de su turno.
 * Controles visibles (hermanos de la foto, por encima de la sombra y sin escalar con el zoom del story):
 * anterior / siguiente, una barra por imagen que se llena mientras dura y Pausar/Reanudar (WCAG 2.2.2).
 * Con movimiento reducido no rota sola: quedan las flechas y las barras para pasar a mano.
 */
export function HeroBackdrop({ images, imageClassName, photoClassName }: { images: readonly LandingCarouselImage[]; imageClassName?: string; photoClassName?: string }) {
  const carousel = useCarousel({ count: images.length, intervalMs: HERO_INTERVAL_MS });
  const { index, userPaused, togglePlay, reduced, multiple, running, go, next, prev } = carousel;
  const count = images.length;
  const timing = { '--slide-ms': `${HERO_INTERVAL_MS}ms` } as CSSProperties;

  const segState = (i: number) => {
    if (i < index) return 'done';
    if (i > index) return 'empty';
    return running ? 'run' : 'full';
  };

  return (
    <>
      <div className={photoClassName} style={timing} data-story-photo>
        <LandingCarousel images={images} carousel={carousel} label="Imágenes de portada" sizes="100vw" imageClassName={imageClassName} decorative priorityFirst effect="zoom" />
      </div>
      {multiple ? (
        <div className={c.heroControls} style={timing} role="group" aria-label="Imágenes de portada" data-story-controls>
          <button type="button" className={c.heroButton} onClick={prev} aria-label="Imagen de portada anterior">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <div className={c.heroProgress}>
            {images.map((image, i) => (
              <button key={image.key} type="button" className={c.heroSeg} onClick={() => go(i)} aria-label={`Ver imagen de portada ${i + 1} de ${count}`} aria-current={i === index ? 'true' : undefined}>
                {/* La clave cambia al cambiar de imagen o al pausar/reanudar: la barra vuelve a empezar igual que el temporizador. */}
                <span key={i === index ? `${index}-${running}` : 'idle'} className={c.heroSegFill} data-state={segState(i)} aria-hidden="true" />
              </button>
            ))}
          </div>
          <button type="button" className={c.heroButton} onClick={next} aria-label="Imagen de portada siguiente">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          {reduced ? null : (
            <button type="button" className={c.heroButton} onClick={togglePlay} aria-pressed={userPaused} aria-label={userPaused ? 'Reanudar el cambio automático de imágenes de portada' : 'Pausar el cambio automático de imágenes de portada'}>
              {userPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            </button>
          )}
        </div>
      ) : null}
    </>
  );
}
