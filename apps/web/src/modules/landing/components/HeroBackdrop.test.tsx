import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LandingCarouselImage } from '../media';
import { HeroBackdrop } from './HeroBackdrop';

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />
}));

const images: LandingCarouselImage[] = [1, 2, 3].map((n) => ({ key: `i${n}`, src: `/img/${n}.webp`, managed: false, alt: `Imagen ${n}` }));

function mockMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined
  })) as unknown as typeof window.matchMedia;
}

describe('HeroBackdrop (WCAG 2.2.2)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('ofrece un botón para pausar y reanudar el cambio automático del fondo', () => {
    mockMotion(false);
    const { container } = render(<HeroBackdrop images={images} />);
    const active = () => Array.from(container.querySelectorAll('[data-active]')).findIndex((s) => s.getAttribute('data-active') === 'true');
    const pause = screen.getByRole('button', { name: /Pausar el cambio automático/ });
    fireEvent.click(pause);
    act(() => { vi.advanceTimersByTime(30_000); });
    expect(active()).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: /Reanudar el cambio automático/ }));
    act(() => { vi.advanceTimersByTime(7_100); });
    expect(active()).toBe(1);
  });

  it('no muestra el botón con una sola imagen ni con movimiento reducido', () => {
    mockMotion(false);
    const { unmount } = render(<HeroBackdrop images={images.slice(0, 1)} />);
    expect(screen.queryByRole('button')).toBeNull();
    unmount();
    mockMotion(true);
    render(<HeroBackdrop images={images} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
