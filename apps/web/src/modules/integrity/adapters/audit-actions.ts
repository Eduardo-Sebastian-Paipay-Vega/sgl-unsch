/**
 * Códigos de acción que la API escribe en `audit_logs.accion` (RF-037).
 *
 * La columna es texto libre (`accion: string` en `@sgl-unsch/contracts`): cada servicio de dominio
 * registra su propio código (p. ej. `ACTUALIZAR_LAYOUT_2D`, `TRANSFER_APPROVE`). Este catálogo solo
 * sirve para sugerir valores en el filtro y para dar color a la etiqueta; la pantalla debe aceptar
 * cualquier código, incluido uno nuevo que aún no esté aquí.
 *
 * Fuente: literales `accion: '…'` y llamadas a `recordAudit('…')` en `apps/api/src` (2026-12-14).
 */
export const AUDIT_ACTION_CODES: readonly string[] = [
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
  'VERIFY_SST_EPP',
];

export type AuditActionFamily = 'create' | 'update' | 'delete' | 'auth' | 'logout' | 'denied' | 'other';

const DELETE_PREFIXES = ['DELETE', 'REMOVE', 'DECOMMISSION'];
const CREATE_PREFIXES = ['CREATE'];
const UPDATE_PREFIXES = ['UPDATE', 'ACTUALIZAR', 'CHANGE', 'UPSERT', 'TRANSITION'];
const AUTH_PREFIXES = ['LOGIN', 'PASSWORD_RESET', 'JIT_'];

function startsWithAny(code: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => code.startsWith(prefix));
}

/** Agrupa un código de acción en una familia visual. Nunca falla: lo desconocido es `other`. */
export function getAuditActionFamily(accion: string | null | undefined): AuditActionFamily {
  const code = (accion ?? '').trim().toUpperCase();
  if (code === '') return 'other';
  if (code === 'ACCESS_DENIED') return 'denied';
  if (code === 'LOGOUT') return 'logout';
  if (startsWithAny(code, AUTH_PREFIXES)) return 'auth';
  if (startsWithAny(code, DELETE_PREFIXES) || code.endsWith('_ELIMINADO')) return 'delete';
  if (startsWithAny(code, CREATE_PREFIXES) || code.endsWith('_CREADO')) return 'create';
  if (
    startsWithAny(code, UPDATE_PREFIXES) ||
    /_(ACTUALIZADO|REEMPLAZADA|REEMPLAZADO|REORDENADOS)$/.test(code)
  ) {
    return 'update';
  }
  return 'other';
}

/** Normaliza lo que el usuario escribe en el filtro: vacío significa «todas las acciones». */
export function normalizeAuditActionFilter(value: unknown): string {
  const text = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return text === '' ? 'TODAS' : text;
}

/**
 * Valores que la API escribe en `audit_logs.entidad` (RF-037), con una etiqueta legible.
 *
 * La API filtra por igualdad exacta, así que el filtro solo debe ofrecer valores reales.
 * Fuente: literales `entidad: '…'` en `apps/api/src` e `infra/cloudflare/workers` (2026-12-14).
 * Algunos servicios usan el nombre de la tabla en minúsculas; se respetan tal cual.
 */
export const AUDIT_ENTITY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'ACTIVO', label: 'Activo' },
  { value: 'BAJA_PATRIMONIAL', label: 'Baja patrimonial' },
  { value: 'CONCILIACION_MEF', label: 'Conciliación MEF' },
  { value: 'DISPOSITIVO_SST', label: 'Dispositivo SST' },
  { value: 'dossiers_acreditacion', label: 'Dossier de acreditación' },
  { value: 'ESCUELA', label: 'Escuela' },
  { value: 'FACULTAD', label: 'Facultad' },
  { value: 'INCIDENCIA', label: 'Incidencia' },
  { value: 'TICKET_INCIDENCIA', label: 'Incidencia (ticket)' },
  { value: 'KARDEX', label: 'Kárdex de insumos' },
  { value: 'LABORATORIO', label: 'Laboratorio' },
  { value: 'laboratorios', label: 'Laboratorio (layout)' },
  { value: 'LANDING_IMAGEN', label: 'Imagen de la landing' },
  { value: 'LOTE_IMPORTACION', label: 'Lote de importación' },
  { value: 'matriculas_puesto_grupo', label: 'Matrícula de puesto' },
  { value: 'ORDEN_PREVENTIVA', label: 'Orden preventiva' },
  { value: 'PRESTAMO_ACTIVO', label: 'Préstamo de activo' },
  { value: 'PRESTAMO_KIT', label: 'Préstamo de kit' },
  { value: 'RBAC', label: 'Roles y permisos' },
  { value: 'sesiones_practica', label: 'Sesión de práctica' },
  { value: 'SST_EPP', label: 'EPP (SST)' },
  { value: 'TIPO_LABORATORIO', label: 'Tipo de laboratorio' },
  { value: 'TRASLADO', label: 'Traslado' },
  { value: 'USUARIO', label: 'Usuario' }
];
