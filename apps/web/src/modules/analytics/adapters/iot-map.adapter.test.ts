import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi, setCsrfCookie } from '@/shared/api/test-utils';
import { IotMapAdapterError, iotMapAdapter } from './iot-map.adapter';

const LAB_ID = '11111111-1111-4111-8111-111111111111';
const WS_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const WS_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const LAB = {
  id: LAB_ID,
  escuelaId: 'e1',
  codigoSala: 'LA-18',
  nombreLab: 'Laboratorio de Sistemas',
  pabellon: 'Pabellón H',
  piso: '2',
  tipoAmbiente: 'LABORATORIO',
  capacidadPuestos: 30,
  esMultidisciplinario: false,
  estaActivo: true,
  version: 3,
  creadoEn: '',
  actualizadoEn: ''
};

const ROWS = [
  {
    id: WS_1,
    laboratorio_id: LAB_ID,
    codigo_puesto: 'PC-01',
    etiqueta: 'Docente',
    coordenada_x_2d: 120,
    coordenada_y_2d: 80,
    condicion: 'HABILITADO',
    version: 2
  },
  {
    id: WS_2,
    laboratorio_id: LAB_ID,
    codigo_puesto: 'PC-02',
    etiqueta: null,
    coordenada_x_2d: 1100,
    coordenada_y_2d: 90,
    condicion: 'INHABILITADO',
    version: 5
  }
];

function pathOf(url: string): string {
  return url.replace(/^https?:\/\/[^/]+/, '');
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

describe('TEST-RUTA-R27-FUNC-getLabLayout-CONTRATO', () => {
  it('GET /laboratorios/{id}/layout + GET /laboratorios/{id} y mapea filas snake_case', async () => {
    const { calls } = mockApi([
      { path: new RegExp(`^/api/v1/laboratorios/${LAB_ID}/layout$`), body: { laboratorioId: LAB_ID, puestos: ROWS } },
      { path: new RegExp(`^/api/v1/laboratorios/${LAB_ID}$`), body: LAB }
    ]);
    const res = await iotMapAdapter.getLabLayout(LAB_ID);

    expect(calls.map((c) => `${c.method} ${pathOf(c.url)}`).sort()).toEqual([
      `GET /api/v1/laboratorios/${LAB_ID}`,
      `GET /api/v1/laboratorios/${LAB_ID}/layout`
    ]);
    expect(res).toMatchObject({
      laboratorioId: LAB_ID,
      codigoSala: 'LA-18',
      nombreLab: 'Laboratorio de Sistemas',
      pabellon: 'Pabellón H',
      piso: '2',
      width: 1180,
      height: 600,
      version: 5
    });
    expect(res.puestos).toEqual([
      {
        id: WS_1,
        codigoPuesto: 'PC-01',
        etiqueta: 'Docente',
        coordenadaX2d: 120,
        coordenadaY2d: 80,
        condicion: 'HABILITADO',
        estadoVisual: 'OPERATIVO',
        activo: null
      },
      {
        id: WS_2,
        codigoPuesto: 'PC-02',
        etiqueta: '',
        coordenadaX2d: 1100,
        coordenadaY2d: 90,
        condicion: 'INHABILITADO',
        estadoVisual: 'INHABILITADO',
        activo: null
      }
    ]);
  });

  it('traduce un 404 RFC 9457 conservando status, code y traceId', async () => {
    mockApi([{ path: /\/laboratorios\//, status: 404, body: { code: 'LAB_NOT_FOUND', detail: 'No existe' } }]);
    const err = await iotMapAdapter.getLabLayout(LAB_ID).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(IotMapAdapterError);
    expect(err).toMatchObject({ status: 404, code: 'LAB_NOT_FOUND', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R27-FUNC-saveLabLayout-CONTRATO', () => {
  it('PUT /laboratorios/{id}/layout con { puestos }, CSRF e If-Match', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { path: new RegExp(`^/api/v1/laboratorios/${LAB_ID}/layout$`), body: { laboratorioId: LAB_ID, puestos: ROWS } },
      { path: new RegExp(`^/api/v1/laboratorios/${LAB_ID}$`), body: LAB },
      {
        method: 'PUT',
        path: new RegExp(`^/api/v1/laboratorios/${LAB_ID}/layout$`),
        body: {
          laboratorioId: LAB_ID,
          puestos: [{ ...ROWS[0], coordenada_x_2d: 200, coordenada_y_2d: 150, version: 3 }, ROWS[1]]
        }
      }
    ]);

    const current = await iotMapAdapter.getLabLayout(LAB_ID);
    const res = await iotMapAdapter.saveLabLayout(
      LAB_ID,
      { version: current.version, puestos: [{ id: WS_1, coordenadaX2d: 200.4, coordenadaY2d: 149.6 }] },
      'RESPONSABLE_LAB'
    );

    const put = calls.find((c) => c.method === 'PUT')!;
    expect(pathOf(put.url)).toBe(`/api/v1/laboratorios/${LAB_ID}/layout`);
    expect(put.headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(put.headers.get('If-Match')).toBe('"5"');
    expect(put.body).toEqual({
      puestos: [
        { id: WS_1, codigoPuesto: 'PC-01', etiqueta: 'Docente', coordenadaX2d: 200, coordenadaY2d: 150, condicion: 'HABILITADO' }
      ]
    });
    expect(res.codigoSala).toBe('LA-18');
    expect(res.puestos[0]).toMatchObject({ coordenadaX2d: 200, coordenadaY2d: 150 });
  });

  it('traduce un 403 RFC 9457 conservando status, code y traceId', async () => {
    setCsrfCookie();
    mockApi([
      { path: new RegExp(`^/api/v1/laboratorios/${LAB_ID}/layout$`), body: { laboratorioId: LAB_ID, puestos: ROWS } },
      { path: new RegExp(`^/api/v1/laboratorios/${LAB_ID}$`), body: LAB },
      { method: 'PUT', path: /\/layout$/, status: 403, body: { code: 'ROLE_FORBIDDEN', detail: 'Sin permiso' } }
    ]);
    const err = await iotMapAdapter
      .saveLabLayout(LAB_ID, { version: 5, puestos: [{ id: WS_1, coordenadaX2d: 10, coordenadaY2d: 10 }] }, 'TECNICO')
      .catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 403, code: 'ROLE_FORBIDDEN', traceId: 'corr-test' });
  });
});

describe('TEST-RUTA-R31-FUNC-getMonitoredLabs-CONTRATO', () => {
  it('llama GET /laboratorios y GET /iot/telemetria-ambiental/alertas (RF-089)', async () => {
    const { calls } = mockApi([
      { path: '/laboratorios', body: [LAB] },
      { path: '/iot/telemetria-ambiental/alertas', body: [{ laboratorio_id: LAB_ID }] }
    ]);
    const res = await iotMapAdapter.getMonitoredLabs('ADMIN');
    expect(calls).toHaveLength(2);
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({ id: LAB_ID, codigoSala: 'LA-18', tieneSensores: true });
  });
});

describe('TEST-RUTA-R31-FUNC-getEnvironmentalReadings-CONTRATO', () => {
  it('llama GET /iot/telemetria-ambiental/lecturas/:labId y GET /laboratorios/:labId (RF-089)', async () => {
    const { calls } = mockApi([
      {
        path: `/iot/telemetria-ambiental/lecturas/${LAB_ID}`,
        body: [
          {
            id: 'iot-1',
            sensor_codigo: 'SEN-01',
            temperatura_c: 24.5,
            humedad_relativa: 48,
            co2_ppm: 600,
            alerta_umbral: false,
            capturado_en: '2026-12-06T12:00:00.000Z'
          }
        ]
      },
      { path: `/laboratorios/${LAB_ID}`, body: LAB }
    ]);
    const res = await iotMapAdapter.getEnvironmentalReadings(LAB_ID);
    expect(calls).toHaveLength(2);
    expect(res?.laboratorioId).toBe(LAB_ID);
    expect(res?.lecturas.temperaturaC).toBe(24.5);
    expect(res?.lecturas.temperaturaEstado).toBe('NORMAL');
  });
});
