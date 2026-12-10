'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * Grupos de campos reutilizables del formulario de activo — SCR-008 / SCR-010.
 *  - CategoryField        → CMP-003 (RF-011, RN-ACT-12: Tag "Serie obligatoria").
 *  - DescriptiveFields    → marca / modelo / serie normalizada (RF-007, RF-011).
 *  - LocationFields       → CMP-004 (RF-013, cascada laboratorio → puesto).
 *  - DynamicSpecsFields   → CMP-005 (RF-012, RF-060, render desde EsquemaAtributosDTO).
 */
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import { useMemo } from 'react';
import { describeError } from '../../adapters/adapter-core';
import type { AtributoEsquemaDTO } from '../../adapters/assets.adapter';
import { FormField, GRID_2, INPUT_CLASS } from './FormField';
import type { AssetFormController } from './useAssetForm';
import { MAX_POSICION, MAX_SERIE, esSinSerie } from './validators';

interface FieldsProps {
  form: AssetFormController;
  disabled?: boolean;
}

/* ------------------------------- CMP-003 ------------------------------- */

export function CategoryField({ form, disabled, categorias }: FieldsProps & { categorias: { codigo: string; nombre: string; requiere_serie: boolean }[] }) {
  const err = form.errorOf('categoria');
  return (
    <FormField
      id="asset-categoria"
      label="Categoría oficial"
      required
      error={err}
      labelExtra={
        form.categoria ? (
          form.categoria.requiere_serie ? (
            <Tag value="Serie obligatoria" severity="warning" icon={primeIcon('pi pi-barcode')} />
          ) : (
            <Tag value="Serie opcional" severity="secondary" icon={primeIcon('pi pi-barcode')} />
          )
        ) : null
      }
      help="Catálogo oficial de 12 categorías (RF-011). Define si el número de serie es obligatorio."
    >
      {(a11y) => (
        <Dropdown
          inputId={a11y.id}
          value={form.values.categoria}
          options={categorias}
          optionLabel="nombre"
          optionValue="codigo"
          placeholder="Selecciona una categoría"
          onChange={(e) => form.setField('categoria', (e.value as string | null) ?? null)}
          onBlur={() => form.blur('categoria')}
          invalid={a11y['aria-invalid']}
          aria-invalid={a11y['aria-invalid']}
          aria-describedby={a11y['aria-describedby']}
          disabled={disabled}
          className="w-full min-h-11"
        />
      )}
    </FormField>
  );
}

/* ---------------------------- Marca / modelo / serie ---------------------------- */

export function DescriptiveFields({ form, disabled }: FieldsProps) {
  const serieObligatoria = Boolean(form.categoria?.requiere_serie);
  const sinSerie = form.values.numero_serie.trim() !== '' && esSinSerie(form.values.numero_serie);
  return (
    <div className={GRID_2}>
      <FormField id="asset-marca" label="Marca" required error={form.errorOf('marca')}>
        {(a11y) => (
          <InputText
            {...a11y}
            value={form.values.marca}
            maxLength={50}
            autoComplete="off"
            placeholder="Ej. Lenovo"
            onChange={(e) => form.setField('marca', e.target.value)}
            onBlur={() => form.blur('marca')}
            invalid={a11y['aria-invalid']}
            disabled={disabled}
            className={INPUT_CLASS}
          />
        )}
      </FormField>
      <FormField id="asset-modelo" label="Modelo" required error={form.errorOf('modelo')}>
        {(a11y) => (
          <InputText
            {...a11y}
            value={form.values.modelo}
            maxLength={50}
            autoComplete="off"
            placeholder="Ej. ThinkCentre M70q Gen 4"
            onChange={(e) => form.setField('modelo', e.target.value)}
            onBlur={() => form.blur('modelo')}
            invalid={a11y['aria-invalid']}
            disabled={disabled}
            className={INPUT_CLASS}
          />
        )}
      </FormField>
      <FormField
        id="asset-serie"
        label="Número de serie"
        required={serieObligatoria}
        error={form.errorOf('numero_serie')}
        className="md:col-span-2"
        help={
          sinSerie && !serieObligatoria
            ? 'Se registrará como bien sin número de serie.'
            : 'Si el bien no tiene serie, escribe "S/N" o "N/A": se normaliza como sin serie (solo en categorías que no la exigen).'
        }
      >
        {(a11y) => (
          <InputText
            {...a11y}
            value={form.values.numero_serie}
            maxLength={MAX_SERIE}
            autoComplete="off"
            placeholder={serieObligatoria ? 'Serie del fabricante' : 'Serie del fabricante o S/N'}
            onChange={(e) => form.setField('numero_serie', e.target.value)}
            onBlur={() => form.blur('numero_serie')}
            invalid={a11y['aria-invalid']}
            disabled={disabled}
            className={INPUT_CLASS}
          />
        )}
      </FormField>
    </div>
  );
}

/* ------------------------------- CMP-004 ------------------------------- */

export function LocationFields({
  form,
  disabled,
  laboratorios
}: FieldsProps & { laboratorios: { id: string; codigo_sala: string; nombre_lab: string; pabellon: string }[] }) {
  const { cascada } = form;
  const labOptions = useMemo(
    () => laboratorios.map((l) => ({ value: l.id, label: `${l.codigo_sala} — ${l.nombre_lab}`, pabellon: l.pabellon })),
    [laboratorios]
  );
  const puestoOptions = useMemo(
    () => cascada.puestos.map((p) => ({ value: p.id, label: p.codigo_puesto })),
    [cascada.puestos]
  );
  const puestosMsg = !form.values.laboratorio_id
    ? 'Primero selecciona el laboratorio.'
    : cascada.loadingPuestos
      ? 'Cargando puestos de la sala…'
      : `${cascada.puestos.length} puestos disponibles en la sala.`;

  return (
    <div className="flex flex-col gap-4">
      <div className={GRID_2}>
        <FormField
          id="asset-laboratorio"
          label="Laboratorio / sala"
          required
          error={form.errorOf('laboratorio_id')}
          help="Solo se listan las salas de tu ámbito institucional (RBAC)."
        >
          {(a11y) => (
            <Dropdown
              inputId={a11y.id}
              value={form.values.laboratorio_id}
              options={labOptions}
              optionLabel="label"
              optionValue="value"
              filter
              filterPlaceholder="Buscar sala"
              emptyFilterMessage="Sin salas que coincidan"
              placeholder="Selecciona un laboratorio"
              itemTemplate={(o: { label: string; pabellon: string }) => (
                <div className="flex min-w-0 flex-col">
                  <span className="truncate">{o.label}</span>
                  <span className="text-xs text-muted-foreground">{o.pabellon}</span>
                </div>
              )}
              onChange={(e) => form.setField('laboratorio_id', (e.value as string | null) ?? null)}
              onBlur={() => form.blur('laboratorio_id')}
              invalid={a11y['aria-invalid']}
              aria-invalid={a11y['aria-invalid']}
              aria-describedby={a11y['aria-describedby']}
              disabled={disabled}
              className="w-full min-h-11"
              panelClassName="max-w-[calc(100vw-2rem)]"
            />
          )}
        </FormField>
        <FormField id="asset-puesto" label="Puesto de trabajo" help={<span aria-live="polite">{puestosMsg}</span>}>
          {(a11y) => (
            <Dropdown
              inputId={a11y.id}
              value={form.values.puesto_id}
              options={puestoOptions}
              optionLabel="label"
              optionValue="value"
              filter
              showClear
              filterPlaceholder="Buscar puesto"
              emptyMessage="La sala no tiene puestos registrados"
              emptyFilterMessage="Sin puestos que coincidan"
              placeholder={cascada.loadingPuestos ? 'Cargando…' : 'Sin puesto (opcional)'}
              onChange={(e) => form.setField('puesto_id', (e.value as string | null) ?? null)}
              aria-describedby={a11y['aria-describedby']}
              disabled={disabled || !form.values.laboratorio_id || cascada.loadingPuestos}
              className="w-full min-h-11"
            />
          )}
        </FormField>
      </div>
      {cascada.errorPuestos ? (
        <Message
          severity="warn"
          className="w-full justify-start"
          content={
            <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <span>No se pudieron cargar los puestos: {describeError(cascada.errorPuestos).detail}</span>
              <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} text size="small" onClick={cascada.retry} />
            </div>
          }
        />
      ) : null}
      <FormField id="asset-posicion" label="Posición física" error={form.errorOf('posicion_fisica')}>
        {(a11y) => (
          <InputText
            {...a11y}
            value={form.values.posicion_fisica}
            maxLength={MAX_POSICION}
            autoComplete="off"
            placeholder="Ej. Rack 2, Mesa B"
            onChange={(e) => form.setField('posicion_fisica', e.target.value)}
            onBlur={() => form.blur('posicion_fisica')}
            invalid={a11y['aria-invalid']}
            disabled={disabled}
            className={INPUT_CLASS}
          />
        )}
      </FormField>
    </div>
  );
}

/* ------------------------------- CMP-005 ------------------------------- */

function SpecInput({ attr, form, disabled }: FieldsProps & { attr: AtributoEsquemaDTO }) {
  const id = `asset-spec-${attr.clave}`;
  const value = form.specs[attr.clave];
  const err = form.specErrorOf(attr.clave);
  const help =
    attr.tipo === 'numero' && (attr.minimo !== undefined || attr.maximo !== undefined)
      ? `Rango permitido: ${attr.minimo ?? '—'} a ${attr.maximo ?? '—'}${attr.unidad ? ` ${attr.unidad}` : ''}.`
      : attr.patron
        ? (attr.mensaje_patron ?? 'Debe cumplir el formato definido por el esquema.')
        : attr.sensible
          ? 'Dato sensible: no se muestra en la ficha pública del QR.'
          : undefined;

  return (
    <FormField id={id} label={attr.etiqueta} required={attr.requerido} error={err} help={help}>
      {(a11y) => {
        if (attr.tipo === 'numero') {
          return (
            <InputNumber
              inputId={a11y.id}
              value={typeof value === 'number' ? value : value ? Number(value) : null}
              onValueChange={(e) => form.setSpec(attr.clave, e.value ?? null)}
              onBlur={() => form.blurSpec(attr.clave)}
              min={attr.minimo}
              max={attr.maximo}
              suffix={attr.unidad ? ` ${attr.unidad}` : undefined}
              useGrouping={false}
              maxFractionDigits={2}
              invalid={a11y['aria-invalid']}
              aria-invalid={a11y['aria-invalid']}
              aria-describedby={a11y['aria-describedby']}
              disabled={disabled}
              className="w-full"
              inputClassName={INPUT_CLASS}
            />
          );
        }
        if (attr.tipo === 'opcion') {
          return (
            <Dropdown
              inputId={a11y.id}
              value={value ?? null}
              options={attr.opciones ?? []}
              placeholder="Selecciona"
              showClear={!attr.requerido}
              onChange={(e) => form.setSpec(attr.clave, (e.value as string | null) ?? null)}
              onBlur={() => form.blurSpec(attr.clave)}
              invalid={a11y['aria-invalid']}
              aria-invalid={a11y['aria-invalid']}
              aria-describedby={a11y['aria-describedby']}
              disabled={disabled}
              className="w-full min-h-11"
            />
          );
        }
        return (
          <InputText
            {...a11y}
            value={value === null || value === undefined ? '' : String(value)}
            autoComplete="off"
            onChange={(e) => form.setSpec(attr.clave, e.target.value)}
            onBlur={() => form.blurSpec(attr.clave)}
            invalid={a11y['aria-invalid']}
            disabled={disabled}
            className={INPUT_CLASS}
          />
        );
      }}
    </FormField>
  );
}

export function DynamicSpecsFields({ form, disabled }: FieldsProps) {
  const { cascada } = form;
  if (!form.values.laboratorio_id) {
    return (
      <Message
        severity="info"
        className="w-full justify-start"
        text="Selecciona un laboratorio para cargar la ficha técnica de su tipología (RF-060)."
      />
    );
  }
  if (cascada.loadingEsquema && !cascada.esquema) {
    return (
      <div className={GRID_2} aria-busy="true" aria-label="Cargando esquema técnico">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton width="40%" height="1rem" />
            <Skeleton height="2.75rem" />
          </div>
        ))}
      </div>
    );
  }
  if (cascada.errorEsquema || !cascada.esquema) {
    const info = describeError(cascada.errorEsquema);
    return (
      <Message
        severity="error"
        className="w-full justify-start"
        content={
          <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <span>
              {info.summary}: no se pudo cargar el esquema técnico. {info.detail}
              {info.traceId ? ` (traceId ${info.traceId})` : ''}
            </span>
            <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} text size="small" onClick={cascada.retry} />
          </div>
        }
      />
    );
  }
  const { esquema } = cascada;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Tag value={`Esquema ${esquema.tipo_laboratorio} v${esquema.version_esquema}`} severity="info" icon={primeIcon('pi pi-sitemap')} />
        <span className="text-sm text-muted-foreground">{esquema.atributos.length} atributos</span>
      </div>
      {esquema.atributos.length === 0 ? (
        <p className="text-sm text-muted-foreground">El esquema vigente no define atributos técnicos.</p>
      ) : (
        <div className={GRID_2}>
          {esquema.atributos.map((attr) => (
            <SpecInput key={attr.clave} attr={attr} form={form} disabled={disabled} />
          ))}
        </div>
      )}
    </div>
  );
}
