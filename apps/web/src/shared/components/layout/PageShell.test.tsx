import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageFormContainer, PageShell } from './PageShell';

describe('PageShell & PageFormContainer (RFC-UI-001)', () => {
  it('renderiza variant="default" con gap-6 y sin padding/max-width propios', () => {
    render(
      <PageShell data-testid="shell-default">
        <div>Contenido</div>
      </PageShell>
    );

    const el = screen.getByTestId('shell-default');
    expect(el).toHaveClass('w-full', 'min-w-0', 'flex', 'flex-col', 'gap-6');
    expect(el.className).not.toMatch(/\b(px-|py-|pt-|pb-|max-w-)/);
  });

  it('renderiza variant="viewport" con alturas responsive sin min-h-[640px]', () => {
    render(
      <PageShell variant="viewport" data-testid="shell-viewport">
        <div>Tabla</div>
      </PageShell>
    );

    const el = screen.getByTestId('shell-viewport');
    expect(el).toHaveClass(
      'w-full',
      'min-w-0',
      'flex',
      'flex-col',
      'gap-6',
      'md:-mb-4',
      'md:h-[calc(100dvh-6.5rem)]',
      'md:min-h-[28rem]',
      'lg:-mb-6',
      'lg:h-[calc(100dvh-6.5rem)]'
    );
    expect(el.className).not.toContain('min-h-[640px]');
  });

  it('renderiza PageFormContainer con max-w-4xl y gap-6', () => {
    render(
      <PageFormContainer data-testid="form-container">
        <div>Sección</div>
      </PageFormContainer>
    );

    const el = screen.getByTestId('form-container');
    expect(el).toHaveClass('w-full', 'max-w-4xl', 'flex', 'flex-col', 'gap-6');
  });
});
