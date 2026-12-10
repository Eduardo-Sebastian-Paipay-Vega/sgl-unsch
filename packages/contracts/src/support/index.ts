/**
 * Contratos y tipos para M3: Mesa de Ayuda, Mantenimiento y SST UNSCH
 */

export enum IncidentPriority {
  BAJA = 'BAJA',
  MEDIA = 'MEDIA',
  ALTA = 'ALTA',
  CRITICA = 'CRITICA'
}

/** Máquina de estados finita única de incidencias (modelos-estado.md §2, 004_soporte_mantenimiento_sst.sql). */
export enum IncidentStatus {
  REGISTRADA = 'REGISTRADA',
  ASIGNADA = 'ASIGNADA',
  EN_DIAGNOSTICO = 'EN_DIAGNOSTICO',
  EN_ATENCION = 'EN_ATENCION',
  RESUELTA = 'RESUELTA',
  CERRADA = 'CERRADA',
  CANCELADA = 'CANCELADA'
}

export enum FailureCategory {
  HARDWARE = 'HARDWARE',
  SOFTWARE = 'SOFTWARE',
  RED = 'RED',
  ELECTRICA = 'ELECTRICA',
  INSTRUMENTAL = 'INSTRUMENTAL',
  OTRA = 'OTRA'
}

export enum MaintenanceType {
  CORRECTIVO = 'CORRECTIVO',
  PREVENTIVO = 'PREVENTIVO',
  CALIBRACION = 'CALIBRACION'
}

export enum MaintenanceOutcome {
  EXITOSO = 'EXITOSO',
  FALLIDO = 'FALLIDO'
}

export enum PreventiveOrderStatus {
  PROGRAMADO = 'PROGRAMADO',
  EN_EJECUCION = 'EN_EJECUCION',
  COMPLETADO = 'COMPLETADO',
  CANCELADO = 'CANCELADO'
}

export enum SstDeviceType {
  EXTINTOR = 'EXTINTOR',
  DUCHA_EMERGENCIA = 'DUCHA_EMERGENCIA',
  LAVAOJOS = 'LAVAOJOS',
  BOTIQUIN = 'BOTIQUIN',
  DETECTOR_HUMO = 'DETECTOR_HUMO',
  ALARMA = 'ALARMA'
}

export enum SstDeviceStatus {
  VIGENTE = 'VIGENTE',
  OBSERVADO = 'OBSERVADO',
  VENCIDO = 'VENCIDO'
}

export enum KitLoanStatus {
  ABIERTO = 'ABIERTO',
  DEVUELTO = 'DEVUELTO',
  DEVUELTO_CON_OBSERVACION = 'DEVUELTO_CON_OBSERVACION'
}

export interface IncidentSummaryDto {
  id: string;
  codigoTicket: string;
  activoId: string;
  laboratorioId: string;
  tituloFalla: string;
  descripcion: string;
  categoriaFalla: FailureCategory;
  severidadReportada: IncidentPriority;
  prioridad: IncidentPriority;
  estado: IncidentStatus;
  afectaPracticaEnCurso: boolean;
  reportadoPorId: string | null;
  tecnicoAsignadoId?: string | null;
  informanteExterno?: string | null;
  version: number;
  fechaCreacion: string;
  fechaResolucion?: string | null;
  fechaCierre?: string | null;
}

export interface CreateIncidentDto {
  activoId: string;
  tituloFalla: string;
  descripcion: string;
  categoriaFalla?: FailureCategory;
  severidadReportada?: IncidentPriority;
  afectaPracticaEnCurso?: boolean;
  evidenciaFotograficaUrl?: string;
}

export interface RecordDiagnosticDto {
  causaRaiz: string;
  accionPropuesta: string;
  tiempoEstimadoMinutos: number;
  requiereRepuestos?: boolean;
  detalleRepuestos?: string;
}

export interface CorrectiveMaintenanceDto {
  incidenciaId: string;
  accionesRealizadas: string;
  resultado: MaintenanceOutcome;
  duracionMinutos: number;
  observaciones?: string;
}

export interface PreventiveOrderDto {
  id: string;
  activoId: string;
  laboratorioId: string;
  programadoPorId: string;
  tecnicoAsignadoId?: string | null;
  fechaProgramada: string;
  estado: PreventiveOrderStatus;
  resultado?: MaintenanceOutcome | null;
  version: number;
}

export interface LoanKitDto {
  id: string;
  laboratorioId: string;
  responsableEntregaId: string;
  receptorIdentificacion: string;
  receptorNombre: string;
  itemsChecklist: Record<string, unknown>[];
  trazoAceptacionHash: string;
  estado: KitLoanStatus;
  entregadoEn: string;
  devueltoEn?: string | null;
  version: number;
}

/** Reporte anónimo y directo de avería vía QR público (P-02 aprobada el 06-dic-2026, RF-047 / RF-059). */
export interface PublicQrIncidentReportDto {
  codigoQr: string;
  tituloFalla: string;
  descripcion: string;
  categoriaFalla?: FailureCategory;
  turnstileToken?: string;
}
