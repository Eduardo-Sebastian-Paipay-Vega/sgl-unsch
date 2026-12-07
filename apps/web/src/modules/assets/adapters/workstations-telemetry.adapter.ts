/**
 * Adaptador HTTP de SCR-016 `/laboratorios/[id]/estaciones` (R16) — Estaciones de trabajo y
 * telemetría (RF-056 MVP · RF-053 R3 · CU-ACT-56, CU-ACT-53).
 *
 * Endpoints reales (prefijo /api/v1):
 *   GET /laboratorios                    → listarLaboratorios
 *   GET /laboratorios/{id}               → cabecera de la sala en obtenerEstaciones
 *   GET /laboratorios/{id}/estaciones    → obtenerEstaciones (puestos + activo vinculado)
 *   GET /estaciones/{activoId}/telemetria → lecturas recientes del equipo del puesto
 *   GET /activos/{id}                    → datos del activo en obtenerTelemetria
 *   GET /activos?laboratorioId=          → listarActivosComputo
 * Diferido: configurarEstacion (RF-053, R3). Los comandos remotos a estaciones están
 * prohibidos: no hay método. Sin agentes simulados: estados y KPIs salen solo de lecturas reales.
 *
 * RN-ACT-40: ningún método devuelve datos personales. RN-ACT-38: el token de ingesta no se
 * expone (la API no lo devuelve: `token_ingesta = null`).
 */
import type { AssetDetailDto, AssetSummaryDto, LaboratoryDto, PaginatedResult } from '@sgl-unsch/contracts';
import { apiFetch, toQuery } from '@/shared/api/client';
import { AdapterError, toAdapterError } from './adapter-core';
import {
  UMBRAL_DISCO_LIBRE_PCT,
  UMBRAL_HEARTBEAT_MIN,
  type ActivoComputoDTO,
  type CondicionPuesto,
  type EstacionResumenDTO,
  type EstacionesSalaDTO,
  type EstadoEstacion,
  type LaboratorioEstacionesDTO,
  type LecturaTelemetriaDTO,
  type MotivoAlerta,
  type TelemetriaEstacionDTO
} from './workstations-telemetry.types';

export interface WorkstationsTelemetryAdapter {
  /** Salas para el selector. Endpoint: `GET /api/v1/laboratorios`. */
  listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioEstacionesDTO[]>;
  /** Puestos de la sala con estado agregado y KPIs. `GET /api/v1/laboratorios/{id}/estaciones`. */
  obtenerEstaciones(laboratorioId: string, signal?: AbortSignal): Promise<EstacionesSalaDTO>;
  /** Última lectura del equipo del puesto. `GET /api/v1/estaciones/{activoId}/telemetria`. */
  obtenerTelemetria(puestoId: string, signal?: AbortSignal): Promise<TelemetriaEstacionDTO>;
  /** Activos de la sala para vincular a un puesto. `GET /api/v1/activos?laboratorioId=`. */
  listarActivosComputo(laboratorioId: string, signal?: AbortSignal): Promise<ActivoComputoDTO[]>;
  /** RF-053 (R3): configuración de puesto y componentes. */
  configurarEstacion(puestoId: string, input: unknown, signal?: AbortSignal): Promise<TelemetriaEstacionDTO>;
}

type Row = Record<string, unknown>;

interface PuestoInfo {
  puesto_id: string;
  codigo_puesto: string;
  condicion: CondicionPuesto;
  activo_id: string | null;
  laboratorio_id: string;
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toAdapterError(error);
  }
}

function str(v: unknown): string {
  return v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v);
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function n0(v: unknown): number {
  return numOrNull(v) ?? 0;
}

function mapLab(l: LaboratoryDto): LaboratorioEstacionesDTO {
  return { id: l.id, codigo_sala: l.codigoSala, nombre_lab: l.nombreLab, capacidad_puestos: l.capacidadPuestos ?? 0 };
}

/** Lectura de `telemetria_lecturas`; los JSON del agente se leen campo a campo (0 / '' si faltan). */
function mapLectura(row: Row): LecturaTelemetriaDTO {
  const hw = (row.hardware_specs ?? row.hardwareSpecs ?? {}) as Row;
  const red = (row.red_specs ?? row.redSpecs ?? {}) as Row;
  return {
    id: str(row.id),
    bios_serial: str(row.bios_serial ?? row.biosSerial),
    sistema_operativo: str(row.sistema_operativo ?? row.sistemaOperativo),
    hardware_specs: {
      cpu_modelo: str(hw.cpu_modelo),
      cpu_nucleos: n0(hw.cpu_nucleos),
      cpu_uso_pct: n0(hw.cpu_uso_pct),
      ram_total_gb: n0(hw.ram_total_gb),
      ram_uso_pct: n0(hw.ram_uso_pct),
      disco_total_gb: n0(hw.disco_total_gb),
      disco_usado_pct: n0(hw.disco_usado_pct),
      estado_energia: hw.estado_energia === 'APAGADO' ? 'APAGADO' : 'ENCENDIDO'
    },
    red_specs: {
      hostname: str(red.hostname),
      ipv4: str(red.ipv4),
      mac: str(red.mac),
      tipo_conexion: red.tipo_conexion === 'WIFI' ? 'WIFI' : 'ETHERNET',
      velocidad_mbps: n0(red.velocidad_mbps)
    },
    recibido_en: str(row.recibido_en ?? row.recibidoEn)
  };
}

/** Umbrales RF-056: disco libre < 10 % o heartbeat > 15 min ⇒ ALERTA; sin lecturas ⇒ APAGADA. */
function evaluar(lectura: Row | undefined, now: number): {
  estado: EstadoEstacion;
  motivos: MotivoAlerta[];
  minutos: number | null;
  discoLibre: number | null;
} {
  if (!lectura) return { estado: 'APAGADA', motivos: [], minutos: null, discoLibre: null };
  const recibido = Date.parse(str(lectura.recibido_en ?? lectura.recibidoEn));
  const minutos = Number.isFinite(recibido) ? Math.max(0, Math.floor((now - recibido) / 60_000)) : null;
  const hw = (lectura.hardware_specs ?? lectura.hardwareSpecs ?? {}) as Row;
  const usado = numOrNull(hw.disco_usado_pct);
  const discoLibre = usado === null ? null : 100 - usado;
  if (hw.estado_energia === 'APAGADO') return { estado: 'APAGADA', motivos: [], minutos, discoLibre };
  const motivos: MotivoAlerta[] = [];
  if (discoLibre !== null && discoLibre < UMBRAL_DISCO_LIBRE_PCT) motivos.push('DISCO_BAJO');
  if (minutos === null || minutos > UMBRAL_HEARTBEAT_MIN) motivos.push('HEARTBEAT_VENCIDO');
  return { estado: motivos.length ? 'ALERTA' : 'EN_LINEA', motivos, minutos, discoLibre };
}

class WorkstationsTelemetryHttpAdapter implements WorkstationsTelemetryAdapter {
  /** Puestos vistos en la última carga de cada sala (la telemetría se pide por activo del puesto). */
  private readonly puestos = new Map<string, PuestoInfo>();

  private async lecturas(activoId: string, signal?: AbortSignal): Promise<Row[]> {
    const res = await apiFetch<Row[]>(`/estaciones/${encodeURIComponent(activoId)}/telemetria`, { signal });
    return res.data ?? [];
  }

  async listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioEstacionesDTO[]> {
    return call(async () => {
      const res = await apiFetch<LaboratoryDto[]>('/laboratorios', { signal });
      return (res.data ?? []).filter((l) => l.estaActivo !== false).map(mapLab);
    });
  }

  /**
   * La API no devuelve coordenadas 2D ni el modelo del activo en este listado:
   * `coordenada_x_2d`/`coordenada_y_2d` quedan 0 y `activo_modelo` null. El estado de cada puesto
   * con activo se calcula con su última lectura de `GET /estaciones/{activoId}/telemetria`.
   */
  async obtenerEstaciones(laboratorioId: string, signal?: AbortSignal): Promise<EstacionesSalaDTO> {
    return call(async () => {
      const id = encodeURIComponent(laboratorioId);
      const [lab, rows] = await Promise.all([
        apiFetch<LaboratoryDto>(`/laboratorios/${id}`, { signal }),
        apiFetch<Row[]>(`/laboratorios/${id}/estaciones`, { signal })
      ]);
      const puestos = rows.data ?? [];
      const ultimas = await Promise.all(
        puestos.map((p) => (p.activo_id ? this.lecturas(str(p.activo_id), signal).then((l) => l[0]) : Promise.resolve(undefined)))
      );
      const now = Date.now();
      const estaciones: EstacionResumenDTO[] = puestos.map((p, i) => {
        const info: PuestoInfo = {
          puesto_id: str(p.id),
          codigo_puesto: str(p.codigo_puesto),
          condicion: p.condicion === 'INHABILITADO' ? 'INHABILITADO' : 'HABILITADO',
          activo_id: p.activo_id ? str(p.activo_id) : null,
          laboratorio_id: laboratorioId
        };
        this.puestos.set(info.puesto_id, info);
        const ev = evaluar(ultimas[i], now);
        return {
          puesto_id: info.puesto_id,
          codigo_puesto: info.codigo_puesto,
          coordenada_x_2d: 0,
          coordenada_y_2d: 0,
          condicion: info.condicion,
          activo_id: info.activo_id,
          activo_codigo_institucional: p.codigo_institucional ? str(p.codigo_institucional) : null,
          activo_modelo: null,
          estado: ev.estado,
          motivos_alerta: ev.motivos,
          ultimo_heartbeat_en: ultimas[i] ? str(ultimas[i]?.recibido_en ?? ultimas[i]?.recibidoEn) : null,
          minutos_desde_heartbeat: ev.minutos,
          disco_libre_pct: ev.discoLibre
        };
      });
      const count = (pred: (e: EstacionResumenDTO) => boolean) => estaciones.filter(pred).length;
      return {
        laboratorio: mapLab(lab.data),
        estaciones: estaciones.sort((a, b) => a.codigo_puesto.localeCompare(b.codigo_puesto, 'es', { numeric: true })),
        resumen: {
          total_puestos: estaciones.length,
          en_linea: count((e) => e.estado === 'EN_LINEA'),
          apagadas: count((e) => e.estado === 'APAGADA'),
          alertas: count((e) => e.estado === 'ALERTA'),
          alertas_disco: count((e) => e.motivos_alerta.includes('DISCO_BAJO')),
          alertas_heartbeat: count((e) => e.motivos_alerta.includes('HEARTBEAT_VENCIDO'))
        },
        generado_en: new Date(now).toISOString()
      };
    });
  }

  /**
   * Requiere haber cargado la sala con `obtenerEstaciones` (de ahí sale el activo del puesto).
   * `token_ingesta` es null y `componentes` vacíos: la API no los expone (RF-053 es R3).
   */
  async obtenerTelemetria(puestoId: string, signal?: AbortSignal): Promise<TelemetriaEstacionDTO> {
    const info = this.puestos.get(puestoId);
    if (!info) {
      throw new AdapterError({
        status: 404,
        code: 'NOT_FOUND',
        message: 'El puesto de trabajo no está en la sala cargada. Recarga la lista de estaciones.'
      });
    }
    return call(async () => {
      const [lecturas, activo] = info.activo_id
        ? await Promise.all([
            this.lecturas(info.activo_id, signal),
            apiFetch<AssetDetailDto>(`/activos/${encodeURIComponent(info.activo_id)}`, { signal }).then((r) => r.data)
          ])
        : [[] as Row[], null];
      const ev = evaluar(lecturas[0], Date.now());
      return {
        puesto_id: info.puesto_id,
        codigo_puesto: info.codigo_puesto,
        condicion: info.condicion,
        estado: ev.estado,
        motivos_alerta: ev.motivos,
        minutos_desde_heartbeat: ev.minutos,
        activo: activo
          ? {
              id: activo.id,
              codigo_institucional: activo.codigoInstitucional,
              categoria: activo.categoria,
              marca: activo.marca,
              modelo: activo.modelo,
              condicion_tecnica: activo.condicionTecnica as 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO'
            }
          : null,
        lectura: lecturas[0] ? mapLectura(lecturas[0]) : null,
        token_ingesta: null,
        componentes: { monitor_codigo: null, perifericos: null }
      };
    });
  }

  /** `GET /activos?laboratorioId=` (sin filtro de categoría: la API acepta un solo código). */
  async listarActivosComputo(laboratorioId: string, signal?: AbortSignal): Promise<ActivoComputoDTO[]> {
    return call(async () => {
      const res = await apiFetch<PaginatedResult<AssetSummaryDto>>(
        `/activos${toQuery({ laboratorioId, page: 1, pageSize: 100 })}`,
        { signal }
      );
      const codigoPorPuesto = new Map([...this.puestos.values()].map((p) => [p.puesto_id, p.codigo_puesto]));
      return (res.data.items ?? [])
        .filter((a) => a.situacionPatrimonial !== 'DE_BAJA')
        .map((a) => ({
          id: a.id,
          codigo_institucional: a.codigoInstitucional,
          marca: a.marca,
          modelo: a.modelo,
          puesto_codigo_actual: a.puestoId ? codigoPorPuesto.get(a.puestoId) ?? null : null
        }));
    });
  }

  async configurarEstacion(puestoId: string, input: unknown, signal?: AbortSignal): Promise<TelemetriaEstacionDTO> {
    const activosIds = Array.isArray(input)
      ? (input as string[])
      : Array.isArray((input as { activosIds?: unknown })?.activosIds)
        ? ((input as { activosIds: string[] }).activosIds)
        : [];
    return call(async () => {
      await apiFetch(`/estaciones/${encodeURIComponent(puestoId)}/componentes`, {
        method: 'PATCH',
        body: JSON.stringify({ activosIds }),
        signal
      });
      const existing = this.puestos.get(puestoId);
      if (existing) {
        return this.obtenerTelemetria(puestoId, signal);
      }
      return {
        puesto_id: puestoId,
        codigo_puesto: puestoId,
        condicion: 'HABILITADO',
        estado: 'APAGADA',
        motivos_alerta: [],
        minutos_desde_heartbeat: null,
        activo: null,
        lectura: null,
        token_ingesta: null,
        componentes: { monitor_codigo: null, perifericos: null }
      };
    });
  }
}

export const workstationsTelemetryAdapter: WorkstationsTelemetryAdapter = new WorkstationsTelemetryHttpAdapter();
