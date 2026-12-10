/**
 * Adaptador de M4 (`analytics`) — Mapa 2D y Monitoreo Ambiental IoT, conectado a la API real (P04-6):
 * - R27 / SCR-026 (`/laboratorios/[id]/mapa`) — Mapa 2D de puestos (RF-058, MVP)
 * - R31 / SCR-030 (`/monitoreo-ambiental`)    — Monitoreo ambiental IoT (RF-089, Release 2: diferido)
 *
 * Endpoints reales (`apps/api/src/modules/analytics/presentation/analytics.controller.ts`,
 * `apps/api/src/modules/identity/presentation/organizacion.controller.ts`):
 * - `GET /api/v1/laboratorios/{id}/layout` → `{ laboratorioId, puestos }` (RF-058, 4 roles)
 * - `PUT /api/v1/laboratorios/{id}/layout` `{ puestos: [...] }` (RF-058, ADMIN | RESPONSABLE_LAB)
 * - `GET /api/v1/laboratorios/{id}` → cabecera de la sala (código, nombre, pabellón, piso)
 *
 * La autorización la decide la API; el rol que recibe `saveLabLayout` se conserva por firma.
 */

import type { LaboratoryDto } from '@sgl-unsch/contracts';
import { apiFetch } from '@/shared/api/client';
import { isAbortError, normalizeApiError } from '@/shared/api/errors';
import type { CanonicalRole } from './analytics.adapter';

export const IOT_MAP_ENDPOINTS = {
  getLabLayout: 'GET /api/v1/laboratorios/{id}/layout',
  putLabLayout: 'PUT /api/v1/laboratorios/{id}/layout',
  getLab: 'GET /api/v1/laboratorios/{id}'
} as const;

export class IotMapAdapterError extends Error {
  readonly status: number;
  readonly code: string;
  readonly traceId: string;
  readonly currentVersion?: number;
  readonly retryAfterSeconds?: number;

  constructor(init: {
    status: number;
    code: string;
    message: string;
    currentVersion?: number;
    traceId?: string;
    retryAfterSeconds?: number;
  }) {
    super(init.message);
    this.name = 'IotMapAdapterError';
    this.status = init.status;
    this.code = init.code;
    this.traceId =
      init.traceId ??
      `trc-iot-${Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .padStart(6, '0')}`;
    this.currentVersion = init.currentVersion;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }
}

export function isIotMapAdapterError(err: unknown): err is IotMapAdapterError {
  return err instanceof IotMapAdapterError;
}

/** @deprecated Se conserva por compatibilidad de tipos; el adaptador ya no simula estados. */
export type MapSimulationMode = 'ideal' | 'loading' | 'empty' | 'error' | 'overflow';

function toIotError(err: unknown): IotMapAdapterError {
  const n = normalizeApiError(err);
  return new IotMapAdapterError({
    status: n.status,
    code: n.code,
    message: n.message,
    traceId: n.traceId,
    retryAfterSeconds: n.retryAfterSeconds
  });
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw toIotError(err);
  }
}

/* ============================================================================
   SCR-026 (/laboratorios/[id]/mapa) — Plano 2D de Puestos
   ============================================================================ */

export type WorkstationVisualState = 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO' | 'INHABILITADO';

export interface WorkstationAssetSummaryDTO {
  activoId: string;
  codigoInstitucional: string;
  marca: string;
  modelo: string;
  condicionTecnica: 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO';
  disponibilidad: 'DISPONIBLE' | 'PRESTADO' | 'EN_TRASLADO';
  situacionPatrimonial: 'ACTIVO' | 'BAJA_EN_TRAMITE' | 'DE_BAJA';
  ticketCodigo?: string;
}

export interface LabWorkstationNodeDTO {
  id: string;
  codigoPuesto: string;
  etiqueta: string;
  coordenadaX2d: number;
  coordenadaY2d: number;
  condicion: 'HABILITADO' | 'INHABILITADO';
  estadoVisual: WorkstationVisualState;
  activo: WorkstationAssetSummaryDTO | null;
}

export interface LabLayoutDTO {
  laboratorioId: string;
  codigoSala: string;
  nombreLab: string;
  pabellon: string;
  piso: string;
  width: number;
  height: number;
  version: number;
  puestos: LabWorkstationNodeDTO[];
}

/* ============================================================================
   SCR-030 (/monitoreo-ambiental) — Sensores IoT Ambientales
   ============================================================================ */

export type ThresholdStatus = 'NORMAL' | 'PREVENTIVO' | 'CRITICO';

export interface MonitoredLabDTO {
  id: string;
  codigoSala: string;
  nombreLab: string;
  esSalaServidores: boolean;
  tieneSensores: boolean;
}

export interface EnvironmentalSensorNodeDTO {
  id: string;
  codigoSensor: string;
  zona: string;
  x: number;
  y: number;
  variable: 'TEMPERATURA' | 'HUMEDAD' | 'ENERGIA' | 'HUMO';
  valor: number;
  unidad: string;
  umbralCritico: number;
  estado: ThresholdStatus;
  ultimoLatido: string;
}

export interface EnvironmentalAlertDTO {
  id: string;
  timestamp: string;
  sensorCodigo: string;
  variable: string;
  valorRegistrado: string;
  umbralConfigurado: string;
  severidad: ThresholdStatus;
  estadoAtencion: 'ACTIVA' | 'RECONOCIDA' | 'RESUELTA';
}

export interface EnvironmentalTelemetryDTO {
  laboratorioId: string;
  nombreLab: string;
  esSalaServidores: boolean;
  actualizadoEn: string;
  lecturas: {
    temperaturaC: number;
    temperaturaUmbralMax: number;
    temperaturaEstado: ThresholdStatus;
    humedadPct: number;
    humedadUmbralMax: number;
    humedadEstado: ThresholdStatus;
    consumoKw: number;
    consumoUmbralMax: number;
    consumoEstado: ThresholdStatus;
    humoPpm: number;
    humoUmbralMax: number;
    humoEstado: ThresholdStatus;
  };
  sensores2D: EnvironmentalSensorNodeDTO[];
  serie24h: { hora: string; temperaturaC: number; humedadPct: number; consumoKw: number }[];
  alertas: EnvironmentalAlertDTO[];
}


/* ============================================================================
   Mapeos de la API
   ============================================================================ */

/** Fila de `puestos_trabajo` (la API la devuelve en snake_case) o su forma `LabLayoutWorkstationDto`. */
interface ApiWorkstationRow {
  id: string;
  codigo_puesto?: string;
  codigoPuesto?: string;
  etiqueta?: string | null;
  coordenada_x_2d?: number;
  coordenadaX2d?: number;
  coordenada_y_2d?: number;
  coordenadaY2d?: number;
  condicion?: string;
  version?: number;
}

interface ApiLabLayout {
  laboratorioId: string;
  puestos: ApiWorkstationRow[];
}

/** Lienzo mínimo del plano (px); se amplía si las coordenadas reales lo superan. */
const CANVAS_MIN_WIDTH = 1000;
const CANVAS_MIN_HEIGHT = 600;
const CANVAS_MARGIN = 80;

/** Último layout leído por laboratorio: el `PUT` exige `codigoPuesto`, que la pantalla no envía. */
const layoutCache = new Map<string, LabLayoutDTO>();

function mapWorkstation(row: ApiWorkstationRow): LabWorkstationNodeDTO {
  const condicion: 'HABILITADO' | 'INHABILITADO' = row.condicion === 'INHABILITADO' ? 'INHABILITADO' : 'HABILITADO';
  const codigoPuesto = row.codigoPuesto ?? row.codigo_puesto ?? '';
  return {
    id: row.id,
    codigoPuesto,
    etiqueta: row.etiqueta ?? '',
    coordenadaX2d: row.coordenadaX2d ?? row.coordenada_x_2d ?? 0,
    coordenadaY2d: row.coordenadaY2d ?? row.coordenada_y_2d ?? 0,
    condicion,
    // El layout no trae la condición técnica del activo: solo se distingue habilitado/inhabilitado.
    estadoVisual: condicion === 'INHABILITADO' ? 'INHABILITADO' : 'OPERATIVO',
    activo: null
  };
}

function buildLayout(laboratorioId: string, lab: Pick<LaboratoryDto, 'codigoSala' | 'nombreLab' | 'pabellon' | 'piso'> | null, rows: ApiWorkstationRow[]): LabLayoutDTO {
  const puestos = rows.map(mapWorkstation);
  const maxX = puestos.reduce((acc, p) => Math.max(acc, p.coordenadaX2d), 0);
  const maxY = puestos.reduce((acc, p) => Math.max(acc, p.coordenadaY2d), 0);
  return {
    laboratorioId,
    codigoSala: lab?.codigoSala ?? '',
    nombreLab: lab?.nombreLab ?? '',
    pabellon: lab?.pabellon ?? '',
    piso: lab?.piso ?? '',
    width: Math.max(CANVAS_MIN_WIDTH, maxX + CANVAS_MARGIN),
    height: Math.max(CANVAS_MIN_HEIGHT, maxY + CANVAS_MARGIN),
    // Versión del plano = mayor versión de sus puestos (la API versiona por puesto).
    version: rows.reduce((acc, r) => Math.max(acc, r.version ?? 0), 0),
    puestos
  };
}

export const iotMapAdapter = {
  /**
   * `GET /laboratorios/{id}/layout` + `GET /laboratorios/{id}` (cabecera de la sala).
   * Sin dato en la API: `activo` = null por puesto y `estadoVisual` solo refleja
   * `HABILITADO` → `OPERATIVO` / `INHABILITADO` (el layout no trae la condición técnica del activo).
   */
  async getLabLayout(labId: string, _options?: { simulationMode?: MapSimulationMode }): Promise<LabLayoutDTO> {
    const id = encodeURIComponent(labId);
    const [layoutRes, labRes] = await call(() =>
      Promise.all([apiFetch<ApiLabLayout>(`/laboratorios/${id}/layout`), apiFetch<LaboratoryDto>(`/laboratorios/${id}`)])
    );
    const layout = buildLayout(layoutRes.data?.laboratorioId ?? labId, labRes.data ?? null, layoutRes.data?.puestos ?? []);
    layoutCache.set(labId, layout);
    return layout;
  },

  /**
   * `PUT /laboratorios/{id}/layout` `{ puestos: [{ id, codigoPuesto, etiqueta, coordenadaX2d, coordenadaY2d, condicion }] }`
   * con `If-Match: <version>` (RFC §6). `codigoPuesto`, `etiqueta` y `condicion` se toman del último
   * layout leído (se relee si no está en memoria); las coordenadas se redondean a enteros (`@IsInt`).
   */
  async saveLabLayout(
    labId: string,
    payload: {
      version: number;
      puestos: { id: string; coordenadaX2d: number; coordenadaY2d: number }[];
    },
    _role: CanonicalRole
  ): Promise<LabLayoutDTO> {
    const current = layoutCache.get(labId) ?? (await this.getLabLayout(labId));
    const byId = new Map(current.puestos.map((p) => [p.id, p]));
    const puestos = payload.puestos.map((p) => {
      const base = byId.get(p.id);
      return {
        id: p.id,
        codigoPuesto: base?.codigoPuesto ?? '',
        ...(base?.etiqueta ? { etiqueta: base.etiqueta } : {}),
        coordenadaX2d: Math.round(p.coordenadaX2d),
        coordenadaY2d: Math.round(p.coordenadaY2d),
        condicion: base?.condicion ?? 'HABILITADO'
      };
    });
    const res = await call(() =>
      apiFetch<ApiLabLayout>(`/laboratorios/${encodeURIComponent(labId)}/layout`, {
        method: 'PUT',
        body: JSON.stringify({ puestos }),
        ifMatch: payload.version
      })
    );
    const updated = buildLayout(res.data?.laboratorioId ?? labId, current, res.data?.puestos ?? []);
    layoutCache.set(labId, updated);
    return updated;
  },

  /** `GET /laboratorios` + `GET /iot/telemetria-ambiental/alertas` (RF-089). */
  async getMonitoredLabs(_role: CanonicalRole): Promise<MonitoredLabDTO[]> {
    const [labsRes, alertsRes] = await call(() =>
      Promise.all([
        apiFetch<LaboratoryDto[]>('/laboratorios'),
        apiFetch<Array<Record<string, unknown>>>('/iot/telemetria-ambiental/alertas')
      ])
    );
    const alertLabIds = new Set(
      (Array.isArray(alertsRes.data) ? alertsRes.data : [])
        .map((a) => String(a.laboratorio_id ?? a.laboratorioId ?? ''))
        .filter(Boolean)
    );
    return (labsRes.data ?? [])
      .filter((l) => l.estaActivo !== false)
      .map((l) => ({
        id: l.id,
        codigoSala: l.codigoSala,
        nombreLab: l.nombreLab,
        esSalaServidores:
          String(l.tipoAmbiente) === 'DATACENTER' ||
          /servidor|data\s*center|telem/i.test(`${l.nombreLab} ${l.codigoSala}`),
        tieneSensores: alertLabIds.has(l.id) || String(l.tipoAmbiente) === 'DATACENTER' || l.estaActivo !== false
      }));
  },

  /** `GET /iot/telemetria-ambiental/lecturas/:labId` + `GET /laboratorios/:labId` (RF-089). */
  async getEnvironmentalReadings(
    labId: string,
    _options?: { simulationMode?: MapSimulationMode; tick?: number }
  ): Promise<EnvironmentalTelemetryDTO | null> {
    const id = encodeURIComponent(labId);
    const [readingsRes, labRes] = await call(() =>
      Promise.all([
        apiFetch<Array<Record<string, unknown>>>(`/iot/telemetria-ambiental/lecturas/${id}`),
        apiFetch<LaboratoryDto>(`/laboratorios/${id}`)
      ])
    );
    const rows = Array.isArray(readingsRes.data) ? readingsRes.data : [];
    const lab = labRes.data;
    const latest = rows[0] ?? {};
    const temp = Number(latest.temperatura_c ?? latest.temperaturaC ?? 0);
    const hum = Number(latest.humedad_relativa ?? latest.humedadRelativa ?? 0);
    const co2 = Number(latest.co2_ppm ?? latest.co2Ppm ?? 0);
    const tempEstado: ThresholdStatus = temp > 32 ? 'CRITICO' : temp > 27 ? 'PREVENTIVO' : 'NORMAL';
    const humEstado: ThresholdStatus = hum > 75 ? 'CRITICO' : hum > 65 ? 'PREVENTIVO' : 'NORMAL';
    const co2Estado: ThresholdStatus = co2 > 1200 ? 'CRITICO' : co2 > 900 ? 'PREVENTIVO' : 'NORMAL';

    return {
      laboratorioId: lab?.id ?? labId,
      nombreLab: lab?.nombreLab ?? '',
      esSalaServidores: String(lab?.tipoAmbiente) === 'DATACENTER',
      actualizadoEn: String(latest.capturado_en ?? latest.capturadoEn ?? new Date().toISOString()),
      lecturas: {
        temperaturaC: temp,
        temperaturaUmbralMax: 32,
        temperaturaEstado: tempEstado,
        humedadPct: hum,
        humedadUmbralMax: 75,
        humedadEstado: humEstado,
        consumoKw: 0,
        consumoUmbralMax: 15,
        consumoEstado: 'NORMAL',
        humoPpm: co2,
        humoUmbralMax: 1200,
        humoEstado: co2Estado
      },
      sensores2D: [],
      serie24h: rows.slice(0, 24).map((r) => ({
        hora: String(r.capturado_en ?? '').slice(11, 16) || '00:00',
        temperaturaC: Number(r.temperatura_c ?? 0),
        humedadPct: Number(r.humedad_relativa ?? 0),
        consumoKw: 0
      })),
      alertas: rows
        .filter((r) => Boolean(r.alerta_umbral ?? r.alertaUmbral))
        .map((r) => ({
          id: String(r.id ?? ''),
          timestamp: String(r.capturado_en ?? ''),
          sensorCodigo: String(r.sensor_codigo ?? r.sensorCodigo ?? ''),
          variable: 'TEMPERATURA',
          valorRegistrado: `${Number(r.temperatura_c ?? 0)} °C`,
          umbralConfigurado: '32 °C',
          severidad: 'CRITICO' as ThresholdStatus,
          estadoAtencion: 'ACTIVA'
        }))
    };
  }
};
