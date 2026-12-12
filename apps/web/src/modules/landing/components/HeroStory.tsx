'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { measureInDocument, onScrollFrame } from '../scroll-frame';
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
    /* Controles del carrusel de portada: se apagan junto con el texto para no quedar sobre él. */
    const controls = node.querySelector<HTMLElement>('[data-story-controls]');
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

    /* Medidas en caché: solo se recalculan cuando cambia el layout (no en cada fotograma). */
    let box = { top: 0, height: 0 };
    let viewport = { w: window.innerWidth, h: window.innerHeight };
    let lastFrame = '';
    let animating: boolean | null = null;
    const layers = [...items, ...(photo ? [photo] : [])];

    const update = (layoutChanged: boolean) => {
      if (layoutChanged) {
        box = measureInDocument(node);
        viewport = { w: window.innerWidth, h: window.innerHeight };
        const ui = resolve();
        if (ui) measure(ui);
        lastFrame = '';
      }
      const total = Math.max(1, box.height - viewport.h);
      const scrolled = window.scrollY - box.top;
      const p = clamp(scrolled / total);
      /* Escena 5: regreso de la isla tras la secuencia, durante los siguientes ~30vh de scroll. */
      const back = ease(clamp((scrolled - total) / (viewport.h * 0.3)));
      /* Fuera de la secuencia (antes o después) el estado no cambia: no se escribe nada. */
      const frameKey = `${p.toFixed(4)}|${back.toFixed(4)}`;
      if (frameKey === lastFrame) return;
      lastFrame = frameKey;

      /* `will-change` solo mientras la secuencia está activa (F1.5). */
      const active = back < 1;
      if (active !== animating) {
        animating = active;
        for (const el of layers) el.style.willChange = active ? 'transform, opacity' : '';
      }

      const seg = (from: number, to: number) => clamp((p - from) / (to - from));
      const ui = resolve();

      /* Escena 1–2: viaje del logo y salida del contenido. */
      const travel = ease(seg(0.04, 0.45));
      const exit = ease(seg(0.68, 1));
      if (ui) {
        const { logo } = ui;
        const maxScale = Math.min(4.2, (viewport.w * 0.62) / ui.width);
        const scale = (1 + (maxScale - 1) * travel) * (1 - 0.35 * exit);
        const dx = (viewport.w / 2 - ui.cx) * travel;
        const dy = (viewport.h / 2 - ui.cy) * travel;
        /* La sombra se repinta en 10 pasos, no en cada fotograma (F1.4). */
        const shade = Math.round(travel * 10) / 10;
        if (back > 0) {
          /* El logo ya se apagó en el centro: vuelve invisible a su sitio y aparece ahí. */
          logo.style.transform = '';
          logo.style.boxShadow = '';
          logo.style.willChange = '';
          logo.style.opacity = String(back);
          logo.style.pointerEvents = back > 0.5 ? '' : 'none';
        } else {
          logo.style.transform = travel > 0 ? `translate(${dx}px, ${dy}px) scale(${scale})` : '';
          logo.style.willChange = travel > 0 && exit < 1 ? 'transform, opacity' : '';
          logo.style.boxShadow = shade > 0 ? `0 ${18 * shade}px ${50 * shade}px rgba(20, 0, 4, ${0.35 * shade})` : '';
          logo.style.opacity = String(1 - exit);
          logo.style.pointerEvents = travel > 0 ? 'none' : '';
        }

        /* El resto del encabezado se retira mientras el logo viaja. */
        const navOut = Math.min(ease(seg(0.02, 0.2)), 1 - back);
        /* El fondo de las píldoras cambia en pasos del 5 % (≤ 20 repintados en todo el tramo). */
        const keep = Math.round((1 - navOut) * 20) * 5;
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
        /* Sin `filter: blur()` (repintado completo por fotograma): solo opacidad y transformación (F1.4). */
        item.style.opacity = String(1 - k);
        item.style.transform = k ? `translateY(${-40 * k}px) scale(${1 - 0.04 * k})` : '';
      });

      /* Escena 3: acercamiento de la foto y tinte borgoña. */
      if (photo) photo.style.transform = `scale(${1 + 0.18 * ease(seg(0.1, 0.8))})`;
      if (tint) tint.style.opacity = String(ease(seg(0.28, 0.6)));
      if (controls) {
        const out = ease(seg(0.04, 0.2));
        controls.style.opacity = String(1 - out);
        controls.style.pointerEvents = out > 0.5 ? 'none' : '';
        controls.style.visibility = out >= 1 ? 'hidden' : '';
      }
    };

    const unsubscribe = onScrollFrame(update);
    return () => {
      unsubscribe();
      delete node.dataset.cinematic;
      const ui = chrome as Chrome | null;
      if (ui?.header) ui.header.style.position = '';
      const reset = [...items, ...(ui ? [ui.logo, ...ui.nav] : [])];
      for (const el of [...reset, ...layers]) { el.style.transform = ''; el.style.filter = ''; el.style.opacity = ''; el.style.pointerEvents = ''; el.style.boxShadow = ''; el.style.willChange = ''; }
      for (const pill of ui?.pills ?? []) { pill.el.style.backgroundColor = ''; pill.el.style.borderColor = ''; }
      if (controls) { controls.style.opacity = ''; controls.style.pointerEvents = ''; controls.style.visibility = ''; }
    };
  }, []);

  return <div className={s.story} ref={root}>{children}</div>;
}
