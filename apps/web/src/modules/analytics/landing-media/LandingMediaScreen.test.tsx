import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LANDING_MEDIA_COLLECTIONS,
  LANDING_MEDIA_SLOTS,
  isLandingMediaFixedSlotId,
  type LandingMediaFixedSlotId,
  type LandingMediaCollectionId,
  type LandingMediaCollectionStatusDto,
  type LandingMediaItem,
  type LandingMediaSlotStatusDto
} from '@sgl-unsch/contracts';
import { ApiClientError } from '@/shared/api/client';
import {
  formatBytes,
  isRevisionConflict,
  itemPreviewSrc,
  landingMediaAdapter,
  previewSrc,
  validateLandingImageFile
} from './landing-media.adapter';
import { LandingMediaScreen } from './LandingMediaScreen';

const sessionState = vi.hoisted(() => ({ value: { status: 'authenticated', session: { rol: 'ADMIN' } } as Record<string, unknown> }));

vi.mock('@/shared/providers/session-provider', () => ({
  useSession: () => sessionState.value
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/imagenes-portal',
  useRouter: () => ({ push: vi.fn() })
}));

function item(id: string, extra: Partial<LandingMediaItem> = {}): LandingMediaItem {
  return {
    id,
    src: `/api/v1/public/landing-media/hero/${id.padEnd(16, '0').slice(0, 16)}.webp`,
    width: 1920,
    height: 1080,
    bytes: 150_000,
    originalBytes: 2_400_000,
    originalMime: 'image/jpeg',
    alt: `Alt ${id}`,
    pie: `Pie ${id}`,
    updatedAt: '2026-12-11T10:00:00.000Z',
    updatedBy: 'admin@unsch.edu.pe',
    ...extra
  };
}

function collection(
  id: LandingMediaCollectionId,
  items: LandingMediaItem[] = [],
  revision = 3
): LandingMediaCollectionStatusDto {
  const definition = LANDING_MEDIA_COLLECTIONS.find((c) => c.id === id)!;
  return { ...definition, defaults: [...definition.defaults], items, revision };
}

function collections(heroItems: LandingMediaItem[] = [item('aaaa'), item('bbbb'), item('cccc')]) {
  return [
    collection('hero', heroItems),
    collection('capturas-escritorio', [], 3),
    collection('capturas-movil', [], 3)
  ];
}

function slots(): LandingMediaSlotStatusDto[] {
  return LANDING_MEDIA_SLOTS.filter((s) => isLandingMediaFixedSlotId(s.id)).map((s) => ({
    ...s,
    id: s.id as LandingMediaFixedSlotId,
    current: null
  }));
}

function conflict() {
  return new ApiClientError(
    412,
    { statusCode: 412, timestamp: '', path: '', error: 'Precondition Failed', message: 'Otro administrador cambió las imágenes del portal.' },
    {}
  );
}

describe('Imágenes del portal (ADMIN)', () => {
  beforeEach(() => {
    sessionState.value = { status: 'authenticated', session: { rol: 'ADMIN' } };
    vi.spyOn(landingMediaAdapter, 'pesoImagen').mockResolvedValue(42_000);
    vi.spyOn(landingMediaAdapter, 'listar').mockResolvedValue(slots());
    // jsdom no implementa URL.createObjectURL (lo usan FileUpload y la vista previa).
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra la portada con contador, imágenes y pestañas por sección', async () => {
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue(collections());
    render(<LandingMediaScreen />);

    expect(await screen.findByTestId('landing-media-count-hero')).toHaveTextContent('3 / 6 imágenes');
    expect(screen.getByTestId('landing-media-item-aaaa')).toBeInTheDocument();
    expect(screen.getByText('Pie bbbb')).toBeInTheDocument();
    for (const name of ['Portada', 'Capturas de escritorio', 'Capturas móvil', 'Identidad']) {
      expect(screen.getByRole('tab', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Agregar imagen' })).toBeEnabled();
  });

  it('muestra el estado vacío con las imágenes por defecto y el skeleton mientras carga', async () => {
    let resolve!: (v: LandingMediaCollectionStatusDto[]) => void;
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockReturnValue(new Promise((r) => (resolve = r)));
    render(<LandingMediaScreen />);
    expect(screen.getByLabelText('Cargando imágenes')).toHaveAttribute('aria-busy', 'true');

    resolve(collections([]));
    expect(await screen.findByText(/Usando imágenes por defecto/)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Imágenes por defecto' })).toBeInTheDocument();
    expect(screen.getByTestId('landing-media-count-hero')).toHaveTextContent('0 / 6 imágenes');
  });

  it('desactiva Agregar imagen y avisa al llegar al máximo', async () => {
    const full = Array.from({ length: 6 }, (_, i) => item(`img${i}`));
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue(collections(full));
    render(<LandingMediaScreen />);

    expect(await screen.findByText(/Alcanzaste el máximo de 6 imágenes/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar imagen' })).toBeDisabled();
  });

  it('muestra el error con opción de reintentar si la API falla', async () => {
    const listar = vi
      .spyOn(landingMediaAdapter, 'listarColecciones')
      .mockRejectedValueOnce(new Error('R2 no disponible'))
      .mockResolvedValue(collections());
    render(<LandingMediaScreen />);

    expect(await screen.findByText('R2 no disponible')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(await screen.findByTestId('landing-media-count-hero')).toBeInTheDocument();
    expect(listar).toHaveBeenCalledTimes(2);
  });

  it('agrega una imagen: valida onBlur, envía la revisión y actualiza el contador', async () => {
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue(collections());
    const nueva = item('dddd');
    const agregar = vi.spyOn(landingMediaAdapter, 'agregarItem').mockResolvedValue({
      item: nueva,
      collection: collection('hero', [item('aaaa'), item('bbbb'), item('cccc'), nueva], 4),
      originalBytes: 2_400_000,
      optimizedBytes: 150_000,
      savingsPercent: 94
    });
    render(<LandingMediaScreen />);

    fireEvent.click(await screen.findByRole('button', { name: 'Agregar imagen' }));
    const dialog = await screen.findByRole('dialog');

    const alt = within(dialog).getByLabelText(/Texto alternativo/);
    fireEvent.focus(alt);
    fireEvent.blur(alt);
    expect(await within(dialog).findByText('El texto alternativo es obligatorio.')).toBeInTheDocument();

    // Sin archivo no se envía.
    fireEvent.change(alt, { target: { value: 'Laboratorio de química' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Optimizar y publicar/ }));
    expect(await within(dialog).findByText('Selecciona una imagen.')).toBeInTheDocument();
    expect(agregar).not.toHaveBeenCalled();

    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement;
    const archivo = new File([new Uint8Array(2048)], 'lab.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [archivo] } });
    await waitFor(() => expect(within(dialog).getByText(/lab\.jpg/)).toBeInTheDocument());

    fireEvent.click(within(dialog).getByRole('button', { name: /Optimizar y publicar/ }));
    await waitFor(() => expect(agregar).toHaveBeenCalledTimes(1));
    const [coleccion, file, fields, revision] = agregar.mock.calls[0]!;
    expect(coleccion).toBe('hero');
    expect(file).toBe(archivo);
    expect(fields).toEqual({ alt: 'Laboratorio de química' });
    expect(revision).toBe(3);

    expect(await within(dialog).findByText('Imagen publicada')).toBeInTheDocument();
    expect(within(dialog).getByText('−94%')).toBeInTheDocument();
    expect(screen.getByTestId('landing-media-count-hero')).toHaveTextContent('4 / 6 imágenes');
    expect(screen.getByTestId('landing-media-item-dddd')).toBeInTheDocument();
  });

  it('reordena con Bajar y envía el nuevo orden con la revisión vigente', async () => {
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue(collections());
    const reordenar = vi
      .spyOn(landingMediaAdapter, 'reordenar')
      .mockResolvedValue(collection('hero', [item('bbbb'), item('aaaa'), item('cccc')], 4));
    render(<LandingMediaScreen />);

    fireEvent.click(await screen.findByRole('button', { name: 'Bajar la imagen 1 de Portada' }));
    await waitFor(() => expect(reordenar).toHaveBeenCalledWith('hero', ['bbbb', 'aaaa', 'cccc'], 3));

    await waitFor(() => {
      const cards = screen.getAllByTestId(/^landing-media-item-/);
      expect(cards.map((c) => c.getAttribute('data-testid'))).toEqual([
        'landing-media-item-bbbb',
        'landing-media-item-aaaa',
        'landing-media-item-cccc'
      ]);
    });
    expect(screen.getByRole('button', { name: 'Subir la imagen 1 de Portada' })).toBeDisabled();
  });

  it('elimina tras confirmar y actualiza la colección', async () => {
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue(collections());
    const eliminar = vi
      .spyOn(landingMediaAdapter, 'eliminarItem')
      .mockResolvedValue(collection('hero', [item('aaaa'), item('cccc')], 4));
    render(<LandingMediaScreen />);

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar la imagen 2 de Portada' }));
    await screen.findByText('Eliminar imagen');
    expect(eliminar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(eliminar).toHaveBeenCalledWith('hero', 'bbbb', 3));
    await waitFor(() => expect(screen.getByTestId('landing-media-count-hero')).toHaveTextContent('2 / 6 imágenes'));
    expect(screen.queryByTestId('landing-media-item-bbbb')).not.toBeInTheDocument();
  });

  it('ante un 412 avisa que otro administrador cambió la sección y recarga la colección', async () => {
    const listar = vi
      .spyOn(landingMediaAdapter, 'listarColecciones')
      .mockResolvedValueOnce(collections())
      .mockResolvedValue([collection('hero', [item('zzzz')], 9), collection('capturas-escritorio', [], 9), collection('capturas-movil', [], 9)]);
    const eliminar = vi.spyOn(landingMediaAdapter, 'eliminarItem').mockRejectedValue(conflict());
    render(<LandingMediaScreen />);

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar la imagen 1 de Portada' }));
    await screen.findByText('Eliminar imagen');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByText('Otro administrador cambió esta sección')).toBeInTheDocument();
    await waitFor(() => expect(listar).toHaveBeenCalledTimes(2));
    expect(eliminar).toHaveBeenCalledTimes(1);
    expect(await screen.findByTestId('landing-media-item-zzzz')).toBeInTheDocument();
    expect(screen.getByTestId('landing-media-count-hero')).toHaveTextContent('1 / 6 imágenes');
  });

  it('edita los datos de una captura con el área y la ruta, y cierra el diálogo', async () => {
    const captura = item('cap1', { area: 'soporte', pie: 'Bandeja', ruta: 'sgl.unsch.edu.pe/incidencias' });
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue([
      collection('hero', []),
      collection('capturas-escritorio', [captura]),
      collection('capturas-movil', [])
    ]);
    const editar = vi
      .spyOn(landingMediaAdapter, 'editarItem')
      .mockResolvedValue(collection('capturas-escritorio', [{ ...captura, pie: 'Bandeja general' }], 4));
    render(<LandingMediaScreen />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Capturas de escritorio' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Editar datos de la imagen 1 de Capturas de escritorio' }));
    const dialog = await screen.findByRole('dialog');
    const pie = within(dialog).getByLabelText(/Pie de imagen/);
    expect(pie).toHaveValue('Bandeja');
    fireEvent.change(pie, { target: { value: 'Bandeja general' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Guardar cambios/ }));

    await waitFor(() =>
      expect(editar).toHaveBeenCalledWith(
        'capturas-escritorio',
        'cap1',
        { alt: 'Alt cap1', pie: 'Bandeja general', area: 'soporte', ruta: 'sgl.unsch.edu.pe/incidencias' },
        3
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Bandeja general')).toBeInTheDocument();
  });

  it('en Identidad muestra solo el patrón andino y el logotipo', async () => {
    vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue(collections());
    render(<LandingMediaScreen />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Identidad' }));
    expect(await screen.findByTestId('landing-media-card-patron-andino')).toBeInTheDocument();
    expect(screen.getByTestId('landing-media-card-logo')).toBeInTheDocument();
    expect(screen.queryByTestId('landing-media-card-hero')).not.toBeInTheDocument();
  });

  it('no consulta la API ni muestra acciones a otros roles', async () => {
    sessionState.value = { status: 'authenticated', session: { rol: 'TECNICO' } };
    const listar = vi.spyOn(landingMediaAdapter, 'listarColecciones').mockResolvedValue(collections());
    render(<LandingMediaScreen />);
    expect(await screen.findByText(/Solo el administrador \(ADMIN\)/)).toBeInTheDocument();
    expect(listar).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Agregar imagen/ })).not.toBeInTheDocument();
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

  it('formatea pesos y resuelve las vistas previas', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.00 MB');
    const pattern = slots().find((s) => s.id === 'patron-andino')!;
    expect(previewSrc(pattern, '')).toBe('/brand/patron-andino-tile.webp');
    expect(itemPreviewSrc(item('aaaa'), 'http://api')).toBe('http://api/api/v1/public/landing-media/hero/aaaa000000000000.webp');
  });

  it('reconoce el 412 como conflicto de revisión', () => {
    expect(isRevisionConflict(conflict())).toBe(true);
    expect(isRevisionConflict(new Error('x'))).toBe(false);
  });
});
