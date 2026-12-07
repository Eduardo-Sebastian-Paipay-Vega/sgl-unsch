'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import type { Toast } from 'primereact/toast';
import { PackageCheck, PackagePlus } from 'lucide-react';
import {
  isSupportAdapterError,
  type SupportRole
} from '../../adapters/support-core';
import {
  supportIncidentsAdapter,
  type TicketIncidenciaDTO
} from '../../adapters/support-incidents.adapter';
import {
  supportMaintenanceAdapter,
  type RepuestoCategoria,
  type RepuestoDTO
} from '../../adapters/support-maintenance.adapter';
import {
  DiscardUnsavedDialog,
  SupportFormField,
  fieldDescribedBy,
  showSupportErrorToast,
  showSupportSuccessToast
} from '../../shared/support-ui';

const CATEGORIA_OPTIONS: { label: string; value: RepuestoCategoria }[] = [
  { label: 'Memoria RAM', value: 'RAM' },
  { label: 'Almacenamiento / Disco', value: 'DISCO' },
  { label: 'Fuente de Poder', value: 'FUENTE' },
  { label: 'Placa Base / Electrónica', value: 'PLACA' },
  { label: 'Cables / Transceptores', value: 'CABLE' },
  { label: 'Otros Repuestos', value: 'OTRO' }
];

/* ============================== CMP-005: DespachoRepuestoDialog ============================== */

interface DespachoDialogProps {
  visible: boolean;
  repuestos: RepuestoDTO[];
  initialRepuesto: RepuestoDTO | null;
  rol: SupportRole;
  toast: React.RefObject<Toast | null>;
  onHide: () => void;
  onSuccess: (updated: RepuestoDTO) => void;
}

type DespachoField = 'repuestoId' | 'incidenciaId' | 'cantidad';

export function DespachoRepuestoDialog({
  visible,
  repuestos,
  initialRepuesto,
  rol,
  toast,
  onHide,
  onSuccess
}: DespachoDialogProps) {
  const [repuestoId, setRepuestoId] = useState<string>('');
  const [incidenciaId, setIncidenciaId] = useState<string>('');
  const [cantidad, setCantidad] = useState<number | null>(1);
  const [observacion, setObservacion] = useState<string>('');

  const [tickets, setTickets] = useState<TicketIncidenciaDTO[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<DespachoField, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<DespachoField, boolean>>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const disponibles = useMemo(
    () => repuestos.filter((r) => r.stockDisponible > 0),
    [repuestos]
  );

  const selectedRepuesto = useMemo(
    () => repuestos.find((r) => r.id === repuestoId) ?? null,
    [repuestos, repuestoId]
  );

  useEffect(() => {
    if (!visible) return;
    setRepuestoId(initialRepuesto && initialRepuesto.stockDisponible > 0 ? initialRepuesto.id : '');
    setIncidenciaId('');
    setCantidad(1);
    setObservacion('');
    setErrors({});
    setTouched({});
    setConfirmDiscard(false);

    const controller = new AbortController();
    setLoadingTickets(true);
    supportIncidentsAdapter
      .listar({ page: 1, pageSize: 50 }, controller.signal)
      .then((res) => {
        const abiertos = res.items.filter(
          (t) =>
            t.estado === 'EN_DIAGNOSTICO' ||
            t.estado === 'EN_ATENCION' ||
            t.estado === 'ASIGNADA'
        );
        setTickets(abiertos);
      })
      .catch(() => {
        if (!controller.signal.aborted) setTickets([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingTickets(false);
      });

    return () => controller.abort();
  }, [visible, initialRepuesto]);

  const isDirty = useMemo(() => {
    const initialId = initialRepuesto && initialRepuesto.stockDisponible > 0 ? initialRepuesto.id : '';
    return (
      repuestoId !== initialId ||
      incidenciaId !== '' ||
      cantidad !== 1 ||
      observacion.trim().length > 0
    );
  }, [repuestoId, initialRepuesto, incidenciaId, cantidad, observacion]);

  const validateField = (
    field: DespachoField,
    vals: { repuestoId: string; incidenciaId: string; cantidad: number | null }
  ): string | undefined => {
    if (field === 'repuestoId') {
      if (!vals.repuestoId) return 'Selecciona un repuesto con stock disponible.';
      return undefined;
    }
    if (field === 'incidenciaId') {
      if (!vals.incidenciaId) return 'Selecciona el ticket de incidencia asociado.';
      return undefined;
    }
    if (field === 'cantidad') {
      if (vals.cantidad === null || !Number.isInteger(vals.cantidad) || vals.cantidad < 1) {
        return 'Ingresa una cantidad entera mayor o igual a 1.';
      }
      const rep = repuestos.find((r) => r.id === vals.repuestoId);
      if (rep && vals.cantidad > rep.stockDisponible) {
        return `La cantidad no puede superar el stock disponible (${rep.stockDisponible}).`;
      }
      return undefined;
    }
    return undefined;
  };

  const handleBlur = (field: DespachoField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateField(field, { repuestoId, incidenciaId, cantidad });
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleRequestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const vals = { repuestoId, incidenciaId, cantidad };
    const nextErrors: Partial<Record<DespachoField, string>> = {
      repuestoId: validateField('repuestoId', vals),
      incidenciaId: validateField('incidenciaId', vals),
      cantidad: validateField('cantidad', vals)
    };
    setErrors(nextErrors);
    setTouched({ repuestoId: true, incidenciaId: true, cantidad: true });

    if (nextErrors.repuestoId || nextErrors.incidenciaId || nextErrors.cantidad || !selectedRepuesto) {
      return;
    }

    setSubmitting(true);
    try {
      const updated = await supportMaintenanceAdapter.despacharRepuesto(
        {
          repuestoId: selectedRepuesto.id,
          incidenciaId,
          cantidad: cantidad as number,
          observacion: observacion.trim() || undefined,
          version: selectedRepuesto.version
        },
        rol
      );
      showSupportSuccessToast(
        toast,
        'Repuesto despachado',
        `Se descontaron ${cantidad} ${updated.unidadMedida} de ${updated.codigoParte}.`
      );
      onSuccess(updated);
    } catch (err) {
      if (isSupportAdapterError(err) && err.field === 'cantidad') {
        setErrors((prev) => ({ ...prev, cantidad: err.message }));
      }
      showSupportErrorToast(toast, err, 'No se pudo despachar el repuesto');
    } finally {
      setSubmitting(false);
    }
  };

  const repuestoOptions = disponibles.map((r) => ({
    label: `${r.codigoParte} — ${r.descripcion} (Disp: ${r.stockDisponible})`,
    value: r.id
  }));

  const ticketOptions = tickets.map((t) => ({
    label: `${t.codigoTicket} · ${t.activoDenominacion} [${t.estado}]`,
    value: t.id
  }));

  return (
    <>
      <Dialog
        visible={visible}
        onHide={handleRequestClose}
        header="Despachar Repuesto a Incidencia"
        modal
        dismissableMask={false}
        draggable={false}
        resizable={false}
        className="w-[95vw] max-w-[560px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={submitting}
              onClick={handleRequestClose}
            />
            <Button
              type="submit"
              form="form-despacho-repuesto"
              label="Confirmar Despacho"
              icon={<PackageCheck className="mr-2 h-4 w-4" aria-hidden="true" />}
              loading={submitting}
              disabled={submitting}
            />
          </div>
        }
      >
        <form id="form-despacho-repuesto" onSubmit={handleSubmit} className="space-y-4 pt-1" noValidate>
          <SupportFormField
            id="desp-repuesto"
            label="Repuesto"
            required
            error={errors.repuestoId}
            help={
              selectedRepuesto
                ? `Ubicación: ${selectedRepuesto.ubicacionEstante} · Stock disponible: ${selectedRepuesto.stockDisponible} ${selectedRepuesto.unidadMedida}`
                : 'Solo se listan repuestos con stock disponible.'
            }
          >
            <Dropdown
              inputId="desp-repuesto"
              value={repuestoId || null}
              options={repuestoOptions}
              onChange={(e) => {
                const next = (e.value as string) ?? '';
                setRepuestoId(next);
                if (touched.repuestoId) {
                  setErrors((prev) => ({
                    ...prev,
                    repuestoId: validateField('repuestoId', { repuestoId: next, incidenciaId, cantidad })
                  }));
                }
              }}
              onBlur={() => handleBlur('repuestoId')}
              placeholder="Selecciona un repuesto"
              filter
              filterPlaceholder="Buscar por código o descripción"
              emptyMessage="No hay repuestos con stock disponible"
              disabled={submitting}
              className="w-full"
              invalid={Boolean(errors.repuestoId)}
              aria-describedby={fieldDescribedBy('desp-repuesto', errors.repuestoId, true)}
            />
          </SupportFormField>

          <SupportFormField
            id="desp-incidencia"
            label="Incidencia abierta asociada"
            required
            error={errors.incidenciaId}
            help="Tickets en estado ASIGNADA, EN_DIAGNOSTICO o EN_ATENCION."
          >
            <Dropdown
              inputId="desp-incidencia"
              value={incidenciaId || null}
              options={ticketOptions}
              onChange={(e) => {
                const next = (e.value as string) ?? '';
                setIncidenciaId(next);
                if (touched.incidenciaId) {
                  setErrors((prev) => ({
                    ...prev,
                    incidenciaId: validateField('incidenciaId', { repuestoId, incidenciaId: next, cantidad })
                  }));
                }
              }}
              onBlur={() => handleBlur('incidenciaId')}
              placeholder={loadingTickets ? 'Cargando tickets activos…' : 'Selecciona una incidencia'}
              filter
              filterPlaceholder="Buscar por código o equipo"
              emptyMessage="No hay incidencias activas disponibles"
              disabled={submitting || loadingTickets}
              className="w-full"
              invalid={Boolean(errors.incidenciaId)}
              aria-describedby={fieldDescribedBy('desp-incidencia', errors.incidenciaId, true)}
            />
          </SupportFormField>

          <SupportFormField
            id="desp-cantidad"
            label="Cantidad a despachar"
            required
            error={errors.cantidad}
            help={
              selectedRepuesto
                ? `Rango permitido: 1 a ${selectedRepuesto.stockDisponible} ${selectedRepuesto.unidadMedida}`
                : undefined
            }
          >
            <InputNumber
              inputId="desp-cantidad"
              value={cantidad}
              onValueChange={(e) => {
                const next = e.value ?? null;
                setCantidad(next);
                if (touched.cantidad) {
                  setErrors((prev) => ({
                    ...prev,
                    cantidad: validateField('cantidad', { repuestoId, incidenciaId, cantidad: next })
                  }));
                }
              }}
              onBlur={() => handleBlur('cantidad')}
              min={1}
              max={selectedRepuesto?.stockDisponible ?? 999}
              showButtons
              disabled={submitting}
              className="w-full"
              inputClassName="w-full tabular-nums"
              invalid={Boolean(errors.cantidad)}
              aria-describedby={fieldDescribedBy(
                'desp-cantidad',
                errors.cantidad,
                Boolean(selectedRepuesto)
              )}
            />
          </SupportFormField>

          <SupportFormField
            id="desp-observacion"
            label="Observación de salida (opcional)"
            help="Referencia de técnico receptor o detalle de instalación."
          >
            <InputTextarea
              id="desp-observacion"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              rows={3}
              autoResize
              maxLength={300}
              disabled={submitting}
              className="w-full"
              placeholder="Ej. Entregado para reemplazo inmediato en puesto 04"
            />
          </SupportFormField>
        </form>
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          onHide();
        }}
      />
    </>
  );
}

/* ============================== CMP-006: EntradaStockDialog ============================== */

interface EntradaStockDialogProps {
  visible: boolean;
  rol: SupportRole;
  toast: React.RefObject<Toast | null>;
  onHide: () => void;
  onSuccess: (saved: RepuestoDTO) => void;
}

type EntradaField =
  | 'codigoParte'
  | 'descripcion'
  | 'categoria'
  | 'ubicacionEstante'
  | 'cantidad'
  | 'stockMinimo';

export function EntradaStockDialog({
  visible,
  rol,
  toast,
  onHide,
  onSuccess
}: EntradaStockDialogProps) {
  const [codigoParte, setCodigoParte] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState<RepuestoCategoria | null>('RAM');
  const [ubicacionEstante, setUbicacionEstante] = useState('');
  const [cantidad, setCantidad] = useState<number | null>(1);
  const [stockMinimo, setStockMinimo] = useState<number | null>(2);

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<EntradaField, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<EntradaField, boolean>>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setCodigoParte('');
    setDescripcion('');
    setCategoria('RAM');
    setUbicacionEstante('');
    setCantidad(1);
    setStockMinimo(2);
    setErrors({});
    setTouched({});
    setConfirmDiscard(false);
  }, [visible]);

  const isDirty = useMemo(
    () =>
      codigoParte.trim().length > 0 ||
      descripcion.trim().length > 0 ||
      categoria !== 'RAM' ||
      ubicacionEstante.trim().length > 0 ||
      cantidad !== 1 ||
      stockMinimo !== 2,
    [codigoParte, descripcion, categoria, ubicacionEstante, cantidad, stockMinimo]
  );

  const validateField = (
    field: EntradaField,
    vals: {
      codigoParte: string;
      descripcion: string;
      categoria: RepuestoCategoria | null;
      ubicacionEstante: string;
      cantidad: number | null;
      stockMinimo: number | null;
    }
  ): string | undefined => {
    switch (field) {
      case 'codigoParte':
        if (vals.codigoParte.trim().length < 3) {
          return 'Ingresa el código de parte (mínimo 3 caracteres).';
        }
        return undefined;
      case 'descripcion':
        if (vals.descripcion.trim().length < 5) {
          return 'Ingresa una descripción técnica (mínimo 5 caracteres).';
        }
        return undefined;
      case 'categoria':
        if (!vals.categoria) return 'Selecciona una categoría.';
        return undefined;
      case 'ubicacionEstante':
        if (vals.ubicacionEstante.trim().length < 2) {
          return 'Indica la ubicación en estante (ej. EST-A1-02).';
        }
        return undefined;
      case 'cantidad':
        if (vals.cantidad === null || !Number.isInteger(vals.cantidad) || vals.cantidad < 1) {
          return 'La cantidad de ingreso debe ser al menos 1.';
        }
        return undefined;
      case 'stockMinimo':
        if (vals.stockMinimo === null || !Number.isInteger(vals.stockMinimo) || vals.stockMinimo < 0) {
          return 'El stock mínimo debe ser 0 o mayor.';
        }
        return undefined;
    }
  };

  const currentVals = () => ({
    codigoParte,
    descripcion,
    categoria,
    ubicacionEstante,
    cantidad,
    stockMinimo
  });

  const handleBlur = (field: EntradaField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateField(field, currentVals());
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleRequestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const vals = currentVals();
    const nextErrors: Partial<Record<EntradaField, string>> = {
      codigoParte: validateField('codigoParte', vals),
      descripcion: validateField('descripcion', vals),
      categoria: validateField('categoria', vals),
      ubicacionEstante: validateField('ubicacionEstante', vals),
      cantidad: validateField('cantidad', vals),
      stockMinimo: validateField('stockMinimo', vals)
    };
    setErrors(nextErrors);
    setTouched({
      codigoParte: true,
      descripcion: true,
      categoria: true,
      ubicacionEstante: true,
      cantidad: true,
      stockMinimo: true
    });

    if (Object.values(nextErrors).some(Boolean) || !categoria) {
      return;
    }

    setSubmitting(true);
    try {
      const saved = await supportMaintenanceAdapter.registrarEntradaStock(
        {
          codigoParte: codigoParte.trim().toUpperCase(),
          descripcion: descripcion.trim(),
          categoria,
          ubicacionEstante: ubicacionEstante.trim().toUpperCase(),
          cantidad: cantidad as number,
          stockMinimo: stockMinimo as number
        },
        rol
      );
      showSupportSuccessToast(
        toast,
        'Entrada de stock registrada',
        `${saved.codigoParte} actualizado. Stock disponible: ${saved.stockDisponible} ${saved.unidadMedida}.`
      );
      onSuccess(saved);
    } catch (err) {
      showSupportErrorToast(toast, err, 'No se pudo registrar la entrada de stock');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        visible={visible}
        onHide={handleRequestClose}
        header="Registrar Entrada de Stock"
        modal
        dismissableMask={false}
        draggable={false}
        resizable={false}
        className="w-[95vw] max-w-[560px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={submitting}
              onClick={handleRequestClose}
            />
            <Button
              type="submit"
              form="form-entrada-stock"
              label="Registrar Entrada"
              icon={<PackagePlus className="mr-2 h-4 w-4" aria-hidden="true" />}
              loading={submitting}
              disabled={submitting}
            />
          </div>
        }
      >
        <form id="form-entrada-stock" onSubmit={handleSubmit} className="space-y-4 pt-1" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SupportFormField
              id="ent-codigo"
              label="Código de parte"
              required
              error={errors.codigoParte}
              help="Si ya existe, sumará al stock actual."
            >
              <InputText
                id="ent-codigo"
                value={codigoParte}
                onChange={(e) => {
                  const next = e.target.value;
                  setCodigoParte(next);
                  if (touched.codigoParte) {
                    setErrors((prev) => ({
                      ...prev,
                      codigoParte: validateField('codigoParte', { ...currentVals(), codigoParte: next })
                    }));
                  }
                }}
                onBlur={() => handleBlur('codigoParte')}
                placeholder="REP-RAM-DDR4-16G"
                disabled={submitting}
                className="w-full uppercase"
                invalid={Boolean(errors.codigoParte)}
                aria-describedby={fieldDescribedBy('ent-codigo', errors.codigoParte, true)}
              />
            </SupportFormField>

            <SupportFormField
              id="ent-categoria"
              label="Categoría"
              required
              error={errors.categoria}
            >
              <Dropdown
                inputId="ent-categoria"
                value={categoria}
                options={CATEGORIA_OPTIONS}
                onChange={(e) => {
                  const next = (e.value as RepuestoCategoria | null) ?? null;
                  setCategoria(next);
                  if (touched.categoria) {
                    setErrors((prev) => ({
                      ...prev,
                      categoria: validateField('categoria', { ...currentVals(), categoria: next })
                    }));
                  }
                }}
                onBlur={() => handleBlur('categoria')}
                placeholder="Selecciona categoría"
                disabled={submitting}
                className="w-full"
                invalid={Boolean(errors.categoria)}
                aria-describedby={fieldDescribedBy('ent-categoria', errors.categoria)}
              />
            </SupportFormField>
          </div>

          <SupportFormField
            id="ent-descripcion"
            label="Descripción técnica"
            required
            error={errors.descripcion}
          >
            <InputText
              id="ent-descripcion"
              value={descripcion}
              onChange={(e) => {
                const next = e.target.value;
                setDescripcion(next);
                if (touched.descripcion) {
                  setErrors((prev) => ({
                    ...prev,
                    descripcion: validateField('descripcion', { ...currentVals(), descripcion: next })
                  }));
                }
              }}
              onBlur={() => handleBlur('descripcion')}
              placeholder="Ej. Memoria RAM DDR4 16GB 3200MHz UDIMM"
              disabled={submitting}
              className="w-full"
              invalid={Boolean(errors.descripcion)}
              aria-describedby={fieldDescribedBy('ent-descripcion', errors.descripcion)}
            />
          </SupportFormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SupportFormField
              id="ent-estante"
              label="Ubicación estante"
              required
              error={errors.ubicacionEstante}
            >
              <InputText
                id="ent-estante"
                value={ubicacionEstante}
                onChange={(e) => {
                  const next = e.target.value;
                  setUbicacionEstante(next);
                  if (touched.ubicacionEstante) {
                    setErrors((prev) => ({
                      ...prev,
                      ubicacionEstante: validateField('ubicacionEstante', {
                        ...currentVals(),
                        ubicacionEstante: next
                      })
                    }));
                  }
                }}
                onBlur={() => handleBlur('ubicacionEstante')}
                placeholder="EST-A1-02"
                disabled={submitting}
                className="w-full uppercase"
                invalid={Boolean(errors.ubicacionEstante)}
                aria-describedby={fieldDescribedBy('ent-estante', errors.ubicacionEstante)}
              />
            </SupportFormField>

            <SupportFormField
              id="ent-cantidad"
              label="Cantidad ingreso"
              required
              error={errors.cantidad}
            >
              <InputNumber
                inputId="ent-cantidad"
                value={cantidad}
                onValueChange={(e) => {
                  const next = e.value ?? null;
                  setCantidad(next);
                  if (touched.cantidad) {
                    setErrors((prev) => ({
                      ...prev,
                      cantidad: validateField('cantidad', { ...currentVals(), cantidad: next })
                    }));
                  }
                }}
                onBlur={() => handleBlur('cantidad')}
                min={1}
                showButtons
                disabled={submitting}
                className="w-full"
                inputClassName="w-full tabular-nums"
                invalid={Boolean(errors.cantidad)}
                aria-describedby={fieldDescribedBy('ent-cantidad', errors.cantidad)}
              />
            </SupportFormField>

            <SupportFormField
              id="ent-minimo"
              label="Stock mínimo"
              required
              error={errors.stockMinimo}
            >
              <InputNumber
                inputId="ent-minimo"
                value={stockMinimo}
                onValueChange={(e) => {
                  const next = e.value ?? null;
                  setStockMinimo(next);
                  if (touched.stockMinimo) {
                    setErrors((prev) => ({
                      ...prev,
                      stockMinimo: validateField('stockMinimo', {
                        ...currentVals(),
                        stockMinimo: next
                      })
                    }));
                  }
                }}
                onBlur={() => handleBlur('stockMinimo')}
                min={0}
                showButtons
                disabled={submitting}
                className="w-full"
                inputClassName="w-full tabular-nums"
                invalid={Boolean(errors.stockMinimo)}
                aria-describedby={fieldDescribedBy('ent-minimo', errors.stockMinimo)}
              />
            </SupportFormField>
          </div>
        </form>
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          onHide();
        }}
      />
    </>
  );
}
