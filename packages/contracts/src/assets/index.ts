/**
 * Contratos y tipos para M2: Activos y Patrimonio de Laboratorios UNSCH
 */

/** Eje `condicion_tecnica` (docs/requirements/modelos-estado.md §1, 003_activos.sql). */
export enum AssetTechnicalCondition {
  OPERATIVO = 'OPERATIVO',
  EN_FALLA = 'EN_FALLA',
  EN_MANTENIMIENTO = 'EN_MANTENIMIENTO'
}

export enum AssetPatrimonialStatus {
  ACTIVO = 'ACTIVO',
  BAJA_EN_TRAMITE = 'BAJA_EN_TRAMITE',
  DE_BAJA = 'DE_BAJA'
}

/** Eje `disponibilidad` (docs/requirements/modelos-estado.md §1, MVP). */
export enum AssetAvailability {
  DISPONIBLE = 'DISPONIBLE',
  PRESTADO = 'PRESTADO',
  EN_TRASLADO = 'EN_TRASLADO'
}

export enum AssetCategory {
  COMPUTO = 'COMPUTO',
  LAPTOP = 'LAPTOP',
  SERVIDOR = 'SERVIDOR',
  MONITOR = 'MONITOR',
  PROYECTOR = 'PROYECTOR',
  SWITCH = 'SWITCH',
  ROUTER = 'ROUTER',
  ACCESS_POINT = 'ACCESS_POINT',
  IMPRESORA = 'IMPRESORA',
  UPS = 'UPS',
  IOT = 'IOT',
  PERIFERICO = 'PERIFERICO'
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
  codigoInstitucional: string;
  codigoPatrimonialSbn?: string | null;
  categoria: string;
  marca: string;
  modelo: string;
  numeroSerie?: string | null;
  condicionTecnica: AssetTechnicalCondition;
  disponibilidad: AssetAvailability;
  situacionPatrimonial: AssetPatrimonialStatus;
  laboratorioId: string;
  nombreLaboratorio?: string;
  puestoId?: string | null;
  posicionFisica?: string | null;
  tokenPublicoQr: string;
  version: number;
  fechaAdquisicion?: string | null;
  actualizadoEn: string;
}

export interface AssetDetailDto extends AssetSummaryDto {
  responsableCustodioId?: string | null;
  esquemaAtributosId?: string | null;
  especificacionesTecnicas: Record<string, unknown>;
}

/**
 * Proyección pública cerrada para QR (RF-047, RN-ACT-32..34):
 * excluye estrictamente IP, MAC, serie, costos y datos personales del custodio.
 */
export interface PublicAssetSummaryDto {
  codigoInstitucional: string;
  categoria: string;
  marca: string;
  modelo: string;
  condicionTecnica: AssetTechnicalCondition;
  disponibilidad: AssetAvailability;
  nombreLaboratorio: string;
  pabellon: string;
}

export interface CreateAssetDto {
  codigoInstitucional: string;
  codigoPatrimonialSbn?: string | null;
  categoria: string;
  marca: string;
  modelo: string;
  numeroSerie?: string | null;
  laboratorioId: string;
  puestoId?: string | null;
  posicionFisica?: string | null;
  responsableCustodioId?: string | null;
  esquemaAtributosId?: string | null;
  especificacionesTecnicas?: Record<string, unknown>;
  fechaAdquisicion?: string | null;
}

export interface AssetCategoryDto {
  codigo: string;
  nombre: string;
  requiereSerie: boolean;
  periodicidadDias?: number | null;
  estaActiva: boolean;
}

export interface LabTypeSchemaDto {
  codigo: string;
  nombre: string;
  versionEsquema?: number;
  esquema?: Record<string, unknown>;
}

export interface SupplyDto {
  id: string;
  laboratorioId: string;
  codigo: string;
  nombre: string;
  unidadMedida: string;
  stockMinimo: number;
  saldoTotal: number;
  version: number;
}

export interface AssetTransferRequestDto {
  activoId: string;
  laboratorioOrigenId: string;
  laboratorioDestinoId: string;
  motivoTraslado: string;
  responsableEntregaId: string;
  responsableRecepcionId: string;
}
