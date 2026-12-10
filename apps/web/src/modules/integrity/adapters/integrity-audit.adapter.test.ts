import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UserProfileDto } from '@sgl-unsch/contracts';
import { mockApi } from '@/shared/api/test-utils';
import { setCurrentSession, toSessionSnapshot } from '@/shared/session/session-store';
import {
  IntegrityAdapterError,
  integrityAuditAdapter,
  obtenerSesionIntegridad
} from './integrity-audit.adapter';

const ENTRY = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  usuarioId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  actorSistema: null,
  accion: 'ACTUALIZAR_LAYOUT_2D',
  entidad: 'laboratorios',
  entidadId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  detalles: { totalPuestos: 3 },
  direccionIp: '10.0.0.5',
  correlationId: 'corr-evento-1',
  fechaEvento: '2026-11-30T15:00:00.000Z'
};

function pathOf(url: string): string {
  return url.replace(/^https?:\/\/[^/]+/, '');
}

function setCsrfCookie() {
  document.cookie = 'sgl_csrf=csrf-test; path=/';
}

afterEach(() => {
  vi.unstubAllGlobals();
  setCurrentSession(null);
  document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

describe('TEST-RUTA-R32-FUNC-obtenerSesionIntegridad-CONTRATO', () => {
  it('usa la sesión real y cae a TECNICO sin sesión (ignora ?rol=)', () => {
    window.history.replaceState({}, '', '/auditoria?rol=ADMIN');
    expect(obtenerSesionIntegridad('ADMIN')).toEqual({ rol: 'TECNICO', email: '' });

    const usuario = {
      id: 'u1',
      email: 'admin@unsch.edu.pe',
      nombreCompleto: 'Admin',
      roles: ['ADMIN'],
      scope: {},
      estadoCuenta: 'ACTIVA',
      estaActivo: true,
      version: 1
    } as unknown as UserProfileDto;
    setCurrentSession(toSessionSnapshot(usuario));
    expect(obtenerSesionIntegridad()).toEqual({ rol: 'ADMIN', email: 'admin@unsch.edu.pe' });
    window.history.replaceState({}, '', '/');
  });
});

describe('TEST-RUTA-R32-FUNC-listAuditLogs-CONTRATO', () => {
  it('llama GET /integrity/audit-logs con filtros y paginación y mapea sin inventar hashes', async () => {
    const { calls } = mockApi([
      {
        path: /^\/api\/v1\/integrity\/audit-logs\?/,
        body: { items: [ENTRY], total: 41, page: 2, pageSize: 20, totalPages: 3 }
      }
    ]);

    const res = await integrityAuditAdapter.listAuditLogs(
      {
        entidad: 'laboratorios',
        accion: 'TODAS',
        query: 'corr-evento-1',
        fechaInicio: '2026-11-01',
        fechaFin: '2026-11-30',
        page: 2,
        pageSize: 20
      },
      'ADMIN'
    );

    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('GET');
    const url = new URL(calls[0].url);
    expect(url.pathname).toBe('/api/v1/integrity/audit-logs');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      entidad: 'laboratorios',
      correlationId: 'corr-evento-1',
      fechaDesde: '2026-11-01',
      fechaHasta: '2026-11-30',
      page: '2',
      pageSize: '20'
    });

    expect(res.total).toBe(41);
    expect(res.items[0]).toEqual({
      id: ENTRY.id,
      secuencia: 0,
      fechaEvento: ENTRY.fechaEvento,
      actorNombre: '',
      actorEmail: null,
      actorSistema: null,
      accion: 'ACTUALIZAR_LAYOUT_2D',
      entidad: 'laboratorios',
      entidadId: ENTRY.entidadId,
      direccionIp: '10.0.0.5',
      agenteUsuario: '',
      correlationId: 'corr-evento-1',
      hashPrevio: '',
      hashActual: '',
      detalles: { antes: null, despues: { totalPuestos: 3 }, motivo: undefined }
    });
  });

  it('traduce un 403 RFC 9457 conservando status, code y traceId', async () => {
    mockApi([{ path: /\/integrity\/audit-logs/, status: 403, body: { code: 'ROLE_FORBIDDEN', detail: 'Solo ADMIN' } }]);
    const err = await integrityAuditAdapter
      .listAuditLogs({ page: 1, pageSize: 10 }, 'TECNICO')
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(IntegrityAdapterError);
    expect(err).toMatchObject({ status: 403, code: 'ROLE_FORBIDDEN', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R32-FUNC-getAuditLogDetail-CONTRATO', () => {
  it('llama GET /integrity/audit-logs/{id} y mapea agenteUsuario y antes/después', async () => {
    const { calls } = mockApi([
      {
        path: `/integrity/audit-logs/${ENTRY.id}`,
        body: {
          ...ENTRY,
          detalles: { antes: { estado: 'A' }, despues: { estado: 'B' }, motivo: 'Corrección' },
          agenteUsuario: 'Mozilla/5.0'
        }
      }
    ]);
    const res = await integrityAuditAdapter.getAuditLogDetail(ENTRY.id, 'ADMIN');
    expect(calls[0].method).toBe('GET');
    expect(pathOf(calls[0].url)).toBe(`/api/v1/integrity/audit-logs/${ENTRY.id}`);
    expect(res.agenteUsuario).toBe('Mozilla/5.0');
    expect(res.detalles).toEqual({ antes: { estado: 'A' }, despues: { estado: 'B' }, motivo: 'Corrección' });
  });

  it('traduce un 404 RFC 9457 conservando status, code y traceId', async () => {
    mockApi([{ path: /\/integrity\/audit-logs\//, status: 404, body: { code: 'AUDIT_LOG_NOT_FOUND', detail: 'No existe' } }]);
    const err = await integrityAuditAdapter.getAuditLogDetail(ENTRY.id, 'ADMIN').catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 404, code: 'AUDIT_LOG_NOT_FOUND', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R32-FUNC-verifyAuditHashChain-DEFERRED', () => {
  it('lanza 501 FEATURE_DEFERRED (PD-R05, pendiente de especificación) sin llamar a la API', async () => {
    const { calls } = mockApi([]);
    const err = await integrityAuditAdapter.verifyAuditHashChain('ADMIN').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(IntegrityAdapterError);
    expect(err).toMatchObject({ status: 501, code: 'FEATURE_DEFERRED' });
    expect((err as Error).message).toContain('pendiente de especificación');
    expect(calls).toHaveLength(0);
  });
});

describe('TEST-RUTA-R33-FUNC-getConsistencyReport-CONTRATO', () => {
  it('llama GET /auditoria/consistencia y mapea hallazgos sin reparación automática', async () => {
    const { calls } = mockApi([
      {
        path: '/auditoria/consistencia',
        body: [
          {
            id: 'aud-1',
            hallazgos_totales: 1,
            ejecutado_en: '2026-12-06T10:00:00.000Z',
            detalle_hallazgos: [
              { activoId: 'act-1', codigo: 'UNSCH-001', regla: 'INV-ACT-01', detalle: 'Activo DE_BAJA marcado OPERATIVO' }
            ]
          }
        ]
      }
    ]);
    const res = await integrityAuditAdapter.getConsistencyReport({}, 'ADMIN');
    expect(calls[0].method).toBe('GET');
    expect(pathOf(calls[0].url)).toBe('/api/v1/auditoria/consistencia');
    expect(res.inconsistencias).toHaveLength(1);
    expect(res.inconsistencias[0]).toMatchObject({
      reglaCodigo: 'INV-ACT-01',
      entidadCodigo: 'UNSCH-001',
      reparableAutomaticamente: false
    });
  });
});

describe('TEST-RUTA-R33-FUNC-runConsistencyDiagnostic-CONTRATO', () => {
  it('llama POST /auditoria/consistencia/ejecutar con CSRF y devuelve conteo', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      {
        method: 'POST',
        path: '/auditoria/consistencia/ejecutar',
        body: { id: 'aud-2', hallazgos_totales: 2, detalle_hallazgos: [{}, {}] }
      }
    ]);
    const res = await integrityAuditAdapter.runConsistencyDiagnostic('ADMIN');
    expect(calls[0].method).toBe('POST');
    expect(pathOf(calls[0].url)).toBe('/api/v1/auditoria/consistencia/ejecutar');
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res).toEqual({ reglasEvaluadas: 1, detectadas: 2 });
  });
});
