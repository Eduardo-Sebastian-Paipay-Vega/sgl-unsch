'use client';

/**
 * SCR-002 · `/qr/[codigo]` · RF-047, RF-059 — utilidades locales de la pantalla pública.
 *  - `useMediaQuery`: posición del Toast (top-center en móvil, top-right en escritorio).
 *  - `useDelayedFlag`: muestra el Skeleton solo si la carga supera ~300 ms (evita parpadeo).
 *  - `TruncatedText`: `truncate` + `Tooltip` (hover y foco/tap) SOLO cuando el texto desborda.
 */
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Tooltip } from 'primereact/tooltip';

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/** `true` cuando `active` lleva más de `delayMs` encendido. */
export function useDelayedFlag(active: boolean, delayMs = 300): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!active) {
      setShown(false);
      return;
    }
    const t = setTimeout(() => setShown(true), delayMs);
    return () => clearTimeout(t);
  }, [active, delayMs]);
  return shown;
}

export interface TruncatedTextProps {
  text: string;
  className?: string;
}

/** Texto de una línea con elipsis; si desborda, es enfocable (tap en móvil) y muestra Tooltip. */
export function TruncatedText({ text, className = '' }: TruncatedTextProps) {
  const [el, setEl] = useState<HTMLSpanElement | null>(null);
  const [overflow, setOverflow] = useState(false);

  useIsoLayoutEffect(() => {
    if (!el) return;
    const measure = () => setOverflow(el.scrollWidth > el.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el, text]);

  return (
    <>
      <span
        ref={setEl}
        className={`block truncate ${overflow ? 'cursor-help rounded-sm' : ''} ${className}`.trim()}
        tabIndex={overflow ? 0 : undefined}
        aria-label={overflow ? text : undefined}
      >
        {text}
      </span>
      {overflow && el && <Tooltip target={el} content={text} position="top" event="both" />}
    </>
  );
}
