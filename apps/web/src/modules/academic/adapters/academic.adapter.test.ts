import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';
import { mockApi, setCsrfCookie } from '@/shared/api/test-utils';
import { setCurrentSession, type SessionRole } from '@/shared/session/session-store';
import { AcademicAdapterError, academicAdapter } from './academic.adapter';

const LAB_ID = '11111111-1111-4111-8111-111111111111';
const GRUPO_ID = '22222222-2222-4222-8222-222222222222';
const PUESTO_ID = '33333333-3333-4333-8333-333333333333';
const SESION_ID = '44444444-4444-4444-8444-444444444444';
const INSUMO_ID = '55555555-5555-4555-8555-555555555555';

function asRole(rol: SessionRole) {
  setCurrentSession({
    usuario: { roles: [rol] } as never,
    rol,
    roles: [rol],
    scope: {}
  });
}

const labRow = {
  id: LAB_ID,
  escuelaId: 'esc-1',
  codigoSala: 'LA-18',
  nombreLab: 'Laboratorio de Redes',
  pabellon: 'H',
  piso: '2',
  tipoAmbiente: 'LABORATORIO',
  capacidadPuestos: 24,
  esMultidisciplinario: false,
  tipoLaboratorio: 'computo',
  estaActivo: true,
  version: 1
};
const depositRow = { ...labRow, id: 'dep-1', tipoAmbiente: 'DEPOSITO' };
const grupoRow = {
  id: GRUPO_ID,
  laboratorio_id: LAB_ID,
  periodo_academico: '2026-II',
  codigo_asignatura: 'IS-488',
  nombre_asignatura: 'Ingeniería de Software',
  grupo_codigo: 'G-01',
  docente_responsable_nombre: 'Docente X',
  version: 1
};
const insumoRow = {
  id: INSUMO_ID,
  laboratorioId: LAB_ID,
  codigo: 'INS-01',
  nombre: 'Guantes de nitrilo',
  unidadMedida: 'caja',
  stockMinimo: 2,
  saldoTotal: 30,
  version: 1
};
const puestoRow = {
  id: PUESTO_ID,
  laboratorio_id: LAB_ID,
  codigo_puesto: 'PC-01',
  etiqueta: null,
  coordenada_x_2d: '1',
  coordenada_y_2d: '1',
  condicion: 'HABILITADO',
  version: 3
};
const sesionRow = {
  id: SESION_ID,
  grupo_id: GRUPO_ID,
  laboratorio_id: LAB_ID,
  tema_practica: 'VLANs',
  guia_practica_codigo: 'GP-03',
  estado: 'ABIERTA',
  asistencias_detalle: {},
  incidencias_observadas: null,
  abierta_en: '2026-12-01T13:00:00.000Z',
  cerrada_en: null,
  hash_bitacora: null,
  version: 4
};

const conflict = (detail = 'Conflicto') => ({ code: 'CONFLICT_BUSINESS', detail });

beforeEach(() => {
  asRole('RESPONSABLE_LAB');
});

afterEach(() => {
  document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  setCurrentSession(null);
  vi.unstubAllGlobals();
});

async function expectAcademicError(p: Promise<unknown>, status: number, code: string) {
  const err = await p.catch((e: unknown) => e);
  expect(err).toBeInstanceOf(AcademicAdapterError);
  const e = err as AcademicAdapterError;
  expect(e.status).toBe(status);
  expect(e.code).toBe(code);
  return e;
}

describe('TEST-RUTA-R34-FUNC-getPracticasBootstrap-CONTRATO', () => {
  it('GET /laboratorios + /academico/grupos + /materiales/insumos y mapea al DTO de pantalla', async () => {
    const { calls } = mockApi([
      { path: '/laboratorios', body: [labRow, depositRow] },
      { path: '/academico/grupos', body: [grupoRow] },
      { path: '/materiales/insumos', body: [insumoRow] }
    ]);
    const res = await academicAdapter.getPracticasBootstrap();
    expect(calls.map((c) => `${c.method} ${c.url.replace(/^.*\/api\/v1/, '')}`).sort()).toEqual([
      'GET /academico/grupos',
      'GET /laboratorios',
      'GET /materiales/insumos'
    ]);
    expect(res.labs).toEqual([
      {
        id: LAB_ID,
        codigo: 'LA-18',
        nombre: 'Laboratorio de Redes',
        facultad: '',
        escuela: '',
        capacidad_sala: 24,
        pabellon: 'H',
        tipo: 'COMPUTO'
      }
    ]);
    expect(res.grupos[0]).toMatchObject({ id: GRUPO_ID, laboratorio_id: LAB_ID, grupo_codigo: 'G-01' });
    expect(res.insumos).toEqual([
      { id: INSUMO_ID, codigo: 'INS-01', nombre: 'Guantes de nitrilo', unidad: 'caja', stock_disponible: 30 }
    ]);
  });

  it('con rol TECNICO no pide grupos ni insumos y devuelve listas vacías', async () => {
    asRole('TECNICO');
    const { calls } = mockApi([{ path: '/laboratorios', body: [labRow] }]);
    const res = await academicAdapter.getPracticasBootstrap();
    expect(calls).toHaveLength(1);
    expect(res.grupos).toEqual([]);
    expect(res.insumos).toEqual([]);
  });

  it('traduce un 403 RFC 9457 con el correlationId del servidor', async () => {
    mockApi([
      { path: '/laboratorios', status: 403, body: { code: 'FORBIDDEN_SCOPE', detail: 'Sin alcance' } },
      { path: '/academico/grupos', body: [] },
      { path: '/materiales/insumos', body: [] }
    ]);
    const e = await expectAcademicError(academicAdapter.getPracticasBootstrap(), 403, 'FORBIDDEN_SCOPE');
    expect(e.correlationId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R34-FUNC-getSeatsAndSession-CONTRATO', () => {
  it('GET puestos + sesiones?laboratorioId= y elige la sesión ABIERTA del grupo', async () => {
    const { calls } = mockApi([
      { path: `/academico/laboratorios/${LAB_ID}/puestos`, body: [puestoRow] },
      {
        path: '/academico/sesiones',
        body: [{ ...sesionRow, id: 'otra', grupo_id: 'otro-grupo' }, sesionRow]
      }
    ]);
    const res = await academicAdapter.getSeatsAndSession(LAB_ID, GRUPO_ID);
    const urls = calls.map((c) => c.url);
    expect(urls.some((u) => u.endsWith(`/api/v1/academico/laboratorios/${LAB_ID}/puestos`))).toBe(true);
    expect(urls.some((u) => u.endsWith(`/api/v1/academico/sesiones?laboratorioId=${LAB_ID}`))).toBe(true);
    expect(calls.every((c) => c.method === 'GET')).toBe(true);
    expect(res.seats).toEqual([
      {
        id: PUESTO_ID,
        laboratorio_id: LAB_ID,
        numero_puesto: 1,
        etiqueta: 'PC-01',
        condicion: 'HABILITADO',
        asignado_estudiante: null
      }
    ]);
    expect(res.session).toMatchObject({
      id: SESION_ID,
      grupo_id: GRUPO_ID,
      estado: 'ABIERTA',
      qr_token: '',
      incidencias_observadas: '',
      hash_bitacora: null,
      asistencias_detalle: []
    });
    expect(res.dispatches).toEqual([]);
  });

  it('traduce un 404 RFC 9457 con el correlationId del servidor', async () => {
    mockApi([
      { path: '/puestos', status: 404, body: { code: 'LAB_NOT_FOUND', detail: 'No existe' } },
      { path: '/academico/sesiones', body: [] }
    ]);
    const e = await expectAcademicError(academicAdapter.getSeatsAndSession(LAB_ID, GRUPO_ID), 404, 'LAB_NOT_FOUND');
    expect(e.correlationId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R34-FUNC-assignSeat-CONTRATO', () => {
  it('POST /academico/grupos/{id}/matriculas con CSRF e Idempotency-Key', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      {
        method: 'POST',
        path: `/academico/grupos/${GRUPO_ID}/matriculas`,
        status: 201,
        body: {
          id: 'mat-1',
          grupo_id: GRUPO_ID,
          puesto_id: PUESTO_ID,
          codigo_estudiante: '20210456',
          nombre_estudiante: 'Ana Quispe',
          asignado_en: '2026-12-01T13:05:00.000Z'
        }
      }
    ]);
    const seat = await academicAdapter.assignSeat({
      grupoId: GRUPO_ID,
      puestoId: PUESTO_ID,
      codigoEstudiante: ' 20210456 ',
      nombreEstudiante: 'Ana Quispe'
    });
    const c = calls[0];
    expect(c.method).toBe('POST');
    expect(c.url).toMatch(new RegExp(`/api/v1/academico/grupos/${GRUPO_ID}/matriculas$`));
    expect(c.headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(c.headers.get('Idempotency-Key')).toBeTruthy();
    expect(c.body).toEqual({ puestoId: PUESTO_ID, codigoEstudiante: '20210456', nombreEstudiante: 'Ana Quispe' });
    expect(seat.id).toBe(PUESTO_ID);
    expect(seat.asignado_estudiante).toEqual({
      codigo_estudiante: '20210456',
      nombre_estudiante: 'Ana Quispe',
      asignado_en: '2026-12-01T13:05:00.000Z'
    });
  });

  it('traduce un 409 RFC 9457 con el correlationId del servidor', async () => {
    mockApi([{ method: 'POST', path: '/matriculas', status: 409, body: conflict('Puesto ocupado') }]);
    const e = await expectAcademicError(
      academicAdapter.assignSeat({ grupoId: GRUPO_ID, puestoId: PUESTO_ID, codigoEstudiante: 'x', nombreEstudiante: 'y' }),
      409,
      'CONFLICT_BUSINESS'
    );
    expect(e.correlationId).toBe('corr-test');
    expect(e.detail).toBe('Puesto ocupado');
  });
});

describe('TEST-RUTA-R34-FUNC-openSession-CONTRATO', () => {
  it('POST /academico/sesiones/abrir con CSRF, Idempotency-Key y cuerpo del contrato', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'POST', path: '/academico/sesiones/abrir', status: 201, body: { ...sesionRow, etag: '"4"' } }
    ]);
    const s = await academicAdapter.openSession({
      grupoId: GRUPO_ID,
      laboratorioId: LAB_ID,
      temaPractica: ' VLANs ',
      guiaPracticaCodigo: 'GP-03'
    });
    const c = calls[0];
    expect(c.method).toBe('POST');
    expect(c.url).toMatch(/\/api\/v1\/academico\/sesiones\/abrir$/);
    expect(c.headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(c.headers.get('Idempotency-Key')).toBeTruthy();
    expect(c.body).toEqual({ grupoId: GRUPO_ID, temaPractica: 'VLANs', guiaPracticaCodigo: 'GP-03' });
    expect(s).toMatchObject({ id: SESION_ID, estado: 'ABIERTA', guia_practica_codigo: 'GP-03' });
  });

  it('traduce un 409 RFC 9457 con el correlationId del servidor', async () => {
    mockApi([{ method: 'POST', path: '/sesiones/abrir', status: 409, body: conflict() }]);
    const e = await expectAcademicError(
      academicAdapter.openSession({ grupoId: GRUPO_ID, laboratorioId: LAB_ID, temaPractica: 't', guiaPracticaCodigo: '' }),
      409,
      'CONFLICT_BUSINESS'
    );
    expect(e.correlationId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R34-FUNC-closeSession-CONTRATO', () => {
  it('POST /academico/sesiones/cerrar con If-Match de la versión leída y hash del servidor', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { path: '/puestos', body: [] },
      { path: '/academico/sesiones', body: [sesionRow] },
      {
        method: 'POST',
        path: '/academico/sesiones/cerrar',
        body: {
          ...sesionRow,
          estado: 'CERRADA',
          cerrada_en: '2026-12-01T15:00:00.000Z',
          hash_bitacora: 'a'.repeat(64),
          incidencias_observadas: 'Sin novedades',
          version: 5
        }
      }
    ]);
    await academicAdapter.getSeatsAndSession(LAB_ID, GRUPO_ID);
    const s = await academicAdapter.closeSession({ sessionId: SESION_ID, incidenciasObservadas: 'Sin novedades' });
    const c = calls.find((x) => x.method === 'POST')!;
    expect(c.url).toMatch(/\/api\/v1\/academico\/sesiones\/cerrar$/);
    expect(c.headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(c.headers.get('If-Match')).toBe('"4"');
    expect(c.body).toEqual({ sesionId: SESION_ID, incidenciasObservadas: 'Sin novedades' });
    expect(s).toMatchObject({
      estado: 'CERRADA',
      hash_bitacora: 'a'.repeat(64),
      cerrada_en: '2026-12-01T15:00:00.000Z',
      incidencias_observadas: 'Sin novedades'
    });
  });

  it('traduce un 409 RFC 9457 (ETag) con el correlationId del servidor', async () => {
    mockApi([{ method: 'POST', path: '/sesiones/cerrar', status: 409, body: conflict('ETag') }]);
    const e = await expectAcademicError(
      academicAdapter.closeSession({ sessionId: 'sin-version', incidenciasObservadas: '' }),
      409,
      'CONFLICT_BUSINESS'
    );
    expect(e.correlationId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R34-FUNC-dispatchSupply-CONTRATO', () => {
  it('POST /academico/sesiones/{id}/despacho-insumos con CSRF e Idempotency-Key y relee el saldo', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { path: '/laboratorios', body: [labRow] },
      { path: '/academico/grupos', body: [] },
      { path: '/materiales/insumos', body: [{ ...insumoRow, saldoTotal: 25 }] },
      {
        method: 'POST',
        path: `/academico/sesiones/${SESION_ID}/despacho-insumos`,
        status: 201,
        body: {
          id: 'kdx-1',
          lote_id: 'lote-1',
          tipo_movimiento: 'SALIDA',
          cantidad: '5',
          saldo_resultante: '25',
          referencia_sesion_id: SESION_ID,
          motivo: 'Práctica de redes',
          usuario_id: 'u-1',
          registrado_en: '2026-12-01T13:30:00.000Z'
        }
      }
    ]);
    await academicAdapter.getPracticasBootstrap();
    const res = await academicAdapter.dispatchSupply({
      sessionId: SESION_ID,
      insumoId: INSUMO_ID,
      cantidad: 5,
      observacion: 'Práctica de redes'
    });
    const c = calls.find((x) => x.method === 'POST')!;
    expect(c.url).toMatch(new RegExp(`/api/v1/academico/sesiones/${SESION_ID}/despacho-insumos$`));
    expect(c.headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(c.headers.get('Idempotency-Key')).toBeTruthy();
    expect(c.body).toEqual({ insumoId: INSUMO_ID, cantidad: 5, motivo: 'Práctica de redes' });
    expect(res.updatedStock).toBe(25);
    expect(res.dispatch).toEqual({
      id: 'kdx-1',
      sesion_id: SESION_ID,
      insumo_id: INSUMO_ID,
      insumo_nombre: 'Guantes de nitrilo',
      unidad: 'caja',
      cantidad: 5,
      observacion: 'Práctica de redes',
      despachado_en: '2026-12-01T13:30:00.000Z',
      despachado_por: ''
    });
  });

  it('traduce un 422 RFC 9457 con el correlationId del servidor', async () => {
    mockApi([
      {
        method: 'POST',
        path: '/despacho-insumos',
        status: 422,
        body: { code: 'INSUFFICIENT_LOT_BALANCE', detail: 'Saldo insuficiente' }
      }
    ]);
    const e = await expectAcademicError(
      academicAdapter.dispatchSupply({ sessionId: SESION_ID, insumoId: INSUMO_ID, cantidad: 99, observacion: '' }),
      422,
      'INSUFFICIENT_LOT_BALANCE'
    );
    expect(e.correlationId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R34-FUNC-diferidos-PD-R05-DEFERRED', () => {
  it.each([
    ['markAttendance', () => academicAdapter.markAttendance({ sessionId: SESION_ID, presente: true, metodo: 'MANUAL' })],
    ['regenerateQr', () => academicAdapter.regenerateQr(SESION_ID)],
    ['updateReservaEstado', () => academicAdapter.updateReservaEstado({ reservaId: 'r', estado: 'APROBADA' })]
  ])('TEST-RUTA-R34-FUNC-%s-DEFERRED', async (_name, run) => {
    const { calls } = mockApi([]);
    const e = await expectAcademicError(run(), 501, 'FEATURE_DEFERRED');
    expect(e.detail).toContain('pendiente de especificación');
    expect(calls).toHaveLength(0);
  });
});

describe('TEST-RUTA-R35-R37-FUNC-CONTRATO', () => {
  it('getReservas llama GET /laboratorios y GET /academico/reservas', async () => {
    const { calls } = mockApi([
      { path: '/laboratorios', body: [labRow] },
      {
        path: '/academico/reservas',
        body: [
          {
            id: 'res-1',
            laboratorio_id: LAB_ID,
            solicitante_id: 'u-1',
            motivo: 'Práctica extra',
            fecha_inicio: '2026-12-02T10:00:00Z',
            fecha_fin: '2026-12-02T12:00:00Z',
            estado: 'CONFIRMADA'
          }
        ]
      }
    ]);
    const res = await academicAdapter.getReservas();
    expect(calls).toHaveLength(2);
    expect(res.reservas).toHaveLength(1);
    expect(res.reservas[0].estado).toBe('APROBADA');
  });

  it('createReserva llama POST /academico/reservas con CSRF', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'POST', path: '/academico/reservas', status: 201, body: { id: 'res-2', laboratorio_id: LAB_ID, estado: 'CONFIRMADA' } }
    ]);
    const res = await academicAdapter.createReserva({
      laboratorioId: LAB_ID,
      solicitanteNombre: 'Docente',
      escuela: 'EPIS',
      motivo: 'Taller',
      fechaInicio: '2026-12-02T10:00:00Z',
      fechaFin: '2026-12-02T12:00:00Z',
      aforoRequerido: 10
    });
    expect(calls[0].method).toBe('POST');
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res.id).toBe('res-2');
  });

  it('getReadinessAudit y runReadinessAudit llaman endpoints de preparación', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { path: '/academico/sesiones/ses-1/preparacion', body: { sesionId: 'ses-1', totalActivos: 10, activosOperativos: 9, aptoParaPractica: true } },
      { method: 'POST', path: '/academico/sesiones/ses-1/auditar-preparacion', body: { sesionId: 'ses-1', totalActivos: 10, activosOperativos: 9, aptoParaPractica: true } }
    ]);
    const a = await academicAdapter.getReadinessAudit('ses-1');
    const b = await academicAdapter.runReadinessAudit('ses-1');
    expect(calls).toHaveLength(2);
    expect(a.porcentaje_operatividad).toBe(90);
    expect(b.apto).toBe(true);
  });

  it('searchContingencyAlternatives llama POST /academico/contingencias/buscar-alternativas', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'POST', path: '/academico/contingencias/buscar-alternativas', body: [labRow] }
    ]);
    const res = await academicAdapter.searchContingencyAlternatives({
      fechaInicio: '2026-12-02T10:00:00Z',
      fechaFin: '2026-12-02T12:00:00Z',
      aforoMinimo: 10
    });
    expect(calls[0].method).toBe('POST');
    expect(res).toHaveLength(1);
  });

  it('getOpenLabAvailability y reserveOpenLabTurn conectan con /estudiantes/open-lab/*', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { path: '/laboratorios', body: [labRow] },
      { path: '/estudiantes/open-lab/disponibilidad', body: { puestosDisponibles: [{ id: PUESTO_ID, laboratorio_id: LAB_ID }] } },
      { method: 'POST', path: '/estudiantes/open-lab/reservar', status: 201, body: { id: 'ol-1', laboratorio_id: LAB_ID, puesto_id: PUESTO_ID } }
    ]);
    const avail = await academicAdapter.getOpenLabAvailability();
    expect(avail.labs[0].puestos_libres).toBe(1);
    const turn = await academicAdapter.reserveOpenLabTurn({
      laboratorioId: LAB_ID,
      codigoEstudiante: '20210001',
      nombreEstudiante: 'Juan',
      fechaInicio: '2026-12-02T10:00:00.000Z',
      duracionHoras: 1
    });
    expect(calls).toHaveLength(3);
    expect(turn.turn.id).toBe('ol-1');
  });

  it('getResearchLog y registerResearchRun conectan con /investigacion/corridas-experimentales', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { path: '/activos', body: { items: [{ id: 'act-1', codigo_institucional: 'UNSCH-01', marca: 'Agilent', modelo: 'HPLC', laboratorio_id: LAB_ID }] } },
      { path: '/investigacion/corridas-experimentales', body: [] },
      { path: '/activos/act-1', body: { id: 'act-1', codigo_institucional: 'UNSCH-01', marca: 'Agilent', modelo: 'HPLC', laboratorio_id: LAB_ID } },
      { method: 'POST', path: '/investigacion/corridas-experimentales', status: 201, body: { id: 'run-1', ejecutado_en: '2026-12-06T10:00:00.000Z' } }
    ]);
    const log = await academicAdapter.getResearchLog();
    expect(log.equipments).toHaveLength(1);
    const created = await academicAdapter.registerResearchRun({
      activoId: 'act-1',
      codigoProyectoVri: 'VRI-2026',
      investigadorPrincipal: 'Dra. Quispe',
      fechaCorrida: '2026-12-06',
      horasUso: 2,
      temperaturaC: 22,
      humedadRelativa: 45,
      calibracionVerificada: true,
      observaciones: 'Normal'
    });
    expect(calls).toHaveLength(4);
    expect(created.run.id).toBe('run-1');
  });
});
