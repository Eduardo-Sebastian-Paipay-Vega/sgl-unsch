/**
 * Contratos y tipos para M2: Activos y Patrimonio de Laboratorios UNSCH
 */

export enum AssetTechnicalCondition {
  OPERATIVO = 'OPERATIVO',
  EN_FALLA = 'EN_FALLA',
  EN_MANTENIMIENTO = 'EN_MANTENIMIENTO',
  DESCONOCIDO = 'DESCONOCIDO'
}

export enum AssetPatrimonialStatus {
  ACTIVO = 'ACTIVO',
  BAJA_EN_TRAMITE = 'BAJA_EN_TRAMITE',
  DE_BAJA = 'DE_BAJA'
}

export enum AssetCategory {
  COMPUTO = 'COMPUTO',
  INSTRUMENTAL_CIENTIFICO = 'INSTRUMENTAL_CIENTIFICO',
  REDES_Y_COMUNICACIONES = 'REDES_Y_COMUNICACIONES',
  MOBILIARIO_ESPECIALIZADO = 'MOBILIARIO_ESPECIALIZADO',
  REACTIVO_QUIMICO = 'REACTIVO_QUIMICO'
}

export interface AssetHardwareSpec {
  procesador?: string;
  ramGb?: number;
  almacenamientoGb?: number;
  tipoAlmacenamiento?: 'SSD' | 'HDD' | 'NVME';
  direccionMac?: string;
  direccionIp?: string;
  detallesAdicionales?: Record<string, unknown>;
}

export interface AssetSummaryDto {
  id: string;
  codigoPatrimonialUnsch: string;
  categoria: AssetCategory;
  marca: string;
  modelo: string;
  numeroSerie: string;
  condicionTecnica: AssetTechnicalCondition;
  situacionPatrimonial: AssetPatrimonialStatus;
  laboratorioId: string;
  nombreLaboratorio: string;
  puestoId?: string;
  codigoPuesto?: string;
  codigoQrUrl: string;
  fechaAdquisicion?: string;
}

export interface PublicAssetSummaryDto {
  codigoPatrimonialUnsch: string;
  categoria: AssetCategory;
  marca: string;
  modelo: string;
  condicionTecnica: AssetTechnicalCondition;
  laboratorioNombre: string;
  puestoAsignado?: string;
  especificacionesPublicas: Partial<AssetHardwareSpec>;
}

export interface CreateAssetDto {
  codigoPatrimonialUnsch: string;
  categoria: AssetCategory;
  marca: string;
  modelo: string;
  numeroSerie: string;
  laboratorioId: string;
  puestoId?: string;
  especificaciones?: AssetHardwareSpec;
}

export interface AssetTransferRequestDto {
  activoId: string;
  laboratorioOrigenId: string;
  laboratorioDestinoId: string;
  motivoTraslado: string;
  responsableEntregaId: string;
  responsableRecepcionId: string;
}
