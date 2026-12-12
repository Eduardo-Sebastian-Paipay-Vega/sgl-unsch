import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';
import { EnvironmentType, UserAccountStatus, UserRole } from '@sgl-unsch/contracts';

export class LoginBodyDto {
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstileToken?: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

export class RequestPasswordResetBodyDto {
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstileToken?: string;

  @IsEmail()
  @MaxLength(120)
  email!: string;
}

export class ResetPasswordBodyDto {
  @IsString()
  @MinLength(20)
  @MaxLength(100)
  token!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(128)
  newPassword!: string;
}

export class CreateFacultyBodyDto {
  @IsString()
  @MinLength(2)
  codigoOficial!: string;

  @IsString()
  @MinLength(3)
  nombre!: string;
}

export class UpdateFacultyBodyDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  nombre?: string;

  @IsOptional()
  @IsBoolean()
  estaActiva?: boolean;
}

export class CreateSchoolBodyDto {
  @IsUUID()
  facultadId!: string;

  @IsString()
  @MinLength(2)
  codigoOficial!: string;

  @IsString()
  @MinLength(3)
  nombre!: string;
}

export class UpdateSchoolBodyDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  nombre?: string;

  @IsOptional()
  @IsBoolean()
  estaActiva?: boolean;
}

export class CreateLaboratoryBodyDto {
  @IsUUID()
  escuelaId!: string;

  @IsString()
  @MinLength(2)
  codigoSala!: string;

  @IsString()
  @MinLength(3)
  nombreLab!: string;

  @IsString()
  pabellon!: string;

  @IsString()
  piso!: string;

  @IsEnum(EnvironmentType)
  tipoAmbiente!: EnvironmentType;

  @IsInt()
  @Min(0)
  capacidadPuestos!: number;

  @IsOptional()
  @IsBoolean()
  esMultidisciplinario?: boolean;

  @IsOptional()
  @IsString()
  tipoLaboratorio?: string;
}

export class UpdateLaboratoryBodyDto {
  @IsOptional()
  @IsString()
  nombreLab?: string;

  @IsOptional()
  @IsString()
  pabellon?: string;

  @IsOptional()
  @IsString()
  piso?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  capacidadPuestos?: number;

  @IsOptional()
  @IsBoolean()
  esMultidisciplinario?: boolean;

  @IsOptional()
  @IsBoolean()
  estaActivo?: boolean;
}

export class AssignCustodianBodyDto {
  @IsUUID()
  usuarioId!: string;

  @IsString()
  @MinLength(3)
  documentoDesignacion!: string;

  @IsOptional()
  @IsBoolean()
  esPrincipal?: boolean;
}

export class ScopeEntryDto {
  @IsOptional()
  @IsUUID()
  facultadId?: string;

  @IsOptional()
  @IsUUID()
  escuelaId?: string;

  @IsOptional()
  @IsUUID()
  laboratorioId?: string;
}

export class CreateUserBodyDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(3)
  nombreCompleto!: string;

  @IsOptional()
  @IsString()
  dni?: string | null;

  @IsOptional()
  @IsString()
  codigoUniversitario?: string | null;

  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(UserRole, { each: true })
  roles!: UserRole[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScopeEntryDto)
  ambitos!: ScopeEntryDto[];
}

export class UpdateUserBodyDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  nombreCompleto?: string;

  @IsOptional()
  @IsString()
  dni?: string | null;

  @IsOptional()
  @IsString()
  codigoUniversitario?: string | null;
}

export class UpdateUserStatusBodyDto {
  @IsEnum(UserAccountStatus)
  estadoCuenta!: UserAccountStatus;
}

export class JitProvisionBodyDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(3)
  nombreCompleto!: string;

  @IsIn([UserRole.DOCENTE, UserRole.ESTUDIANTE])
  rolSolicitado!: UserRole.DOCENTE | UserRole.ESTUDIANTE;

  @IsOptional()
  @IsString()
  codigoUniversitario?: string;

  @IsOptional()
  @IsUUID()
  facultadId?: string;
}
