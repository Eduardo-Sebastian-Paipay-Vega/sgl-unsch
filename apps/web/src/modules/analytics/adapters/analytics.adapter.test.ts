import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UserProfileDto } from '@sgl-unsch/contracts';
import { mockApi, setCsrfCookie } from '@/shared/api/test-utils';
import { setCurrentSession, toSessionSnapshot } from '@/shared/session/session-store';
import {
  AnalyticsAdapterError,
  analyticsAdapter,
  computeSha256Hex,
  obtenerSesionAnalytics
} from './analytics.adapter';

const LAB_ID = '11111111-1111-4111-8111-111111111111';
const LAB_ID_2 = '22222222-2222-4222-8222-222222222222';
const FAC_ID = '33333333-3333-4333-8333-333333333333';
const ESC_ID = '44444444-4444-4444-8444-444444444444';

const lab = (id: string, codigoSala: string, escuelaId = ESC_ID) => ({
  id,
  escuelaId,
  codigoSala,
  nombreLab: `Laboratorio ${codigoSala}`,
  pabellon: 'H',
  piso: '2',
  tipoAmbiente: 'LABORATORIO',
  capacidadPuestos: 30,
  esMultidisciplinario: false,
  estaActivo: true,
  version: 1,
  creadoEn: '2026-01-01T00:00:00Z',
  actualizadoEn: '2026-01-01T00:00:00Z'
});

const FACULTY = {
  id: FAC_ID,
  codigoOficial: 'FIMGC',
  nombre: 'Facultad de Ingeniería',
  estaActiva: true,
  version: 1,
  creadoEn: '2026-01-01T00:00:00Z',
  actualizadoEn: '2026-01-01T00:00:00Z'
};

const DOSSIER_ROW = {
  id: '55555555-5555-4555-8555-555555555555',
  escuela_id: ESC_ID,
  periodo_academico: '2026-II',
  estandar: 'ICACIT',
  resumen_indicadores: { escuelaNombre: 'Ingeniería de Sistemas', porcentajeOperatividad: 91.5 },
  hash_integridad: 'a'.repeat(64),
  generado_por_id: '66666666-6666-4666-8666-666666666666',
  generado_en: '2026-11-20T12:00:00.000Z'
};

function pathOf(url: string): string {
  return url.replace(/^https?:\/\/[^/]+/, '');
}

function setSession(roles: string[], email = 'usuario@unsch.edu.pe') {
  const usuario = {
    id: 'u1',
    email,
    nombreCompleto: 'Usuario Prueba',
    roles,
    scope: {},
    estadoCuenta: 'ACTIVA',
    estaActivo: true,
    version: 1
  } as unknown as UserProfileDto;
  setCurrentSession(toSessionSnapshot(usuario));
}

afterEach(() => {
  vi.unstubAllGlobals();
  setCurrentSession(null);
  document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

describe('TEST-RUTA-R26-FUNC-obtenerSesionAnalytics-CONTRATO', () => {
  it('usa la sesión real; sin sesión cae a TECNICO aunque la URL traiga ?rol=ADMIN', () => {
    window.history.replaceState({}, '', '/inicio?rol=ADMIN');
    expect(obtenerSesionAnalytics('ADMIN').rol).toBe('TECNICO');
    setSession(['RESPONSABLE_LAB']);
    expect(obtenerSesionAnalytics('ADMIN')).toMatchObject({ rol: 'RESPONSABLE_LAB', nombre: 'Usuario Prueba' });
    window.history.replaceState({}, '', '/');
  });
});

describe('TEST-RUTA-R26-FUNC-getScopeCatalog-CONTRATO', () => {
  it('ADMIN: GET /laboratorios + GET /facultades con ids prefijados', async () => {
    const { calls } = mockApi([
      { path: /^\/api\/v1\/laboratorios$/, body: [lab(LAB_ID, 'LA-18')] },
      { path: /^\/api\/v1\/facultades$/, body: [FACULTY] }
    ]);
    const res = await analyticsAdapter.getScopeCatalog('ADMIN');
    expect(calls.map((c) => `${c.method} ${pathOf(c.url)}`).sort()).toEqual([
      'GET /api/v1/facultades',
      'GET /api/v1/laboratorios'
    ]);
    expect(res).toEqual([
      { id: 'all', label: 'Toda la UNSCH (Global)', tipo: 'GLOBAL' },
      { id: `facultad:${FAC_ID}`, label: 'Facultad de Ingeniería', tipo: 'FACULTAD', facultadCodigo: 'FIMGC' },
      { id: `laboratorio:${LAB_ID}`, label: 'Laboratorio LA-18 (LA-18)', tipo: 'LABORATORIO' }
    ]);
  });

  it('otros roles: solo GET /laboratorios (no llama /facultades)', async () => {
    const { calls } = mockApi([{ path: /^\/api\/v1\/laboratorios$/, body: [lab(LAB_ID, 'LA-18')] }]);
    const res = await analyticsAdapter.getScopeCatalog('TECNICO');
    expect(calls.map((c) => pathOf(c.url))).toEqual(['/api/v1/laboratorios']);
    expect(res.map((o) => o.id)).toEqual(['all', `laboratorio:${LAB_ID}`]);
  });

  it('traduce un error RFC 9457 conservando status, code y traceId', async () => {
    mockApi([{ path: /\/laboratorios$/, status: 500, body: { code: 'DB_DOWN', detail: 'Fallo' } }]);
    const err = await analyticsAdapter.getScopeCatalog('TECNICO').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AnalyticsAdapterError);
    expect(err).toMatchObject({ status: 500, code: 'DB_DOWN', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R26-FUNC-getExecutiveDashboard-CONTRATO', () => {
  it('GET /dashboard/resumen?laboratorioId= y mapea KPIs reales con vacíos documentados', async () => {
    const { calls } = mockApi([
      {
        path: /^\/api\/v1\/dashboard\/resumen/,
        body: {
          totalActivos: 200,
          activosOperativos: 180,
          activosInoperativos: 12,
          incidenciasAbiertas: 7,
          ordenesPreventivasPendientes: 3,
          laboratoriosOperativos: 4,
          generadoEn: '2026-12-01T08:00:00.000Z'
        }
      }
    ]);
    const res = await analyticsAdapter.getExecutiveDashboard({ ambitoId: `laboratorio:${LAB_ID}`, rango: 'MES' });
    expect(calls[0].method).toBe('GET');
    expect(pathOf(calls[0].url)).toBe(`/api/v1/dashboard/resumen?laboratorioId=${LAB_ID}`);
    expect(res.actualizadoEn).toBe('2026-12-01T08:00:00.000Z');
    expect(res.kpis).toEqual({
      disponibilidadPct: 90,
      disponibilidadDeltaPct: 0,
      puestosOperativos: 0,
      puestosTotales: 0,
      activosOperativos: 180,
      activosTotales: 200,
      activosOperativosDeltaPct: 0,
      incidenciasAbiertas: 7,
      incidenciasCriticas: 0,
      incidenciasDeltaPct: 0,
      mtbfHoras: 0,
      mtbfDeltaPct: 0,
      mttrHoras: 0,
      mttrDeltaPct: 0
    });
    expect(res.tendencia).toEqual([]);
    expect(res.incidenciasRecientes).toEqual([]);
    expect(res.alertasCriticas).toEqual([]);
  });

  it('ámbito global sin filtros y facultad con facultadId', async () => {
    const { calls } = mockApi([{ path: /\/dashboard\/resumen/, body: { totalActivos: 0, activosOperativos: 0 } }]);
    await analyticsAdapter.getExecutiveDashboard({ ambitoId: 'all', rango: 'HOY' });
    await analyticsAdapter.getExecutiveDashboard({ ambitoId: `facultad:${FAC_ID}`, rango: 'HOY' });
    expect(pathOf(calls[0].url)).toBe('/api/v1/dashboard/resumen');
    expect(pathOf(calls[1].url)).toBe(`/api/v1/dashboard/resumen?facultadId=${FAC_ID}`);
  });

  it('traduce un 403 RFC 9457 conservando status, code y traceId', async () => {
    mockApi([{ path: /\/dashboard\/resumen/, status: 403, body: { code: 'SCOPE_FORBIDDEN', detail: 'Fuera de ámbito' } }]);
    const err = await analyticsAdapter
      .getExecutiveDashboard({ ambitoId: `laboratorio:${LAB_ID}`, rango: 'MES' })
      .catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 403, code: 'SCOPE_FORBIDDEN', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R30-FUNC-getAccreditationSchools-CONTRATO', () => {
  it('ADMIN: GET /escuelas + GET /facultades', async () => {
    const { calls } = mockApi([
      {
        path: /^\/api\/v1\/escuelas$/,
        body: [
          {
            id: ESC_ID,
            facultadId: FAC_ID,
            codigoOficial: 'EP-IS',
            nombre: 'Ingeniería de Sistemas',
            estaActiva: true,
            version: 1,
            creadoEn: '',
            actualizadoEn: ''
          }
        ]
      },
      { path: /^\/api\/v1\/facultades$/, body: [FACULTY] }
    ]);
    const res = await analyticsAdapter.getAccreditationSchools('ADMIN');
    expect(calls.map((c) => pathOf(c.url)).sort()).toEqual(['/api/v1/escuelas', '/api/v1/facultades']);
    expect(res).toEqual([
      { id: ESC_ID, codigo: 'EP-IS', nombre: 'Ingeniería de Sistemas', facultadNombre: 'Facultad de Ingeniería' }
    ]);
  });

  it('PD-R06: otros roles derivan escuelas de GET /laboratorios (sin llamar /escuelas)', async () => {
    const { calls } = mockApi([
      { path: /^\/api\/v1\/laboratorios$/, body: [lab(LAB_ID, 'LA-18'), lab(LAB_ID_2, 'LA-30')] }
    ]);
    const res = await analyticsAdapter.getAccreditationSchools('RESPONSABLE_FACULTAD');
    expect(calls.map((c) => pathOf(c.url))).toEqual(['/api/v1/laboratorios']);
    expect(res).toEqual([{ id: ESC_ID, codigo: '', nombre: 'Escuela de las salas LA-18, LA-30', facultadNombre: '' }]);
  });

  it('traduce un error RFC 9457 conservando status, code y traceId', async () => {
    mockApi([{ path: /\/laboratorios$/, status: 500, body: { code: 'DB_DOWN', detail: 'Fallo' } }]);
    const err = await analyticsAdapter.getAccreditationSchools('TECNICO').catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 500, code: 'DB_DOWN', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R30-FUNC-getAccreditationStatus-CONTRATO', () => {
  it('GET /calidad/acreditacion/dossiers?escuelaId&estandar y mapea filas snake_case', async () => {
    const { calls } = mockApi([{ path: /\/calidad\/acreditacion\/dossiers/, body: [DOSSIER_ROW] }]);
    const res = await analyticsAdapter.getAccreditationStatus({
      escuelaId: ESC_ID,
      periodoAcademico: '2026-II',
      estandar: 'ICACIT'
    });
    expect(calls[0].method).toBe('GET');
    expect(pathOf(calls[0].url)).toBe(`/api/v1/calidad/acreditacion/dossiers?escuelaId=${ESC_ID}&estandar=ICACIT`);
    expect(res.criterios).toEqual([]);
    expect(res.cumplimientoGlobalPct).toBe(0);
    expect(res.dossiersCompilados).toEqual([
      {
        id: DOSSIER_ROW.id,
        escuelaId: ESC_ID,
        escuelaNombre: 'Ingeniería de Sistemas',
        periodoAcademico: '2026-II',
        estandar: 'ICACIT',
        porcentajeCumplimiento: 91.5,
        hashIntegridad: 'a'.repeat(64),
        generadoPor: '',
        generadoEn: '2026-11-20T12:00:00.000Z'
      }
    ]);
  });

  it('traduce un 403 RFC 9457 conservando status, code y traceId', async () => {
    mockApi([{ path: /\/calidad\/acreditacion\/dossiers/, status: 403, body: { code: 'ROLE_FORBIDDEN', detail: 'No' } }]);
    const err = await analyticsAdapter
      .getAccreditationStatus({ escuelaId: ESC_ID, periodoAcademico: '2026-II', estandar: 'AMBOS' })
      .catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 403, code: 'ROLE_FORBIDDEN', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R30-FUNC-compileDossier-CONTRATO', () => {
  it('POST /calidad/acreditacion/dossier con CSRF e Idempotency-Key; el hash lo da el servidor', async () => {
    setCsrfCookie();
    setSession(['RESPONSABLE_FACULTAD'], 'resp.fac@unsch.edu.pe');
    const { calls } = mockApi([
      {
        method: 'POST',
        path: /\/calidad\/acreditacion\/dossier$/,
        status: 201,
        body: {
          id: DOSSIER_ROW.id,
          escuelaId: ESC_ID,
          periodoAcademico: '2026-II',
          estandar: 'AMBOS',
          resumenIndicadores: { escuelaNombre: 'Ingeniería de Sistemas', porcentajeOperatividad: 88 },
          hashIntegridad: 'b'.repeat(64),
          generadoEn: '2026-12-01T09:00:00.000Z'
        }
      }
    ]);
    const progress: number[] = [];
    const res = await analyticsAdapter.compileDossier({
      escuelaId: ESC_ID,
      periodoAcademico: '2026-II',
      estandar: 'AMBOS',
      porcentajeCumplimiento: 50,
      actorEmail: 'hardcoded@unsch.edu.pe',
      onProgress: (p) => progress.push(p)
    });
    expect(calls[0].method).toBe('POST');
    expect(pathOf(calls[0].url)).toBe('/api/v1/calidad/acreditacion/dossier');
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(calls[0].headers.get('Idempotency-Key')).toBeTruthy();
    expect(calls[0].body).toEqual({ escuelaId: ESC_ID, periodoAcademico: '2026-II', estandar: 'AMBOS' });
    expect(res).toMatchObject({
      hashIntegridad: 'b'.repeat(64),
      generadoPor: 'resp.fac@unsch.edu.pe',
      porcentajeCumplimiento: 88,
      escuelaNombre: 'Ingeniería de Sistemas'
    });
    expect(progress.at(-1)).toBe(100);
  });

  it('traduce un 422 RFC 9457 conservando status, code y traceId', async () => {
    setCsrfCookie();
    mockApi([
      { method: 'POST', path: /\/calidad\/acreditacion\/dossier$/, status: 422, body: { code: 'VALIDATION_ERROR', detail: 'periodo inválido' } }
    ]);
    const err = await analyticsAdapter
      .compileDossier({ escuelaId: ESC_ID, periodoAcademico: 'X', estandar: 'SUNEDU', porcentajeCumplimiento: 0, actorEmail: '' })
      .catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 422, code: 'VALIDATION_ERROR', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R30-FUNC-verifyEvidenceHash-CONTRATO', () => {
  it('calcula SHA-256 en cliente sin llamar a la API', async () => {
    const { calls } = mockApi([]);
    const expected = await computeSha256Hex('abc');
    expect(expected).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const res = await analyticsAdapter.verifyEvidenceHash('abc', expected);
    expect(res.valido).toBe(true);
    expect(calls).toHaveLength(0);
  });
});

describe('TEST-RUTA-R28-FUNC-getReportTemplates-CONTRATO', () => {
  it('GET /reportes/inventario y devuelve 4 plantillas (RF-034)', async () => {
    const { calls } = mockApi([
      { path: '/reportes/inventario', body: { resumen: { totalActivos: 42, totalIncidencias: 7 } } }
    ]);
    const res = await analyticsAdapter.getReportTemplates();
    expect(pathOf(calls[0].url)).toBe('/api/v1/reportes/inventario');
    expect(res).toHaveLength(4);
    expect(res[0].totalEstimadoRegistros).toBe(42);
  });
});

describe('TEST-RUTA-R28-FUNC-previewReport-CONTRATO', () => {
  it('GET /reportes/mantenimiento para MANTENIMIENTOS (RF-035)', async () => {
    const { calls } = mockApi([
      {
        path: '/reportes/mantenimiento',
        body: { tipo: 'mantenimiento', generadoEn: '2026-12-06T12:00:00.000Z', resumen: { totalActivos: 10, activosOperativos: 9, totalIncidencias: 2 } }
      }
    ]);
    const res = await analyticsAdapter.previewReport({
      tipoReporte: 'MANTENIMIENTOS',
      fechaInicio: '2026-01-01',
      fechaFin: '2026-02-01',
      ambitoId: 'all',
      categorias: [],
      estados: []
    });
    expect(pathOf(calls[0].url)).toBe('/api/v1/reportes/mantenimiento');
    expect(res.totalCount).toBe(10);
  });
});

describe('TEST-RUTA-R28-FUNC-exportReport-CONTRATO', () => {
  it('GET /exportacion/activos devuelve Blob CSV (RF-035)', async () => {
    const { calls } = mockApi([
      { path: '/exportacion/activos', body: { recurso: 'activos', mime: 'text/csv', csv: 'codigo\nUNSCH-01' } }
    ]);
    const res = await analyticsAdapter.exportReport({ tipoReporte: 'INVENTARIO', formato: 'CSV', rows: [] });
    expect(pathOf(calls[0].url)).toBe('/api/v1/exportacion/activos');
    expect(res.mimeType).toContain('text/csv');
    expect(res.blob.size).toBeGreaterThan(0);
  });
});

describe('TEST-RUTA-R29-FUNC-getTcoOverview-CONTRATO', () => {
  it('GET /activos + /analitica/fallas-recurrentes + /analitica/tco/:id (RF-070)', async () => {
    const { calls } = mockApi([
      { path: '/activos', body: { items: [{ id: 'act-1', codigoInstitucional: 'UNSCH-01', marca: 'Dell', modelo: '7010', laboratorioId: 'lab-1' }] } },
      { path: '/analitica/fallas-recurrentes', body: [{ activoId: 'act-1', total: 3 }] },
      { path: '/analitica/tco/act-1', body: { costoAdquisicion: 4000, costoMantenimientoEstimado: 360 } }
    ]);
    const res = await analyticsAdapter.getTcoOverview({ ambitoId: 'all', rango: 'MES', umbralCostoReemplazoPct: 60 });
    expect(calls).toHaveLength(3);
    expect(res.candidates).toHaveLength(1);
    expect(res.recurringFailures).toHaveLength(1);
  });
});

describe('TEST-RUTA-R29-FUNC-evaluateRiskImpact-CONTRATO', () => {
  it('POST /analitica/riesgos/evaluar-impacto con CSRF (RF-071)', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'POST', path: '/analitica/riesgos/evaluar-impacto', body: { totalAbiertas: 5, criticasOConPractica: 2 } }
    ]);
    const res = await analyticsAdapter.evaluateRiskImpact({ ambitoId: 'all', umbralPct: 60 });
    expect(calls[0].method).toBe('POST');
    expect(pathOf(calls[0].url)).toBe('/api/v1/analitica/riesgos/evaluar-impacto');
    expect(res).toMatchObject({ evaluados: 5, criticos: 2 });
  });
});

describe('TEST-RUTA-R29-FUNC-analyzeTelemetryAnomalies-CONTRATO', () => {
  it('POST /telemetria/analizar-anomalias con CSRF (RF-072)', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'POST', path: '/telemetria/analizar-anomalias', body: { lecturasAnalizadas: 20, anomaliasDetectadas: 1 } }
    ]);
    const res = await analyticsAdapter.analyzeTelemetryAnomalies({ ambitoId: 'all', rango: 'MES' });
    expect(calls[0].method).toBe('POST');
    expect(pathOf(calls[0].url)).toBe('/api/v1/telemetria/analizar-anomalias');
    expect(res).toMatchObject({ analizados: 20, anomaliasDetectadas: 1 });
  });
});
