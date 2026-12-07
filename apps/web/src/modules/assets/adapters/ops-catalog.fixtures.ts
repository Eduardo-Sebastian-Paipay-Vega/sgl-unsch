/**
 * @frontend-first-stub
 * Catálogo semilla compartido por los adaptadores del Lote 3 de M2
 * (SCR-012..016, SCR-037). Mismos UUID que assets.fixtures.ts (Lote 2) para que
 * los enlaces entre pantallas sean coherentes. Ningún componente visual importa
 * este archivo: solo los adaptadores `*.adapter.ts`. Se elimina en REAL_API.
 */
export interface LaboratorioOpsDTO {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
  facultad: string;
  tipo_laboratorio: 'COMPUTO' | 'BIOMEDICO' | 'QUIMICA' | 'FISICA' | 'CIVIL';
  capacidad_puestos: number;
}

export const LABORATORIOS_OPS: LaboratorioOpsDTO[] = [
  { id: '6f1c2a10-0001-4a1b-9c01-000000000001', codigo_sala: 'LAB-IS-101', nombre_lab: 'Laboratorio de Ingeniería de Software I', facultad: 'Ingeniería de Minas, Geología y Civil', tipo_laboratorio: 'COMPUTO', capacidad_puestos: 30 },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000002', codigo_sala: 'LAB-IS-204', nombre_lab: 'Laboratorio de Redes y Telecomunicaciones', facultad: 'Ingeniería de Minas, Geología y Civil', tipo_laboratorio: 'COMPUTO', capacidad_puestos: 24 },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000003', codigo_sala: 'LAB-BIO-110', nombre_lab: 'Laboratorio de Biología Molecular y Biotecnología Aplicada', facultad: 'Ciencias Biológicas', tipo_laboratorio: 'BIOMEDICO', capacidad_puestos: 12 },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000004', codigo_sala: 'LAB-QUI-301', nombre_lab: 'Laboratorio de Química Analítica', facultad: 'Ingeniería Química y Metalurgia', tipo_laboratorio: 'QUIMICA', capacidad_puestos: 16 },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000005', codigo_sala: 'LAB-FIS-105', nombre_lab: 'Laboratorio de Física General', facultad: 'Ingeniería de Minas, Geología y Civil', tipo_laboratorio: 'FISICA', capacidad_puestos: 20 },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000006', codigo_sala: 'LAB-CIV-002', nombre_lab: 'Laboratorio de Mecánica de Suelos y Ensayo de Materiales', facultad: 'Ingeniería de Minas, Geología y Civil', tipo_laboratorio: 'CIVIL', capacidad_puestos: 10 }
];

/** Generador determinista (mulberry32) para fixtures estables entre recargas. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
