/**
 * Contratos y tipos para M1: Identidad y Gobierno Institucional UNSCH
 */

export enum UserRole {
  ADMIN_GENERAL_OTIC = 'ADMIN_GENERAL_OTIC',
  DECANO_FACULTAD = 'DECANO_FACULTAD',
  DIRECTOR_ESCUELA = 'DIRECTOR_ESCUELA',
  RESPONSABLE_LABORATORIO = 'RESPONSABLE_LABORATORIO',
  TECNICO_SOPORTE_OTIC = 'TECNICO_SOPORTE_OTIC',
  DOCENTE_UNSCH = 'DOCENTE_UNSCH',
  ESTUDIANTE_UNSCH = 'ESTUDIANTE_UNSCH',
  CONTROL_PATRIMONIAL = 'CONTROL_PATRIMONIAL'
}

export interface UserScope {
  facultadId?: string;
  escuelaId?: string;
  laboratorioId?: string;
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
