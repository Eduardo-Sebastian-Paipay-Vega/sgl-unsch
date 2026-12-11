import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LandingCarouselImage } from '../media';
import { AreaGallery } from './AreaGallery';
import { LaptopShowcase } from './LaptopShowcase';

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />
}));

const shot = (key: string, area: LandingCarouselImage['area'], extra: Partial<LandingCarouselImage> = {}): LandingCarouselImage => ({
  key, src: `/img/${key}.webp`, managed: false, alt: `Alt ${key}`, pie: `Pie ${key}`, area, ...extra
});

// Desordenadas a propósito: las pestañas siguen el orden fijo de áreas.
const shots = [shot('a1', 'soporte'), shot('b1', 'inventario', { ruta: 'sgl.test/activos-x' }), shot('b2', 'inventario'), shot('c1', 'analitica')];

describe('LaptopShowcase / AreaGallery', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => vi.useRealTimers());

  it('pestañas = áreas presentes, en orden fijo, con ruta y pie de la captura activa', () => {
    render(<LaptopShowcase shots={shots} />);
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Inventario', 'Soporte', 'Analítica']);
    expect(screen.getByRole('tab', { name: 'Inventario' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('sgl.test/activos-x')).toBeInTheDocument();
    expect(screen.getByText('Pie b1')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(4200); });
    expect(screen.getByText('Pie b2')).toBeInTheDocument();
    expect(screen.getByText('sgl.unsch.edu.pe/activos')).toBeInTheDocument();
  });

  it('elegir una pestaña salta a la primera captura de su área y las flechas cambian de pestaña', () => {
    render(<LaptopShowcase shots={shots} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Analítica' }));
    expect(screen.getByText('Pie c1')).toBeInTheDocument();
    expect(screen.getByText('sgl.unsch.edu.pe/reportes')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Analítica' }), { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'Soporte' })).toHaveAttribute('aria-selected', 'true');
  });

  it('la galería muestra una tarjeta por área con su pie y mini-carrusel', () => {
    render(<AreaGallery shots={shots} />);
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Inventario', 'Soporte', 'Analítica']);
    expect(screen.getByText('Pie b1')).toBeInTheDocument();
    // Solo Inventario tiene 2 capturas: un único juego de puntos.
    expect(screen.getAllByRole('button', { name: /Ir a la imagen 2 de 2/ })).toHaveLength(1);
  });
});
