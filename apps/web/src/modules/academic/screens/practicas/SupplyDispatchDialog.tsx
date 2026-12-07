'use client';

import React, { useCallback, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import {
  AcademicField,
  UnsavedChangesDialog
} from '../../components/AcademicCommon';
import {
  formatTime24,
  useFieldValidation,
  useUnsavedChangesGuard
} from '../../lib/hooks';
import type {
  DespachoInsumoDTO,
  InsumoCatalogoDTO
} from '../../adapters/academic.adapter';

export interface SupplyDispatchDialogProps {
  visible: boolean;
  insumos: InsumoCatalogoDTO[];
  recentDispatches: DespachoInsumoDTO[];
  loading: boolean;
  onHide: () => void;
  onSubmitDispatch: (payload: {
    insumoId: string;
    cantidad: number;
    observacion: string;
  }) => Promise<void>;
}

type DispatchField = 'insumoId' | 'cantidad' | 'observacion';

export function SupplyDispatchDialog({
  visible,
  insumos,
  recentDispatches,
  loading,
  onHide,
  onSubmitDispatch
}: SupplyDispatchDialogProps) {
  const [insumoId, setInsumoId] = useState<string>('');
  const [cantidad, setCantidad] = useState<number>(1);
  const [observacion, setObservacion] = useState<string>('');
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const isDirty = Boolean(insumoId || observacion.trim() || cantidad !== 1);
  useUnsavedChangesGuard(visible && isDirty);

  const selectedInsumo = insumos.find((i) => i.id === insumoId);

  const validateField = useCallback(
    (field: DispatchField, value: unknown): string | undefined => {
      if (field === 'insumoId') {
        if (!value || typeof value !== 'string') {
          return 'Selecciona un insumo o kit del catálogo.';
        }
      }
      if (field === 'cantidad') {
        const num = Number(value);
        if (!Number.isFinite(num) || num <= 0) {
          return 'La cantidad debe ser mayor a 0.';
        }
        if (selectedInsumo && num > selectedInsumo.stock_disponible) {
          return `Stock insuficiente (disponible: ${selectedInsumo.stock_disponible}).`;
        }
      }
      if (field === 'observacion') {
        const text = String(value ?? '').trim();
        if (text.length > 0 && text.length < 4) {
          return 'Ingresa al menos 4 caracteres o deja el campo vacío.';
        }
      }
      return undefined;
    },
    [selectedInsumo]
  );

  const { errors, onBlur, onChange, validateAll, reset } =
    useFieldValidation<DispatchField>(validateField);

  const resetForm = () => {
    setInsumoId('');
    setCantidad(1);
    setObservacion('');
    reset();
  };

  const requestClose = () => {
    if (isDirty) {
      setConfirmDiscardOpen(true);
    } else {
      resetForm();
      onHide();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = validateAll({ insumoId, cantidad, observacion });
    if (!ok) return;

    await onSubmitDispatch({ insumoId, cantidad, observacion });
    resetForm();
    onHide();
  };

  const insumoOptions = insumos.map((i) => ({
    label: `${i.codigo} · ${i.nombre} (Stock: ${i.stock_disponible} ${i.unidad})`,
    value: i.id
  }));

  return (
    <>
      <Dialog
        visible={visible}
        onHide={requestClose}
        header="Despacho de Insumos a Sesión"
        dismissableMask={false}
        modal
        className="w-[95vw] max-w-[560px]"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={loading}
              onClick={requestClose}
              className="min-h-[44px]"
            />
            <Button
              type="submit"
              form="dispatch-supply-form"
              label="Registrar Despacho"
              loading={loading}
              className="min-h-[44px]"
            />
          </div>
        }
      >
        <form
          id="dispatch-supply-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 pt-1"
        >
          <AcademicField
            id="dispatch-insumo"
            label="Insumo / Kit"
            required
            error={errors.insumoId}
          >
            <Dropdown
              inputId="dispatch-insumo"
              value={insumoId}
              options={insumoOptions}
              filter
              filterPlaceholder="Buscar insumo..."
              placeholder="Seleccionar insumo"
              aria-describedby={errors.insumoId ? 'dispatch-insumo-error' : undefined}
              onChange={(e) => {
                const val = e.value as string;
                setInsumoId(val);
                onChange('insumoId', val);
              }}
              onBlur={() => onBlur('insumoId', insumoId)}
              className="w-full min-h-[44px] text-base md:text-sm"
            />
          </AcademicField>

          <AcademicField
            id="dispatch-cantidad"
            label="Cantidad a despachar"
            required
            error={errors.cantidad}
            hint={
              selectedInsumo
                ? `Stock actual: ${selectedInsumo.stock_disponible} ${selectedInsumo.unidad}`
                : undefined
            }
          >
            <InputNumber
              inputId="dispatch-cantidad"
              value={cantidad}
              min={1}
              showButtons
              aria-describedby={
                errors.cantidad ? 'dispatch-cantidad-error' : undefined
              }
              onValueChange={(e) => {
                const val = e.value ?? 0;
                setCantidad(val);
                onChange('cantidad', val);
              }}
              onBlur={() => onBlur('cantidad', cantidad)}
              inputClassName="min-h-[44px] text-base md:text-sm tabular-nums"
              className="w-full"
            />
          </AcademicField>

          <AcademicField
            id="dispatch-obs"
            label="Observación / Grupo receptor"
            error={errors.observacion}
          >
            <InputTextarea
              id="dispatch-obs"
              value={observacion}
              rows={2}
              autoResize
              aria-describedby={errors.observacion ? 'dispatch-obs-error' : undefined}
              onChange={(e) => {
                setObservacion(e.target.value);
                onChange('observacion', e.target.value);
              }}
              onBlur={() => onBlur('observacion', observacion)}
              placeholder="Ej. Entregado a mesa 02 para titulación..."
              className="w-full text-base md:text-sm"
            />
          </AcademicField>

          {recentDispatches.length > 0 && (
            <div className="border-t border-border pt-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Despachos recientes de esta sesión
              </p>
              <ul className="space-y-1.5 max-h-36 overflow-y-auto">
                {recentDispatches.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-2 text-xs bg-muted/60 rounded-lg px-3 py-2"
                  >
                    <span className="truncate font-medium text-foreground">
                      {d.cantidad} {d.unidad} · {d.insumo_nombre}
                    </span>
                    <span className="tabular-nums text-muted-foreground shrink-0">
                      {formatTime24(d.despachado_en)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      </Dialog>

      <UnsavedChangesDialog
        visible={confirmDiscardOpen}
        onKeepEditing={() => setConfirmDiscardOpen(false)}
        onDiscard={() => {
          setConfirmDiscardOpen(false);
          resetForm();
          onHide();
        }}
      />
    </>
  );
}
