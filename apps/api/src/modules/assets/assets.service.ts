import { Injectable, NotImplementedException } from '@nestjs/common';
import {
  AssetSummaryDto,
  CreateAssetDto,
  PublicAssetSummaryDto,
  AssetTransferRequestDto,
  PaginatedResult,
  PaginationQuery
} from '@sgl-unsch/contracts';

@Injectable()
export class AssetsService {
  async listAssets(_query?: PaginationQuery): Promise<PaginatedResult<AssetSummaryDto>> {
    // Esqueleto arquitectónico para RF-015 (Búsqueda y Filtrado de Bienes)
    throw new NotImplementedException(
      'M2_ASSETS: Consulta paginada de inventario pendiente de implementación de repositorio'
    );
  }

  async findById(_id: string): Promise<AssetSummaryDto> {
    // Esqueleto arquitectónico para RF-009 (Ficha Técnica Detallada)
    throw new NotImplementedException(
      'M2_ASSETS: Búsqueda de activo por ID pendiente de conexión a base de datos'
    );
  }

  async findByQrCode(_qrCode: string): Promise<PublicAssetSummaryDto> {
    // Esqueleto arquitectónico para RF-011 (Escaneo Móvil de Código QR Patrimonial)
    throw new NotImplementedException(
      'M2_ASSETS: Consulta pública de activo vía QR pendiente de implementación'
    );
  }

  async createAsset(_dto: CreateAssetDto): Promise<AssetSummaryDto> {
    // Esqueleto arquitectónico para RF-007 (Registro de Activos)
    throw new NotImplementedException(
      'M2_ASSETS: Registro de nuevo activo pendiente de validación transaccional'
    );
  }

  async transferAsset(_dto: AssetTransferRequestDto): Promise<{ transferId: string }> {
    // Esqueleto arquitectónico para RF-013 (Reubicación y Traslado)
    throw new NotImplementedException(
      'M2_ASSETS: Traslado de bien patrimonial pendiente de flujo de actas'
    );
  }
}
