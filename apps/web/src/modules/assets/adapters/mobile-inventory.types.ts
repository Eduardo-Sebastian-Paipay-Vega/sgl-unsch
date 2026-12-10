/**
 * @frontend-first-stub
 * DTOs (snake_case) de SCR-037 `/inventario-movil` — Terminal kiosco offline-first
 * (RF-065 · CU-INV-65 · R2). Roles: TECNICO, RESPONSABLE_LAB.
 *
 * Fuentes: `activos` (001/003: codigo_institucional, token_publico_qr, marca, modelo,
 * laboratorio_id), `laboratorios` (001), `conciliaciones_patrimoniales` (003, destino
 * de la consolidación) y el almacenamiento local IndexedDB `sgl_unsch_offline_v1`.
 */

export interface LaboratorioTerminalDTO {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
}

/** Registro del object store `offline_pack_assets` (keyPath: codigo_institucional). */
export interface OfflinePackAssetDTO {
  codigo_institucional: string;
  token_publico_qr: string;
  categoria: string;
  marca: string;
  modelo: string;
  laboratorio_id: string;
  /** Sala del bien (permite avisar «pertenece a otra sala» sin red). */
  codigo_sala: string;
}

/**
 * Respuesta de la descarga del paquete local.
 * `activos`: bienes de la sala elegida. `indice_otras_salas`: índice mínimo del resto
 * de bienes institucionales para resolver OTRA_SALA offline.
 */
export interface OfflinePackDTO {
  laboratorio_id: string;
  generado_en: string;
  activos: OfflinePackAssetDTO[];
  indice_otras_salas: OfflinePackAssetDTO[];
}

export type EstadoLecturaLocal = 'VERIFICADO' | 'OTRA_SALA' | 'NO_RECONOCIDO';

/** Registro del object store `scan_queue` (keyPath: id_local). Nunca contiene credenciales. */
export interface ScanQueueRecord {
  id_local: string;
  codigo_escaneado: string;
  laboratorio_id: string;
  jornada_id: string;
  /** ISO-8601 */
  timestamp: string;
  estado_local: EstadoLecturaLocal;
  sincronizado: boolean;
  /** `${jornada_id}:${codigo_escaneado}` — índice único (deduplicación determinista). */
  idempotency_key: string;
  /** Datos de lectura para la lista reciente (no se envían al servidor). */
  marca: string | null;
  modelo: string | null;
  codigo_sala_bien: string | null;
}

/** Lectura enviada en `POST /api/v1/inventario/sincronizar-lote-offline`. */
export interface LecturaSincronizableDTO {
  idempotency_key: string;
  codigo_escaneado: string;
  laboratorio_id: string;
  jornada_id: string;
  timestamp: string;
  estado_local: EstadoLecturaLocal;
}

export interface SincronizarLoteInput {
  laboratorio_id: string;
  jornada_id: string;
  lecturas: LecturaSincronizableDTO[];
}

export interface SincronizarLoteResultDTO {
  /** idempotency_key aceptadas (nuevas o ya registradas antes: el servidor es idempotente). */
  aceptadas: string[];
  /** Subconjunto de `aceptadas` que el servidor ya tenía (reintento o duplicado). */
  duplicadas: string[];
  conciliacion_id: string;
  procesado_en: string;
}
