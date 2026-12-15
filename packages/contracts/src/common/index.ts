/**
 * Contratos y estructuras comunes de respuesta para la API de SGL-UNSCH
 */

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

/**
 * Error de la API en formato Problem Details (RFC 9457, antes RFC 7807),
 * servido como `application/problem+json`.
 *
 * Conserva `statusCode`, `message`, `path`, `timestamp` y `correlationId` para los clientes
 * que ya los leen (apps/web/src/shared/api/client.ts).
 */
/** Error de una fila de un lote de importación (RF-041, EX-01). `fila` cuenta la cabecera como fila 1. */
export interface ImportRowErrorDto {
  fila: number;
  columna: string;
  codigo: string;
  mensaje: string;
}

export interface ProblemDetails {
  /** URI que identifica el tipo de problema; `about:blank` si no hay uno específico. */
  type: string;
  /** Resumen corto del tipo de problema (frase del estado HTTP). */
  title: string;
  /** Código de estado HTTP. */
  status: number;
  /** Explicación legible de esta ocurrencia. */
  detail: string;
  /** Ruta de la petición que falló. */
  instance: string;
  /** Código estable de negocio (por ejemplo `ASSET_NOT_OPERATIVE`), si la ficha lo define. */
  code?: string;
  /** Errores de validación campo a campo. */
  errors?: string[];
  /** Errores por fila de un lote de importación rechazado con HTTP 422 (RF-041). */
  errores?: ImportRowErrorDto[];
  /** Total de filas del lote rechazado (RF-041). */
  totalFilas?: number;
  /** Igual que `status`; se mantiene por compatibilidad. */
  statusCode: number;
  /** Igual que `detail` (o la lista de `errors`); se mantiene por compatibilidad. */
  message: string | string[];
  /** Igual que `instance`; se mantiene por compatibilidad. */
  path: string;
  timestamp: string;
  /** Identificador de correlación de la petición (cabecera `X-Correlation-Id`). */
  correlationId?: string;
}

/** Alias histórico de {@link ProblemDetails}. */
export type ApiErrorResponse = Partial<ProblemDetails> &
  Pick<ProblemDetails, 'statusCode' | 'message' | 'timestamp' | 'path'> & { error?: string };

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface IdempotencyEnvelope<T> {
  idempotencyKey: string;
  processedAt: string;
  payload: T;
}

/** Estado de una dependencia: `not_configured` si su variable de entorno no está definida. */
export type DependencyStatus = 'up' | 'down' | 'not_configured';

/** Respuesta de `GET /health/ready` y de `GET /api/v1/health` (RF-040). */
export interface HealthCheckResult {
  /** `ok`: listo; `degraded`: alguna dependencia no responde; `shutting_down`: apagándose. */
  status: 'ok' | 'degraded' | 'shutting_down';
  timestamp: string;
  uptimeSeconds: number;
  version: string;
  services: {
    database: DependencyStatus;
    redis: DependencyStatus;
  };
}

/** Respuesta de `GET /health/live`: el proceso responde. */
export interface LivenessResult {
  status: 'ok';
  timestamp: string;
  uptimeSeconds: number;
}

export interface InstitutionColorsConfig {
  primary: string;         // e.g. #4F000B
  primaryDark: string;     // e.g. #3A0008
  primaryLight: string;    // e.g. #8F1025
  secondary: string;       // e.g. #3A0008
  secondaryDark: string;   // e.g. #290006
  secondaryLight: string;  // e.g. #7A1E30
  accent: string;          // e.g. #AF8846
  statusOperational: string; // e.g. #389F5A
  statusWarning: string;     // e.g. #E5B229
  statusDanger: string;      // e.g. #D04343
  statusNeutral: string;     // e.g. #707070
}

export interface InstitutionBrandingConfig {
  code: string;
  name: string;
  acronym: string;
  systemName: string;
  slogan?: string;
  cityCountry: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  footerText: string;
  colors: InstitutionColorsConfig;
}

export type AuditActionCode = string;

export type AuditActionFamily = 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'AUTH' | 'OTHER';

/**
 * Catálogo de códigos de acción de dominio registrados en `auditoria_eventos`
 * por `apps/api` e `infra/cloudflare/workers/*`. Se usa como sugerencia de filtro
 * sin restringir futuras acciones (`AuditActionCode = string`).
 */
export const KNOWN_AUDIT_ACTION_CODES = [
  'ABRIR_SESION_PRACTICA',
  'ACCESS_DENIED',
  'ACTUALIZAR_LAYOUT_2D',
  'ASSIGN_INCIDENT',
  'ASSIGN_LAB_CUSTODIAN',
  'CERRAR_SESION_PRACTICA',
  'CHANGE_ASSET_STATE',
  'CHANGE_USER_STATUS',
  'CONFIRM_BULK_IMPORT',
  'CORRECTIVE_MAINTENANCE',
  'CREATE_ANONYMOUS_QR_INCIDENT',
  'CREATE_ASSET',
  'CREATE_FACULTY',
  'CREATE_GUIDED_INCIDENT',
  'CREATE_INCIDENT',
  'CREATE_LABORATORY',
  'CREATE_SCHOOL',
  'CREATE_USER',
  'DECOMMISSION_AUTHORIZE',
  'DECOMMISSION_OPINION',
  'DECOMMISSION_REQUEST',
  'DESPACHAR_INSUMO_SESION',
  'DISPATCH_KIT_LOAN',
  'EXECUTE_PREVENTIVE',
  'GENERAR_DOSSIER_ACREDITACION',
  'INCIDENT_CONFORMITY_CLOSE',
  'INCIDENT_REOPEN',
  'INSPECT_SST_DEVICE',
  'JIT_PROVISION_USER',
  'KARDEX_MOVEMENT',
  'KARDEX_MOVEMENT_PEPS',
  'LANDING_IMAGEN_REEMPLAZADA',
  'LANDING_IMAGEN_RESTAURADA',
  'LANDING_ITEMS_REORDENADOS',
  'LANDING_ITEM_ACTUALIZADO',
  'LANDING_ITEM_ARCHIVO_REEMPLAZADO',
  'LANDING_ITEM_CREADO',
  'LANDING_ITEM_ELIMINADO',
  'LOAN_CREATE',
  'LOAN_RETURN',
  'LOGIN_SUCCESS',
  'LOGOUT',
  'MATRICULAR_PUESTO_PRACTICA',
  'MEF_RECONCILIATION',
  'PASSWORD_RESET_COMPLETED',
  'PASSWORD_RESET_REQUESTED',
  'RECORD_DIAGNOSTIC',
  'REMOVE_LAB_CUSTODIAN',
  'RETURN_KIT_LOAN',
  'SCHEDULE_PREVENTIVE',
  'TRANSFER_APPROVE',
  'TRANSFER_CANCEL',
  'TRANSFER_RECEIVE',
  'TRANSFER_REQUEST',
  'TRANSITION_INCIDENT_STATE',
  'UPDATE_ASSET',
  'UPDATE_ASSET_LOCATION',
  'UPDATE_FACULTY',
  'UPDATE_LABORATORY',
  'UPDATE_SCHOOL',
  'UPDATE_USER',
  'UPSERT_LAB_TYPE_SCHEMA',
  'VERIFY_SST_EPP'
] as const;

export function classifyAuditActionFamily(accion: string): AuditActionFamily {
  const code = String(accion ?? '').trim().toUpperCase();
  if (!code) return 'OTHER';
  if (
    code.startsWith('CREATE') ||
    code.startsWith('ABRIR_') ||
    code.startsWith('GENERAR_') ||
    code.startsWith('JIT_PROVISION_') ||
    code.startsWith('SCHEDULE_') ||
    code === 'LOAN_CREATE'
  ) {
    return 'CREATE';
  }
  if (
    code.startsWith('DELETE') ||
    code.startsWith('REMOVE_') ||
    code.startsWith('DECOMMISSION_') ||
    code === 'TRANSFER_CANCEL' ||
    code === 'ACCESS_DENIED'
  ) {
    return 'DELETE';
  }
  if (
    code.startsWith('APPROVE') ||
    code.endsWith('_APPROVE') ||
    code.endsWith('_AUTHORIZE') ||
    code.startsWith('CONFIRM_') ||
    code.startsWith('VERIFY_') ||
    code.startsWith('INSPECT_') ||
    code === 'MEF_RECONCILIATION'
  ) {
    return 'APPROVE';
  }
  if (code.startsWith('LOGIN') || code.startsWith('LOGOUT') || code.startsWith('PASSWORD_RESET_')) {
    return 'AUTH';
  }
  if (
    code.startsWith('UPDATE') ||
    code.startsWith('ACTUALIZAR_') ||
    code.startsWith('CHANGE_') ||
    code.startsWith('UPSERT_') ||
    code.startsWith('TRANSITION_') ||
    code.startsWith('ASSIGN_') ||
    code.startsWith('RECORD_') ||
    code.startsWith('CORRECTIVE_') ||
    code.startsWith('EXECUTE_') ||
    code.startsWith('DESPACHAR_') ||
    code.startsWith('DISPATCH_') ||
    code.startsWith('MATRICULAR_') ||
    code.startsWith('RETURN_') ||
    code.startsWith('CERRAR_') ||
    code.startsWith('KARDEX_') ||
    code === 'LOAN_RETURN' ||
    code === 'TRANSFER_REQUEST' ||
    code === 'TRANSFER_RECEIVE'
  ) {
    return 'UPDATE';
  }
  return 'OTHER';
}

export interface AuditLogEntryDto {
  id: string;
  usuarioId?: string | null;
  actorSistema?: string | null;
  accion: AuditActionCode;
  entidad: string;
  entidadId?: string | null;
  detalles: Record<string, unknown>;
  direccionIp?: string | null;
  correlationId?: string | null;
  fechaEvento: string;
}

export interface AuditLogDetailDto extends AuditLogEntryDto {
  agenteUsuario?: string | null;
}

/** Categorías de almacenamiento de objetos en Cloudflare R2 (IMP-10, RNF-SEG-04). */
export type StorageCategory =
  | 'EVIDENCIA_INCIDENCIA'
  | 'HOJA_MSDS'
  | 'CERTIFICADO_METROLOGIA'
  | 'DOSSIER_ACREDITACION';

export interface PresignUploadRequestDto {
  categoria: StorageCategory;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  entidadId?: string;
}

export interface PresignUploadResponseDto {
  objectKey: string;
  uploadUrl: string;
  expiresAt: string;
  maxSizeBytes: number;
}

export interface PresignDownloadResponseDto {
  objectKey: string;
  downloadUrl: string;
  expiresAt: string;
}
