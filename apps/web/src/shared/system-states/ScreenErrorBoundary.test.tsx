import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageShell } from '@/shared/components/layout/PageShell';

function BoomWidget({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Fallo simulado de render');
  }
  return <div>Vista recuperada</div>;
}

describe('ScreenErrorBoundary en PageShell (E0-01)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('captura errores de render dentro de PageShell, muestra traceId y permite reintentar', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    const { rerender } = render(
      <PageShell>
        <BoomWidget shouldThrow={shouldThrow} />
      </PageShell>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('No se pudo mostrar esta sección')).toBeInTheDocument();
    expect(screen.getByText(/Referencia:\s*ui-/)).toBeInTheDocument();

    shouldThrow = false;
    rerender(
      <PageShell>
        <BoomWidget shouldThrow={shouldThrow} />
      </PageShell>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar vista' }));
    expect(screen.getByText('Vista recuperada')).toBeInTheDocument();
  });
});
