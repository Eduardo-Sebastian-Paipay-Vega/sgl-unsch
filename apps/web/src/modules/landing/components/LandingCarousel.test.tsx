import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LandingCarouselImage } from '../media';
import { CarouselDots, LandingCarousel } from './LandingCarousel';
import { useCarousel } from './useCarousel';

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt, priority }: { src: string; alt: string; priority?: boolean }) => <img src={src} alt={alt} data-priority={priority ? 'true' : 'false'} />
}));

const images: LandingCarouselImage[] = [1, 2, 3, 4].map((n) => ({ key: `i${n}`, src: `/img/${n}.webp`, managed: false, alt: `Imagen ${n}` }));

function mockMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined
  })) as unknown as typeof window.matchMedia;
}

function Harness({ list = images, decorative = false, intervalMs = 1000 }: { list?: LandingCarouselImage[]; decorative?: boolean; intervalMs?: number }) {
  const carousel = useCarousel({ count: list.length, intervalMs });
  return (
    <div>
      <LandingCarousel images={list} carousel={carousel} label="Capturas de prueba" sizes="100vw" decorative={decorative} priorityFirst />
      <CarouselDots carousel={carousel} count={list.length} label="pruebas" />
    </div>
  );
}

/** Índice de la diapositiva visible (la única con data-active=true). */
function activeIndex(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[data-active]')).findIndex((slide) => slide.getAttribute('data-active') === 'true');
}

const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('LandingCarousel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockMotion(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  it('avanza solo cada intervalo y vuelve a la primera tras la última', () => {
    const { container } = render(<Harness />);
    expect(activeIndex(container)).toBe(0);
    tick(1000);
    expect(activeIndex(container)).toBe(1);
    tick(1000);
    tick(1000);
    expect(activeIndex(container)).toBe(3);
    tick(1000);
    expect(activeIndex(container)).toBe(0);
  });

  it('solo la 1.ª imagen es priority y las lejanas no se descargan hasta su turno', () => {
    const { container } = render(<Harness />);
    // Actual (1) + siguiente (2): las demás todavía no existen en el DOM.
    expect(container.querySelectorAll('img')).toHaveLength(2);
    expect(container.querySelector('img[src="/img/1.webp"]')).toHaveAttribute('data-priority', 'true');
    expect(container.querySelector('img[src="/img/2.webp"]')).toHaveAttribute('data-priority', 'false');
    tick(1000);
    expect(container.querySelectorAll('img')).toHaveLength(3);
    expect(container.querySelector('img[src="/img/4.webp"]')).toBeNull();
  });

  it('solo la diapositiva activa lleva texto alternativo; las demás se ocultan a lectores', () => {
    render(<Harness />);
    expect(screen.getByAltText('Imagen 1')).toBeInTheDocument();
    expect(screen.queryByAltText('Imagen 2')).toBeNull();
    const hidden = document.querySelectorAll('[data-active="false"]');
    hidden.forEach((slide) => expect(slide).toHaveAttribute('aria-hidden', 'true'));
  });

  it('se pausa con el cursor encima y reanuda al salir', () => {
    const { container } = render(<Harness />);
    const region = screen.getByRole('group', { name: 'Capturas de prueba' });
    fireEvent.mouseEnter(region);
    tick(5000);
    expect(activeIndex(container)).toBe(0);
    fireEvent.mouseLeave(region);
    tick(1000);
    expect(activeIndex(container)).toBe(1);
  });

  it('se pausa mientras el foco está dentro y reanuda al salir', () => {
    const { container } = render(<Harness />);
    const region = screen.getByRole('group', { name: 'Capturas de prueba' });
    fireEvent.focus(region);
    tick(5000);
    expect(activeIndex(container)).toBe(0);
    fireEvent.blur(region, { relatedTarget: document.body });
    tick(1000);
    expect(activeIndex(container)).toBe(1);
  });

  it('el botón Pausar detiene la rotación y Reanudar la devuelve', () => {
    const { container } = render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Pausar la rotación automática' }));
    tick(5000);
    expect(activeIndex(container)).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Reanudar la rotación automática' }));
    tick(1000);
    expect(activeIndex(container)).toBe(1);
  });

  it('no rota con la pestaña oculta', () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    const { container } = render(<Harness />);
    tick(5000);
    expect(activeIndex(container)).toBe(0);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    tick(1000);
    expect(activeIndex(container)).toBe(1);
  });

  it('con movimiento reducido no rota sola, sin botón de pausa, y se maneja a mano', () => {
    mockMotion(true);
    const { container } = render(<Harness />);
    tick(10000);
    expect(activeIndex(container)).toBe(0);
    expect(screen.queryByRole('button', { name: /rotación automática/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ir a la imagen 3 de 4' }));
    expect(activeIndex(container)).toBe(2);
  });

  it('teclado: flechas, Inicio y Fin cambian de imagen con vuelta circular', () => {
    const { container } = render(<Harness />);
    const region = screen.getByRole('group', { name: 'Capturas de prueba' });
    expect(region).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(activeIndex(container)).toBe(1);
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(activeIndex(container)).toBe(3);
    fireEvent.keyDown(region, { key: 'Home' });
    expect(activeIndex(container)).toBe(0);
    fireEvent.keyDown(region, { key: 'End' });
    expect(activeIndex(container)).toBe(3);
  });

  it('los puntos indican la posición con aria-label y aria-current', () => {
    render(<Harness />);
    expect(screen.getAllByRole('button', { name: /Ir a la imagen/ })).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Ir a la imagen 1 de 4' })).toHaveAttribute('aria-current', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Ir a la imagen 2 de 4' }));
    expect(screen.getByRole('button', { name: 'Ir a la imagen 2 de 4' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Ir a la imagen 1 de 4' })).not.toHaveAttribute('aria-current');
  });

  it('con una sola imagen no hay puntos, pausa ni foco', () => {
    const { container } = render(<Harness list={images.slice(0, 1)} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('group', { name: 'Capturas de prueba' })).not.toHaveAttribute('tabindex');
    tick(5000);
    expect(activeIndex(container)).toBe(0);
  });

  it('decorativo (hero): oculto a lectores, alt vacío y sin foco', () => {
    const { container } = render(<Harness decorative />);
    expect(container.querySelector('[role="group"][aria-label="Capturas de prueba"]')).toBeNull();
    expect(container.querySelectorAll('img[alt=""]').length).toBe(container.querySelectorAll('img').length);
    tick(1000);
    expect(activeIndex(container)).toBe(1);
  });
});
