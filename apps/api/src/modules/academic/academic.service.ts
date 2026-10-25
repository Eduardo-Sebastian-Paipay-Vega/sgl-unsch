import { Injectable, NotImplementedException } from '@nestjs/common';
import {
  WorkstationDto,
  LabReadinessResultDto,
  SeatAllocationDto,
  LabAttendanceRecordDto
} from '@sgl-unsch/contracts';

@Injectable()
export class AcademicService {
  async listWorkstations(_labId: string): Promise<WorkstationDto[]> {
    // Esqueleto arquitectónico para RF-058 (Visor 2D Interactivo de Layout)
    throw new NotImplementedException(
      'M6_ACADEMIC: Consulta de puestos de trabajo pendiente de implementación'
    );
  }

  async checkLabReadiness(_sessionId: string): Promise<LabReadinessResultDto> {
    // Esqueleto arquitectónico para RF-062 (Verificación de Lab Readiness)
    throw new NotImplementedException(
      'M6_ACADEMIC: Algoritmo de Lab Readiness pendiente de orquestación con M2_ASSETS'
    );
  }

  async assignSeat(_dto: SeatAllocationDto): Promise<{ success: boolean }> {
    // Esqueleto arquitectónico para RF-054 (Asignación de Puestos a Estudiantes)
    throw new NotImplementedException(
      'M6_ACADEMIC: Asignación de puesto pendiente de validación de matrícula'
    );
  }

  async registerAttendance(_dto: LabAttendanceRecordDto): Promise<{ success: boolean }> {
    // Esqueleto arquitectónico para RF-055 (Bitácora y Asistencia en Lab)
    throw new NotImplementedException(
      'M6_ACADEMIC: Registro de asistencia pendiente de verificación de EPP'
    );
  }
}
