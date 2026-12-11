'use client';

import type { LandingCarouselImage } from '../media';
import { LandingCarousel } from './LandingCarousel';
import { useCarousel } from './useCarousel';

const HERO_INTERVAL_MS = 7000;

/**
 * Fondo del hero (C1): carrusel con fundido. Es decorativo (alt vacío, sin foco): el titular lleva el mensaje.
 * Solo la 1.ª imagen es `priority` (LCP); las demás se piden justo antes de su turno.
 */
export function HeroBackdrop({ images, imageClassName }: { images: readonly LandingCarouselImage[]; imageClassName?: string }) {
  const carousel = useCarousel({ count: images.length, intervalMs: HERO_INTERVAL_MS });
  return <LandingCarousel images={images} carousel={carousel} label="Imágenes de portada" sizes="100vw" imageClassName={imageClassName} decorative priorityFirst />;
}
