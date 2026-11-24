/**
 * Contratos y tipos para M1: Identidad y Gobierno Institucional UNSCH
 */

/**
 * Catálogo cerrado de roles del MVP (RN-SEG-24 de RF-002; decisión P-03, provisional).
 * Qué operación puede ejecutar cada rol lo fija docs/requirements/matriz-rol-operacion.md.
 * Docentes y estudiantes no tienen cuenta: aparecen como datos (informante, prestatario).
 */
export enum UserRole {
  ADMIN = 'ADMIN',
  RESPONSABLE_FACULTAD = 'RESPONSABLE_FACULTAD',
  RESPONSABLE_LAB = 'RESPONSABLE_LAB',
  TECNICO = 'TECNICO'
}

/**
 * Ámbito que restringe lo que el rol habilita (RN-SEG-06, RN-SEG-07).
 * ADMIN tiene ámbito global; los demás roles solo ven sus facultades o laboratorios asignados.
 */
export interface UserScope {
  facultadIds?: string[];
  laboratorioIds?: string[];
}

export interface UserProfileDto {
  id: string;
  email: string;
  nombreCompleto: string;
  dni: string;
  codigoUniversitario?: string;
  roles: UserRole[];
  scope: UserScope;
  estaActivo: boolean;
  ultimoAcceso?: string;
}

export interface LoginRequestDto {
  email: string; // formato usuario@unsch.edu.pe
  password: string;
  dispositivoId?: string;
}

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
