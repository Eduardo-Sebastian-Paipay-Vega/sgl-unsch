'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-007 · `/activos` · RF-016, RF-017 · CMP-002 MulticriteriaFilterBar
 * Búsqueda libre (debounce 300 ms en la pantalla) + filtros `laboratorio_id`,
 * `categorias` y los 3 ejes de estado + chips de filtros activos + "Limpiar filtros".
 * Escritorio: fila compacta (controles h-8). Móvil (<768px): búsqueda visible y
 * resto de filtros en `Accordion` colapsable, controles ≥44px y `text-base`.
 */
import React from 'react';
import { Accordion, AccordionTab } from 'primereact/accordion';
import { Button } from 'primereact/button';
import { Chip } from 'primereact/chip';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { MultiSelect } from 'primereact/multiselect';
import type { CategoriaDTO, LaboratorioDTO } from '../../adapters/assets.adapter';
import {
  CONDICION_OPCIONES,
  CONDICION_VISUAL,
  DISPONIBILIDAD_OPCIONES,
  DISPONIBILIDAD_VISUAL,
  EJE_LABEL,
  SITUACION_OPCIONES,
  SITUACION_VISUAL
} from '../../lib/asset-state';
import { MAX_QUERY_LENGTH, hasActiveFilters, type InventoryFilters } from './inventory-query';

export interface InventoryFilterBarProps {
  /** Filtros aplicados (el texto `q` aplicado llega tras el debounce). */
  filters: InventoryFilters;
  /** Texto de búsqueda en edición (sin debounce). */
  searchText: string;
  onSearchTextChange: (value: string) => void;
  onChange: (patch: Partial<InventoryFilters>) => void;
  onClear: () => void;
  laboratorios: LaboratorioDTO[];
  categorias: CategoriaDTO[];
  catalogsLoading: boolean;
  isMobile: boolean;
}

/** Controles compactos en escritorio (32px) y táctiles en móvil (≥44px, ≥16px). */
const CONTROL = 'w-full min-h-11 text-base md:min-h-0 md:h-8 md:text-sm';
const SELECT_COMPACT =
  'w-full min-h-11 text-base md:min-h-8 md:text-sm md:[&_.p-dropdown-label]:py-1 md:[&_.p-multiselect-label]:py-1 md:[&_.p-dropdown-trigger]:w-8 md:[&_.p-multiselect-trigger]:w-8 [&_.p-dropdown-label]:flex [&_.p-dropdown-label]:items-center';
const LABEL = 'text-xs font-semibold text-muted-foreground';

export function InventoryFilterBar({
  filters,
  searchText,
  onSearchTextChange,
  onChange,
  onClear,
  laboratorios,
  categorias,
  catalogsLoading,
  isMobile
}: InventoryFilterBarProps) {
  const active = hasActiveFilters(filters) || searchText.trim() !== '';
  const activeCount =
    (filters.laboratorio_id ? 1 : 0) +
    filters.categorias.length +
    (filters.condicion_tecnica ? 1 : 0) +
    (filters.disponibilidad ? 1 : 0) +
    (filters.situacion_patrimonial ? 1 : 0);

  const labOptions = laboratorios.map((l) => ({ label: `${l.codigo_sala} · ${l.nombre_lab}`, value: l.id }));
  const catOptions = categorias.map((c) => ({ label: c.nombre, value: c.codigo }));

  const search = (
    <div className="flex min-w-0 flex-col gap-1 md:col-span-4 lg:col-span-1">
      <label htmlFor="inv-q" className={LABEL}>
        Buscar
      </label>
      <span className="p-input-icon-left w-full">
        <PrimeIcon name="pi-search" className="w-4 h-4" />
        <InputText
          id="inv-q"
          type="search"
          value={searchText}
          maxLength={MAX_QUERY_LENGTH}
          onChange={(e) => onSearchTextChange(e.target.value)}
          placeholder="Buscar código, serie, marca o modelo..."
          aria-describedby="inv-q-hint"
          className={CONTROL}
          autoComplete="off"
        />
      </span>
      <small id="inv-q-hint" className="sr-only">
        Busca por código institucional, código SBN, marca, modelo o número de serie. Los resultados se actualizan al dejar de escribir.
      </small>
    </div>
  );

  const selects = (
    <>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-2 lg:col-span-1">
        <label htmlFor="inv-lab" className={LABEL}>
          Laboratorio
        </label>
        <Dropdown
          inputId="inv-lab"
          value={filters.laboratorio_id}
          options={labOptions}
          onChange={(e) => onChange({ laboratorio_id: (e.value as string | undefined) ?? null })}
          filter
          filterPlaceholder="Filtrar laboratorios"
          emptyFilterMessage="Sin coincidencias"
          emptyMessage={catalogsLoading ? 'Cargando laboratorios…' : 'Sin laboratorios disponibles'}
          showClear
          placeholder="Todos"
          className={SELECT_COMPACT}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-2 lg:col-span-1">
        <label htmlFor="inv-cat" className={LABEL}>
          Categoría
        </label>
        <MultiSelect
          inputId="inv-cat"
          value={filters.categorias}
          options={catOptions}
          onChange={(e) => onChange({ categorias: (e.value as string[] | null) ?? [] })}
          display="chip"
          maxSelectedLabels={2}
          selectedItemsLabel="{0} categorías"
          filter
          filterPlaceholder="Filtrar categorías"
          emptyFilterMessage="Sin coincidencias"
          emptyMessage={catalogsLoading ? 'Cargando categorías…' : 'Sin categorías disponibles'}
          showClear
          placeholder="Todas"
          className={SELECT_COMPACT}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-2 lg:col-span-1">
        <label htmlFor="inv-ct" className={LABEL}>
          {EJE_LABEL.condicion_tecnica}
        </label>
        <Dropdown
          inputId="inv-ct"
          value={filters.condicion_tecnica}
          options={CONDICION_OPCIONES}
          onChange={(e) => onChange({ condicion_tecnica: e.value ?? null })}
          showClear
          placeholder="Todas"
          className={SELECT_COMPACT}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-2 lg:col-span-1">
        <label htmlFor="inv-disp" className={LABEL}>
          {EJE_LABEL.disponibilidad}
        </label>
        <Dropdown
          inputId="inv-disp"
          value={filters.disponibilidad}
          options={DISPONIBILIDAD_OPCIONES}
          onChange={(e) => onChange({ disponibilidad: e.value ?? null })}
          showClear
          placeholder="Todas"
          className={SELECT_COMPACT}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-2 lg:col-span-1">
        <label htmlFor="inv-sit" className={LABEL}>
          {EJE_LABEL.situacion_patrimonial}
        </label>
        <Dropdown
          inputId="inv-sit"
          value={filters.situacion_patrimonial}
          options={SITUACION_OPCIONES}
          onChange={(e) => onChange({ situacion_patrimonial: e.value ?? null })}
          showClear
          placeholder="Todas"
          className={SELECT_COMPACT}
        />
      </div>
    </>
  );

  const chips = buildChips(filters, laboratorios, categorias, onChange);

  return (
    <section aria-label="Filtros del inventario" className="flex flex-col gap-2 rounded-brand border border-border bg-card p-4 md:py-2">
      {isMobile ? (
        <div className="flex flex-col gap-2">
          {search}
          <Accordion>
            <AccordionTab
              header={activeCount > 0 ? `Filtros (${activeCount} activos)` : 'Filtros'}
              headerClassName="[&_.p-accordion-header-link]:min-h-11"
            >
              <div className="flex flex-col gap-4">{selects}</div>
            </AccordionTab>
          </Accordion>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-end gap-2 md:grid-cols-8 lg:grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,1fr))]">
          {search}
          {selects}
        </div>
      )}

      {(chips.length > 0 || active) && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Filtros activos">
          {chips.map((c) => (
            <Chip
              key={c.key}
              label={c.label}
              removable
              onRemove={() => {
                c.remove();
                return true;
              }}
              className="bg-accent text-xs text-accent-foreground"
            />
          ))}
          {active && (
            <Button
              type="button"
              label="Limpiar filtros"
              icon={primeIcon('pi pi-filter-slash')}
              text
              size="small"
              onClick={onClear}
              className="min-h-11 md:min-h-0"
            />
          )}
        </div>
      )}
    </section>
  );
}

interface ActiveChip {
  key: string;
  label: string;
  remove: () => void;
}

function buildChips(
  f: InventoryFilters,
  laboratorios: LaboratorioDTO[],
  categorias: CategoriaDTO[],
  onChange: (patch: Partial<InventoryFilters>) => void
): ActiveChip[] {
  const chips: ActiveChip[] = [];
  if (f.q.trim()) chips.push({ key: 'q', label: `Búsqueda: “${f.q.trim()}”`, remove: () => onChange({ q: '' }) });
  if (f.laboratorio_id) {
    const lab = laboratorios.find((l) => l.id === f.laboratorio_id);
    chips.push({
      key: 'lab',
      label: `Laboratorio: ${lab ? lab.codigo_sala : f.laboratorio_id}`,
      remove: () => onChange({ laboratorio_id: null })
    });
  }
  for (const codigo of f.categorias) {
    const cat = categorias.find((c) => c.codigo === codigo);
    chips.push({
      key: `cat-${codigo}`,
      label: `Categoría: ${cat?.nombre ?? codigo}`,
      remove: () => onChange({ categorias: f.categorias.filter((c) => c !== codigo) })
    });
  }
  if (f.condicion_tecnica) {
    chips.push({
      key: 'ct',
      label: `${EJE_LABEL.condicion_tecnica}: ${CONDICION_VISUAL[f.condicion_tecnica].label}`,
      remove: () => onChange({ condicion_tecnica: null })
    });
  }
  if (f.disponibilidad) {
    chips.push({
      key: 'disp',
      label: `${EJE_LABEL.disponibilidad}: ${DISPONIBILIDAD_VISUAL[f.disponibilidad].label}`,
      remove: () => onChange({ disponibilidad: null })
    });
  }
  if (f.situacion_patrimonial) {
    chips.push({
      key: 'sit',
      label: `${EJE_LABEL.situacion_patrimonial}: ${SITUACION_VISUAL[f.situacion_patrimonial].label}`,
      remove: () => onChange({ situacion_patrimonial: null })
    });
  }
  return chips;
}
