'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card } from 'primereact/card';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dialog } from 'primereact/dialog';
import { RadioButton } from 'primereact/radiobutton';
import { Toast } from 'primereact/toast';
import {
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  RotateCcw,
  Send
} from 'lucide-react';
import {
  SUPPORT_LABS,
  createIdempotencyKey,
  obtenerSesionSupport,
  type SupportRole
} from '../../adapters/support-core';
import {
  KIT_PLANTILLAS,
  supportSstLoansAdapter,
  type KitChecklistItemDTO,
  type KitPlantillaDTO,
  type PrestamoKitDTO,
  type PrestamoKitEstado
} from '../../adapters/support-sst-loans.adapter';
import {
  DiscardUnsavedDialog,
  LoanStatusTag,
  SupportEmptyPanel,
  SupportErrorPanel,
  SupportForbiddenPanel,
  SupportFormField,
  SupportPageHeader,
  SupportTableSkeleton,
  fieldDescribedBy,
  formatDateTimePE,
  showSupportErrorToast,
  showSupportSuccessToast,
  useOpenRowHighlight
} from '../../shared/support-ui';
import { SignatureTouchPad } from './SignatureTouchPad';

const ESTADO_PRESTAMO_OPTIONS: Array<{ label: string; value: PrestamoKitEstado }> = [
  { label: 'Abierto', value: 'ABIERTO' },
  { label: 'Devuelto', value: 'DEVUELTO' },
  { label: 'Con observación', value: 'DEVUELTO_CON_OBSERVACION' }
];

/* ------------------------------ DevolucionKitDialog ------------------------------ */

function DevolucionKitDialog({
  visible,
  prestamo,
  onHide,
  onSaved,
  actorRol,
  toast
}: {
  visible: boolean;
  prestamo: PrestamoKitDTO | null;
  onHide: () => void;
  onSaved: (updated: PrestamoKitDTO) => void;
  actorRol: SupportRole;
  toast: React.RefObject<Toast | null>;
}) {
  const [estado, setEstado] = useState<'DEVUELTO' | 'DEVUELTO_CON_OBSERVACION'>('DEVUELTO');
  const [observacionesDevolucion, setObservacionesDevolucion] = useState('');
  const [obsError, setObsError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible) {
      setEstado('DEVUELTO');
      setObservacionesDevolucion('');
      setObsError(undefined);
      setSubmitting(false);
      setConfirmDiscard(false);
    }
  }, [visible, prestamo]);

  const isDirty = useMemo(
    () => Boolean(observacionesDevolucion.trim() || estado === 'DEVUELTO_CON_OBSERVACION'),
    [observacionesDevolucion, estado]
  );

  const validateObs = (
    nextObs?: string,
    nextEstado?: 'DEVUELTO' | 'DEVUELTO_CON_OBSERVACION'
  ): string | undefined => {
    const targetEstado = nextEstado ?? estado;
    const text = (nextObs ?? observacionesDevolucion).trim();
    if (targetEstado === 'DEVUELTO_CON_OBSERVACION' && !text) {
      return 'Debe detallar los faltantes o daños observados en la devolución.';
    }
    return undefined;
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
    if (!prestamo) return;
    const err = validateObs();
    setObsError(err);
    if (err) return;

    setSubmitting(true);
    try {
      const updated = await supportSstLoansAdapter.registrarDevolucionKit(
        prestamo.id,
        {
          estado,
          observacionesDevolucion,
          version: prestamo.version
        },
        actorRol
      );
      showSupportSuccessToast(
        toast,
        'Devolución registrada',
        `${updated.codigoPrestamo} · ${updated.estado}`
      );
      onSaved(updated);
      onHide();
    } catch (error) {
      showSupportErrorToast(toast, error, 'No se pudo registrar la devolución');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        visible={visible}
        onHide={handleRequestClose}
        header="Registrar Devolución de Kit"
        modal
        dismissableMask={false}
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[400px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              severity="secondary"
              disabled={submitting}
              onClick={handleRequestClose}
            />
            <Button
              type="submit"
              form="devolucion-kit-form"
              label="Confirmar devolución"
              icon={<PackageCheck className="mr-2 h-4 w-4" aria-hidden="true" />}
              loading={submitting}
            />
          </div>
        }
      >
        {prestamo ? (
          <form id="devolucion-kit-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3 text-xs">
              <div className="font-mono font-bold text-brand-primary">{prestamo.codigoPrestamo}</div>
              <div className="mt-1 font-medium text-gray-900">{prestamo.kitNombre}</div>
              <div className="mt-0.5 text-gray-600">
                Receptor: {prestamo.receptorNombre} ({prestamo.receptorIdentificacion})
              </div>
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="text-sm font-medium text-gray-800">
                Estado de recepción <span className="text-utility-error">*</span>
              </legend>
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex items-center gap-2">
                  <RadioButton
                    inputId="dev-ok"
                    name="devEstado"
                    value="DEVUELTO"
                    checked={estado === 'DEVUELTO'}
                    onChange={() => {
                      setEstado('DEVUELTO');
                      setObsError(validateObs(observacionesDevolucion, 'DEVUELTO'));
                    }}
                  />
                  <label htmlFor="dev-ok" className="cursor-pointer text-sm text-gray-800">
                    Devuelto completo y conforme
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioButton
                    inputId="dev-obs"
                    name="devEstado"
                    value="DEVUELTO_CON_OBSERVACION"
                    checked={estado === 'DEVUELTO_CON_OBSERVACION'}
                    onChange={() => {
                      setEstado('DEVUELTO_CON_OBSERVACION');
                      if (obsError) {
                        setObsError(validateObs(observacionesDevolucion, 'DEVUELTO_CON_OBSERVACION'));
                      }
                    }}
                  />
                  <label htmlFor="dev-obs" className="cursor-pointer text-sm text-gray-800">
                    Devuelto con observación / daño
                  </label>
                </div>
              </div>
            </fieldset>

            <SupportFormField
              id="dev-observaciones"
              label="Observaciones de devolución"
              required={estado === 'DEVUELTO_CON_OBSERVACION'}
              error={obsError}
              help={
                estado === 'DEVUELTO_CON_OBSERVACION'
                  ? 'Obligatorio describir faltantes, daños o deterioro.'
                  : 'Opcional si el kit retorna íntegro.'
              }
            >
              <InputTextarea
                id="dev-observaciones"
                value={observacionesDevolucion}
                onChange={(e) => {
                  setObservacionesDevolucion(e.target.value);
                  if (obsError) {
                    setObsError(validateObs(e.target.value, estado));
                  }
                }}
                onBlur={() => setObsError(validateObs())}
                invalid={Boolean(obsError)}
                aria-describedby={fieldDescribedBy('dev-observaciones', obsError, true)}
                rows={3}
                autoResize
                placeholder="Detalle el estado de los componentes..."
                className="w-full text-base md:text-sm"
              />
            </SupportFormField>
          </form>
        ) : null}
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

/* ------------------------------ InstrumentalLoansScreen ------------------------------ */

interface DispatchErrors {
  laboratorioId?: string;
  kitNombre?: string;
  receptorIdentificacion?: string;
  receptorNombre?: string;
  itemsChecklist?: string;
  trazoAceptacionHash?: string;
}

/**
 * SCR-021 (`/prestamos-instrumental`):
 * Terminal táctil de despacho de kits de instrumental con checklist y huella SHA-256 (RF-084).
 * Acceso RBAC exclusivo para `TECNICO` y `RESPONSABLE_LAB`.
 */
export function InstrumentalLoansScreen() {
  const toastRef = useRef<Toast | null>(null);
  const session = useMemo(() => obtenerSesionSupport('TECNICO'), []);
  const isAuthorized = session.rol === 'TECNICO' || session.rol === 'RESPONSABLE_LAB';

  /* --- Estado Terminal de Despacho --- */
  const defaultTemplate = KIT_PLANTILLAS[0];
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(defaultTemplate.id);
  const [laboratorioId, setLaboratorioId] = useState<string>(defaultTemplate.laboratorioId);
  const [kitNombre, setKitNombre] = useState<string>(defaultTemplate.nombre);
  const [receptorIdentificacion, setReceptorIdentificacion] = useState('');
  const [receptorNombre, setReceptorNombre] = useState('');
  const [itemsChecklist, setItemsChecklist] = useState<KitChecklistItemDTO[]>(
    defaultTemplate.items.map((nombre) => ({ nombre, entregado: true }))
  );
  const [trazoAceptacionHash, setTrazoAceptacionHash] = useState('');
  const [errors, setErrors] = useState<DispatchErrors>({});
  const [submitting, setSubmitting] = useState(false);

  /* --- Estado Tabla de Préstamos --- */
  const [filterEstado, setFilterEstado] = useState<PrestamoKitEstado | null>(null);
  const [prestamos, setPrestamos] = useState<PrestamoKitDTO[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<unknown>(null);
  const [selectedPrestamo, setSelectedPrestamo] = useState<PrestamoKitDTO | null>(null);
  const [devolucionOpen, setDevolucionOpen] = useState(false);
  const { setActiveRowId, rowClassName } = useOpenRowHighlight();

  const loadPrestamos = useCallback(async (signal?: AbortSignal) => {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await supportSstLoansAdapter.listarPrestamosKits(filterEstado, signal);
      setPrestamos(data);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setListError(err);
    } finally {
      setLoadingList(false);
    }
  }, [filterEstado]);

  useEffect(() => {
    if (!isAuthorized) return;
    const ctrl = new AbortController();
    void loadPrestamos(ctrl.signal);
    return () => ctrl.abort();
  }, [isAuthorized, loadPrestamos]);

  const applyTemplate = (tpl: KitPlantillaDTO) => {
    setSelectedTemplateId(tpl.id);
    setKitNombre(tpl.nombre);
    setLaboratorioId(tpl.laboratorioId);
    setItemsChecklist(tpl.items.map((nombre) => ({ nombre, entregado: true })));
    setErrors((prev) => ({
      ...prev,
      kitNombre: undefined,
      laboratorioId: undefined,
      itemsChecklist: undefined
    }));
  };

  const validateField = (field: keyof DispatchErrors, override?: unknown): string | undefined => {
    switch (field) {
      case 'laboratorioId': {
        const val = (override as string | undefined) ?? laboratorioId;
        return val ? undefined : 'Seleccione el laboratorio de origen.';
      }
      case 'kitNombre': {
        const val = ((override as string | undefined) ?? kitNombre).trim();
        return val.length >= 3 ? undefined : 'Indique el nombre del kit.';
      }
      case 'receptorIdentificacion': {
        const val = ((override as string | undefined) ?? receptorIdentificacion).trim();
        return /^[a-zA-Z0-9-]{6,15}$/.test(val)
          ? undefined
          : 'Ingrese DNI o código universitario válido (6 a 15 caracteres).';
      }
      case 'receptorNombre': {
        const val = ((override as string | undefined) ?? receptorNombre).trim();
        return val.length >= 4 ? undefined : 'Ingrese el nombre completo del receptor.';
      }
      case 'itemsChecklist': {
        const list = (override as KitChecklistItemDTO[] | undefined) ?? itemsChecklist;
        return list.some((i) => i.entregado)
          ? undefined
          : 'Marque al menos un componente entregado del kit.';
      }
      case 'trazoAceptacionHash': {
        const hash = (override as string | undefined) ?? trazoAceptacionHash;
        return /^[a-f0-9]{64}$/i.test(hash)
          ? undefined
          : 'Capture la firma táctil del receptor para generar la huella SHA-256.';
      }
    }
  };

  const handleToggleChecklistItem = (index: number, checked: boolean) => {
    const next = itemsChecklist.map((item, i) =>
      i === index ? { ...item, entregado: checked } : item
    );
    setItemsChecklist(next);
    if (errors.itemsChecklist) {
      setErrors((prev) => ({
        ...prev,
        itemsChecklist: validateField('itemsChecklist', next)
      }));
    }
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: DispatchErrors = {
      laboratorioId: validateField('laboratorioId'),
      kitNombre: validateField('kitNombre'),
      receptorIdentificacion: validateField('receptorIdentificacion'),
      receptorNombre: validateField('receptorNombre'),
      itemsChecklist: validateField('itemsChecklist'),
      trazoAceptacionHash: validateField('trazoAceptacionHash')
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const created = await supportSstLoansAdapter.despacharKit(
        {
          laboratorioId,
          receptorIdentificacion,
          receptorNombre,
          kitNombre: kitNombre.trim(),
          itemsChecklist,
          trazoAceptacionHash,
          idempotencyKey: createIdempotencyKey()
        },
        { id: session.usuarioId, nombre: session.nombre, rol: session.rol }
      );
      showSupportSuccessToast(
        toastRef,
        'Despacho registrado',
        `${created.codigoPrestamo} · ${created.receptorNombre}`
      );
      setPrestamos((prev) => [created, ...prev]);
      setReceptorIdentificacion('');
      setReceptorNombre('');
      setTrazoAceptacionHash('');
      setErrors({});
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'No se pudo registrar el despacho');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="flex flex-col gap-6">
        <SupportPageHeader
          crumbs={[{ label: 'Soporte y SST' }, { label: 'Préstamos de Instrumental' }]}
          title="Terminal de Préstamos de Kits e Instrumental"
          subtitle="Despacho y devolución de kits con checklist y firma táctil SHA-256."
          trace={`Sesión activa: ${session.nombre}`}
        />
        <SupportForbiddenPanel
          rol={session.rol}
          recurso="Préstamos de Instrumental"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Toast ref={toastRef} />

      <SupportPageHeader
        crumbs={[{ label: 'Soporte y SST' }, { label: 'Préstamos de Instrumental' }]}
        title="Terminal de Préstamos de Kits e Instrumental"
        subtitle="Despacho táctil con checklist verificado y firma criptográfica SHA-256 del receptor."
        trace={`Operador: ${session.nombre}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* ==================== COLUMNA IZQUIERDA (5 cols): Terminal de Despacho ==================== */}
        <section className="lg:col-span-5" aria-labelledby="terminal-despacho-heading">
          <Card
            className="border border-gray-200 shadow-card"
            pt={{ body: { className: 'p-5' }, content: { className: 'p-0' } }}
          >
            <div className="mb-4 flex items-center gap-2 border-b border-gray-200 pb-3">
              <ClipboardList className="h-5 w-5 text-brand-primary" aria-hidden="true" />
              <h2
                id="terminal-despacho-heading"
                className="font-heading text-lg font-bold text-brand-secondary"
              >
                Terminal de Despacho
              </h2>
            </div>

            <form onSubmit={handleDispatch} className="flex flex-col gap-4" noValidate>
              {/* Plantillas rápidas de kit */}
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-gray-800">Plantilla rápida de kit</span>
                <div className="grid grid-cols-1 gap-2">
                  {KIT_PLANTILLAS.map((tpl) => {
                    const active = selectedTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        className={`flex min-h-[44px] items-center justify-between rounded-brand border px-3 py-2 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                          active
                            ? 'border-brand-primary bg-accent-ivory font-semibold text-brand-primary'
                            : 'border-gray-200 bg-card text-gray-800 hover:bg-gray-100'
                        }`}
                      >
                        <span className="truncate pr-2">{tpl.nombre}</span>
                        <span className="shrink-0 text-xs text-gray-500 tabular-nums">
                          {tpl.items.length} ítems
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SupportFormField
                id="loan-lab"
                label="Laboratorio de despacho"
                required
                error={errors.laboratorioId}
              >
                <Dropdown
                  inputId="loan-lab"
                  value={laboratorioId}
                  options={SUPPORT_LABS}
                  optionLabel="nombre"
                  optionValue="id"
                  placeholder="Seleccione laboratorio"
                  onChange={(e) => {
                    setLaboratorioId(e.value);
                    if (errors.laboratorioId) {
                      setErrors((prev) => ({
                        ...prev,
                        laboratorioId: validateField('laboratorioId', e.value)
                      }));
                    }
                  }}
                  onBlur={() =>
                    setErrors((prev) => ({
                      ...prev,
                      laboratorioId: validateField('laboratorioId')
                    }))
                  }
                  invalid={Boolean(errors.laboratorioId)}
                  aria-describedby={fieldDescribedBy('loan-lab', errors.laboratorioId)}
                  className="w-full [&_.p-dropdown-label]:min-h-[44px] [&_.p-dropdown-label]:flex [&_.p-dropdown-label]:items-center"
                />
              </SupportFormField>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SupportFormField
                  id="loan-doc"
                  label="DNI / Código receptor"
                  required
                  error={errors.receptorIdentificacion}
                >
                  <InputText
                    id="loan-doc"
                    value={receptorIdentificacion}
                    placeholder="Ej. 2019104521"
                    onChange={(e) => {
                      setReceptorIdentificacion(e.target.value);
                      if (errors.receptorIdentificacion) {
                        setErrors((prev) => ({
                          ...prev,
                          receptorIdentificacion: validateField(
                            'receptorIdentificacion',
                            e.target.value
                          )
                        }));
                      }
                    }}
                    onBlur={() =>
                      setErrors((prev) => ({
                        ...prev,
                        receptorIdentificacion: validateField('receptorIdentificacion')
                      }))
                    }
                    invalid={Boolean(errors.receptorIdentificacion)}
                    aria-describedby={fieldDescribedBy('loan-doc', errors.receptorIdentificacion)}
                    className="w-full min-h-[44px] text-base md:text-sm"
                  />
                </SupportFormField>

                <SupportFormField
                  id="loan-nombre"
                  label="Nombre del receptor"
                  required
                  error={errors.receptorNombre}
                >
                  <InputText
                    id="loan-nombre"
                    value={receptorNombre}
                    placeholder="Apellidos y nombres"
                    onChange={(e) => {
                      setReceptorNombre(e.target.value);
                      if (errors.receptorNombre) {
                        setErrors((prev) => ({
                          ...prev,
                          receptorNombre: validateField('receptorNombre', e.target.value)
                        }));
                      }
                    }}
                    onBlur={() =>
                      setErrors((prev) => ({
                        ...prev,
                        receptorNombre: validateField('receptorNombre')
                      }))
                    }
                    invalid={Boolean(errors.receptorNombre)}
                    aria-describedby={fieldDescribedBy('loan-nombre', errors.receptorNombre)}
                    className="w-full min-h-[44px] text-base md:text-sm"
                  />
                </SupportFormField>
              </div>

              <fieldset className="flex flex-col gap-2 rounded-brand border border-gray-200 p-3">
                <legend className="px-1 text-sm font-medium text-gray-800">
                  Checklist de componentes entregados <span className="text-utility-error">*</span>
                </legend>
                <div className="flex flex-col gap-2">
                  {itemsChecklist.map((item, idx) => {
                    const checkId = `kit-item-${idx}`;
                    return (
                      <div key={item.nombre} className="flex min-h-[44px] items-center gap-2.5">
                        <Checkbox
                          inputId={checkId}
                          checked={item.entregado}
                          onChange={(e) => handleToggleChecklistItem(idx, Boolean(e.checked))}
                        />
                        <label htmlFor={checkId} className="cursor-pointer text-sm text-gray-800">
                          {item.nombre}
                        </label>
                      </div>
                    );
                  })}
                </div>
                {errors.itemsChecklist ? (
                  <small className="text-utility-error" role="alert">
                    {errors.itemsChecklist}
                  </small>
                ) : null}
              </fieldset>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-gray-800">
                  Firma de conformidad del receptor <span className="text-utility-error">*</span>
                </span>
                <SignatureTouchPad
                  valueHash={trazoAceptacionHash}
                  onChangeHash={(hash) => {
                    setTrazoAceptacionHash(hash);
                    if (errors.trazoAceptacionHash) {
                      setErrors((prev) => ({
                        ...prev,
                        trazoAceptacionHash: validateField('trazoAceptacionHash', hash)
                      }));
                    }
                  }}
                  error={errors.trazoAceptacionHash}
                  disabled={submitting}
                />
              </div>

              <Button
                type="submit"
                label="Registrar Despacho"
                icon={<Send className="mr-2 h-4 w-4" aria-hidden="true" />}
                loading={submitting}
                className="min-h-[44px] w-full"
              />
            </form>
          </Card>
        </section>

        {/* ==================== COLUMNA DERECHA (7 cols): Tabla de Préstamos ==================== */}
        <section className="lg:col-span-7 flex flex-col gap-4" aria-labelledby="prestamos-table-heading">
          <div className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-accent-ivory p-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="prestamos-table-heading"
                className="font-heading text-lg font-bold text-brand-secondary"
              >
                Préstamos de Kits
              </h2>
              <p className="text-xs text-gray-600">
                Control de entregas abiertas y recepción con verificación de estado.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Dropdown
                inputId="loan-filter-estado"
                aria-label="Filtrar préstamos por estado"
                value={filterEstado}
                options={ESTADO_PRESTAMO_OPTIONS}
                optionLabel="label"
                optionValue="value"
                placeholder="Todos los estados"
                showClear
                onChange={(e) => setFilterEstado(e.value ?? null)}
                className="w-48"
              />
              {filterEstado ? (
                <Button
                  type="button"
                  aria-label="Limpiar filtro de estado"
                  icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                  outlined
                  severity="secondary"
                  onClick={() => setFilterEstado(null)}
                  className="min-h-[44px]"
                />
              ) : null}
            </div>
          </div>

          {loadingList ? (
            <SupportTableSkeleton rows={5} columns={6} label="Cargando préstamos de kits" />
          ) : listError ? (
            <SupportErrorPanel
              error={listError}
              onRetry={() => void loadPrestamos()}
              title="Error al cargar préstamos de instrumental"
            />
          ) : prestamos.length === 0 ? (
            <SupportEmptyPanel
              variant={filterEstado ? 'no-results' : 'first-use'}
              title={
                filterEstado
                  ? 'Sin préstamos para el estado seleccionado'
                  : 'No hay préstamos de kits registrados'
              }
              description="Utilice la Terminal de Despacho para registrar la entrega de un kit con firma táctil."
            />
          ) : (
            <div className="flex h-[640px] flex-col overflow-hidden rounded-brand border border-gray-200 bg-card">
              <DataTable
                value={prestamos}
                dataKey="id"
                scrollable
                scrollHeight="flex"
                stripedRows
                size="small"
                rowClassName={rowClassName}
                emptyMessage="Sin préstamos registrados."
              >
                <Column
                  header="Código"
                  style={{ minWidth: '8.5rem' }}
                  body={(row: PrestamoKitDTO) => (
                    <div className="flex flex-col">
                      <span className="font-mono text-xs font-bold text-brand-primary">
                        {row.codigoPrestamo}
                      </span>
                      <span className="font-mono text-[11px] text-gray-500">
                        {row.laboratorioCodigo}
                      </span>
                    </div>
                  )}
                />
                <Column
                  header="Kit y receptor"
                  style={{ minWidth: '14rem' }}
                  body={(row: PrestamoKitDTO) => (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-gray-900">{row.kitNombre}</span>
                      <span className="text-xs text-gray-600">
                        {row.receptorNombre} · {row.receptorIdentificacion}
                      </span>
                    </div>
                  )}
                />
                <Column
                  header="Entrega"
                  style={{ minWidth: '9rem' }}
                  body={(row: PrestamoKitDTO) => (
                    <span className="text-xs text-gray-700 tabular-nums">
                      {formatDateTimePE(row.entregadoEn)}
                    </span>
                  )}
                />
                <Column
                  header="Estado"
                  style={{ minWidth: '9.5rem' }}
                  body={(row: PrestamoKitDTO) => <LoanStatusTag estado={row.estado} />}
                />
                <Column
                  header="Acción"
                  style={{ minWidth: '10.5rem' }}
                  body={(row: PrestamoKitDTO) =>
                    row.estado === 'ABIERTO' ? (
                      <Button
                        type="button"
                        label="Registrar devolución"
                        size="small"
                        outlined
                        onClick={() => {
                          setActiveRowId(row.id);
                          setSelectedPrestamo(row);
                          setDevolucionOpen(true);
                        }}
                        className="min-h-[44px]"
                      />
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cerrado</span>
                      </span>
                    )
                  }
                />
              </DataTable>
            </div>
          )}
        </section>
      </div>

      <DevolucionKitDialog
        visible={devolucionOpen}
        prestamo={selectedPrestamo}
        onHide={() => setDevolucionOpen(false)}
        onSaved={(updated) =>
          setPrestamos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        }
        actorRol={session.rol}
        toast={toastRef}
      />
    </div>
  );
}
