import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppSidebar } from './AppSidebar';

let mockPathname = '/inicio';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}));

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
}

function expectNoThemeControls() {
  expect(screen.queryByText('Apariencia')).not.toBeInTheDocument();
  expect(screen.queryByRole('radiogroup', { name: 'Seleccionar tema de interfaz' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Cambiar a modo (claro|oscuro)/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Alternar tema/i })).not.toBeInTheDocument();
}

describe('AppSidebar acoplado (expandido, colapsado, tooltips, coherencia visual y RBAC)', () => {
  beforeEach(() => {
    mockPathname = '/inicio';
    Object.defineProperty(window, 'localStorage', {
      writable: true,
      value: createMemoryStorage()
    });
  });

  it('muestra subrutas en acordeón y abre automáticamente el grupo de la ruta activa', () => {
    mockPathname = '/activos/conciliacion';

    render(
      <AppSidebar
        currentRole="ADMIN"
        userName="Ana Quispe"
        isMobileOpen={false}
        onMobileClose={() => {}}
      />
    );

    const aside = screen.getByLabelText('Navegación principal de SGL-UNSCH');
    expect(aside).toHaveAttribute('data-sidebar-mode', 'expanded');

    const activosToggle = screen.getByRole('button', { name: /Activos TI/i });
    expect(activosToggle).toHaveAttribute('aria-expanded', 'true');

    const conciliacionLink = screen.getByRole('link', { name: 'Conciliación' });
    expect(conciliacionLink).toHaveAttribute('href', '/activos/conciliacion');
    expect(conciliacionLink).toHaveAttribute('aria-current', 'page');

    expect(screen.getByRole('link', { name: 'Nuevo Activo' })).toHaveAttribute(
      'href',
      '/activos/nuevo'
    );
    expect(screen.getByRole('link', { name: 'Importar Lote' })).toHaveAttribute(
      'href',
      '/activos/importar'
    );

    const auditToggle = screen.getByRole('button', { name: /Auditoría y Logs/i });
    fireEvent.click(auditToggle);
    expect(auditToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Consistencia' })).toHaveAttribute(
      'href',
      '/auditoria/consistencia'
    );
  });

  it('elimina por completo el selector de tema en expandido, colapsado, menú de perfil y móvil', () => {
    const { rerender } = render(
      <AppSidebar
        currentRole="ADMIN"
        userName="Ana Quispe"
        onRoleChange={() => {}}
        isMobileOpen={false}
        onMobileClose={() => {}}
      />
    );

    expectNoThemeControls();

    // Abrir menú de usuario en expandido
    fireEvent.click(screen.getByRole('button', { name: /Ana Quispe/i }));
    expect(screen.getByRole('menu', { name: 'Menú de usuario' })).toBeInTheDocument();
    expectNoThemeControls();

    // Colapsar y verificar en modo colapsado + menú de usuario colapsado
    fireEvent.click(screen.getByRole('button', { name: 'Colapsar barra lateral (Ctrl+B)' }));
    expectNoThemeControls();

    fireEvent.click(screen.getByRole('button', { name: /Ana Quispe · Administrador OTIC/i }));
    expect(screen.getByRole('menu', { name: 'Menú de usuario' })).toBeInTheDocument();
    expectNoThemeControls();

    // Drawer móvil
    rerender(
      <AppSidebar
        currentRole="ADMIN"
        userName="Ana Quispe"
        onRoleChange={() => {}}
        isMobileOpen={true}
        onMobileClose={() => {}}
      />
    );
    expectNoThemeControls();
  });

  it('mantiene máquina de estados de 2 modos, controles en cabecera y sanea preferencias heredadas', () => {
    window.localStorage.setItem(
      'sgl-unsch-sidebar-prefs',
      JSON.stringify({ isCollapsed: false, isUndocked: true })
    );

    render(
      <AppSidebar
        currentRole="ADMIN"
        userName="Ana Quispe"
        isMobileOpen={false}
        onMobileClose={() => {}}
      />
    );

    const aside = screen.getByLabelText('Navegación principal de SGL-UNSCH');
    expect(aside).toHaveAttribute('data-sidebar-mode', 'expanded');
    expect(screen.queryByLabelText('Navegación principal flotante de SGL-UNSCH')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Desacoplar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Acoplar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Menú/i })).not.toBeInTheDocument();

    // Subtítulo sin truncar en modo expandido
    const subtitle = screen.getByText('Gestión de Laboratorios');
    expect(subtitle).not.toHaveClass('truncate');
    expect(subtitle).toHaveClass('whitespace-nowrap');

    // LocalStorage saneado sin isUndocked
    expect(window.localStorage.getItem('sgl-unsch-sidebar-prefs')).toBe(
      JSON.stringify({ isCollapsed: false })
    );

    // Colapsar con botón
    const collapseBtn = screen.getByRole('button', { name: 'Colapsar barra lateral (Ctrl+B)' });
    fireEvent.click(collapseBtn);
    expect(aside).toHaveAttribute('data-sidebar-mode', 'collapsed');

    // Un solo elemento interactivo en la cabecera colapsada: el propio logo expande
    const header = aside.firstElementChild as HTMLElement;
    expect(within(header).getAllByRole('button')).toHaveLength(1);
    expect(within(header).queryByRole('link')).not.toBeInTheDocument();

    // Botón expandir ubicado arriba (antes de <nav>), nunca en el footer
    const expandBtn = screen.getByRole('button', { name: 'Expandir barra lateral (Ctrl+B)' });
    const nav = screen.getByRole('navigation', { name: 'Módulos del sistema' });
    expect(
      expandBtn.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Footer colapsado contiene únicamente el botón de perfil
    const footer = aside.lastElementChild as HTMLElement;
    const footerButtons = within(footer).getAllByRole('button');
    expect(footerButtons).toHaveLength(1);
    expect(footerButtons[0]).toHaveAttribute(
      'aria-label',
      'Ana Quispe · Administrador OTIC'
    );
    expect(within(footer).queryByRole('link', { name: /Configuración/i })).not.toBeInTheDocument();

    // Ctrl+B vuelve a expandir
    fireEvent.keyDown(document, { key: 'b', ctrlKey: true });
    expect(aside).toHaveAttribute('data-sidebar-mode', 'expanded');
  });

  it('unifica el estilo activo de Insumos en modo expandido y colapsado sin bloque blanco sólido', () => {
    mockPathname = '/insumos';

    render(
      <AppSidebar
        currentRole="ADMIN"
        userName="Ana Quispe"
        isMobileOpen={false}
        onMobileClose={() => {}}
      />
    );

    const expandedLink = screen.getByRole('link', { name: 'Insumos' });
    expect(expandedLink).toHaveAttribute('aria-current', 'page');
    expect(expandedLink).toHaveClass('bg-brand-tint', 'text-brand-primary', 'dark:bg-white/[0.08]');
    expect(expandedLink.className).not.toContain('dark:bg-white ');
    expect(expandedLink.className).not.toContain('dark:text-zinc-950');

    // Colapsar y verificar mismo lenguaje visual activo
    fireEvent.click(screen.getByRole('button', { name: 'Colapsar barra lateral (Ctrl+B)' }));

    const collapsedLink = screen.getByRole('link', { name: 'Insumos' });
    expect(collapsedLink).toHaveAttribute('aria-current', 'page');
    expect(collapsedLink).toHaveClass('bg-brand-tint', 'text-brand-primary', 'dark:bg-white/[0.08]');
    expect(collapsedLink.className).not.toContain('dark:bg-white ');
    expect(collapsedLink.className).not.toContain('dark:text-zinc-950');
  });

  it('muestra tooltips con contador y flyout accesible en modo colapsado', async () => {
    mockPathname = '/activos/conciliacion';

    render(
      <AppSidebar
        currentRole="ADMIN"
        userName="Ana Quispe"
        isMobileOpen={false}
        onMobileClose={() => {}}
        badges={{ 'nav-incidents': 3 }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Colapsar barra lateral (Ctrl+B)' }));

    // Tooltip en ítem con badge: Mesa de Incidencias (3)
    const incidentsLink = screen.getByRole('link', { name: 'Mesa de Incidencias (3)' });
    fireEvent.mouseEnter(incidentsLink);
    const incidentsTooltip = await screen.findByRole('tooltip');
    expect(incidentsTooltip).toHaveTextContent('Mesa de Incidencias');
    expect(incidentsTooltip).toHaveTextContent('(3)');

    // Flyout en grupo padre: Activos TI (5)
    const activosBtn = screen.getByRole('button', { name: 'Activos TI (5)' });
    fireEvent.click(activosBtn);
    const flyoutMenu = screen.getByRole('menu', { name: 'Activos TI' });
    expect(flyoutMenu).toHaveTextContent('Activos TI');
    expect(flyoutMenu).toHaveTextContent('(5)');

    const conciliacionItem = screen.getByRole('menuitem', { name: 'Conciliación' });
    expect(conciliacionItem).toHaveAttribute('aria-current', 'page');
    expect(conciliacionItem).toHaveClass('bg-brand-tint', 'text-brand-primary');
    expect(conciliacionItem.className).not.toContain('dark:text-zinc-950');

    expect(screen.getByRole('menuitem', { name: 'Movimientos y Bajas' })).toHaveAttribute(
      'href',
      '/activos/movimientos'
    );

    // Tooltip en botón expandir y avatar del footer colapsado
    const expandBtn = screen.getByRole('button', { name: 'Expandir barra lateral (Ctrl+B)' });
    fireEvent.focus(expandBtn);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Expandir menú');

    const avatarBtn = screen.getByRole('button', {
      name: 'Ana Quispe · Administrador OTIC'
    });
    fireEvent.mouseEnter(avatarBtn);
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Ana Quispe'));
  });

  it('filtra secciones y subrutas según rol RBAC (TECNICO) sin dejar secciones vacías', () => {
    render(
      <AppSidebar
        currentRole="TECNICO"
        isMobileOpen={false}
        onMobileClose={() => {}}
      />
    );

    expect(screen.queryByText('Gobernanza y Sistema')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Auditoría y Logs/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mantenimientos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Préstamo Instrumental' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Activos TI/i }));
    expect(screen.getByRole('link', { name: 'Inventario Móvil' })).toHaveAttribute(
      'href',
      '/inventario-movil'
    );
    expect(screen.queryByRole('link', { name: 'Conciliación' })).not.toBeInTheDocument();
  });

  it('cierra el drawer móvil al navegar a una subruta', () => {
    const onMobileClose = vi.fn();

    render(
      <AppSidebar
        currentRole="ADMIN"
        isMobileOpen={true}
        onMobileClose={onMobileClose}
      />
    );

    const mobileAside = screen.getByLabelText('Navegación principal móvil');
    expect(mobileAside).toBeInTheDocument();

    const toggles = screen.getAllByRole('button', { name: /Activos TI/i });
    const mobileToggle = toggles[toggles.length - 1];
    fireEvent.click(mobileToggle);

    const movementLinks = screen.getAllByRole('link', { name: 'Movimientos y Bajas' });
    fireEvent.click(movementLinks[movementLinks.length - 1]);

    expect(onMobileClose).toHaveBeenCalled();
  });

  it('arranca colapsado desde la cookie del servidor y persiste la preferencia', () => {
    render(
      <AppSidebar
        currentRole="ADMIN"
        defaultCollapsed
        isMobileOpen={false}
        onMobileClose={() => {}}
      />
    );

    expect(screen.getByLabelText('Navegación principal de SGL-UNSCH')).toHaveAttribute(
      'data-sidebar-mode',
      'collapsed'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Expandir barra lateral (Ctrl+B)' }));
    expect(document.cookie).toContain('sgl_sidebar_collapsed=0');
    expect(window.localStorage.getItem('sgl-unsch-sidebar-prefs')).toBe(
      JSON.stringify({ isCollapsed: false })
    );
  });

  it('no inventa contadores: oculta el badge sin datos reales y limita a 99+', () => {
    const { rerender } = render(
      <AppSidebar currentRole="ADMIN" isMobileOpen={false} onMobileClose={() => {}} />
    );
    expect(screen.getByRole('link', { name: 'Mesa de Incidencias' })).toBeInTheDocument();

    rerender(
      <AppSidebar
        currentRole="ADMIN"
        isMobileOpen={false}
        onMobileClose={() => {}}
        badges={{ 'nav-incidents': 150 }}
      />
    );
    expect(screen.getByRole('link', { name: /Mesa de Incidencias/ })).toHaveTextContent('99+');
  });

  it('no duplica nombre y rol cuando no hay nombre de sesión', () => {
    render(<AppSidebar currentRole="ADMIN" isMobileOpen={false} onMobileClose={() => {}} />);
    expect(screen.getAllByText('Administrador OTIC')).toHaveLength(1);
  });
});
