import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('muestra la etiqueta legible de cada condición técnica', () => {
    render(<StatusBadge status="OPERATIVO" />);
    expect(screen.getByText('Técnico Operativo')).toHaveClass('text-emerald-800');
  });

  it('distingue la baja patrimonial de la falla técnica', () => {
    render(
      <>
        <StatusBadge status="DE_BAJA" />
        <StatusBadge status="EN_FALLA" size="small" />
      </>
    );
    expect(screen.getByText('De Baja')).toBeInTheDocument();
    expect(screen.getByText('En Falla Crítica')).toHaveClass('text-[11px]');
  });

  it('muestra el valor desconocido tal cual', () => {
    render(<StatusBadge status="OTRO_ESTADO" />);
    expect(screen.getByText('OTRO_ESTADO')).toHaveClass('text-slate-700');
  });
});
