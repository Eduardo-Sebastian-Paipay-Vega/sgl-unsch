import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NAVIGATION_SECTIONS } from '@/shared/components/sidebar/navigation.config';
import { GlobalSearch } from '@/shared/components/layout/GlobalSearch';
import { DashboardHeader } from '@/shared/components/layout/DashboardHeader';
import { SEARCH_CATALOG, buildSearchCatalog } from './search-catalog';
import { SEARCH_OPERATIONS } from './search-operations';
import { normalizeText, searchEntries } from './search-engine';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/activos' }));

describe('motor de búsqueda', () => {
  it('ignora tildes, mayúsculas y signos', () => {
    expect(normalizeText('  Conciliación  PATRIMONIAL! ')).toBe('conciliacion patrimonial');
  });

  it('encuentra una operación por sinónimo y la pone antes que su pantalla', () => {
    const res = searchEntries(SEARCH_CATALOG, 'carga masiva csv', 'ADMIN');
    expect(res[0]?.entry.id).toBe('op-activos-importar');
  });

  it('exige que todas las palabras aparezcan', () => {
    expect(searchEntries(SEARCH_CATALOG, 'incidencia zzzxxx', 'ADMIN')).toEqual([]);
    expect(searchEntries(SEARCH_CATALOG, '   ', 'ADMIN')).toEqual([]);
  });

  it('nunca ofrece funciones que el rol no puede usar', () => {
    const ids = (role: 'ADMIN' | 'TECNICO') => searchEntries(SEARCH_CATALOG, 'usuario rol', role, 20).map((r) => r.entry.id);
    expect(ids('ADMIN')).toContain('op-usuario-nuevo');
    expect(ids('TECNICO')).not.toContain('op-usuario-nuevo');
    expect(searchEntries(SEARCH_CATALOG, 'conciliacion', 'RESPONSABLE_LAB').map((r) => r.entry.ruta)).not.toContain('/activos/conciliacion');
  });
});

describe('catálogo', () => {
  it('toda operación apunta a una pantalla del menú y hereda sus roles', () => {
    const screens = buildSearchCatalog().filter((e) => e.tipo === 'pantalla');
    for (const op of SEARCH_OPERATIONS) {
      const home = screens.find((s) => s.ruta === op.ruta);
      expect(home, `${op.id} → ${op.ruta} no existe en el menú`).toBeTruthy();
      const entry = SEARCH_CATALOG.find((e) => e.id === op.id);
      expect(entry?.roles).toEqual(home?.roles);
    }
  });

  it('incluye todas las pantallas del menú lateral y no repite ids', () => {
    const routes = new Set(SEARCH_CATALOG.filter((e) => e.tipo === 'pantalla').map((e) => e.ruta));
    for (const section of NAVIGATION_SECTIONS) {
      for (const item of section.items) {
        if (item.route) expect(routes.has(item.route)).toBe(true);
        for (const child of item.children ?? []) expect(routes.has(child.route)).toBe(true);
      }
    }
    const ids = SEARCH_CATALOG.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('GlobalSearch', () => {
  afterEach(() => cleanup());

  it('muestra resultados, navega con Enter y respeta el rol', () => {
    push.mockClear();
    render(<GlobalSearch currentRole="ADMIN" />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'importar' } });
    expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(push).toHaveBeenCalledWith('/activos/importar');
  });

  it('avisa cuando no hay resultados y Ctrl+K enfoca la barra', () => {
    render(<GlobalSearch currentRole="TECNICO" />);
    const input = screen.getByRole('combobox');
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: 'conciliacion' } });
    expect(screen.queryByRole('option')).toBeNull();
    expect(screen.getByText(/No encontramos funciones/)).toBeTruthy();
  });
});

describe('DashboardHeader (cabezal real del área autenticada)', () => {
  afterEach(() => cleanup());

  it('muestra un único buscador global y el botón del menú móvil', () => {
    const open = vi.fn();
    render(<DashboardHeader institutionCode="UNSCH" currentRole="ADMIN" onOpenMobileMenu={open} />);
    expect(screen.getAllByRole('combobox', { name: /Buscar una función u operación/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú de navegación' }));
    expect(open).toHaveBeenCalled();
  });
});
