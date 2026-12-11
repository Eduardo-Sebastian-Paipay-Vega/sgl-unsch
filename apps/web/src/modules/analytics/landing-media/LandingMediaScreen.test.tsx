import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANDING_MEDIA_SLOTS, type LandingMediaSlotStatusDto } from '@sgl-unsch/contracts';
import { formatBytes, landingMediaAdapter, previewSrc, validateLandingImageFile } from './landing-media.adapter';
import { LandingMediaScreen } from './LandingMediaScreen';

const sessionState = vi.hoisted(() => ({ value: { status: 'authenticated', session: { rol: 'ADMIN' } } as Record<string, unknown> }));

vi.mock('@/shared/providers/session-provider', () => ({
  useSession: () => sessionState.value
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/imagenes-portal',
  useRouter: () => ({ push: vi.fn() })
}));

function slots(): LandingMediaSlotStatusDto[] {
  return LANDING_MEDIA_SLOTS.map((s) => ({
    ...s,
    current:
      s.id === 'hero'
        ? {
            slot: 'hero',
            src: '/api/v1/public/landing-media/hero/0123456789abcdef.webp',
            width: 1920,
            height: 1080,
            bytes: 150_000,
            originalBytes: 2_400_000,
            originalMime: 'image/jpeg',
            updatedAt: '2026-12-11T10:00:00.000Z',
            updatedBy: 'admin@unsch.edu.pe'
          }
        : null
  }));
}

describe('Imágenes del portal (ADMIN)', () => {
  beforeEach(() => {
    sessionState.value = { status: 'authenticated', session: { rol: 'ADMIN' } };
    vi.spyOn(landingMediaAdapter, 'pesoImagen').mockResolvedValue(42_000);
  });

  it('lista todas las imágenes del landing con ubicación, estado y peso', async () => {
    vi.spyOn(landingMediaAdapter, 'listar').mockResolvedValue(slots());
    render(<LandingMediaScreen />);

    for (const slot of LANDING_MEDIA_SLOTS) {
      expect(await screen.findByTestId(`landing-media-card-${slot.id}`)).toBeInTheDocument();
    }
    const hero = screen.getByTestId('landing-media-card-hero');
    expect(within(hero).getByText('Personalizada')).toBeInTheDocument();
    expect(within(hero).getByText('1920 × 1080 px')).toBeInTheDocument();
    expect(within(hero).getByText(formatBytes(150_000))).toBeInTheDocument();
    expect(within(hero).getByRole('button', { name: /Restaurar la imagen original/ })).toBeInTheDocument();

    const logo = screen.getByTestId('landing-media-card-logo');
    expect(within(logo).getByText('Original')).toBeInTheDocument();
    await waitFor(() => expect(within(logo).getByText(formatBytes(42_000))).toBeInTheDocument());
    expect(within(logo).queryByRole('button', { name: /Restaurar/ })).not.toBeInTheDocument();
    expect(screen.getByText(`1 de ${LANDING_MEDIA_SLOTS.length} personalizadas`)).toBeInTheDocument();
  });

  it('abre el diálogo de reemplazo con los límites del slot', async () => {
    vi.spyOn(landingMediaAdapter, 'listar').mockResolvedValue(slots());
    render(<LandingMediaScreen />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reemplazar Captura · Soporte' }));
    expect(await screen.findByText('Reemplazar: Captura · Soporte')).toBeInTheDocument();
    expect(screen.getByText(/máximo de 1600 × 1000 px/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Optimizar y publicar/ })).toBeDisabled();
  });

  it('muestra el error con opción de reintentar si la API falla', async () => {
    vi.spyOn(landingMediaAdapter, 'listar').mockRejectedValue(new Error('R2 no disponible'));
    render(<LandingMediaScreen />);
    expect(await screen.findByText('R2 no disponible')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reintentar/ })).toBeInTheDocument();
  });

  it('no consulta la API ni muestra acciones a otros roles', async () => {
    sessionState.value = { status: 'authenticated', session: { rol: 'TECNICO' } };
    const listar = vi.spyOn(landingMediaAdapter, 'listar').mockResolvedValue(slots());
    render(<LandingMediaScreen />);
    expect(await screen.findByText(/Solo el administrador \(ADMIN\)/)).toBeInTheDocument();
    expect(listar).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Reemplazar/ })).not.toBeInTheDocument();
  });
});

describe('landing-media.adapter', () => {
  it('valida formato y tamaño antes de subir', () => {
    expect(validateLandingImageFile({ name: 'a.png', type: 'image/png', size: 1000 })).toBeNull();
    expect(validateLandingImageFile({ name: 'a.gif', type: 'image/gif', size: 1000 })).toMatch(/formato no admitido/);
    expect(validateLandingImageFile({ name: 'a.svg', type: 'image/svg+xml', size: 1000 })).toMatch(/formato no admitido/);
    expect(validateLandingImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 11 * 1024 * 1024 })).toMatch(/supera el máximo/);
    expect(validateLandingImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 0 })).toMatch(/vacío/);
  });

  it('formatea pesos y resuelve la vista previa', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.00 MB');
    const [hero, pattern] = slots();
    expect(previewSrc(hero!, '')).toBe('/api/v1/public/landing-media/hero/0123456789abcdef.webp');
    expect(previewSrc(pattern!, '')).toBe('/brand/patron-andino-tile.webp');
  });
});
