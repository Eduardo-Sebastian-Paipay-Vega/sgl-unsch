import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAssetBodyDto {
  @IsString()
  @MinLength(3)
  codigoInstitucional!: string;

  @IsOptional()
  @IsString()
  codigoPatrimonialSbn?: string | null;

  @IsString()
  categoria!: string;

  @IsString()
  marca!: string;

  @IsString()
  modelo!: string;

  @IsOptional()
  @IsString()
  numeroSerie?: string | null;

  @IsUUID()
  laboratorioId!: string;

  @IsOptional()
  @IsUUID()
  puestoId?: string | null;

  @IsOptional()
  @IsString()
  posicionFisica?: string | null;

  @IsOptional()
  @IsUUID()
  responsableCustodioId?: string | null;

  @IsOptional()
  @IsUUID()
  esquemaAtributosId?: string | null;

  @IsOptional()
  @IsObject()
  especificacionesTecnicas?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  fechaAdquisicion?: string | null;
}

export class UpdateAssetBodyDto {
  @IsOptional()
  @IsString()
  marca?: string;

  @IsOptional()
  @IsString()
  modelo?: string;

  @IsOptional()
  @IsString()
  numeroSerie?: string | null;

  @IsOptional()
  @IsObject()
  especificacionesTecnicas?: Record<string, unknown>;
}

export class UpdateAssetLocationBodyDto {
  @IsUUID()
  laboratorioId!: string;

  @IsOptional()
  @IsUUID()
  puestoId?: string | null;

  @IsOptional()
  @IsString()
  posicionFisica?: string | null;
}

export class UpdateAssetStateBodyDto {
  @IsIn(['condicion_tecnica', 'disponibilidad', 'situacion_patrimonial'])
  eje!: 'condicion_tecnica' | 'disponibilidad' | 'situacion_patrimonial';

  @IsString()
  valor!: string;

  @IsString()
  @MinLength(3)
  motivo!: string;
}

/**
 * Fila cruda de un lote de importación (RF-041). Todos los campos son opcionales a propósito: el
 * contenido de cada fila lo revisa el servicio y devuelve un 422 con el detalle por fila, en lugar
 * de un 400 genérico que rechace el lote entero sin decir cuál fila falló.
 */
export class ImportAssetRowDto {
  @IsOptional() @IsString() @MaxLength(100) codigoInstitucional?: string | null;
  @IsOptional() @IsString() @MaxLength(50) codigoPatrimonialSbn?: string | null;
  @IsOptional() @IsString() @MaxLength(100) categoria?: string | null;
  @IsOptional() @IsString() @MaxLength(150) marca?: string | null;
  @IsOptional() @IsString() @MaxLength(150) modelo?: string | null;
  @IsOptional() @IsString() @MaxLength(150) numeroSerie?: string | null;
  @IsOptional() @IsString() @MaxLength(100) posicionFisica?: string | null;
  @IsOptional() @IsString() @MaxLength(20) fechaAdquisicion?: string | null;
}

export class PrevalidateImportBodyDto {
  @IsUUID()
  laboratorioId!: string;

  @IsString()
  nombreArchivo!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => ImportAssetRowDto)
  filas!: ImportAssetRowDto[];
}

export class ConfirmImportBodyDto {
  @IsString()
  @MinLength(64)
  hashLote!: string;
}

export class UpsertLabTypeBodyDto {
  @IsIn(['COMPUTO', 'BIOMEDICO', 'QUIMICA', 'FISICA', 'CIVIL'])
  codigo!: 'COMPUTO' | 'BIOMEDICO' | 'QUIMICA' | 'FISICA' | 'CIVIL';

  @IsString()
  nombre!: string;

  @IsObject()
  esquema!: Record<string, unknown>;
}

export class TelemetryIngestBodyDto {
  @IsOptional()
  @IsUUID()
  activoId?: string | null;

  @IsString()
  biosSerial!: string;

  @IsObject()
  hardwareSpecs!: Record<string, unknown>;

  @IsObject()
  redSpecs!: Record<string, unknown>;

  @IsString()
  sistemaOperativo!: string;
}

export class MefReconciliationBodyDto {
  @IsInt()
  @Min(2000)
  @Max(2100)
  ejercicioFiscal!: number;

  @IsOptional()
  @IsUUID()
  laboratorioId?: string | null;

  @IsArray()
  codigosSbn!: string[];

  @IsOptional()
  @IsBoolean()
  suscribir?: boolean;
}

export class KardexMovementBodyDto {
  @IsUUID()
  insumoId!: string;

  @IsEnum(['INGRESO', 'SALIDA', 'DEVOLUCION', 'AJUSTE', 'MERMA'])
  tipoMovimiento!: 'INGRESO' | 'SALIDA' | 'DEVOLUCION' | 'AJUSTE' | 'MERMA';

  @IsNumber()
  @IsPositive()
  cantidad!: number;

  @IsOptional()
  @IsString()
  loteCodigo?: string;

  @IsOptional()
  @IsString()
  fechaVencimiento?: string | null;

  @IsOptional()
  @IsUUID()
  referenciaSesionId?: string | null;

  @IsOptional()
  @IsString()
  motivo?: string | null;
}
