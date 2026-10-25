import { Injectable, NotImplementedException } from '@nestjs/common';
import {
  IncidentSummaryDto,
  CreateIncidentDto,
  RecordDiagnosticDto,
  CorrectiveMaintenanceDto,
  LoanKitDto
} from '@sgl-unsch/contracts';

@Injectable()
export class SupportService {
  async listIncidents(): Promise<IncidentSummaryDto[]> {
    // Esqueleto arquitectónico para RF-025 (Priorización de Averías)
    throw new NotImplementedException(
      'M3_SUPPORT: Consulta de cola de tickets pendiente de implementación'
    );
  }

  async createIncident(_dto: CreateIncidentDto): Promise<IncidentSummaryDto> {
    // Esqueleto arquitectónico para RF-018 (Registro de Incidencia)
    throw new NotImplementedException(
      'M3_SUPPORT: Creación de ticket pendiente de orquestación con notificaciones OTIC'
    );
  }

  async recordDiagnostic(_dto: RecordDiagnosticDto): Promise<void> {
    // Esqueleto arquitectónico para RF-020 (Diagnóstico Técnico de Avería)
    throw new NotImplementedException(
      'M3_SUPPORT: Registro de diagnóstico técnico pendiente de conexión a base de datos'
    );
  }

  async recordCorrectiveMaintenance(_dto: CorrectiveMaintenanceDto): Promise<void> {
    // Esqueleto arquitectónico para RF-021 (Mantenimiento Correctivo)
    throw new NotImplementedException(
      'M3_SUPPORT: Registro de mantenimiento correctivo pendiente de validación de invariante CR-02'
    );
  }

  async registerKitLoan(_dto: Partial<LoanKitDto>): Promise<{ loanId: string }> {
    // Esqueleto arquitectónico para RF-029 (Préstamo de Kits con Firma Táctil)
    throw new NotImplementedException(
      'M3_SUPPORT: Préstamo de kit con firma táctil pendiente de almacenamiento de evidencias'
    );
  }
}
