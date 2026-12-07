import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min
} from 'class-validator';

export class ListGroupsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  laboratorioId?: string;

  @ApiPropertyOptional({ example: '2026-II' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{4}-(I|II|0)$/)
  periodoAcademico?: string;
}

export class CreateEnrollmentBodyDto {
  @ApiProperty()
  @IsUUID()
  puestoId!: string;

  @ApiProperty({ example: '20210456' })
  @IsString()
  @MaxLength(30)
  codigoEstudiante!: string;

  @ApiProperty({ example: 'Ana Sofía Quispe Huamán' })
  @IsString()
  @MaxLength(150)
  nombreEstudiante!: string;
}

export class ListSessionsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  laboratorioId?: string;

  @ApiPropertyOptional({ enum: ['ABIERTA', 'CERRADA'] })
  @IsOptional()
  @IsIn(['ABIERTA', 'CERRADA'])
  estado?: 'ABIERTA' | 'CERRADA';
}

export class OpenSessionBodyDto {
  @ApiProperty()
  @IsUUID()
  grupoId!: string;

  @ApiProperty({ example: 'Configuración de VLANs y Enrutamiento Estático' })
  @IsString()
  @MaxLength(200)
  temaPractica!: string;

  @ApiPropertyOptional({ example: 'GP-IS488-03' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  guiaPracticaCodigo?: string;
}

export class CloseSessionBodyDto {
  @ApiProperty()
  @IsUUID()
  sesionId!: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  asistenciasDetalle?: Record<string, unknown>;

  @ApiPropertyOptional({ example: 'Sin novedades técnicas durante la sesión' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  incidenciasObservadas?: string;
}

export class DispatchSessionSupplyDto {
  @ApiProperty()
  @IsUUID()
  insumoId!: string;

  @ApiProperty({ example: 5 })
  @IsInt()
  @Min(1)
  cantidad!: number;

  @ApiPropertyOptional({ example: 'LOTE-2026-A' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  loteCodigo?: string;

  @ApiPropertyOptional({ example: 'Consumo en práctica de redes' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  motivo?: string;
}
