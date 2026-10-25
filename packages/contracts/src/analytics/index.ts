/**
 * Contratos y tipos para M4: Analítica y Calidad UNSCH
 */

export interface ExecutiveDashboardMetricsDto {
  totalLaboratorios: number;
  totalPuestos: number;
  totalActivosComputo: number;
  porcentajeOperatividadGlobal: number;
  ticketsAbiertos: number;
  ticketsCriticos: number;
  mantenimientosPendientesMes: number;
}

export interface ReliabilityMetricsDto {
  laboratorioId: string;
  nombreLaboratorio: string;
  mtbfHoras: number; // Mean Time Between Failures
  mttrHoras: number; // Mean Time To Repair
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
