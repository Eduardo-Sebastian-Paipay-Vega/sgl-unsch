/**
 * Contratos y tipos para M6: Prácticas Académicas de Laboratorio UNSCH
 */

export enum WorkstationCondition {
  DISPONIBLE = 'DISPONIBLE',
  OCUPADO = 'OCUPADO',
  EN_FALLA = 'EN_FALLA',
  RESERVADO = 'RESERVADO'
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
  coordenadaX: number;
  coordenadaY: number;
  condicion: WorkstationCondition;
  activoAsignadoId?: string;
  codigoPatrimonialActivo?: string;
}

export interface LabSessionDto {
  id: string;
  laboratorioId: string;
  nombreLaboratorio: string;
  docenteId: string;
  nombreDocente: string;
  asignaturaNombre: string;
  semestreAcademico: string;
  fechaInicio: string;
  fechaFin: string;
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
  sessionId: string;
  estudianteId: string;
  puestoId: string;
}

export interface LabAttendanceRecordDto {
  sessionId: string;
  estudianteId: string;
  puestoId: string;
  horaMarcacion: string;
  cumpleEpp: boolean;
}
