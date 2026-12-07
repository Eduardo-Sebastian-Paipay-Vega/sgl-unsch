import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('muestra la etiqueta legible de cada condición técnica', () => {
    render(<StatusBadge status="OPERATIVO" />);
    expect(screen.getByText('Técnico Operativo').parentElement).toHaveClass(
      'text-emerald-700',
      'dark:text-emerald-400'
    );
  });

  it('distingue la baja patrimonial de la falla técnica', () => {
    render(
      <>
        <StatusBadge status="DE_BAJA" />
        <StatusBadge status="EN_FALLA" size="small" />
      </>
    );
    expect(screen.getByText('De Baja')).toBeInTheDocument();
    expect(screen.getByText('En Falla Crítica').parentElement).toHaveClass('text-[11px]');
  });

  it('muestra el valor desconocido tal cual', () => {
    render(<StatusBadge status="OTRO_ESTADO" />);
    expect(screen.getByText('OTRO_ESTADO').parentElement).toHaveClass(
      'text-muted-foreground',
      'dark:text-zinc-300'
    );
  });

  it('soporta variantes semánticas directas (claro y oscuro)', () => {
    render(<StatusBadge variant="brand" label="Administrador OTIC" showDot={false} />);
    const badge = screen.getByText('Administrador OTIC').parentElement;
    expect(badge).toHaveClass('bg-brand-tint', 'text-brand-primary', 'dark:text-rose-300');
  });
});
