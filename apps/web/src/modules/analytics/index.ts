/**
 * Módulo de Características: M4 - Analítica y Calidad
 */
export const ANALYTICS_FEATURE_CONFIG = {
  name: 'analytics',
  title: 'Dashboards Analíticos y Acreditación ICACIT',
  status: 'UI_READY'
};

export * from './adapters/analytics.adapter';
export * from './adapters/iot-map.adapter';
export { InicioDashboardScreen } from './screens/dashboard/InicioDashboardScreen';
export { LabMapScreen } from './screens/lab-map/LabMapScreen';
export { ReportesScreen } from './screens/reports/ReportesScreen';
export { AnaliticaScreen } from './screens/analytics/AnaliticaScreen';
export { AcreditacionScreen } from './screens/accreditation/AcreditacionScreen';
export { MonitoreoAmbientalScreen } from './screens/iot-monitoring/MonitoreoAmbientalScreen';
