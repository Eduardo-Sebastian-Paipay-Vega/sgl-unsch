'use client';

/**
 * CMP-002 · MovementTypeTabs & FilterBar (SCR-013 · RF-042, RF-043, RF-048).
 * TabView con `renderActiveOnly`: solo se monta la pestaña activa y la pantalla
 * carga los datos de cada pestaña la primera vez que se activa (lazy por pestaña).
 * Cada pestaña conserva su propio estado de filtros (no se reinician entre sí).
 * Navegación WAI-ARIA Tabs (flechas) provista por PrimeReact.
 */
import React, { useId } from 'react';
import { TabView, TabPanel } from 'primereact/tabview';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Search, X } from 'lucide-react';

export type MovementTab = 'TRASLADOS' | 'BAJAS' | 'PRESTAMOS';
export const MOVEMENT_TABS: MovementTab[] = ['TRASLADOS', 'BAJAS', 'PRESTAMOS'];

export interface TabFilters {
  texto: string;
  estado: string;
}

export const EMPTY_FILTERS: TabFilters = { texto: '', estado: 'TODOS' };

export function hasActiveFilters(f: TabFilters): boolean {
  return f.texto.trim() !== '' || f.estado !== 'TODOS';
}

export function MovementFilterBar({
  filters,
  onChange,
  estadoOptions,
  searchPlaceholder
}: {
  filters: TabFilters;
  onChange: (next: TabFilters) => void;
  estadoOptions: Array<{ label: string; value: string }>;
  searchPlaceholder: string;
}) {
  const id = useId();
  const textoId = `${id}-texto`;
  const estadoId = `${id}-estado`;
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-8 md:items-end xl:grid-cols-12">
      <div className="flex flex-col gap-1.5 md:col-span-4 xl:col-span-6">
        <label htmlFor={textoId} className="text-sm font-medium text-gray-800">
          Buscar
        </label>
        <span className="relative block">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <InputText
            id={textoId}
            type="search"
            value={filters.texto}
            onChange={(e) => onChange({ ...filters, texto: e.target.value })}
            placeholder={searchPlaceholder}
            className="min-h-[44px] w-full pl-9 text-base md:text-sm"
            autoComplete="off"
          />
        </span>
      </div>
      <div className="flex flex-col gap-1.5 md:col-span-3 xl:col-span-4">
        <label htmlFor={estadoId} className="text-sm font-medium text-gray-800">
          Estado
        </label>
        <Dropdown
          inputId={estadoId}
          value={filters.estado}
          options={estadoOptions}
          onChange={(e) => onChange({ ...filters, estado: e.value as string })}
          className="min-h-[44px] w-full text-base md:text-sm"
          panelClassName="max-w-[95vw]"
        />
      </div>
      <div className="md:col-span-1 xl:col-span-2">
        <Button
          type="button"
          label="Limpiar"
          icon={<X aria-hidden="true" className="mr-2 h-4 w-4" />}
          text
          severity="secondary"
          onClick={() => onChange(EMPTY_FILTERS)}
          disabled={!hasActiveFilters(filters)}
          className="min-h-[44px] w-full md:w-auto"
          aria-label="Limpiar filtros de la pestaña"
        />
      </div>
    </div>
  );
}

export function MovementTypeTabs({
  active,
  onChange,
  renderPanel
}: {
  active: MovementTab;
  onChange: (tab: MovementTab) => void;
  renderPanel: (tab: MovementTab) => React.ReactNode;
}) {
  const headers: Record<MovementTab, string> = {
    TRASLADOS: 'Traslados',
    BAJAS: 'Bajas patrimoniales',
    PRESTAMOS: 'Préstamos'
  };
  return (
    <TabView
      activeIndex={MOVEMENT_TABS.indexOf(active)}
      onTabChange={(e) => onChange(MOVEMENT_TABS[e.index])}
      renderActiveOnly
      scrollable
      className="[&_.p-tabview-nav-link]:min-h-[44px] [&_.p-tabview-nav-link]:whitespace-nowrap [&_.p-tabview-panels]:px-0 [&_.p-tabview-panels]:pb-0"
    >
      {MOVEMENT_TABS.map((tab) => (
        <TabPanel key={tab} header={headers[tab]}>
          {renderPanel(tab)}
        </TabPanel>
      ))}
    </TabView>
  );
}
