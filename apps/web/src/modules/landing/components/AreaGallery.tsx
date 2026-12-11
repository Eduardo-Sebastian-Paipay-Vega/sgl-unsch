'use client';

import { LANDING_MEDIA_AREAS, LANDING_MEDIA_AREA_LABELS, type LandingMediaArea } from '@sgl-unsch/contracts';
import { useMemo, useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DEFAULT_LANDING_MEDIA, type LandingCarouselImage } from '../media';
import { CarouselDots, LandingCarousel } from './LandingCarousel';
import { useCarousel } from './useCarousel';
import s from '../alike.module.css';
import c from './carousel.module.css';

/** Tono de la tarjeta por área (colores de la identidad visual del portal). */
const TONES: Record<LandingMediaArea, 'rose' | 'wine' | 'gold' | 'sand'> = {
  inventario: 'rose',
  soporte: 'wine',
  laboratorios: 'gold',
  analitica: 'sand',
  general: 'rose'
};

const CARD_INTERVAL_MS = 6000;

function AreaCard({ area, shots, position }: { area: LandingMediaArea; shots: LandingCarouselImage[]; position: number }) {
  const carousel = useCarousel({ count: shots.length, intervalMs: CARD_INTERVAL_MS });
  const label = LANDING_MEDIA_AREA_LABELS[area];
  const current = shots[carousel.index];
  return (
    <article className={s.galleryItem}>
      <div className={`${s.galleryVisual} ${s[TONES[area]]}`}>
        <div className={`${s.visualWindow} ${s.visualWindowShot}`}>
          <div className={s.windowBar}><span /><span /><span /></div>
          <div className={s.windowShot}>
            <LandingCarousel images={shots} carousel={carousel} label={`Capturas de ${label}`} sizes="(max-width: 768px) 70vw, 280px" imageClassName={s.windowShotImage} />
          </div>
        </div>
        <span className={s.visualNumber}>{String(position + 1).padStart(2, '0')}</span>
      </div>
      <h3>{label}</h3>
      {current?.pie ? <p>{current.pie}</p> : null}
      {carousel.multiple ? <div className={c.meta}><CarouselDots carousel={carousel} count={shots.length} label={`capturas de ${label}`} /></div> : null}
    </article>
  );
}

/** Una tarjeta por área presente en las capturas de escritorio (C2), cada una con su mini-carrusel y su pie. */
export function AreaGallery({ shots = DEFAULT_LANDING_MEDIA.collections['capturas-escritorio'] }: { shots?: readonly LandingCarouselImage[] }) {
  const gallery = useRef<HTMLDivElement>(null);
  const groups = useMemo(
    () =>
      LANDING_MEDIA_AREAS.map((area) => ({ area, shots: shots.filter((shot) => (shot.area ?? 'general') === area) })).filter((group) => group.shots.length > 0),
    [shots]
  );
  const move = (direction: number) => gallery.current?.scrollBy({ left: direction * 316, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  return <>
    <div className={s.gallery} ref={gallery} tabIndex={0} aria-label="Áreas de gestión">
      {groups.map(({ area, shots: group }, i) => <AreaCard key={area} area={area} shots={group} position={i} />)}
    </div>
    <div className={s.galleryControls}><button type="button" onClick={() => move(-1)} aria-label="Ver áreas anteriores"><ArrowLeft size={20} /></button><button type="button" onClick={() => move(1)} aria-label="Ver áreas siguientes"><ArrowRight size={20} /></button></div>
  </>;
}
