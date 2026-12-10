'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** Valor con retardo (búsqueda con debounce de 300 ms, CMP-002 de SCR-007). */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

export type Validator<V> = (values: V) => Partial<Record<keyof V & string, string>>;

/**
 * Validación de formularios según UI-STD-001:
 *  - primera validación de cada campo en `onBlur`;
 *  - re-validación en `onChange` SOLO si el campo ya mostró error;
 *  - `validateAll()` en el envío marca todos los campos.
 */
export function useFieldValidation<V extends object>(values: V, validate: Validator<V>) {
  type K = keyof V & string;
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const [shown, setShown] = useState<Partial<Record<K, boolean>>>({});
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const runField = useCallback(
    (field: K, nextValues: V) => {
      const msg = validate(nextValues)[field];
      setErrors((prev) => ({ ...prev, [field]: msg }));
      return msg;
    },
    [validate]
  );

  const onBlur = useCallback(
    (field: K) => {
      setShown((prev) => ({ ...prev, [field]: true }));
      runField(field, valuesRef.current);
    },
    [runField]
  );

  /** Llamar tras actualizar el valor; solo re-valida si el campo ya mostró error. */
  const onChangeValidate = useCallback(
    (field: K, nextValues: V) => {
      if (shown[field] && errors[field]) runField(field, nextValues);
    },
    [errors, runField, shown]
  );

  const validateAll = useCallback((): boolean => {
    const all = validate(valuesRef.current);
    setErrors(all);
    const keys = Object.keys(all) as K[];
    setShown((prev) => {
      const next = { ...prev };
      for (const k of keys) next[k] = true;
      return next;
    });
    return keys.every((k) => !all[k]);
  }, [validate]);

  const setServerError = useCallback((field: K, message: string) => {
    setShown((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: message }));
  }, []);

  const errorOf = useCallback((field: K) => (shown[field] ? errors[field] : undefined), [errors, shown]);

  const reset = useCallback(() => {
    setErrors({});
    setShown({});
  }, []);

  return { errorOf, onBlur, onChangeValidate, validateAll, setServerError, reset };
}

/**
 * Unsaved Changes Guard: bloquea el cierre/recarga de pestaña con `beforeunload`
 * mientras `isDirty` sea verdadero. La navegación interna se confirma con
 * `confirmDialog` en cada pantalla (App Router no expone bloqueo de rutas).
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);
}

/** Igualdad estructural simple para calcular `isDirty`. */
export function useIsDirty<V>(initial: V | null, current: V): boolean {
  return useMemo(
    () => initial !== null && JSON.stringify(initial) !== JSON.stringify(current),
    [initial, current]
  );
}

/** Cuenta regresiva en segundos (429 Retry-After, vigencia de lote). */
export function useCountdown(targetEpochMs: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (targetEpochMs === null) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [targetEpochMs]);
  if (targetEpochMs === null) return 0;
  return Math.max(0, Math.ceil((targetEpochMs - now) / 1000));
}
