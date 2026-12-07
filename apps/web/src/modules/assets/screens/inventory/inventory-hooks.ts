'use client';

/**
 * SCR-007 · `/activos` — Utilidades locales de la pantalla (CMP-002, CMP-003).
 *  - `useIsMobile`: breakpoint `<768px` (filtros en Accordion, SplitButton).
 *  - Última fila abierta (`/resaltar-fila-abierta`) persistida en sessionStorage.
 */
import { useEffect, useState } from 'react';

const MOBILE_QUERY = '(max-width: 767px)';

export function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return mobile;
}

export const LAST_OPENED_KEY = 'sgl.assets.lastOpenedId';

export function readLastOpenedId(): string | null {
  try {
    return window.sessionStorage.getItem(LAST_OPENED_KEY);
  } catch {
    return null;
  }
}

export function saveLastOpenedId(id: string): void {
  try {
    window.sessionStorage.setItem(LAST_OPENED_KEY, id);
  } catch {
    /* almacenamiento bloqueado: el resaltado es solo una comodidad */
  }
}
