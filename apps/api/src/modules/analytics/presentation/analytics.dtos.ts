import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateNested
} from 'class-validator';

export class DashboardResumenQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  facultadId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  laboratorioId?: string;
}

export class LabLayoutPuestoInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ example: 'PC-01' })
  @IsString()
  @MaxLength(40)
  codigoPuesto!: string;

  @ApiPropertyOptional({ example: 'Estación Docente' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  etiqueta?: string;

  @ApiProperty({ example: 120 })
  @IsInt()
  @Min(0)
  coordenadaX2d!: number;

  @ApiProperty({ example: 80 })
  @IsInt()
  @Min(0)
  coordenadaY2d!: number;

  @ApiPropertyOptional({ enum: ['HABILITADO', 'INHABILITADO'] })
  @IsOptional()
  @IsIn(['HABILITADO', 'INHABILITADO'])
  condicion?: 'HABILITADO' | 'INHABILITADO';
}

export class UpdateLabLayoutDto {
  @ApiProperty({ type: [LabLayoutPuestoInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => LabLayoutPuestoInputDto)
  puestos!: LabLayoutPuestoInputDto[];
}

export class DossiersQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  escuelaId?: string;

  @ApiPropertyOptional({ enum: ['SUNEDU', 'ICACIT', 'AMBOS'] })
  @IsOptional()
  @IsIn(['SUNEDU', 'ICACIT', 'AMBOS'])
  estandar?: 'SUNEDU' | 'ICACIT' | 'AMBOS';
}

export class CreateDossierBodyDto {
  @ApiProperty()
  @IsUUID()
  escuelaId!: string;

  @ApiProperty({ example: '2026-II' })
  @IsString()
  @Matches(/^[0-9]{4}-(I|II|0)$/)
  periodoAcademico!: string;

  @ApiProperty({ enum: ['SUNEDU', 'ICACIT', 'AMBOS'] })
  @IsIn(['SUNEDU', 'ICACIT', 'AMBOS'])
  estandar!: 'SUNEDU' | 'ICACIT' | 'AMBOS';
}
