import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InstitutionProvider } from '@/shared/providers/institution-provider';
import { DEFAULT_INSTITUTION_CONFIG } from '@/shared/config/institution';
import { PublicShell } from './PublicShell';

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

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />
}));

function renderShell(children: React.ReactNode = <p>Contenido de prueba</p>) {
  return render(
    <InstitutionProvider initialConfig={DEFAULT_INSTITUTION_CONFIG}>
      <PublicShell>{children}</PublicShell>
    </InstitutionProvider>
  );
}

describe('PublicShell', () => {
  it('expone un único <main> con cabezal y pie institucionales como landmarks', () => {
    const { container } = renderShell();

    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByText('Contenido de prueba')).toBeInTheDocument();
  });

  it('usa el fondo continuo de la superficie pública en todo el alto', () => {
    const { container } = renderShell();
    const root = container.firstElementChild;
    expect(root).toHaveClass('public-surface', 'flex', 'min-h-dvh', 'flex-col');
  });

  it('ofrece enlace para saltar al contenido y la marca enlazada al inicio', () => {
    renderShell();
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#contenido');
    expect(screen.getByRole('link', { name: 'UNSCH Labs, volver al inicio' })).toHaveAttribute('href', '/');
  });

  it('muestra en el pie el año, el nombre del sistema, Inicio y Soporte', () => {
    renderShell();
    const footer = screen.getByRole('contentinfo');
    const year = String(new Date().getFullYear());

    expect(footer).toHaveTextContent(`© ${year} UNSCH — Sistema de Gestión de Laboratorios (SGL)`);
    expect(within(footer).getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/');
    expect(within(footer).getByRole('link', { name: 'Soporte' })).toHaveAttribute(
      'href',
      `mailto:${DEFAULT_INSTITUTION_CONFIG.contactEmail}`
    );
  });
});
