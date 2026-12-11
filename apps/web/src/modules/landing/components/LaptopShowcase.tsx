'use client';

import { LANDING_MEDIA_AREAS, LANDING_MEDIA_AREA_DEFAULT_PATHS, LANDING_MEDIA_AREA_LABELS, type LandingMediaArea } from '@sgl-unsch/contracts';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { DEFAULT_LANDING_MEDIA, type LandingCarouselImage } from '../media';
import { measureInDocument, onScrollFrame } from '../scroll-frame';
import { LandingCarousel } from './LandingCarousel';
import { useCarousel } from './useCarousel';
import c from './carousel.module.css';
import s from './laptop.module.css';

const SLIDE_MS = 4200;

/** Capturas ordenadas por área (orden fijo de las pestañas); dentro de cada área conservan el orden del ADMIN. */
function sortByArea(shots: readonly LandingCarouselImage[]): LandingCarouselImage[] {
  const rank = (shot: LandingCarouselImage) => LANDING_MEDIA_AREAS.indexOf(shot.area ?? 'general');
  return shots.map((shot, i) => ({ shot, i })).sort((a, b) => rank(a.shot) - rank(b.shot) || a.i - b.i).map(({ shot }) => shot);
}

/**
 * Laptop de presentación sobre la galería de módulos. La tapa se abre al entrar en pantalla
 * (variable --lid ligada al scroll) y la pantalla recorre las capturas de escritorio (C2).
 * Las pestañas son las áreas presentes; cada una rota entre sus capturas y la barra de dirección muestra su ruta.
 * Con movimiento reducido: tapa abierta y sin cambio automático; las pestañas y las flechas siguen activas.
 */
export function LaptopShowcase({ shots: source = DEFAULT_LANDING_MEDIA.collections['capturas-escritorio'] }: { shots?: readonly LandingCarouselImage[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const shots = useMemo(() => sortByArea(source), [source]);
  const carousel = useCarousel({ count: shots.length, intervalMs: SLIDE_MS, paused });
  const { index, reduced } = carousel;

  const areas = useMemo(() => LANDING_MEDIA_AREAS.filter((area) => shots.some((shot) => (shot.area ?? 'general') === area)), [shots]);
  const current = shots[index];
  const activeArea: LandingMediaArea = current?.area ?? 'general';
  const path = current?.ruta ?? LANDING_MEDIA_AREA_DEFAULT_PATHS[activeArea];
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectArea = (area: LandingMediaArea) => {
    const first = shots.findIndex((shot) => (shot.area ?? 'general') === area);
    if (first >= 0) carousel.go(first);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, position: number) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? areas.length - 1 : (position + step + areas.length) % areas.length;
    selectArea(areas[target]);
    tabs.current[target]?.focus();
  };

  // Apertura de la tapa ligada al scroll (fotograma compartido, medidas en caché).
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    if (reduced) {
      node.style.setProperty('--lid', '0deg');
      node.style.setProperty('--lift', '0');
      return;
    }
    let box = { top: 0, height: 0 };
    let viewport = window.innerHeight;
    let lastLid = '';
    return onScrollFrame((layoutChanged) => {
      if (layoutChanged) {
        box = measureInDocument(node);
        viewport = window.innerHeight;
      }
      const top = box.top - window.scrollY;
      // 0 cuando el borde superior entra por abajo; 1 cuando el centro llega al 55 % de la pantalla.
      const raw = (viewport - top) / (viewport * 0.45 + box.height * 0.5);
      const t = Math.max(0, Math.min(1, raw));
      const eased = 1 - Math.pow(1 - t, 3);
      const lid = `${((1 - eased) * -78).toFixed(2)}deg`;
      // Fuera de su tramo el valor no cambia: no se escribe nada.
      if (lid === lastLid) return;
      lastLid = lid;
      node.style.setProperty('--lid', lid);
      node.style.setProperty('--lift', eased.toFixed(4));
    });
  }, [reduced]);

  return (
    <div
      ref={stage}
      className={s.stage}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={s.laptop}>
        <div className={s.lid}>
          <div className={s.bezel}>
            <span className={s.camera} aria-hidden="true" />
            <div className={s.screen}>
              <div className={s.browserBar} aria-hidden="true">
                <span className={s.dots}><i /><i /><i /></span>
                <span className={s.url}>{path}</span>
              </div>
              <div className={s.viewport} role="tabpanel" id="laptop-panel" aria-label={LANDING_MEDIA_AREA_LABELS[activeArea]}>
                <LandingCarousel images={shots} carousel={carousel} label="Capturas de pantalla del sistema" sizes="(max-width: 768px) 92vw, 860px" imageClassName={s.shotImage} showControls />
              </div>
            </div>
          </div>
        </div>
        <div className={s.base} aria-hidden="true"><span className={s.notch} /></div>
        <div className={s.floorShadow} aria-hidden="true" />
      </div>

      {current?.pie ? <p className={`${c.caption} ${s.caption}`}>{current.pie}</p> : null}

      <div className={s.tabs} role="tablist" aria-label="Áreas del sistema">
        {areas.map((area, position) => {
          const selected = area === activeArea;
          return (
            <button
              key={area}
              ref={(node) => { tabs.current[position] = node; }}
              type="button"
              role="tab"
              id={`laptop-tab-${area}`}
              aria-selected={selected}
              aria-controls="laptop-panel"
              tabIndex={selected ? 0 : -1}
              className={`${s.tab} ${selected ? s.tabActive : ''}`}
              onClick={() => selectArea(area)}
              onKeyDown={(event) => onTabKeyDown(event, position)}
            >
              {LANDING_MEDIA_AREA_LABELS[area]}
              {selected ? (
                <span
                  key={index}
                  className={s.progress}
                  aria-hidden="true"
                  style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: carousel.running ? 'running' : 'paused' }}
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
