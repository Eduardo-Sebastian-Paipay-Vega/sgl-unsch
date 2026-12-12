'use client';

import Image from 'next/image';
import { Pause, Play } from 'lucide-react';
import { useRef } from 'react';
import type { LandingCarouselImage } from '../media';
import type { CarouselController } from './useCarousel';
import c from './carousel.module.css';

interface LandingCarouselProps {
  images: readonly LandingCarouselImage[];
  carousel: CarouselController;
  /** Nombre accesible del carrusel (p. ej. «Capturas de la pantalla de la laptop»). */
  label: string;
  sizes: string;
  imageClassName?: string;
  /** Fondo sin información propia: sin foco, sin teclado y fuera del árbol de accesibilidad. */
  decorative?: boolean;
  /** La 1.ª imagen se precarga (LCP); el resto se pide justo antes de su turno. */
  priorityFirst?: boolean;
  /** Puntos indicadores y botón de pausa dentro del carrusel. */
  showControls?: boolean;
  /** `zoom`: fundido largo con acercamiento lento de la imagen activa (portada). */
  effect?: 'fade' | 'zoom';
}

/**
 * Carrusel con fundido, sin PrimeReact (el portal público no carga su CSS ni su tema).
 * Ocupa todo su contenedor posicionado (`position: absolute; inset: 0`). El estado vive en `useCarousel`
 * para que el padre pueda leer el índice (pies de imagen, pestañas) o mover los controles fuera del marco.
 */
export function LandingCarousel({ images, carousel, label, sizes, imageClassName, decorative = false, priorityFirst = false, showControls = false, effect = 'fade' }: LandingCarouselProps) {
  const { index, multiple, running, regionProps } = carousel;

  /* Solo se descargan la diapositiva actual, la siguiente y las ya mostradas. */
  const requested = useRef(new Set<number>());
  requested.current.add(index);
  if (multiple) requested.current.add((index + 1) % images.length);

  const interactive = !decorative;
  const rootProps = interactive
    ? { ...regionProps, role: 'group', 'aria-roledescription': 'carrusel', 'aria-label': label, tabIndex: multiple ? 0 : undefined }
    : { ref: regionProps.ref, 'aria-hidden': true as const };

  return (
    <div className={`${c.root} ${effect === 'zoom' ? c.zoom : ''}`} {...rootProps}>
      <div className={c.slides} aria-live={running || decorative ? 'off' : 'polite'}>
        {images.map((image, i) => {
          const active = i === index;
          return (
            <div key={image.key} className={`${c.slide} ${active ? c.slideActive : ''}`} aria-hidden={active ? undefined : true} data-active={active}>
              {requested.current.has(i) ? (
                <Image
                  src={image.src}
                  unoptimized={image.managed}
                  alt={active && !decorative ? image.alt : ''}
                  fill
                  sizes={sizes}
                  className={imageClassName}
                  priority={priorityFirst && i === 0}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      {showControls && interactive && multiple ? (
        <div className={c.overlayControls}>
          <CarouselDots carousel={carousel} count={images.length} label={label} />
        </div>
      ) : null}
    </div>
  );
}

interface CarouselDotsProps {
  carousel: CarouselController;
  count: number;
  label: string;
}

/** Puntos indicadores y botón Pausar/Reanudar. No se muestra con una sola diapositiva. */
export function CarouselDots({ carousel, count, label }: CarouselDotsProps) {
  const { index, go, reduced, userPaused, togglePlay } = carousel;
  if (count < 2) return null;
  return (
    <div className={c.dots} role="group" aria-label={`Seleccionar imagen: ${label}`}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          className={`${c.dot} ${i === index ? c.dotActive : ''}`}
          aria-label={`Ir a la imagen ${i + 1} de ${count}`}
          aria-current={i === index ? 'true' : undefined}
          onClick={() => go(i)}
        />
      ))}
      {reduced ? null : (
        <button type="button" className={c.toggle} onClick={togglePlay} aria-label={userPaused ? 'Reanudar la rotación automática' : 'Pausar la rotación automática'}>
          {userPaused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
