/**
 * Contratos y tipos para M1: Identidad y Gobierno Institucional UNSCH
 */

/**
 * Catálogo de roles del MVP (P-03 aprobada el 06-dic-2026).
 * Incluye DOCENTE y ESTUDIANTE con auto-registro automático (JIT) vía `@unsch.edu.pe`.
 * Qué operación puede ejecutar cada rol lo fija docs/requirements/matriz-rol-operacion.md.
 */
export enum UserRole {
  ADMIN = 'ADMIN',
  RESPONSABLE_FACULTAD = 'RESPONSABLE_FACULTAD',
  RESPONSABLE_LAB = 'RESPONSABLE_LAB',
  TECNICO = 'TECNICO',
  DOCENTE = 'DOCENTE',
  ESTUDIANTE = 'ESTUDIANTE'
}

export enum UserAccountStatus {
  ACTIVO = 'ACTIVO',
  SUSPENDIDO = 'SUSPENDIDO',
  INACTIVO = 'INACTIVO'
}

export enum EnvironmentType {
  LABORATORIO = 'LABORATORIO',
  DEPOSITO = 'DEPOSITO'
}

export type TenantType = 'INSTITUCION' | 'FACULTAD' | 'CARRERA';

/**
 * Ámbito que restringe lo que el rol habilita (RN-SEG-06, RN-SEG-07) y aislamiento multi-tenant.
 * ADMIN tiene ámbito global dentro de su tenant (o toda la UNSCH si su tenant es INSTITUCION);
 * los demás roles solo ven sus facultades, escuelas o laboratorios asignados.
 */
export interface UserScope {
  tenantId?: string;
  tenantSlug?: string;
  tenantNombre?: string;
  tenantTipo?: TenantType;
  subdominio?: string | null;
  allowedTenantIds?: string[];
  facultadIds?: string[];
  escuelaIds?: string[];
  laboratorioIds?: string[];
}

export interface PublicTenantContextDto {
  id: string;
  slug: string;
  nombre: string;
  tipoTenant: TenantType;
  subdominio: string | null;
  parentTenantId: string | null;
  dominioInstitucional: string | null;
  configuracion: Record<string, unknown>;
}

export interface JitProvisionRequestDto {
  email: string;
  nombreCompleto: string;
  rolSolicitado: UserRole.DOCENTE | UserRole.ESTUDIANTE;
  codigoUniversitario?: string;
  facultadId?: string;
}

export interface UserProfileDto {
  id: string;
  email: string;
  nombreCompleto: string;
  /** Opcional por minimización de datos (PM-04, Ley N.º 29733); visible solo para ADMIN. */
  dni?: string | null;
  codigoUniversitario?: string | null;
  roles: UserRole[];
  scope: UserScope;
  estadoCuenta: UserAccountStatus;
  estaActivo: boolean;
  version: number;
  ultimoAcceso?: string | null;
}

export interface LoginRequestDto {
  email: string;
  password: string;
  dispositivoId?: string;
}

/** Respuesta canónica de login (RF-001, SDD-M1-M5): sesión en cookie HttpOnly `sgl_sid` + token CSRF. */
export interface LoginResponseDto {
  usuario: UserProfileDto;
  csrfToken: string;
}

/** @deprecated Usar LoginResponseDto con cookie HttpOnly `sgl_sid`. */
export interface AuthTokenResponseDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
  user: UserProfileDto;
}

export interface RefreshTokenRequestDto {
  refreshToken: string;
}

export interface PasswordRecoveryDto {
  email: string;
}

export interface FacultyDto {
  id: string;
  codigoOficial: string;
  nombre: string;
  estaActiva: boolean;
  version: number;
  creadoEn: string;
  actualizadoEn: string;
}

export interface SchoolDto {
  id: string;
  facultadId: string;
  codigoOficial: string;
  nombre: string;
  estaActiva: boolean;
  version: number;
  creadoEn: string;
  actualizadoEn: string;
}

export interface LaboratoryDto {
  id: string;
  escuelaId: string;
  codigoSala: string;
  nombreLab: string;
  pabellon: string;
  piso: string;
  tipoAmbiente: EnvironmentType;
  capacidadPuestos: number;
  esMultidisciplinario: boolean;
  tipoLaboratorio?: string | null;
  estaActivo: boolean;
  version: number;
  creadoEn: string;
  actualizadoEn: string;
}

export interface LabCustodianDto {
  id: string;
  laboratorioId: string;
  usuarioId: string;
  nombreCompleto?: string;
  documentoDesignacion: string;
  esPrincipal: boolean;
  fechaInicio: string;
  fechaFin?: string | null;
}
