/**
 * Contratos compartidos para las capacidades Release 2 y Release 3 (89 RF completos).
 */

export interface TransferSummaryDto {
  id: string;
  codigoPapeleta: string;
  activoId: string;
  laboratorioOrigenId: string;
  laboratorioDestinoId: string;
  estado: 'PENDIENTE_APROBACION' | 'PENDIENTE_RECEPCION' | 'APLICADO' | 'RECHAZADO' | 'CANCELADO';
  requiereAprobacionPatrimonial: boolean;
  motivo: string;
  version: number;
  creadoEn: string;
}

export interface DecommissionSummaryDto {
  id: string;
  codigoExpediente: string;
  activoId: string;
  estado: 'SOLICITADA' | 'DICTAMINADA' | 'AUTORIZADA' | 'DENEGADA';
  dictamenResultado: 'IRREPARABLE' | 'OBSOLETO' | 'REPARABLE' | null;
  resolucionNumero: string | null;
  version: number;
  creadoEn: string;
}

export interface AssetLoanSummaryDto {
  id: string;
  activoId: string;
  laboratorioId: string;
  solicitanteNombre: string;
  solicitanteDocumento: string;
  estado: 'VIGENTE' | 'DEVUELTO' | 'VENCIDO';
  fechaDevolucionEstimada: string;
  version: number;
}

export interface ReservationSummaryDto {
  id: string;
  laboratorioId: string;
  puestoId: string | null;
  tipoReserva: 'DOCENCIA' | 'INVESTIGACION' | 'OPEN_LAB';
  fechaInicio: string;
  fechaFin: string;
  estado: string;
}
