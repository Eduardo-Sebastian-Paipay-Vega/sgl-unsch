/**
 * Módulo de Características: M6 - Gestión Académica de Laboratorios UNSCH
 */
export const ACADEMIC_FEATURE_CONFIG = {
  name: 'academic',
  title: 'Gestión Académica de Laboratorios',
  status: 'FRONTEND_FIRST_IMPLEMENTADO'
};

export {
  academicAdapter,
  AcademicAdapterError,
  type AcademicAdapter,
  type AcademicLabDTO,
  type GrupoPracticaDTO,
  type PuestoTrabajoDTO,
  type AsistenciaRegistroDTO,
  type SesionPracticaDTO,
  type InsumoCatalogoDTO,
  type DespachoInsumoDTO,
  type ReservaExtraordinariaDTO,
  type ReadinessAuditDTO,
  type ContingencyAlternativeDTO,
  type OpenLabAvailabilityDTO,
  type OpenLabTurnDTO,
  type HighEndEquipmentDTO,
  type ResearchRunDTO,
  type SimulationMode
} from './adapters/academic.adapter';

export { PracticasScreen } from './screens/practicas/PracticasScreen';
export { ReservasScreen } from './screens/reservas/ReservasScreen';
export { OpenLabScreen } from './screens/open-lab/OpenLabScreen';
export { BitacoraInvestigacionScreen } from './screens/bitacora-investigacion/BitacoraInvestigacionScreen';
