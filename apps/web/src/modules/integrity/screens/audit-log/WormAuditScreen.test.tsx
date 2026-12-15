import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrimeReactProvider } from 'primereact/api';
import type { UserProfileDto } from '@sgl-unsch/contracts';
import { setCurrentSession, toSessionSnapshot } from '@/shared/session/session-store';
import { AuditoriaWormScreen } from './AuditoriaWormScreen';
import { WormAuditDataTable } from './WormAuditDataTable';
import type { AuditLogEntryDTO } from '@/modules/integrity/adapters/integrity-audit.adapter';

function makeEntry(accion: string, id = '11111111-1111-4111-8111-111111111111'): AuditLogEntryDTO {
  return {
    id,
    secuencia: 1,
    fechaEvento: '2026-12-14T12:00:00.000Z',
    actorNombre: '',
    actorEmail: null,
    actorSistema: 'SISTEMA',
    accion,
    entidad: 'laboratorios',
    entidadId: '22222222-2222-4222-8222-222222222222',
    direccionIp: '10.0.0.1',
    agenteUsuario: '',
    correlationId: 'corr-worm-1',
    hashPrevio: '',
    hashActual: '',
    detalles: { antes: null, despues: { ok: true } }
  };
}

describe('WormAuditDataTable & AuditoriaWormScreen (E0-01)', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        media: '(max-width: 767px)',
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    );
    const admin = {
      id: 'admin-1',
      email: 'admin@unsch.edu.pe',
      nombreCompleto: 'Admin UNSCH',
      roles: ['ADMIN'],
      scope: {},
      estadoCuenta: 'ACTIVA',
      estaActivo: true,
      version: 1
    } as unknown as UserProfileDto;
    setCurrentSession(toSessionSnapshot(admin));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    setCurrentSession(null);
  });

  it('renderiza ACTUALIZAR_LAYOUT_2D y acciones desconocidas sin lanzar TypeError', () => {
    render(
      <WormAuditDataTable
        items={[
          makeEntry('ACTUALIZAR_LAYOUT_2D', '11111111-1111-4111-8111-111111111111'),
          makeEntry('ACCION_DESCONOCIDA_999', '11111111-1111-4111-8111-111111111112')
        ]}
        totalRecords={2}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        onInspectEntry={vi.fn()}
      />
    );

    expect(screen.getByText('ACTUALIZAR_LAYOUT_2D')).toBeInTheDocument();
    expect(screen.getByText('ACCION_DESCONOCIDA_999')).toBeInTheDocument();
  });

  it('permite filtrar por acciones reales de dominio y envía ?accion= a la API', async () => {
    const apiRow1 = {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      usuarioId: 'u1',
      actorSistema: null,
      accion: 'ACTUALIZAR_LAYOUT_2D',
      entidad: 'laboratorios',
      entidadId: 'lab-1',
      detalles: { totalPuestos: 12 },
      direccionIp: '10.0.0.5',
      correlationId: 'corr-1',
      fechaEvento: '2026-12-14T12:00:00.000Z'
    };
    const apiRow2 = {
      ...apiRow1,
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      accion: 'UPDATE_ASSET',
      entidad: 'activos'
    };

    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        calls.push(url);
        const parsed = new URL(url, 'http://localhost');
        const accion = parsed.searchParams.get('accion');
        const items = accion
          ? [apiRow1, apiRow2].filter((r) => r.accion === accion)
          : [apiRow1, apiRow2];
        return new Response(
          JSON.stringify({
            success: true,
            data: { items, total: items.length, page: 1, pageSize: 10, totalPages: 1 },
            timestamp: '2026-12-14T12:00:00.000Z'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      })
    );

    render(
      <PrimeReactProvider>
        <AuditoriaWormScreen />
      </PrimeReactProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('ACTUALIZAR_LAYOUT_2D')).toBeInTheDocument();
      expect(screen.getByText('UPDATE_ASSET')).toBeInTheDocument();
    });

    const dropdownEl = document.querySelector('#audit-filter-accion')?.closest('.p-dropdown') as HTMLElement | null;
    expect(dropdownEl).not.toBeNull();
    fireEvent.click(dropdownEl as Element);

    const option = await waitFor(() => {
      const el = document.querySelector('li[role="option"][aria-label="ACTUALIZAR_LAYOUT_2D"]');
      expect(el).not.toBeNull();
      return el!;
    });
    fireEvent.click(option);

    await waitFor(() => {
      const filteredCall = calls.find((u) => new URL(u, 'http://localhost').searchParams.get('accion') === 'ACTUALIZAR_LAYOUT_2D');
      expect(filteredCall).toBeDefined();
    });

    await waitFor(() => {
      expect(screen.queryByText('UPDATE_ASSET')).not.toBeInTheDocument();
      expect(screen.getAllByText('ACTUALIZAR_LAYOUT_2D').length).toBeGreaterThanOrEqual(1);
    });
  });
});
