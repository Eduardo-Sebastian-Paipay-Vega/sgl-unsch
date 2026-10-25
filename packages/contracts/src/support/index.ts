/**
 * Contratos y tipos para M3: Mesa de Ayuda, Mantenimiento y SST UNSCH
 */

export enum IncidentPriority {
  BAJA = 'BAJA',
  MEDIA = 'MEDIA',
  ALTA = 'ALTA',
  CRITICA = 'CRITICA'
}

export enum IncidentStatus {
  ABIERTO = 'ABIERTO',
  ASIGNADO = 'ASIGNADO',
  EN_DIAGNOSTICO = 'EN_DIAGNOSTICO',
  EN_MANTENIMIENTO = 'EN_MANTENIMIENTO',
  RESUELTO = 'RESUELTO',
  CERRADO = 'CERRADO',
  RECHAZADO = 'RECHAZADO'
}

export enum MaintenanceType {
  CORRECTIVO = 'CORRECTIVO',
  PREVENTIVO = 'PREVENTIVO',
  CALIBRACION = 'CALIBRACION'
}

export enum MaintenanceOutcome {
  EXITOSO = 'EXITOSO',
  FALLIDO = 'FALLIDO',
  REQUIERE_REPUESTOS = 'REQUIERE_REPUESTOS'
}

export interface IncidentSummaryDto {
  id: string;
  codigoTicket: string;
  activoId: string;
  codigoPatrimonial: string;
  laboratorioId: string;
  nombreLaboratorio: string;
  tituloFalla: string;
  descripcion: string;
  prioridad: IncidentPriority;
  estado: IncidentStatus;
  reportadoPorId: string;
  nombreReportante: string;
  tecnicoAsignadoId?: string;
  nombreTecnico?: string;
  fechaCreacion: string;
  fechaResolucion?: string;
}

export interface CreateIncidentDto {
  activoId: string;
  tituloFalla: string;
  descripcion: string;
  prioridad?: IncidentPriority;
  evidenciaFotograficaUrl?: string;
}

export interface RecordDiagnosticDto {
  ticketId: string;
  descripcionDiagnostico: string;
  requiereCambioPiezas: boolean;
  repuestosSugeridos?: string[];
  tiempoEstimadoMinutos?: number;
}

export interface CorrectiveMaintenanceDto {
  ticketId: string;
  tipoMantenimiento: MaintenanceType;
  resultado: MaintenanceOutcome;
  accionesRealizadas: string;
  costoRepuestosSoles?: number;
}

export interface LoanKitDto {
  id: string;
  estudianteId: string;
  laboratorioId: string;
  descripcionKit: string;
  fechaPrestamo: string;
  fechaDevolucionEstimada: string;
  firmaDigitalBase64: string;
}
