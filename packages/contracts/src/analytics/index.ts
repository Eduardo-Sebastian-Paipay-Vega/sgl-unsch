/**
 * Contratos y tipos para M4: Analítica y Calidad UNSCH
 */

export interface ExecutiveDashboardMetricsDto {
  totalLaboratorios: number;
  totalPuestos: number;
  totalActivos: number;
  activosOperativos: number;
  activosEnFalla: number;
  activosEnMantenimiento: number;
  porcentajeOperatividadGlobal: number;
  ticketsAbiertos: number;
  ticketsCriticos: number;
  mantenimientosPendientesMes: number;
  insumosBajoStock: number;
}

export interface AssetTimelineEventDto {
  id: string;
  entidad: string;
  entidadId: string;
  tipoEvento: string;
  estadoPrevio?: string | null;
  estadoNuevo?: string | null;
  motivo?: string | null;
  datos: Record<string, unknown>;
  usuarioId?: string | null;
  actorSistema?: string | null;
  ocurridoEn: string;
}

export interface LabLayoutWorkstationDto {
  id: string;
  codigoPuesto: string;
  etiqueta?: string | null;
  coordenadaX2d: number;
  coordenadaY2d: number;
  condicion: string;
  version: number;
}

export interface AccreditationDossierDto {
  id: string;
  escuelaId: string;
  periodoAcademico: string;
  estandar: 'SUNEDU' | 'ICACIT' | 'AMBOS';
  resumenIndicadores: Record<string, unknown>;
  hashIntegridad: string;
  generadoPorId: string;
  generadoEn: string;
}

export interface PublicPortalStatsDto {
  totalLaboratorios: number;
  totalActivos: number;
  porcentajeOperatividad: number;
}

export interface ReliabilityMetricsDto {
  laboratorioId: string;
  nombreLaboratorio: string;
  mtbfHoras: number;
  mttrHoras: number;
  disponibilidadPorcentaje: number;
}

export interface TcoSummaryDto {
  laboratorioId: string;
  costoAdquisicionTotalSoles: number;
  costoMantenimientosAcumuladoSoles: number;
  costoReposicionEstimadoSoles: number;
  antiguedadPromedioAnios: number;
}

export interface IcacitEvidenceReportDto {
  escuelaProfesional: string;
  laboratorioNombre: string;
  semestreAcademico: string;
  totalHorasUsoPracticas: number;
  cumplimientoSyllabusPorcentaje: number;
  equipamientoOperativoPorcentaje: number;
  fechaEmision: string;
}

export * from './landing-media.js';
export * from './landing-media-collections.js';
