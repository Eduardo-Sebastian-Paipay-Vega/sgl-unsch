'use client';

/**
 * SCR-009 · CMP-002 — Carga diferida por pestaña con caché en el screen.
 *
 * Cada recurso (historial, mantenimientos por página, QR, depreciación, esquema) se
 * pide SOLO cuando su pestaña se activa por primera vez. El resultado (éxito o error)
 * queda cacheado en el estado del screen: con `renderActiveOnly` el panel se desmonta
 * al cambiar de pestaña, pero los datos sobreviven y no se vuelven a pedir.
 * `reload(key)` permite el "Reintentar" local de cada pestaña.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export type ResourceStatus = 'idle' | 'loading' | 'success' | 'error';

export interface ResourceState<T> {
  status: ResourceStatus;
  data?: T;
  error?: unknown;
}

const IDLE: ResourceState<never> = { status: 'idle' };

export function useLazyResource<T>(
  key: string | null,
  active: boolean,
  load: (key: string, signal: AbortSignal) => Promise<T>
) {
  const [cache, setCache] = useState<Record<string, ResourceState<T>>>({});
  const [nonce, setNonce] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;
  const cacheRef = useRef(cache);
  cacheRef.current = cache;

  useEffect(() => {
    if (!active || key === null) return;
    const current = cacheRef.current[key];
    if (current && current.status !== 'idle') return; // ya cacheado (éxito o error) o en curso
    const ctrl = new AbortController();
    setCache((c) => ({ ...c, [key]: { status: 'loading', data: c[key]?.data } }));
    loadRef
      .current(key, ctrl.signal)
      .then((data) => {
        if (!ctrl.signal.aborted) setCache((c) => ({ ...c, [key]: { status: 'success', data } }));
      })
      .catch((error: unknown) => {
        if (ctrl.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) return;
        setCache((c) => ({ ...c, [key]: { status: 'error', error } }));
      });
    return () => {
      ctrl.abort();
      // Respuesta descartada: si se vuelve a activar la pestaña se pide de nuevo.
      setCache((c) => (c[key]?.status === 'loading' ? { ...c, [key]: { status: 'idle' } } : c));
    };
  }, [active, key, nonce]);

  const reload = useCallback((k: string) => {
    setCache((c) => ({ ...c, [k]: { status: 'idle' } }));
    setNonce((n) => n + 1);
  }, []);

  /** Descarta toda la caché (p. ej. el historial tras un cambio de estado). */
  const invalidate = useCallback(() => {
    setCache({});
    setNonce((n) => n + 1);
  }, []);

  const state: ResourceState<T> = key !== null ? (cache[key] ?? IDLE) : IDLE;
  return { state, reload, invalidate };
}
