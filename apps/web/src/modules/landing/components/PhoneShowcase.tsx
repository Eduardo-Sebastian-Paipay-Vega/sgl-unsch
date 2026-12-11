'use client';

import { ArrowRight, FlaskConical } from 'lucide-react';
import type { LandingCarouselImage } from '../media';
import { CarouselDots, LandingCarousel } from './LandingCarousel';
import { useCarousel } from './useCarousel';
import s from '../alike.module.css';
import c from './carousel.module.css';

const PHONE_INTERVAL_MS = 5000;

/** Teléfono de la sección «Gestión»: la pantalla recorre las capturas móviles (C3), con puntos y pie debajo. */
export function PhoneShowcase({ shots }: { shots: readonly LandingCarouselImage[] }) {
  const carousel = useCarousel({ count: shots.length, intervalMs: PHONE_INTERVAL_MS });
  const current = shots[carousel.index];
  return (
    <div className={s.deviceWrap}>
      <div className={s.deviceArt}>
        <div className={s.phone}>
          <div className={s.phoneScreen}>
            <div className={s.phoneStatus} aria-hidden="true">
              <span>9:41</span>
              <i className={s.phoneIsland} />
              <span className={s.phoneSignal}><b /><b /><b /><em /></span>
            </div>
            <div className={s.phoneShot}>
              <LandingCarousel images={shots} carousel={carousel} label="Capturas del sistema en el teléfono" sizes="(max-width: 768px) 230px, 270px" imageClassName={s.phoneShotImage} />
            </div>
          </div>
        </div>
        <a className={s.deviceChip} href="#directorio-publico">
          <span className={s.deviceChipIcon}><FlaskConical size={20} aria-hidden="true" /></span>
          <span><strong>Un lugar para cada laboratorio.</strong><small>Explorar directorio <ArrowRight size={14} aria-hidden="true" /></small></span>
        </a>
      </div>
      {carousel.multiple || current?.pie ? (
        <div className={c.meta}>
          <CarouselDots carousel={carousel} count={shots.length} label="capturas del teléfono" />
          {current?.pie ? <p className={c.caption}>{current.pie}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
