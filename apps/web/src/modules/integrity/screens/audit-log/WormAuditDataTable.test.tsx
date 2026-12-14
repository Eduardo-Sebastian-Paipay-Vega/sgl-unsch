import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AuditLogEntryDTO } from '@/modules/integrity/adapters/integrity-audit.adapter';
import { WormAuditDataTable } from './WormAuditDataTable';

function entry(id: string, accion: string): AuditLogEntryDTO {
  return {
    id,
    secuencia: 0,
    fechaEvento: '2026-12-14T15:00:00.000Z',
    actorNombre: '',
    actorEmail: null,
    actorSistema: 'SISTEMA',
    accion,
    entidad: 'laboratorios',
    entidadId: `ent-${id}`,
    direccionIp: '',
    agenteUsuario: '',
    correlationId: `corr-${id}`,
    hashPrevio: '',
    hashActual: '',
    detalles: { antes: null, despues: null }
  };
}

describe('WormAuditDataTable', () => {
  it('muestra acciones de dominio y códigos desconocidos sin romper la pantalla', () => {
    const items = [
      entry('1', 'ACTUALIZAR_LAYOUT_2D'),
      entry('2', 'TRANSFER_APPROVE'),
      entry('3', 'ACCESS_DENIED'),
      entry('4', 'CODIGO_NUEVO_QUE_NO_EXISTE')
    ];

    render(
      <WormAuditDataTable
        items={items}
        totalRecords={items.length}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        onInspectEntry={vi.fn()}
      />
    );

    for (const item of items) {
      expect(screen.getByText(item.accion)).toBeInTheDocument();
    }
  });
});
