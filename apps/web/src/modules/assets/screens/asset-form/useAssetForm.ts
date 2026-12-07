'use client';

/**
 * Controlador del formulario de activo compartido por SCR-008 y SCR-010.
 * Valores + baseline (isDirty), validación UI-STD-001 (`useFieldValidation`: onBlur primero,
 * re-validación onChange solo tras error), cascada laboratorio → puesto/esquema y
 * especificaciones dinámicas (RF-012, RF-060).
 */
import { useCallback, useMemo, useState } from 'react';
import type { CategoriaDTO, LaboratorioDTO } from '../../adapters/assets.adapter';
import { useFieldValidation } from '../../lib/hooks';
import { specsIguales } from './payload';
import type { AssetFormMode, AssetFormValues, SpecValues } from './types';
import { useLocationCascade } from './useAssetCatalogs';
import { createBaseValidator, createSpecValidator } from './validators';

export interface UseAssetFormOptions {
  mode: AssetFormMode;
  categorias: CategoriaDTO[];
  laboratorios: LaboratorioDTO[];
  initialValues: AssetFormValues;
  initialSpecs?: SpecValues;
}

export function useAssetForm({ mode, categorias, laboratorios, initialValues, initialSpecs = {} }: UseAssetFormOptions) {
  const [values, setValues] = useState<AssetFormValues>(initialValues);
  const [specs, setSpecs] = useState<SpecValues>(initialSpecs);
  const [baseline, setBaseline] = useState<{ values: AssetFormValues; specs: SpecValues }>({
    values: initialValues,
    specs: initialSpecs
  });

  const laboratorio = useMemo(
    () => laboratorios.find((l) => l.id === values.laboratorio_id) ?? null,
    [laboratorios, values.laboratorio_id]
  );
  const categoria = useMemo(
    () => categorias.find((c) => c.codigo === values.categoria) ?? null,
    [categorias, values.categoria]
  );

  const cascada = useLocationCascade(values.laboratorio_id, laboratorio?.tipo_laboratorio ?? null);

  const baseValidator = useMemo(() => createBaseValidator(categorias, mode), [categorias, mode]);
  const specValidator = useMemo(() => createSpecValidator(cascada.esquema), [cascada.esquema]);
  const base = useFieldValidation(values, baseValidator);
  const spec = useFieldValidation(specs, specValidator);

  const setField = useCallback(
    <K extends keyof AssetFormValues>(field: K, value: AssetFormValues[K]) => {
      const next: AssetFormValues = { ...values, [field]: value };
      // Cascada RF-013: al cambiar de sala se limpia el puesto.
      if (field === 'laboratorio_id' && value !== values.laboratorio_id) next.puesto_id = null;
      setValues(next);
      base.onChangeValidate(field, next);
      // La obligatoriedad de serie depende de la categoría: re-evaluar serie si ya mostró error.
      if (field === 'categoria') base.onChangeValidate('numero_serie', next);
    },
    [base, values]
  );

  const setSpec = useCallback(
    (clave: string, value: string | number | null) => {
      const next = { ...specs, [clave]: value };
      setSpecs(next);
      spec.onChangeValidate(clave, next);
    },
    [spec, specs]
  );

  const isDirty = useMemo(
    () =>
      JSON.stringify(values) !== JSON.stringify(baseline.values) ||
      !specsIguales(baseline.specs, specs, cascada.esquema),
    [baseline, cascada.esquema, specs, values]
  );

  /** Valida todo el formulario (campos fijos + esquema dinámico). */
  const validateAll = useCallback(() => {
    const okBase = base.validateAll();
    const okSpecs = spec.validateAll();
    return okBase && okSpecs;
  }, [base, spec]);

  /** Sustituye valores y baseline (carga inicial, "Registrar otro", resolución 412). */
  const resetTo = useCallback(
    (nextValues: AssetFormValues, nextSpecs: SpecValues, nextBaseline?: { values: AssetFormValues; specs: SpecValues }) => {
      setValues(nextValues);
      setSpecs(nextSpecs);
      setBaseline(nextBaseline ?? { values: nextValues, specs: nextSpecs });
      base.reset();
      spec.reset();
    },
    [base, spec]
  );

  /** Marca el estado actual como guardado (tras un 200/201). */
  const commitBaseline = useCallback(() => setBaseline({ values, specs }), [specs, values]);

  return {
    values,
    specs,
    baseline,
    setField,
    setSpec,
    blur: base.onBlur,
    errorOf: base.errorOf,
    setServerError: base.setServerError,
    blurSpec: spec.onBlur,
    specErrorOf: spec.errorOf,
    validateAll,
    resetTo,
    commitBaseline,
    isDirty,
    laboratorio,
    categoria,
    cascada
  };
}

export type AssetFormController = ReturnType<typeof useAssetForm>;

/** Lleva el foco al primer campo con error (accesibilidad, CMP-008 / CMP-007). */
export function focusFirstError(): void {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[data-asset-form] [aria-invalid="true"]');
    el?.focus();
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}
