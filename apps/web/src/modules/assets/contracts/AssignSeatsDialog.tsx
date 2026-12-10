'use client';

/**
 * CMP-006 AssignSeatOrWarrantyDialog (SCR-014 · RF-066, RF-067).
 * Vincula activos físicos (`situacion_patrimonial <> 'DE_BAJA'`) a una garantía,
 * contrato o licencia. Bloquea selección adicional cuando
 * asignados === cantidad_licencias (`selectionLimit` + Message).
 */
import React, { useEffect, useId, useMemo, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { MultiSelect } from 'primereact/multiselect';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import type { Toast } from 'primereact/toast';
import { AlertTriangle, Lock } from 'lucide-react';
import { contractsLicensesAdapter } from '../adapters/contracts-licenses.adapter';
import { isAdapterError } from '../adapters/adapter-core';
import type { ActivoElegibleDTO, ContratoLicenciaDTO } from '../adapters/contracts-licenses.types';
import { ErrorPanel, showErrorToast } from '../ops-shared/components';
import { useAsyncQuery, useUnsavedChangesGuard } from '../ops-shared/hooks';
import { DiscardChangesDialog } from './DiscardChangesDialog';

interface Option {
  value: string;
  label: string;
  activo: ActivoElegibleDTO;
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x));
}

export function AssignSeatsDialog({
  visible,
  row,
  toast,
  onHide,
  onSaved
}: {
  visible: boolean;
  row: ContratoLicenciaDTO | null;
  toast: React.RefObject<Toast | null>;
  onHide: () => void;
  onSaved: (dto: ContratoLicenciaDTO) => void;
}) {
  const uid = useId();
  const selectId = `${uid}-activos`;
  const [selected, setSelected] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const activos = useAsyncQuery((signal) => contractsLicensesAdapter.listarActivosElegibles(signal), [visible], {
    enabled: visible
  });

  useEffect(() => {
    if (visible && row) {
      setSelected(row.activos_asignados_ids);
      setSubmitError(null);
    }
  }, [visible, row]);

  const options = useMemo<Option[]>(
    () =>
      (activos.data ?? []).map((a) => ({
        value: a.id,
        label: `${a.codigo_institucional} · ${a.marca} ${a.modelo} · ${a.laboratorio_codigo_sala}`,
        activo: a
      })),
    [activos.data]
  );

  const isLic = row?.tipo === 'LICENCIA_SOFTWARE';
  const cupo = row?.cantidad_licencias ?? 0;
  const full = selected.length >= cupo;
  const isDirty = visible && row !== null && !sameSet(selected, row.activos_asignados_ids);
  useUnsavedChangesGuard(isDirty);

  function close(force = false) {
    if (isSubmitting) return;
    if (!force && isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  }

  async function submit() {
    if (!row || isSubmitting) return;
    if (selected.length > cupo) {
      setSubmitError(`El cupo es de ${cupo}; quite ${selected.length - cupo} activo(s).`);
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const dto = await contractsLicensesAdapter.asignarActivos(row.id, selected);
      onSaved(dto);
    } catch (error) {
      setSubmitError(isAdapterError(error) ? error.message : 'No se pudo guardar la asignación.');
      showErrorToast(toast, error, 'No se pudo asignar');
    } finally {
      setIsSubmitting(false);
    }
  }

  const unidad = isLic ? 'asientos' : 'equipos';

  return (
    <>
      <Dialog
        visible={visible}
        onHide={() => close()}
        header={isLic ? 'Asignar asientos de licencia' : 'Vincular activos a la cobertura'}
        modal
        dismissableMask={false}
        closeOnEscape={!isSubmitting}
        closable={!isSubmitting}
        draggable={false}
        resizable={false}
        blockScroll
        className="w-[95vw] max-w-[560px]"
        contentClassName="max-h-[75vh]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button type="button" label="Cancelar" text severity="secondary" onClick={() => close()} disabled={isSubmitting} />
            <Button
              type="button"
              label="Guardar asignación"
              onClick={submit}
              loading={isSubmitting}
              disabled={!isDirty || activos.status !== 'success'}
            />
          </div>
        }
      >
        {row ? (
          <div className="flex flex-col gap-4" aria-busy={isSubmitting}>
            <div className="flex flex-col gap-1">
              <p className="break-words font-medium text-gray-900">{row.nombre}</p>
              <p className="text-sm text-gray-600">{row.proveedor}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2" aria-live="polite">
              <Tag
                severity={full ? 'danger' : 'info'}
                icon={full ? <Lock aria-hidden="true" className="mr-1 h-3.5 w-3.5" /> : undefined}
                value={`${selected.length} / ${cupo} ${unidad} asignados`}
                className="tabular-nums text-xs font-semibold"
              />
              <span className="text-xs text-gray-600 tabular-nums">Disponibles: {Math.max(cupo - selected.length, 0)}</span>
            </div>

            {submitError ? <Message severity="error" text={submitError} className="w-full justify-start" /> : null}

            {activos.status === 'loading' ? (
              <div role="status" aria-label="Cargando activos elegibles">
                <Skeleton height="2.75rem" />
              </div>
            ) : activos.status === 'error' ? (
              <ErrorPanel error={activos.error} onRetry={activos.reload} title="No se pudieron cargar los activos elegibles" />
            ) : (
              <div className="flex flex-col gap-1.5">
                <label htmlFor={selectId} className="text-sm font-medium text-gray-800">
                  Activos vinculados
                </label>
                <MultiSelect
                  inputId={selectId}
                  value={selected}
                  options={options}
                  optionLabel="label"
                  optionValue="value"
                  onChange={(e) => setSelected((e.value as string[]) ?? [])}
                  filter
                  filterBy="label"
                  filterPlaceholder="Buscar por código, marca, modelo o sala"
                  emptyFilterMessage="Ningún activo coincide con la búsqueda"
                  emptyMessage="No hay activos elegibles"
                  selectionLimit={cupo}
                  showSelectAll={false}
                  display="comma"
                  maxSelectedLabels={3}
                  selectedItemsLabel="{0} activos seleccionados"
                  placeholder="Seleccione activos"
                  disabled={isSubmitting}
                  aria-describedby={`${selectId}-help`}
                  className="min-h-[48px] w-full md:min-h-[44px] [&_.p-multiselect-label]:text-base md:[&_.p-multiselect-label]:text-sm"
                  panelClassName="max-w-[95vw]"
                  itemTemplate={(opt: Option) => (
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <span className="truncate">{opt.label}</span>
                      {opt.activo.situacion_patrimonial === 'BAJA_EN_TRAMITE' ? (
                        <Tag severity="warning" icon={<AlertTriangle aria-hidden="true" className="mr-1 h-3 w-3" />} value="Baja en trámite" className="shrink-0 text-xs" />
                      ) : null}
                    </div>
                  )}
                />
                <small id={`${selectId}-help`} className="text-gray-600">
                  Solo se listan activos que no están dados de baja (DE_BAJA).
                </small>
              </div>
            )}

            {full ? (
              <Message
                severity="warn"
                className="w-full justify-start"
                content={
                  <p className="flex items-start gap-2 text-sm" role="status">
                    <Lock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Cupo completo: <strong className="tabular-nums">{selected.length} de {cupo}</strong> {unidad} asignados. Quite un activo para poder agregar otro.
                    </span>
                  </p>
                }
              />
            ) : null}
          </div>
        ) : null}
      </Dialog>
      <DiscardChangesDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          close(true);
        }}
      />
    </>
  );
}
