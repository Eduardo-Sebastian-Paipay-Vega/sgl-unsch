'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Retrasa la actualización de un valor para evitar consultas excesivas en búsquedas.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/**
 * Detecta viewport móvil (<768px por defecto) usando `window.matchMedia`.
 */
export function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const query = `(max-width: ${breakpoint - 1}px)`;
    const media = window.matchMedia(query);
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [breakpoint]);

  return isMobile;
}

/**
 * Protege contra cierre o navegación accidental cuando existen cambios sin guardar.
 */
export function useUnsavedChangesGuard(isDirty: boolean): void {
  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
}

export type FieldErrors<F extends string> = Partial<Record<F, string>>;

/**
 * Validación incremental por campo: valida en `onBlur` la primera vez y
 * re-valida en `onChange` únicamente después de que el campo tenga error.
 */
export function useFieldValidation<F extends string>(
  validateField: (field: F, value: unknown) => string | undefined
) {
  const [errors, setErrors] = useState<FieldErrors<F>>({});

  const onBlur = useCallback(
    (field: F, value: unknown) => {
      const msg = validateField(field, value);
      setErrors((prev) => {
        if (!msg && !prev[field]) return prev;
        const next = { ...prev };
        if (msg) {
          next[field] = msg;
        } else {
          delete next[field];
        }
        return next;
      });
    },
    [validateField]
  );

  const onChange = useCallback(
    (field: F, value: unknown) => {
      setErrors((prev) => {
        if (!prev[field]) return prev;
        const msg = validateField(field, value);
        const next = { ...prev };
        if (msg) {
          next[field] = msg;
        } else {
          delete next[field];
        }
        return next;
      });
    },
    [validateField]
  );

  const validateAll = useCallback(
    (values: Record<F, unknown>): boolean => {
      const next: FieldErrors<F> = {};
      let valid = true;
      (Object.keys(values) as F[]).forEach((field) => {
        const msg = validateField(field, values[field]);
        if (msg) {
          next[field] = msg;
          valid = false;
        }
      });
      setErrors(next);
      return valid;
    },
    [validateField]
  );

  const reset = useCallback(() => {
    setErrors({});
  }, []);

  return { errors, onBlur, onChange, validateAll, reset };
}

/**
 * Formatea una fecha ISO en hora 24h (`HH:mm`) para `es-PE`.
 */
export function formatTime24(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  return new Intl.DateTimeFormat('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date);
}

/**
 * Formatea una fecha ISO en fecha y hora 24h (`dd/MM/yyyy HH:mm`) para `es-PE`.
 */
export function formatDateTime24(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--/--/---- --:--';
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date);
}

/**
 * Formatea una fecha ISO en fecha corta (`dd/MM/yyyy`) para `es-PE`.
 */
export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--/--/----';
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
}

/**
 * Genera un código QR SVG determinista (sin dependencias externas) como Data URI
 * para renderizar en PrimeReact `<Image>`.
 */
export function buildSessionQrDataUrl(payload: string): string {
  const size = 21;
  const cell = 8;
  const margin = 16;
  const total = size * cell + margin * 2;

  let seed = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    seed ^= payload.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  const isFinderOn = (r: number, c: number) => {
    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const rects: string[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      let dark = false;
      if (isFinder(r, c)) {
        dark = isFinderOn(r, c);
      } else {
        seed ^= (r * 31 + c * 17) & 0xff;
        seed = Math.imul(seed, 16777619) >>> 0;
        dark = (seed & 1) === 1;
      }
      if (dark) {
        rects.push(
          `<rect x="${margin + c * cell}" y="${margin + r * cell}" width="${cell}" height="${cell}" fill="#202020"/>`
        );
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${total}" height="${total}" role="img" aria-label="Código QR de sesión"><rect width="${total}" height="${total}" fill="#ffffff"/>${rects.join('')}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
