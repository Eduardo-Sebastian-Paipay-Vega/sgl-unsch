/**
 * @frontend-first-stub
 * DTOs (snake_case) de SCR-016 `/laboratorios/[id]/estaciones` — Estaciones de
 * trabajo y telemetría (RF-056 MVP · RF-053 R3 · CU-ACT-56, CU-ACT-53).
 *
 * Fuentes: `puestos_trabajo` (001 + 005: condicion HABILITADO|INHABILITADO),
 * `activos` (001/003: codigo_institucional, condicion_tecnica, puesto_id),
 * `telemetria_lecturas` (003: bios_serial, hardware_specs JSONB, red_specs JSONB,
 * sistema_operativo, recibido_en) y `tokens_ingesta` (003: hash_token CHAR(64)).
 *
 * RN-ACT-40: ningún DTO contiene datos personales (usuario de sesión del SO,
 * correos ni nombres de personas). RN-ACT-38: el token de ingesta nunca viaja en
 * claro; solo una huella abreviada de `hash_token`.
 */

export type EstadoEstacion = 'EN_LINEA' | 'APAGADA' | 'ALERTA';
export type MotivoAlerta = 'DISCO_BAJO' | 'HEARTBEAT_VENCIDO';
export type CondicionPuesto = 'HABILITADO' | 'INHABILITADO';
export type ComandoRemoto = 'SOLICITAR_INVENTARIO' | 'BLOQUEO_PREVENTIVO';

/** Umbrales RF-056: disco libre < 10 % o heartbeat > 15 min ⇒ ALERTA. */
export const UMBRAL_DISCO_LIBRE_PCT = 10;
export const UMBRAL_HEARTBEAT_MIN = 15;

export interface LaboratorioEstacionesDTO {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
  capacidad_puestos: number;
}

export interface EstacionResumenDTO {
  puesto_id: string;
  codigo_puesto: string;
  coordenada_x_2d: number;
  coordenada_y_2d: number;
  condicion: CondicionPuesto;
  activo_id: string | null;
  activo_codigo_institucional: string | null;
  activo_modelo: string | null;
  estado: EstadoEstacion;
  motivos_alerta: MotivoAlerta[];
  /** ISO de la última lectura recibida (`telemetria_lecturas.recibido_en`). */
  ultimo_heartbeat_en: string | null;
  minutos_desde_heartbeat: number | null;
  disco_libre_pct: number | null;
}

export interface ResumenSalaDTO {
  total_puestos: number;
  en_linea: number;
  apagadas: number;
  alertas: number;
  alertas_disco: number;
  alertas_heartbeat: number;
}

export interface EstacionesSalaDTO {
  laboratorio: LaboratorioEstacionesDTO;
  resumen: ResumenSalaDTO;
  estaciones: EstacionResumenDTO[];
  generado_en: string;
}

/** `telemetria_lecturas.hardware_specs` (JSONB) — solo datos técnicos. */
export interface HardwareSpecsDTO {
  cpu_modelo: string;
  cpu_nucleos: number;
  cpu_uso_pct: number;
  ram_total_gb: number;
  ram_uso_pct: number;
  disco_total_gb: number;
  disco_usado_pct: number;
  /** Reportado por el agente al apagado ordenado. */
  estado_energia: 'ENCENDIDO' | 'APAGADO';
}

/** `telemetria_lecturas.red_specs` (JSONB) — hostname de equipo, nunca de persona. */
export interface RedSpecsDTO {
  hostname: string;
  ipv4: string;
  mac: string;
  tipo_conexion: 'ETHERNET' | 'WIFI';
  velocidad_mbps: number;
}

export interface LecturaTelemetriaDTO {
  id: string;
  bios_serial: string;
  sistema_operativo: string;
  hardware_specs: HardwareSpecsDTO;
  red_specs: RedSpecsDTO;
  recibido_en: string;
}

export interface TokenIngestaResumenDTO {
  id: string;
  descripcion: string;
  /** Primeros 8 caracteres de `hash_token` (SHA-256). Nunca el token en claro. */
  huella_hash: string;
  revocado_en: string | null;
}

export interface TelemetriaEstacionDTO {
  puesto_id: string;
  codigo_puesto: string;
  condicion: CondicionPuesto;
  estado: EstadoEstacion;
  motivos_alerta: MotivoAlerta[];
  minutos_desde_heartbeat: number | null;
  activo: {
    id: string;
    codigo_institucional: string;
    categoria: string;
    marca: string;
    modelo: string;
    condicion_tecnica: 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO';
  } | null;
  lectura: LecturaTelemetriaDTO | null;
  token_ingesta: TokenIngestaResumenDTO | null;
  componentes: ComponentesPuestoDTO;
}

export interface ComponentesPuestoDTO {
  monitor_codigo: string | null;
  perifericos: string | null;
}

export interface ComandoEncoladoDTO {
  comando_id: string;
  comando: ComandoRemoto;
  estado: 'ENCOLADO';
  encolado_en: string;
}

/** Activo de cómputo elegible para vincular a un puesto (RF-053). */
export interface ActivoComputoDTO {
  id: string;
  codigo_institucional: string;
  marca: string;
  modelo: string;
  /** Puesto donde está vinculado actualmente (null = libre). */
  puesto_codigo_actual: string | null;
}

export interface ConfigurarEstacionInput {
  condicion: CondicionPuesto;
  activo_id: string | null;
  monitor_codigo: string | null;
  perifericos: string | null;
}
