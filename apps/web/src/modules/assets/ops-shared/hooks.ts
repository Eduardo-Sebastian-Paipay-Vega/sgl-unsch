'use client';

/**
 * Hooks compartidos del Lote 3 de M2 (SCR-012..016, SCR-037).
 * Solo dependen de la interfaz de los adaptadores; nunca de fixtures.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { obtenerSesionOps, type RolOps, type SesionOpsDTO } from '../adapters/ops-session.adapter';

export type QueryStatus = 'loading' | 'success' | 'error';

export interface AsyncQuery<T> {
  status: QueryStatus;
  data: T | undefined;
  error: unknown;
  /** true mientras se recarga con datos previos visibles (refetch). */
  isFetching: boolean;
  reload: () => void;
}

/**
 * Ejecuta `fn` cuando cambian `deps`, con AbortController y protección de carrera.
 * Mantiene los datos previos durante el refetch (evita CLS).
 */
export function useAsyncQuery<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
  options: { enabled?: boolean } = {}
): AsyncQuery<T> {
  const enabled = options.enabled ?? true;
  const [state, setState] = useState<{ status: QueryStatus; data: T | undefined; error: unknown }>({
    status: 'loading',
    data: undefined,
    error: undefined
  });
  const [isFetching, setIsFetching] = useState(false);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setIsFetching(true);
    setState((prev) => (prev.data === undefined ? { ...prev, status: 'loading', error: undefined } : prev));
    fnRef
      .current(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ status: 'success', data, error: undefined });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setState((prev) => ({ status: 'error', data: prev.data, error }));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsFetching(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, isFetching, reload };
}

/** Valor con retardo (debounce 300 ms en filtros de texto). */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/** Unsaved Changes Guard: avisa al cerrar la pestaña si `isDirty`. */
export function useUnsavedChangesGuard(isDirty: boolean): void {
  useEffect(() => {
    if (!isDirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);
}

/** Sesión simulada (rol RBAC). Se resuelve tras montar para evitar desajustes SSR. */
export function useOpsSession(fallback: RolOps = 'ADMIN'): SesionOpsDTO | null {
  const [session, setSession] = useState<SesionOpsDTO | null>(null);
  useEffect(() => {
    setSession(obtenerSesionOps(fallback));
  }, [fallback]);
  return session;
}

/** Breakpoint móvil (<768px) para decisiones que CSS no puede tomar (p. ej. ancho de Sidebar). */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isMobile;
}

/**
 * Validación de formularios UI-STD-001: valida en onBlur la primera vez y
 * re-valida en onChange solo cuando el campo ya mostró error.
 */
export function useFieldValidation<K extends string>(
  validate: (field: K) => string | null
): {
  errors: Partial<Record<K, string>>;
  onBlur: (field: K) => void;
  onChangeRevalidate: (field: K) => void;
  validateAll: (fields: readonly K[]) => boolean;
  reset: () => void;
} {
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const validateRef = useRef(validate);
  validateRef.current = validate;

  const apply = useCallback((field: K) => {
    const message = validateRef.current(field);
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
    return message;
  }, []);

  const onBlur = useCallback((field: K) => void apply(field), [apply]);
  const onChangeRevalidate = useCallback(
    (field: K) => {
      setErrors((prev) => {
        if (!(field in prev)) return prev;
        const message = validateRef.current(field);
        const next = { ...prev };
        if (message) next[field] = message;
        else delete next[field];
        return next;
      });
    },
    []
  );
  const validateAll = useCallback(
    (fields: readonly K[]) => {
      const next: Partial<Record<K, string>> = {};
      for (const f of fields) {
        const m = validateRef.current(f);
        if (m) next[f] = m;
      }
      setErrors(next);
      return Object.keys(next).length === 0;
    },
    []
  );
  const reset = useCallback(() => setErrors({}), []);
  return { errors, onBlur, onChangeRevalidate, validateAll, reset };
}
