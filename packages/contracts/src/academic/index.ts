/**
 * Contratos y tipos para M6: Prácticas Académicas de Laboratorio UNSCH
 */

/** Condición física del puesto (005_academico_analitica.sql `ck_puestos_condicion`). */
export enum WorkstationCondition {
  HABILITADO = 'HABILITADO',
  INHABILITADO = 'INHABILITADO'
}

export enum PracticeSessionStatus {
  ABIERTA = 'ABIERTA',
  CERRADA = 'CERRADA'
}

export enum LabReadinessStatus {
  LISTO = 'LISTO',
  OBSERVADO = 'OBSERVADO',
  NO_APTO = 'NO_APTO'
}

export interface WorkstationDto {
  id: string;
  laboratorioId: string;
  codigoPuesto: string;
  etiqueta?: string | null;
  coordenadaX: number;
  coordenadaY: number;
  condicion: WorkstationCondition;
  version: number;
  activoAsignadoId?: string | null;
  codigoInstitucionalActivo?: string | null;
}

export interface PracticeGroupDto {
  id: string;
  laboratorioId: string;
  periodoAcademico: string;
  codigoAsignatura: string;
  nombreAsignatura: string;
  grupoCodigo: string;
  docenteResponsableNombre: string;
  version: number;
}

export interface LabSessionDto {
  id: string;
  grupoId: string;
  laboratorioId: string;
  temaPractica: string;
  guiaPracticaCodigo?: string | null;
  estado: PracticeSessionStatus;
  asistenciasDetalle: Record<string, unknown>[];
  hashBitacora?: string | null;
  abiertaEn: string;
  cerradaEn?: string | null;
  version: number;
}

export interface LabReadinessResultDto {
  sessionId: string;
  laboratorioId: string;
  estadoGeneral: LabReadinessStatus;
  totalPuestos: number;
  puestosOperativos: number;
  puestosEnFalla: number;
  porcentajeOperatividad: number;
  softwareRequeridoVerificado: boolean;
  observaciones: string[];
}

export interface SeatAllocationDto {
  puestoId: string;
  codigoEstudiante: string;
  nombreEstudiante: string;
}

export interface LabAttendanceRecordDto {
  sesionId: string;
  codigoEstudiante: string;
  presente: boolean;
  observacion?: string;
}
