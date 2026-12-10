import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { InstitutionEmblem } from './institution-emblem';

afterEach(() => {
  cleanup();
});

describe('InstitutionEmblem', () => {
  it('por defecto renderiza el escudo negro (WebP + PNG) que se invierte en modo oscuro', () => {
    const { container } = render(<InstitutionEmblem />);

    const picture = container.querySelector('picture');
    expect(picture).not.toBeNull();

    const source = picture?.querySelector('source[type="image/webp"]');
    expect(source).toHaveAttribute('srcset', '/emblema-unsch-negro.webp');

    const img = picture?.querySelector('img');
    expect(img).toHaveAttribute('src', '/emblema-unsch-negro.png');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveClass('dark:invert');
  });

  it('con tone="light" usa el escudo claro para fondos borgoña, sin inversión', () => {
    const { container } = render(<InstitutionEmblem tone="light" />);

    expect(container.querySelector('source')).toHaveAttribute('srcset', '/emblema-unsch.webp');
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/emblema-unsch.png');
    expect(img).not.toHaveClass('dark:invert');
  });

  it('muestra la sigla institucional como fallback si la imagen falla al cargar', () => {
    const { container, getByText } = render(<InstitutionEmblem />);

    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    fireEvent.error(img!);

    expect(container.querySelector('img')).toBeNull();
    expect(getByText('UNSCH')).toBeInTheDocument();
  });
});
