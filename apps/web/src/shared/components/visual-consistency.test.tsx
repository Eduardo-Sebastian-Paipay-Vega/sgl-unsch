import React from 'react';
import { renderToString } from 'react-dom/server';
import { fireEvent, render, screen } from '@testing-library/react';
import { Password } from 'primereact/password';
import { describe, expect, it, vi } from 'vitest';
import { PrimeProvider } from '@/shared/providers/prime-provider';
import { PrimeIcon, primeIcon } from './prime-icon';
import { PageHeader } from './page-header';
import { OpsPageHeader } from '@/modules/assets/ops-shared/components';
import { SupportPageHeader } from '@/modules/support/shared/support-ui';

let mockPathname = '/activos/123/editar';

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

describe('PrimeIcon & primeIcon', () => {
  it('renderiza un icono SVG accesible sin depender de la fuente primeicons', () => {
    const { container } = render(<PrimeIcon name="pi pi-plus" className="w-5 h-5" />);
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('w-5', 'h-5');
  });

  it('convierte pi-spin en animate-spin y propaga iconProps.className de PrimeReact', () => {
    const renderer = primeIcon('pi pi-refresh pi-spin', 'mr-1');
    const { container } = render(renderer({ iconProps: { className: 'p-button-icon' } }));
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass('p-button-icon', 'mr-1', 'animate-spin');
  });
});

describe('PageHeader canónico', () => {
  it('resuelve breadcrumbs dinámicos, aplica font-heading y oculta Live y buscador por defecto', () => {
    mockPathname = '/activos/123/editar';
    render(<PageHeader title="Editar activo" subtitle="Detalle técnico" />);

    const h1 = screen.getByRole('heading', { level: 1, name: 'Editar activo' });
    expect(h1).toHaveClass('font-heading');
    expect(screen.getByText('Catálogo de Activos')).toHaveAttribute('href', '/activos');
    expect(screen.getByText('Editar Activo')).toBeInTheDocument();
    expect(screen.queryByText('Live')).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('respeta onNavigate en los enlaces del breadcrumb para formularios con guard', () => {
    mockPathname = '/activos/nuevo';
    const onNavigate = vi.fn();
    render(
      <PageHeader
        title="Registrar nuevo activo"
        crumbs={[{ label: 'Inventario', href: '/activos' }, { label: 'Nuevo activo' }]}
        onNavigate={onNavigate}
        isLive
      />
    );

    expect(screen.getByText('Live')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Inventario' }));
    expect(onNavigate).toHaveBeenCalledWith('/activos');
  });

  it('mantiene altura uniforme min-h-[22px] en fila de breadcrumb con/sin isLive y separador estándar', () => {
    const { container } = render(<PageHeader title="Kardex de insumos" />);
    const header = container.querySelector('header');
    expect(header).toHaveClass('flex', 'flex-col', 'gap-4', 'border-b', 'border-border', 'pb-5');
    expect(header?.className).not.toContain('pb-2');

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(nav.parentElement).toHaveClass('min-h-[22px]');
  });

  it('propaga toolbarLeft, toolbarRight y onRefresh desde OpsPageHeader y SupportPageHeader', () => {
    const onRefreshOps = vi.fn();
    const onRefreshSup = vi.fn();
    render(
      <>
        <OpsPageHeader
          title="Insumos"
          onRefresh={onRefreshOps}
          toolbarLeft={<span>Filtro Ops</span>}
          toolbarRight={<span>Info Ops</span>}
        />
        <SupportPageHeader
          title="Incidencias"
          onRefresh={onRefreshSup}
          toolbarLeft={<span>Filtro Sup</span>}
          toolbarRight={<span>Info Sup</span>}
        />
      </>
    );

    expect(screen.getByText('Filtro Ops')).toBeInTheDocument();
    expect(screen.getByText('Info Ops')).toBeInTheDocument();
    expect(screen.getByText('Filtro Sup')).toBeInTheDocument();
    expect(screen.getByText('Info Sup')).toBeInTheDocument();

    const refreshButtons = screen.getAllByRole('button', { name: 'Actualizar indicadores' });
    expect(refreshButtons).toHaveLength(2);
    fireEvent.click(refreshButtons[0]);
    fireEvent.click(refreshButtons[1]);
    expect(onRefreshOps).toHaveBeenCalledTimes(1);
    expect(onRefreshSup).toHaveBeenCalledTimes(1);
  });
});

describe('PrimeProvider SSR locale parity', () => {
  it('renderiza aria-label en español desde SSR para evitar hydration mismatch en Password', () => {
    const html = renderToString(
      <PrimeProvider>
        <Password inputId="pwd-ssr" value="" onChange={() => {}} toggleMask feedback={false} />
      </PrimeProvider>
    );
    expect(html).toContain('aria-label="Mostrar contraseña"');
    expect(html).not.toContain('Show Password');
  });
});
