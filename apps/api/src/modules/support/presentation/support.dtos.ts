import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MinLength
} from 'class-validator';
import { FailureCategory, IncidentPriority, IncidentStatus, MaintenanceOutcome } from '@sgl-unsch/contracts';

export class CreateIncidentBodyDto {
  @IsUUID()
  activoId!: string;

  @IsString()
  @MinLength(3)
  tituloFalla!: string;

  @IsString()
  @MinLength(5)
  descripcion!: string;

  @IsOptional()
  @IsEnum(FailureCategory)
  categoriaFalla?: FailureCategory;

  @IsOptional()
  @IsEnum(IncidentPriority)
  severidadReportada?: IncidentPriority;

  @IsOptional()
  @IsBoolean()
  afectaPracticaEnCurso?: boolean;

  @IsOptional()
  @IsString()
  evidenciaFotograficaUrl?: string;
}

export class GuidedQrReportBodyDto extends CreateIncidentBodyDto {
  @IsString()
  @MinLength(3)
  informanteExterno!: string;

  @IsObject()
  respuestasArbolQr!: Record<string, unknown>;
}

export class AssignTechnicianBodyDto {
  @IsUUID()
  tecnicoId!: string;
}

export class RecordDiagnosticBodyDto {
  @IsString()
  causaRaiz!: string;

  @IsString()
  accionPropuesta!: string;

  @IsInt()
  @IsPositive()
  tiempoEstimadoMinutos!: number;

  @IsOptional()
  @IsBoolean()
  requiereRepuestos?: boolean;

  @IsOptional()
  @IsString()
  detalleRepuestos?: string;
}

export class TransitionIncidentBodyDto {
  @IsEnum(IncidentStatus)
  estado!: IncidentStatus;

  @IsOptional()
  @IsString()
  motivoCancelacion?: string;

  @IsOptional()
  @IsString()
  observacionReapertura?: string;
}

export class CorrectiveMaintenanceBodyDto {
  @IsUUID()
  incidenciaId!: string;

  @IsString()
  accionesRealizadas!: string;

  @IsEnum(MaintenanceOutcome)
  resultado!: MaintenanceOutcome;

  @IsInt()
  @IsPositive()
  duracionMinutos!: number;

  @IsOptional()
  @IsString()
  observaciones?: string;
}

export class SchedulePreventiveBodyDto {
  @IsUUID()
  activoId!: string;

  @IsUUID()
  laboratorioId!: string;

  @IsOptional()
  @IsUUID()
  tecnicoAsignadoId?: string | null;

  @IsString()
  fechaProgramada!: string;

  @IsArray()
  checklistPlantilla!: Record<string, unknown>[];
}

export class ExecutePreventiveBodyDto {
  @IsEnum(MaintenanceOutcome)
  resultado!: MaintenanceOutcome;

  @IsArray()
  checklistEjecutado!: Record<string, unknown>[];

  @IsOptional()
  @IsString()
  observaciones?: string;
}

export class VerifyEppBodyDto {
  @IsUUID()
  laboratorioId!: string;

  @IsString()
  sesionReferencia!: string;

  @IsArray()
  eppExigido!: Record<string, unknown>[];

  @IsBoolean()
  conformidadTotal!: boolean;

  @IsOptional()
  @IsString()
  observaciones?: string;
}

export class InspectSstDeviceBodyDto {
  @IsUUID()
  dispositivoId!: string;

  @IsObject()
  checklistResultado!: Record<string, unknown>;

  @IsIn(['CONFORME', 'NO_CONFORME'])
  resultado!: 'CONFORME' | 'NO_CONFORME';

  @IsOptional()
  @IsString()
  observaciones?: string;
}

export class DispatchKitLoanBodyDto {
  @IsUUID()
  laboratorioId!: string;

  @IsString()
  receptorIdentificacion!: string;

  @IsString()
  receptorNombre!: string;

  @IsArray()
  itemsChecklist!: Record<string, unknown>[];

  @IsString()
  trazoAceptacionBase64!: string;
}

export class ReturnKitLoanBodyDto {
  @IsIn(['DEVUELTO', 'DEVUELTO_CON_OBSERVACION'])
  estado!: 'DEVUELTO' | 'DEVUELTO_CON_OBSERVACION';

  @IsOptional()
  @IsString()
  observacionesDevolucion?: string;
}

export class PublicQrIncidentBodyDto {
  @IsString()
  @MinLength(4)
  tituloFalla!: string;

  @IsString()
  @MinLength(8)
  descripcion!: string;

  @IsOptional()
  @IsEnum(FailureCategory)
  categoriaFalla?: FailureCategory;

  @IsOptional()
  @IsString()
  turnstileToken?: string;
}
