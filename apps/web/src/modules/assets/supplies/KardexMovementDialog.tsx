'use client';

/**
 * CMP-005 — KardexMovementDialog (RF-078 · CU-ACT-78).
 * Registra INGRESO | SALIDA | DEVOLUCION | AJUSTE | MERMA cumpliendo:
 *  - PEPS automático en SALIDA/MERMA (fecha_vencimiento ASC NULLS LAST, saldo > 0);
 *    cambiar de lote se permite solo con advertencia visible (queda auditado `omite_peps`).
 *  - cantidad > 0 y ≤ saldo del lote al descontar (InputNumber, 3 decimales).
 *  - motivo obligatorio en AJUSTE/MERMA (ck_kardex_motivo).
 *  - Vista previa del saldo resultante.
 * Validación onBlur → onChange tras error; isSubmitting; conserva valores ante error de red;
 * confirmación al cerrar con cambios; dismissableMask={false}; 1 botón primario.
 */
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputText } from 'primereact/inputtext';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import { confirmDialog } from 'primereact/confirmdialog';
import type { Toast } from 'primereact/toast';
import { Sparkles, TriangleAlert } from 'lucide-react';
import { createIdempotencyKey, describeError, isAdapterError } from '../adapters/adapter-core';
import {
  TIPOS_CON_MOTIVO,
  TIPOS_MOVIMIENTO,
  type InsumoConLotesDTO,
  type InsumoLoteDTO,
  type RegistrarMovimientoInput,
  type RegistrarMovimientoResultDTO,
  type SentidoAjuste,
  type TipoMovimientoKardex
} from '../adapters/supplies-kardex.types';
import { describedBy, FormField, formatDate, formatQty, showErrorToast } from '../ops-shared/components';
import { useFieldValidation, useUnsavedChangesGuard } from '../ops-shared/hooks';
import { clasificarVencimiento, ordenarPeps, restaSaldo, sugerirLotePeps, usaPeps } from './supplies-logic';
import { TIPO_MOVIMIENTO_LABEL, VencimientoTag } from './SuppliesTags';

const NUEVO_LOTE = '__NUEVO__';
const MOTIVO_MAX = 500;

type Field = 'tipo' | 'insumo' | 'lote' | 'nuevoLote' | 'cantidad' | 'motivo' | 'sentido';
const ALL_FIELDS: readonly Field[] = ['tipo', 'insumo', 'lote', 'nuevoLote', 'cantidad', 'motivo', 'sentido'];

interface FormState {
  tipo: TipoMovimientoKardex | null;
  insumoId: string | null;
  loteId: string | null;
  nuevoLoteCodigo: string;
  nuevoLoteVenc: Date | null;
  cantidad: number | null;
  motivo: string;
  sentido: SentidoAjuste | null;
}

export interface KardexMovementPreset {
  insumoId?: string;
  tipo?: TipoMovimientoKardex;
}

function initialState(insumos: readonly InsumoConLotesDTO[], preset: KardexMovementPreset | null): FormState {
  const tipo = preset?.tipo ?? null;
  const insumoId = preset?.insumoId ?? null;
  const insumo = insumos.find((i) => i.id === insumoId);
  const loteId = insumo && usaPeps(tipo) ? sugerirLotePeps(insumo.lotes)?.id ?? null : null;
  return { tipo, insumoId, loteId, nuevoLoteCodigo: '', nuevoLoteVenc: null, cantidad: null, motivo: '', sentido: null };
}

function toIsoDate(d: Date | null): string | null {
  if (!d) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function KardexMovementDialog({
  visible,
  onHide,
  laboratorioId,
  insumos,
  preset,
  onSubmit,
  onSaved,
  onStale,
  toast
}: {
  visible: boolean;
  onHide: () => void;
  laboratorioId: string;
  insumos: readonly InsumoConLotesDTO[];
  preset: KardexMovementPreset | null;
  onSubmit: (input: RegistrarMovimientoInput, idempotencyKey: string) => Promise<RegistrarMovimientoResultDTO>;
  onSaved: (result: RegistrarMovimientoResultDTO) => void;
  /** 409: los saldos cambiaron; el padre recarga insumos. */
  onStale: () => void;
  toast: React.RefObject<Toast | null>;
}) {
  const baseId = useId();
  const ids = {
    tipo: `${baseId}-tipo`,
    insumo: `${baseId}-insumo`,
    lote: `${baseId}-lote`,
    nuevoLote: `${baseId}-nuevo-lote`,
    nuevoVenc: `${baseId}-nuevo-venc`,
    cantidad: `${baseId}-cantidad`,
    motivo: `${baseId}-motivo`,
    sentido: `${baseId}-sentido`
  };
  const [form, setForm] = useState<FormState>(() => initialState(insumos, preset));
  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const idemKeyRef = useRef<string | null>(null);

  useUnsavedChangesGuard(visible && isDirty);

  // Reinicia el formulario cada vez que se abre (con el preset recibido).
  useEffect(() => {
    if (visible) {
      setForm(initialState(insumos, preset));
      setIsDirty(false);
      setServerError(null);
      setServerFieldErrors({});
      idemKeyRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const insumo = useMemo(() => insumos.find((i) => i.id === form.insumoId) ?? null, [insumos, form.insumoId]);
  const lotesPeps = useMemo(() => (insumo ? ordenarPeps(insumo.lotes) : []), [insumo]);
  const lotePeps = useMemo(() => (insumo ? sugerirLotePeps(insumo.lotes) : null), [insumo]);
  const esNuevoLote = form.tipo === 'INGRESO' && form.loteId === NUEVO_LOTE;
  const lote: InsumoLoteDTO | null = useMemo(
    () => (esNuevoLote ? null : lotesPeps.find((l) => l.id === form.loteId) ?? null),
    [esNuevoLote, lotesPeps, form.loteId]
  );
  const descuenta = restaSaldo(form.tipo, form.sentido);
  const requiereMotivo = form.tipo !== null && TIPOS_CON_MOTIVO.includes(form.tipo);
  const omitePeps = usaPeps(form.tipo) && lotePeps !== null && lote !== null && lote.id !== lotePeps.id;
  const saldoAnterior = esNuevoLote ? 0 : lote?.saldo ?? null;
  const saldoResultante =
    saldoAnterior !== null && form.cantidad !== null && form.cantidad > 0
      ? Math.round((descuenta ? saldoAnterior - form.cantidad : saldoAnterior + form.cantidad) * 1000) / 1000
      : null;

  const validate = (field: Field): string | null => {
    switch (field) {
      case 'tipo':
        return form.tipo ? null : 'Seleccione el tipo de movimiento.';
      case 'insumo':
        return form.insumoId ? null : 'Seleccione el insumo.';
      case 'lote':
        if (!form.tipo || !form.insumoId) return null;
        if (!form.loteId) return form.tipo === 'INGRESO' ? 'Seleccione un lote existente o «Nuevo lote».' : 'Seleccione el lote.';
        if (descuenta && lote && lote.saldo <= 0) return 'El lote no tiene saldo disponible.';
        return null;
      case 'nuevoLote':
        if (!esNuevoLote) return null;
        if (!form.nuevoLoteCodigo.trim()) return 'Ingrese el código del lote nuevo.';
        if (form.nuevoLoteCodigo.trim().length > 40) return 'Máximo 40 caracteres.';
        if (insumo?.lotes.some((l) => l.lote_codigo === form.nuevoLoteCodigo.trim().toUpperCase())) {
          return 'Ese código de lote ya existe para el insumo.';
        }
        return null;
      case 'cantidad':
        if (form.cantidad === null) return 'Ingrese la cantidad.';
        if (!(form.cantidad > 0)) return 'La cantidad debe ser mayor que cero.';
        if (descuenta && lote && form.cantidad > lote.saldo) {
          return `No puede superar el saldo del lote (${formatQty(lote.saldo)} ${insumo?.unidad_medida ?? ''}).`;
        }
        return null;
      case 'motivo':
        if (!requiereMotivo) return null;
        if (!form.motivo.trim()) return 'El motivo es obligatorio para AJUSTE y MERMA.';
        if (form.motivo.trim().length < 10) return 'Describa el motivo con al menos 10 caracteres.';
        return null;
      case 'sentido':
        return form.tipo === 'AJUSTE' && !form.sentido ? 'Indique si el ajuste incrementa o disminuye el saldo.' : null;
      default:
        return null;
    }
  };
  const { errors, onBlur, onChangeRevalidate, validateAll, reset } = useFieldValidation<Field>(validate);

  // Re-valida tras cada cambio de valor (solo los campos que ya mostraron error).
  useEffect(() => {
    for (const f of ALL_FIELDS) onChangeRevalidate(f);
  }, [form, onChangeRevalidate]);

  const update = (patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
    idemKeyRef.current = null; // nuevo intento lógico
    setServerFieldErrors({});
  };

  const fieldError = (f: Field) => errors[f] ?? serverFieldErrors[f];

  const handleTipo = (tipo: TipoMovimientoKardex) => {
    const patch: Partial<FormState> = { tipo, sentido: tipo === 'AJUSTE' ? form.sentido : null };
    if (usaPeps(tipo) && insumo) patch.loteId = sugerirLotePeps(insumo.lotes)?.id ?? null;
    else if (tipo !== 'INGRESO' && form.loteId === NUEVO_LOTE) patch.loteId = null;
    if (!TIPOS_CON_MOTIVO.includes(tipo)) patch.motivo = form.motivo;
    update(patch);
  };

  const handleInsumo = (insumoId: string) => {
    const next = insumos.find((i) => i.id === insumoId);
    update({
      insumoId,
      loteId: next && usaPeps(form.tipo) ? sugerirLotePeps(next.lotes)?.id ?? null : null,
      nuevoLoteCodigo: '',
      nuevoLoteVenc: null
    });
  };

  const requestClose = () => {
    if (isSubmitting) return;
    if (!isDirty) {
      reset();
      onHide();
      return;
    }
    confirmDialog({
      header: 'Descartar el movimiento',
      message: 'Hay datos sin guardar en el registro de movimiento. ¿Desea descartarlos?',
      icon: <TriangleAlert className="h-6 w-6 text-utility-warning" aria-hidden="true" />,
      acceptLabel: 'Descartar cambios',
      rejectLabel: 'Seguir editando',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: () => {
        reset();
        setIsDirty(false);
        onHide();
      }
    });
  };

  const submit = async () => {
    setServerError(null);
    if (!validateAll(ALL_FIELDS) || !form.tipo || !form.insumoId || form.cantidad === null) return;
    const input: RegistrarMovimientoInput = {
      laboratorio_id: laboratorioId,
      insumo_id: form.insumoId,
      tipo_movimiento: form.tipo,
      lote_id: esNuevoLote ? null : form.loteId,
      lote_version: esNuevoLote ? null : lote?.version ?? null,
      nuevo_lote: esNuevoLote
        ? { lote_codigo: form.nuevoLoteCodigo.trim().toUpperCase(), fecha_vencimiento: toIsoDate(form.nuevoLoteVenc) }
        : null,
      cantidad: form.cantidad,
      motivo: requiereMotivo ? form.motivo.trim() : form.motivo.trim() || null,
      sentido_ajuste: form.tipo === 'AJUSTE' ? form.sentido : null,
      omite_peps: omitePeps
    };
    idemKeyRef.current ??= createIdempotencyKey();
    setIsSubmitting(true);
    try {
      const result = await onSubmit(input, idemKeyRef.current);
      setIsDirty(false);
      reset();
      onSaved(result);
    } catch (error) {
      // Se conservan todos los valores del formulario.
      setServerError(error);
      showErrorToast(toast, error, 'No se registró el movimiento');
      if (isAdapterError(error)) {
        const map: Record<string, Field> = { cantidad: 'cantidad', motivo: 'motivo', lote_id: 'lote', insumo_id: 'insumo', nuevo_lote_codigo: 'nuevoLote' };
        const f = error.field ? map[error.field] : undefined;
        if (f && error.status === 422) setServerFieldErrors({ [f]: error.message });
        if (error.status === 409) onStale();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const loteOptions = useMemo(() => {
    const opts = lotesPeps.map((l) => ({ ...l, disabled: restaSaldo(form.tipo, form.sentido) && l.saldo <= 0 }));
    if (form.tipo === 'INGRESO') {
      return [{ id: NUEVO_LOTE, lote_codigo: '+ Nuevo lote', fecha_vencimiento: null, saldo: 0, disabled: false } as const, ...opts];
    }
    return opts;
  }, [lotesPeps, form.tipo, form.sentido]);

  const loteTemplate = (opt: (typeof loteOptions)[number] | null) => {
    if (!opt) return <span className="text-gray-500">Seleccione el lote</span>;
    if (opt.id === NUEVO_LOTE) return <span className="font-medium text-brand-primary">+ Nuevo lote</span>;
    const esPeps = usaPeps(form.tipo) && lotePeps?.id === opt.id;
    return (
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium tabular-nums">{opt.lote_codigo}</span>
        <span className="text-xs text-gray-600 tabular-nums">Vence: {formatDate(opt.fecha_vencimiento)}</span>
        <span className="ml-auto text-xs tabular-nums">
          Saldo {formatQty(opt.saldo)} {insumo?.unidad_medida}
        </span>
        {esPeps ? <Tag severity="info" value="PEPS" icon={<Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />} /> : null}
      </div>
    );
  };

  const footer = (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
      <Button type="button" label="Cancelar" text severity="secondary" onClick={requestClose} disabled={isSubmitting} />
      <Button type="button" label="Registrar movimiento" onClick={() => void submit()} loading={isSubmitting} disabled={isSubmitting} />
    </div>
  );

  return (
    <Dialog
      visible={visible}
      onHide={requestClose}
      header="Registrar movimiento de Kardex"
      footer={footer}
      dismissableMask={false}
      closeOnEscape={!isSubmitting}
      closable={!isSubmitting}
      modal
      draggable={false}
      resizable={false}
      focusOnShow
      className="w-[95vw] max-w-[560px]"
      contentClassName="max-h-[75vh]"
      ariaCloseIconLabel="Cerrar"
    >
      <form
        className="flex flex-col gap-4"
        noValidate
        aria-busy={isSubmitting}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <p className="text-sm text-gray-600">
          El Kardex es <strong>append-only</strong>: los movimientos registrados no se editan ni eliminan. Para corregir, registre un{' '}
          <strong>AJUSTE</strong> o una <strong>MERMA</strong> con motivo.
        </p>

        {serverError && !(isAdapterError(serverError) && serverError.status === 422 && serverError.field) ? (
          <Message
            severity="error"
            className="w-full justify-start"
            content={
              <div role="alert" className="text-sm">
                <p className="font-semibold">{describeError(serverError).summary}: {describeError(serverError).detail}</p>
                {describeError(serverError).traceId ? (
                  <p className="text-xs tabular-nums">correlationId: <code>{describeError(serverError).traceId}</code></p>
                ) : null}
                <p className="text-xs">Sus datos se conservaron; puede reintentar.</p>
              </div>
            }
          />
        ) : null}

        <FormField id={ids.tipo} label="Tipo de movimiento" required error={fieldError('tipo')}>
          <Dropdown
            inputId={ids.tipo}
            value={form.tipo}
            options={TIPOS_MOVIMIENTO.map((t) => ({ label: TIPO_MOVIMIENTO_LABEL[t], value: t }))}
            onChange={(e) => handleTipo(e.value as TipoMovimientoKardex)}
            onBlur={() => onBlur('tipo')}
            placeholder="Seleccione el tipo"
            invalid={!!fieldError('tipo')}
            aria-describedby={describedBy(ids.tipo, fieldError('tipo'))}
            className="w-full min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
            disabled={isSubmitting}
          />
        </FormField>

        <FormField id={ids.insumo} label="Insumo" required error={fieldError('insumo')}>
          <Dropdown
            inputId={ids.insumo}
            value={form.insumoId}
            options={insumos.map((i) => ({ label: `${i.codigo} — ${i.nombre}`, value: i.id }))}
            onChange={(e) => handleInsumo(e.value as string)}
            onBlur={() => onBlur('insumo')}
            filter
            filterBy="label"
            emptyFilterMessage="Ningún insumo coincide"
            emptyMessage="Sin insumos en este laboratorio"
            placeholder="Busque por código o nombre"
            invalid={!!fieldError('insumo')}
            aria-describedby={describedBy(ids.insumo, fieldError('insumo'))}
            className="w-full min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
            panelClassName="max-w-[90vw]"
            disabled={isSubmitting}
          />
        </FormField>

        {form.tipo === 'AJUSTE' ? (
          <FormField id={ids.sentido} label="Sentido del ajuste" required error={fieldError('sentido')}>
            <Dropdown
              inputId={ids.sentido}
              value={form.sentido}
              options={[
                { label: 'Incremento (sobrante de inventario)', value: 'INCREMENTO' },
                { label: 'Disminución (faltante de inventario)', value: 'DISMINUCION' }
              ]}
              onChange={(e) => update({ sentido: e.value as SentidoAjuste })}
              onBlur={() => onBlur('sentido')}
              placeholder="Seleccione"
              invalid={!!fieldError('sentido')}
              aria-describedby={describedBy(ids.sentido, fieldError('sentido'))}
              className="w-full min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
              disabled={isSubmitting}
            />
          </FormField>
        ) : null}

        <FormField
          id={ids.lote}
          label={usaPeps(form.tipo) ? 'Lote (orden PEPS)' : 'Lote'}
          required
          error={fieldError('lote')}
          help={!insumo ? 'Seleccione primero el insumo.' : usaPeps(form.tipo) ? 'Se sugiere el lote con vencimiento más próximo y saldo disponible.' : undefined}
        >
          <Dropdown
            inputId={ids.lote}
            value={form.loteId}
            options={loteOptions}
            optionValue="id"
            optionLabel="lote_codigo"
            optionDisabled="disabled"
            itemTemplate={loteTemplate}
            valueTemplate={(opt) => loteTemplate(opt as (typeof loteOptions)[number] | null)}
            onChange={(e) => update({ loteId: e.value as string })}
            onBlur={() => onBlur('lote')}
            placeholder="Seleccione el lote"
            emptyMessage="El insumo no tiene lotes"
            invalid={!!fieldError('lote')}
            aria-describedby={describedBy(ids.lote, fieldError('lote'), !insumo || usaPeps(form.tipo))}
            className="w-full min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
            panelClassName="max-w-[90vw]"
            disabled={isSubmitting || !insumo}
          />
        </FormField>

        {usaPeps(form.tipo) && lotePeps && lote?.id === lotePeps.id ? (
          <Message
            severity="info"
            className="w-full justify-start"
            content={
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  <strong>Lote PEPS sugerido:</strong> {lotePeps.lote_codigo} · vence {formatDate(lotePeps.fecha_vencimiento)}
                </span>
                {clasificarVencimiento(lotePeps.fecha_vencimiento) !== 'VIGENTE' ? (
                  <VencimientoTag estado={clasificarVencimiento(lotePeps.fecha_vencimiento)} fecha={lotePeps.fecha_vencimiento} />
                ) : null}
              </div>
            }
          />
        ) : null}
        {usaPeps(form.tipo) && insumo && !lotePeps ? (
          <Message severity="warn" text="El insumo no tiene lotes con saldo disponible; no es posible registrar la salida." className="w-full justify-start" />
        ) : null}
        {omitePeps && lotePeps ? (
          <Message
            severity="warn"
            className="w-full justify-start"
            content={
              <div role="alert" className="flex items-start gap-2 text-sm">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Está omitiendo el orden PEPS.</strong> El lote {lotePeps.lote_codigo} vence antes ({formatDate(lotePeps.fecha_vencimiento)}). La
                  excepción quedará registrada en la auditoría del movimiento.
                </span>
              </div>
            }
          />
        ) : null}

        {esNuevoLote ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id={ids.nuevoLote} label="Código del lote nuevo" required error={fieldError('nuevoLote')}>
              <InputText
                id={ids.nuevoLote}
                value={form.nuevoLoteCodigo}
                onChange={(e) => update({ nuevoLoteCodigo: e.target.value.toUpperCase() })}
                onBlur={() => onBlur('nuevoLote')}
                maxLength={40}
                autoComplete="off"
                invalid={!!fieldError('nuevoLote')}
                aria-invalid={!!fieldError('nuevoLote')}
                aria-describedby={describedBy(ids.nuevoLote, fieldError('nuevoLote'))}
                className="min-h-[44px] w-full text-base md:text-sm"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField id={ids.nuevoVenc} label="Fecha de vencimiento" help="Déjela vacía si el insumo no vence.">
              <Calendar
                inputId={ids.nuevoVenc}
                value={form.nuevoLoteVenc}
                onChange={(e) => update({ nuevoLoteVenc: (e.value as Date | null) ?? null })}
                dateFormat="dd/mm/yy"
                showIcon
                showButtonBar
                appendTo="self"
                aria-describedby={`${ids.nuevoVenc}-help`}
                className="w-full"
                inputClassName="min-h-[44px] text-base md:text-sm"
                disabled={isSubmitting}
              />
            </FormField>
          </div>
        ) : null}

        <FormField
          id={ids.cantidad}
          label={`Cantidad${insumo ? ` (${insumo.unidad_medida})` : ''}`}
          required
          error={fieldError('cantidad')}
          help={descuenta && lote ? `Máximo disponible: ${formatQty(lote.saldo)} ${insumo?.unidad_medida ?? ''}` : 'Hasta 3 decimales.'}
        >
          <InputNumber
            inputId={ids.cantidad}
            value={form.cantidad}
            onValueChange={(e) => update({ cantidad: e.value ?? null })}
            onBlur={() => onBlur('cantidad')}
            mode="decimal"
            locale="es-PE"
            minFractionDigits={0}
            maxFractionDigits={3}
            min={0}
            max={descuenta && lote ? lote.saldo : 999_999_999.999}
            suffix={insumo ? ` ${insumo.unidad_medida}` : undefined}
            invalid={!!fieldError('cantidad')}
            aria-describedby={describedBy(ids.cantidad, fieldError('cantidad'), true)}
            className="w-full"
            inputClassName="min-h-[44px] w-full text-right tabular-nums text-base md:text-sm"
            disabled={isSubmitting}
          />
        </FormField>

        <FormField
          id={ids.motivo}
          label={requiereMotivo ? 'Motivo' : 'Motivo u observación (opcional)'}
          required={requiereMotivo}
          error={fieldError('motivo')}
          help={`${form.motivo.length}/${MOTIVO_MAX} caracteres${requiereMotivo ? ' · obligatorio en AJUSTE y MERMA' : ''}`}
        >
          <InputTextarea
            id={ids.motivo}
            value={form.motivo}
            onChange={(e) => update({ motivo: e.target.value.slice(0, MOTIVO_MAX) })}
            onBlur={() => onBlur('motivo')}
            rows={3}
            autoResize
            invalid={!!fieldError('motivo')}
            aria-invalid={!!fieldError('motivo')}
            aria-required={requiereMotivo}
            aria-describedby={describedBy(ids.motivo, fieldError('motivo'), true)}
            className="w-full text-base md:text-sm"
            disabled={isSubmitting}
          />
        </FormField>

        <section aria-live="polite" className="rounded-brand border border-gray-200 bg-accent-ivory p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-600">Vista previa del saldo del lote</h3>
          {saldoAnterior !== null && insumo ? (
            <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-xs text-gray-600">Saldo actual</dt>
                <dd className="text-right font-medium tabular-nums whitespace-nowrap">
                  {formatQty(saldoAnterior)} {insumo.unidad_medida}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-600">{descuenta ? 'Descuenta' : 'Suma'}</dt>
                <dd className="text-right font-medium tabular-nums whitespace-nowrap">
                  {form.cantidad !== null ? `${descuenta ? '−' : '+'}${formatQty(form.cantidad)}` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-600">Saldo resultante</dt>
                <dd
                  className={`text-right font-bold tabular-nums whitespace-nowrap ${saldoResultante !== null && saldoResultante < 0 ? 'text-utility-error' : 'text-gray-900'}`}
                >
                  {saldoResultante !== null ? `${formatQty(saldoResultante)} ${insumo.unidad_medida}` : '—'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-1 text-sm text-gray-600">Seleccione insumo y lote para calcular el saldo resultante.</p>
          )}
        </section>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Dialog>
  );
}
