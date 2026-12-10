import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '@/shared/api/test-utils';
import { PublicPortalAdapterError, publicPortalAdapter } from './public-portal.adapter';

const STATS = {
  totalLaboratoriosOperativos: 2,
  totalActivosOperativos: 40,
  aforoInstitucionalTotal: 54,
  actualizadoEn: '2026-12-01T10:00:00.000Z'
};

const LABS = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    codigoSala: 'LA-18',
    nombreLab: 'Laboratorio de Sistemas',
    pabellon: 'Pabellón H',
    piso: '2',
    capacidadPuestos: 30,
    estaActivo: true
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    codigoSala: 'LQ-12',
    nombreLab: 'Laboratorio de Química',
    pabellon: 'Pabellón Q',
    piso: '1',
    capacidadPuestos: 24,
    estaActivo: true
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    codigoSala: 'LX-99',
    nombreLab: 'Sala inactiva',
    pabellon: 'Pabellón X',
    piso: '1',
    capacidadPuestos: 10,
    estaActivo: false
  }
];

afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

describe('TEST-RUTA-R01-FUNC-consultarDirectorioPublico-CONTRATO', () => {
  it('consulta GET /public/estadisticas y GET /public/laboratorios y mapea sin inventar datos', async () => {
    const { calls } = mockApi([
      { path: '/public/estadisticas', body: STATS },
      { path: '/public/laboratorios', body: LABS }
    ]);

    const res = await publicPortalAdapter.consultarDirectorioPublico({ termino_busqueda: '' });

    expect(calls).toHaveLength(2);
    const urls = calls.map((c) => `${c.method} ${c.url.replace(/^https?:\/\/[^/]+/, '')}`).sort();
    expect(urls).toEqual(['GET /api/v1/public/estadisticas', 'GET /api/v1/public/laboratorios']);
    expect(calls.every((c) => !c.headers.has('X-CSRF-Token'))).toBe(true);

    expect(res.stats).toEqual({
      total_facultades_activas: 0,
      total_laboratorios_activos: 2,
      total_puestos_operativos: 54,
      disponibilidad_promedio_pct: 0,
      ultima_actualizacion_iso: '2026-12-01T10:00:00.000Z'
    });
    expect(res.facultades).toEqual([]);
    expect(res.total).toBe(2);
    expect(res.laboratorios[0]).toEqual({
      id: LABS[0].id,
      codigo_sala: 'LA-18',
      nombre_lab: 'Laboratorio de Sistemas',
      facultad_id: '',
      facultad_codigo: '',
      facultad_nombre: '',
      escuela_nombre: '',
      pabellon: 'Pabellón H',
      piso: '2',
      capacidad_puestos: 30,
      puestos_operativos: 0,
      tipo_ambiente: 'LABORATORIO',
      es_multidisciplinario: false
    });
  });

  it('filtra en cliente por término de búsqueda', async () => {
    mockApi([
      { path: '/public/estadisticas', body: STATS },
      { path: '/public/laboratorios', body: LABS }
    ]);
    const res = await publicPortalAdapter.consultarDirectorioPublico({ termino_busqueda: 'quím' });
    expect(res.laboratorios.map((l) => l.codigo_sala)).toEqual(['LQ-12']);
    expect(res.total).toBe(1);
  });

  it('traduce un error RFC 9457 conservando status, code y traceId', async () => {
    mockApi([
      { path: '/public/estadisticas', status: 500, body: { code: 'PUBLIC_STATS_UNAVAILABLE', detail: 'Fallo' } },
      { path: '/public/laboratorios', body: LABS }
    ]);
    const err = await publicPortalAdapter.consultarDirectorioPublico().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PublicPortalAdapterError);
    const e = err as PublicPortalAdapterError;
    expect(e.status).toBe(500);
    expect(e.statusCode).toBe(500);
    expect(e.code).toBe('PUBLIC_STATS_UNAVAILABLE');
    expect(e.traceId).toBe('corr-test');
  });
});
