'use client';

import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';

export interface UseCarouselOptions {
  /** Cantidad de diapositivas; con 0 o 1 no hay rotación ni controles. */
  count: number;
  /** Tiempo que permanece cada diapositiva (ms). */
  intervalMs?: number;
  /** false = nunca rota sola (solo manual). */
  autoPlay?: boolean;
  /** Pausa externa (p. ej. el cursor está sobre un contenedor mayor que el carrusel). */
  paused?: boolean;
  /** Modo controlado: el padre guarda el índice. */
  index?: number;
  onIndexChange?: (index: number) => void;
}

/**
 * Estado y temporizador de un carrusel del portal (W2). Sin dependencias.
 * - Rota solo si hay más de una diapositiva y el usuario no pidió movimiento reducido.
 * - Se pausa con el cursor o el foco dentro, con la pestaña oculta, con el carrusel fuera de pantalla
 *   y cuando la persona pulsa «Pausar» (WCAG 2.2.2).
 * - Teclado: ← → cambian de diapositiva, Inicio y Fin saltan a los extremos.
 */
export function useCarousel({ count, intervalMs = 5000, autoPlay = true, paused = false, index: controlledIndex, onIndexChange }: UseCarouselOptions) {
  const [innerIndex, setInnerIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [inView, setInView] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const controlled = controlledIndex !== undefined;
  const raw = controlled ? controlledIndex : innerIndex;
  const index = count > 0 ? Math.min(Math.max(raw, 0), count - 1) : 0;

  const go = useCallback(
    (target: number) => {
      if (count < 1) return;
      const next = ((target % count) + count) % count;
      if (!controlled) setInnerIndex(next);
      onIndexChange?.(next);
    },
    [count, controlled, onIndexChange]
  );

  // Preferencia del sistema: sin rotación automática con movimiento reducido.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Pestaña oculta: no se gasta temporizador ni se avanza a ciegas.
  useEffect(() => {
    const sync = () => setHidden(document.visibilityState === 'hidden');
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  // Fuera de pantalla tampoco rota (sin IntersectionObserver se asume visible).
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last) setInView(last.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const multiple = count > 1;
  const running = multiple && autoPlay && !reduced && !userPaused && !paused && !hovered && !focused && !hidden && inView;

  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => goRef.current(index + 1), intervalMs);
    return () => window.clearTimeout(timer);
  }, [running, index, intervalMs]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return;
    const handlers: Record<string, () => void> = {
      ArrowRight: () => go(index + 1),
      ArrowLeft: () => go(index - 1),
      Home: () => go(0),
      End: () => go(count - 1)
    };
    const handler = handlers[event.key];
    if (!handler) return;
    event.preventDefault();
    handler();
  };

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  return {
    index,
    count,
    multiple,
    reduced,
    /** Hay rotación automática activa en este momento. */
    running,
    /** La persona pausó el carrusel con el botón. */
    userPaused,
    go,
    next: () => go(index + 1),
    prev: () => go(index - 1),
    togglePlay: () => setUserPaused((value) => !value),
    /** Propiedades para el contenedor del carrusel (pausa por cursor/foco y teclado). */
    regionProps: {
      ref: rootRef,
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      onBlur,
      onKeyDown
    }
  };
}

export type CarouselController = ReturnType<typeof useCarousel>;
