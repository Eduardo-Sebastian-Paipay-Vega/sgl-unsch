/**
 * @frontend-first-stub
 * Semilla determinista de SCR-014 (RF-066, RF-067). Solo la importa
 * `contracts-licenses.adapter.ts`; ningún componente visual la usa.
 * Las fechas se expresan como desfase en días respecto de «hoy» para que el
 * banner de vencimientos (30/60/90 d) siempre tenga datos representativos.
 * Se elimina al conectar REAL_API (/mock-free-audit).
 */
import { LABORATORIOS_OPS, seededRandom } from './ops-catalog.fixtures';
import type { TipoContratoLicencia } from './contracts-licenses.types';

export interface ContratoSemilla {
  id: string;
  tipo: TipoContratoLicencia;
  nombre: string;
  proveedor: string;
  cantidad_licencias: number;
  /** Días desde hoy (negativo = pasado). */
  inicio_offset: number;
  vencimiento_offset: number;
  /** Cuántos activos elegibles se asignan en la semilla. */
  asignados: number;
}

export interface ActivoSemilla {
  id: string;
  codigo_institucional: string;
  categoria: string;
  marca: string;
  modelo: string;
  laboratorio_codigo_sala: string;
  situacion_patrimonial: 'ACTIVO' | 'BAJA_EN_TRAMITE' | 'DE_BAJA';
}

const MODELOS: Array<[string, string, string]> = [
  ['COMPUTADORA', 'Lenovo', 'ThinkCentre M70q Gen 4'],
  ['COMPUTADORA', 'HP', 'ProDesk 400 G9 SFF'],
  ['COMPUTADORA', 'Dell', 'OptiPlex 7010 Micro'],
  ['LAPTOP', 'Lenovo', 'ThinkPad E14 Gen 5'],
  ['SERVIDOR', 'Dell', 'PowerEdge R650xs'],
  ['EQUIPO_RED', 'Cisco', 'Catalyst 9200L-24T-4G'],
  ['MICROSCOPIO', 'Olympus', 'CX43 trinocular'],
  ['ESPECTROFOTOMETRO', 'Thermo Fisher', 'Genesys 150 UV-Vis']
];

function buildActivos(): ActivoSemilla[] {
  const rnd = seededRandom(66067);
  const list: ActivoSemilla[] = [];
  for (let i = 0; i < 64; i++) {
    const lab = LABORATORIOS_OPS[i % LABORATORIOS_OPS.length];
    const [categoria, marca, modelo] = MODELOS[Math.floor(rnd() * MODELOS.length)];
    const r = rnd();
    const situacion: ActivoSemilla['situacion_patrimonial'] =
      r < 0.08 ? 'DE_BAJA' : r < 0.14 ? 'BAJA_EN_TRAMITE' : 'ACTIVO';
    const n = String(i + 1).padStart(4, '0');
    list.push({
      id: `a7c30000-0066-4b2c-8d01-00000000${n}`,
      codigo_institucional: `UNSCH-${lab.codigo_sala.replace('LAB-', '')}-${n}`,
      categoria,
      marca,
      modelo,
      laboratorio_codigo_sala: lab.codigo_sala,
      situacion_patrimonial: situacion
    });
  }
  return list;
}

export const ACTIVOS_CONTRATOS_SEMILLA: ActivoSemilla[] = buildActivos();

export const CONTRATOS_SEMILLA: ContratoSemilla[] = [
  { id: 'c0a10000-0066-4a01-9000-000000000001', tipo: 'GARANTIA', nombre: 'Garantía de fábrica Lenovo ThinkCentre (lote 2024)', proveedor: 'Lenovo Perú S.A.C.', cantidad_licencias: 30, inicio_offset: -700, vencimiento_offset: 12, asignados: 24 },
  { id: 'c0a10000-0066-4a01-9000-000000000002', tipo: 'CONTRATO_SOPORTE', nombre: 'Soporte técnico on-site de servidores del CPD académico', proveedor: 'Grupo Tecnológico Andino E.I.R.L.', cantidad_licencias: 4, inicio_offset: -330, vencimiento_offset: 35, asignados: 3 },
  { id: 'c0a10000-0066-4a01-9000-000000000003', tipo: 'GARANTIA', nombre: 'Garantía extendida HP ProDesk 400 G9', proveedor: 'HP Inc. Perú', cantidad_licencias: 24, inicio_offset: -365, vencimiento_offset: 74, asignados: 24 },
  { id: 'c0a10000-0066-4a01-9000-000000000004', tipo: 'CONTRATO_SOPORTE', nombre: 'Mantenimiento preventivo de equipos de red y switches Catalyst del pabellón de Ingeniería', proveedor: 'Redes y Comunicaciones Integradas del Sur S.A.C.', cantidad_licencias: 12, inicio_offset: -200, vencimiento_offset: 165, asignados: 7 },
  { id: 'c0a10000-0066-4a01-9000-000000000005', tipo: 'GARANTIA', nombre: 'Garantía microscopios Olympus CX43', proveedor: 'Olympus Latinoamérica', cantidad_licencias: 6, inicio_offset: -1100, vencimiento_offset: -18, asignados: 6 },
  { id: 'c0a10000-0066-4a01-9000-000000000006', tipo: 'GARANTIA', nombre: 'Garantía Dell OptiPlex 7010 Micro', proveedor: 'Dell Technologies Perú', cantidad_licencias: 20, inicio_offset: -90, vencimiento_offset: 640, asignados: 11 },
  { id: 'c0a10000-0066-4a01-9000-000000000007', tipo: 'CONTRATO_SOPORTE', nombre: 'Calibración y soporte de espectrofotómetros', proveedor: 'Thermo Fisher Scientific Perú', cantidad_licencias: 3, inicio_offset: -340, vencimiento_offset: 25, asignados: 2 },
  { id: 'c0a10000-0066-4a01-9000-000000000008', tipo: 'GARANTIA', nombre: 'Garantía laptops ThinkPad E14 (préstamo docente)', proveedor: 'Lenovo Perú S.A.C.', cantidad_licencias: 10, inicio_offset: -300, vencimiento_offset: 58, asignados: 4 },
  { id: 'c0a10000-0066-4a01-9000-000000000009', tipo: 'CONTRATO_SOPORTE', nombre: 'Soporte de UPS y tableros eléctricos de laboratorios', proveedor: 'Energía Confiable Ayacucho S.R.L.', cantidad_licencias: 8, inicio_offset: -120, vencimiento_offset: 245, asignados: 5 },
  { id: 'c0a10000-0066-4a01-9000-000000000010', tipo: 'GARANTIA', nombre: 'Garantía servidor Dell PowerEdge R650xs', proveedor: 'Dell Technologies Perú', cantidad_licencias: 2, inicio_offset: -500, vencimiento_offset: 88, asignados: 2 },
  { id: 'c0a10000-0066-4a01-9000-000000000011', tipo: 'CONTRATO_SOPORTE', nombre: 'Mesa de ayuda externa nivel 2 (impresoras y periféricos)', proveedor: 'Servicios Informáticos Wari S.A.C.', cantidad_licencias: 15, inicio_offset: -400, vencimiento_offset: -40, asignados: 9 },
  { id: 'c0a10000-0066-4a01-9000-000000000012', tipo: 'GARANTIA', nombre: 'Garantía proyectores multimedia Epson', proveedor: 'Epson Perú S.A.', cantidad_licencias: 9, inicio_offset: -60, vencimiento_offset: 300, asignados: 3 },
  { id: 'b0b20000-0067-4b01-9000-000000000001', tipo: 'LICENCIA_SOFTWARE', nombre: 'MATLAB Campus-Wide (Simulink + toolboxes)', proveedor: 'MathWorks', cantidad_licencias: 25, inicio_offset: -340, vencimiento_offset: 21, asignados: 18 },
  { id: 'b0b20000-0067-4b01-9000-000000000002', tipo: 'LICENCIA_SOFTWARE', nombre: 'AutoCAD Civil 3D Educativo', proveedor: 'Autodesk', cantidad_licencias: 20, inicio_offset: -320, vencimiento_offset: 44, asignados: 20 },
  { id: 'b0b20000-0067-4b01-9000-000000000003', tipo: 'LICENCIA_SOFTWARE', nombre: 'Microsoft Windows 11 Education (contrato por volumen)', proveedor: 'Microsoft Perú', cantidad_licencias: 60, inicio_offset: -200, vencimiento_offset: 530, asignados: 41 },
  { id: 'b0b20000-0067-4b01-9000-000000000004', tipo: 'LICENCIA_SOFTWARE', nombre: 'SPSS Statistics Campus Edition', proveedor: 'IBM del Perú', cantidad_licencias: 15, inicio_offset: -300, vencimiento_offset: 66, asignados: 9 },
  { id: 'b0b20000-0067-4b01-9000-000000000005', tipo: 'LICENCIA_SOFTWARE', nombre: 'Cisco Packet Tracer / NetAcad (instructor)', proveedor: 'Cisco Networking Academy', cantidad_licencias: 24, inicio_offset: -365, vencimiento_offset: -5, asignados: 24 },
  { id: 'b0b20000-0067-4b01-9000-000000000006', tipo: 'LICENCIA_SOFTWARE', nombre: 'ArcGIS Pro for Education — Advanced con extensiones Spatial Analyst y 3D Analyst', proveedor: 'Esri Perú', cantidad_licencias: 12, inicio_offset: -100, vencimiento_offset: 210, asignados: 5 },
  { id: 'b0b20000-0067-4b01-9000-000000000007', tipo: 'LICENCIA_SOFTWARE', nombre: 'ChemDraw Professional', proveedor: 'Revvity Signals', cantidad_licencias: 8, inicio_offset: -330, vencimiento_offset: 9, asignados: 6 },
  { id: 'b0b20000-0067-4b01-9000-000000000008', tipo: 'LICENCIA_SOFTWARE', nombre: 'JetBrains All Products Pack (aulas)', proveedor: 'JetBrains s.r.o.', cantidad_licencias: 30, inicio_offset: -150, vencimiento_offset: 82, asignados: 12 },
  { id: 'b0b20000-0067-4b01-9000-000000000009', tipo: 'LICENCIA_SOFTWARE', nombre: 'Antivirus corporativo ESET Endpoint', proveedor: 'ESET Latinoamérica', cantidad_licencias: 50, inicio_offset: -30, vencimiento_offset: 335, asignados: 33 }
];
