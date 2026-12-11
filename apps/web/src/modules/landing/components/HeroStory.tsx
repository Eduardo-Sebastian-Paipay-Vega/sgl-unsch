'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import s from '../alike.module.css';

/* Secuencia cinematográfica del hero ligada al scroll.
   El hero queda fijo (sticky) mientras el contenedor recorre ~2,6 pantallas:
   1. El logo del encabezado viaja al centro y crece.
   2. Título, texto y botón se desvanecen escalonados (suben y se desenfocan).
   3. La foto se acerca y se tiñe de borgoña; el logo queda solo un momento.
   4. Al final el logo se encoge y se apaga, y la franja pixelada da paso al mapa.
   5. Terminada la secuencia, la isla del encabezado (logo + navegación) reaparece fija
      arriba y acompaña el resto de la página.
   Con movimiento reducido el hero se muestra estático y la isla queda fija desde el inicio. */

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function HeroStory({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const header = document.querySelector<HTMLElement>('[data-story-header]');
      if (header) header.style.position = 'fixed';
      return () => {
        if (header) header.style.position = '';
      };
    }

    const items = Array.from(node.querySelectorAll<HTMLElement>('[data-story-item]'));
    const photo = node.querySelector<HTMLElement>('[data-story-photo]');
    const tint = node.querySelector<HTMLElement>('[data-story-tint]');
    node.dataset.cinematic = 'on';

    /* El encabezado vive fuera de este componente y puede volver a montarse
       (por ejemplo, al hidratar). Se resuelve de nuevo si los nodos se desconectan. */
    type Chrome = { header: HTMLElement | null; logo: HTMLElement; nav: HTMLElement[]; pills: { el: HTMLElement; bg: string; border: string }[]; cx: number; cy: number; width: number };
    let chrome: Chrome | null = null;
    const resolve = (): Chrome | null => {
      if (chrome?.logo.isConnected) return chrome;
      const logo = document.querySelector<HTMLElement>('[data-story-logo]');
      if (!logo) return null;
      const header = document.querySelector<HTMLElement>('[data-story-header]');
      /* Encabezado fijo durante la historia: el logo se mueve sin compensar el scroll,
         así no tiembla. En scroll 0 ocupa exactamente el mismo lugar que antes. */
      if (header) header.style.position = 'fixed';
      const pills = Array.from(document.querySelectorAll<HTMLElement>('[data-story-pill]')).map((el) => {
        const style = getComputedStyle(el);
        return { el, bg: style.backgroundColor, border: style.borderColor };
      });
      chrome = { header, logo, nav: Array.from(document.querySelectorAll<HTMLElement>('[data-story-nav]')), pills, cx: 0, cy: 0, width: 1 };
      measure(chrome);
      return chrome;
    };
    const measure = (target: Chrome) => {
      const previous = target.logo.style.transform;
      target.logo.style.transform = 'none';
      const rect = target.logo.getBoundingClientRect();
      Object.assign(target, { cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2, width: rect.width || 1 });
      target.logo.style.transform = previous;
    };

    const update = () => {
      const total = Math.max(1, node.offsetHeight - window.innerHeight);
      const scrolled = -node.getBoundingClientRect().top;
      const p = clamp(scrolled / total);
      /* Escena 5: regreso de la isla tras la secuencia, durante los siguientes ~30vh de scroll. */
      const back = ease(clamp((scrolled - total) / (window.innerHeight * 0.3)));
      const seg = (from: number, to: number) => clamp((p - from) / (to - from));
      const ui = resolve();

      /* Escena 1–2: viaje del logo y salida del contenido. */
      const travel = ease(seg(0.04, 0.45));
      const exit = ease(seg(0.68, 1));
      if (ui) {
        const { logo } = ui;
        const maxScale = Math.min(4.2, (window.innerWidth * 0.62) / ui.width);
        const scale = (1 + (maxScale - 1) * travel) * (1 - 0.35 * exit);
        const dx = (window.innerWidth / 2 - ui.cx) * travel;
        const dy = (window.innerHeight / 2 - ui.cy) * travel;
        if (back > 0) {
          /* El logo ya se apagó en el centro: vuelve invisible a su sitio y aparece ahí. */
          logo.style.transform = '';
          logo.style.boxShadow = '';
          logo.style.opacity = String(back);
          logo.style.pointerEvents = back > 0.5 ? '' : 'none';
        } else {
          logo.style.transform = travel > 0 ? `translate(${dx}px, ${dy}px) scale(${scale})` : '';
          logo.style.boxShadow = travel > 0 ? `0 ${18 * travel}px ${50 * travel}px rgba(20, 0, 4, ${0.35 * travel})` : '';
          logo.style.opacity = String(1 - exit);
          logo.style.pointerEvents = travel > 0 ? 'none' : '';
        }

        /* El resto del encabezado se retira mientras el logo viaja. */
        const navOut = Math.min(ease(seg(0.02, 0.2)), 1 - back);
        const keep = Math.round((1 - navOut) * 100);
        ui.nav.forEach((part) => {
          part.style.opacity = String(1 - navOut);
          part.style.pointerEvents = navOut > 0.5 ? 'none' : '';
        });
        ui.pills.forEach(({ el, bg, border }) => {
          el.style.backgroundColor = navOut ? `color-mix(in srgb, ${bg} ${keep}%, transparent)` : '';
          el.style.borderColor = navOut ? `color-mix(in srgb, ${border} ${keep}%, transparent)` : '';
        });
      }

      items.forEach((item, index) => {
        const k = ease(seg(0.08 + index * 0.04, 0.3 + index * 0.04));
        item.style.opacity = String(1 - k);
        item.style.transform = k ? `translateY(${-40 * k}px)` : '';
        item.style.filter = k ? `blur(${8 * k}px)` : '';
      });

      /* Escena 3: acercamiento de la foto y tinte borgoña. */
      if (photo) photo.style.transform = `scale(${1 + 0.18 * ease(seg(0.1, 0.8))})`;
      if (tint) tint.style.opacity = String(ease(seg(0.28, 0.6)));
    };

    const onResize = () => { const ui = resolve(); if (ui) measure(ui); update(); };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', onResize);
      delete node.dataset.cinematic;
      const ui = chrome as Chrome | null;
      if (ui?.header) ui.header.style.position = '';
      const reset = [...items, ...(ui ? [ui.logo, ...ui.nav] : [])];
      for (const el of reset) { el.style.transform = ''; el.style.filter = ''; el.style.opacity = ''; el.style.pointerEvents = ''; el.style.boxShadow = ''; }
      for (const pill of ui?.pills ?? []) { pill.el.style.backgroundColor = ''; pill.el.style.borderColor = ''; }
    };
  }, []);

  return <div className={s.story} ref={root}>{children}</div>;
}
