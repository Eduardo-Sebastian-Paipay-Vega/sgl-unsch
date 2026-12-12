import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const listarLaboratorios = vi.fn();
const listarInsumos = vi.fn();

vi.mock('../adapters/supplies-kardex.adapter', () => ({
  suppliesKardexAdapter: {
    listarLaboratorios: (...a: unknown[]) => listarLaboratorios(...a),
    listarInsumos: (...a: unknown[]) => listarInsumos(...a),
    listarKardex: vi.fn().mockResolvedValue([]),
    listarResiduos: vi.fn().mockResolvedValue([]),
    listarHojasMsds: vi.fn().mockResolvedValue([]),
    listarCustodias: vi.fn().mockResolvedValue([])
  }
}));
vi.mock('../adapters/ops-session.adapter', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  obtenerSesionOps: () => ({ rol: 'RESPONSABLE_LAB', nombre: 'Responsable de Laboratorio' })
}));

import { SuppliesScreen } from './SuppliesScreen';

describe('SuppliesScreen: patrón enabled: !!labId (T-06)', () => {
  beforeEach(() => {
    listarLaboratorios.mockReset();
    listarInsumos.mockReset();
  });

  it('con laboratorios vacíos muestra estado vacío y no consulta insumos', async () => {
    listarLaboratorios.mockResolvedValue([]);
    render(<SuppliesScreen />);
    expect(await screen.findByText('Aún no hay laboratorios registrados')).toBeInTheDocument();
    expect(listarInsumos).not.toHaveBeenCalled();
  });

  it('si fallan los laboratorios muestra el error con reintento y no esqueletos infinitos', async () => {
    listarLaboratorios.mockRejectedValue(new Error('sin red'));
    render(<SuppliesScreen />);
    expect((await screen.findAllByText('No se pudieron cargar los laboratorios')).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
    expect(document.querySelector('.p-skeleton')).toBeNull();
    await waitFor(() => expect(listarInsumos).not.toHaveBeenCalled());
  });
});
