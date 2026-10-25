import { Injectable, NotImplementedException } from '@nestjs/common';
import {
  ExecutiveDashboardMetricsDto,
  ReliabilityMetricsDto,
  TcoSummaryDto,
  IcacitEvidenceReportDto
} from '@sgl-unsch/contracts';

@Injectable()
export class AnalyticsService {
  async getDashboardMetrics(): Promise<ExecutiveDashboardMetricsDto> {
    // Esqueleto arquitectónico para RF-033 (Dashboard Ejecutivo)
    throw new NotImplementedException(
      'M4_ANALYTICS: Agregación de KPIs ejecutivos pendiente de vistas materializadas'
    );
  }

  async getReliabilityMetrics(_labId?: string): Promise<ReliabilityMetricsDto[]> {
    // Esqueleto arquitectónico para RF-034 (Métricas MTBF/MTTR)
    throw new NotImplementedException(
      'M4_ANALYTICS: Cálculo de confiabilidad técnica pendiente de implementación'
    );
  }

  async getTcoReport(_labId: string): Promise<TcoSummaryDto> {
    // Esqueleto arquitectónico para RF-035 (Cálculo del TCO)
    throw new NotImplementedException(
      'M4_ANALYTICS: Reporte de TCO pendiente de datos contables'
    );
  }

  async generateIcacitReport(_params: {
    escuelaId: string;
    semestre: string;
  }): Promise<IcacitEvidenceReportDto> {
    // Esqueleto arquitectónico para RF-036 (Dossier de Acreditación ICACIT)
    throw new NotImplementedException(
      'M4_ANALYTICS: Generación de dossier ICACIT pendiente de motor PDF vectorial'
    );
  }
}
