/**
 * @frontend-first-stub
 * Semillas deterministas de SCR-037 `/inventario-movil` (RF-065). Solo
 * `mobile-inventory.adapter.ts` importa este archivo. Se elimina en REAL_API.
 * Formato de código: UNSCH-<AREA><SALA>-<NNNN> (único aun entre salas de la misma área).
 */
import { LABORATORIOS_OPS, seededRandom } from './ops-catalog.fixtures';
import type { LaboratorioTerminalDTO, OfflinePackAssetDTO } from './mobile-inventory.types';

export const LABORATORIOS_TERMINAL: LaboratorioTerminalDTO[] = LABORATORIOS_OPS.map((l) => ({
  id: l.id,
  codigo_sala: l.codigo_sala,
  nombre_lab: l.nombre_lab
}));

const CATALOGO: Record<string, { categoria: string; marca: string; modelo: string }[]> = {
  COMPUTO: [
    { categoria: 'COMPUTADORA', marca: 'Lenovo', modelo: 'ThinkCentre M70q Gen 4' },
    { categoria: 'COMPUTADORA', marca: 'HP', modelo: 'ProDesk 400 G9' },
    { categoria: 'MONITOR', marca: 'Dell', modelo: 'P2423H' },
    { categoria: 'SWITCH', marca: 'Cisco', modelo: 'Catalyst 2960-X' },
    { categoria: 'PROYECTOR', marca: 'Epson', modelo: 'PowerLite E20' }
  ],
  BIOMEDICO: [
    { categoria: 'MICROSCOPIO', marca: 'Olympus', modelo: 'CX23' },
    { categoria: 'CENTRIFUGA', marca: 'Eppendorf', modelo: '5424 R' },
    { categoria: 'TERMOCICLADOR', marca: 'Bio-Rad', modelo: 'T100' }
  ],
  QUIMICA: [
    { categoria: 'BALANZA', marca: 'Sartorius', modelo: 'Quintix 224-1S' },
    { categoria: 'ESPECTROFOTOMETRO', marca: 'Thermo Scientific', modelo: 'Genesys 30' },
    { categoria: 'CAMPANA', marca: 'Esco', modelo: 'Frontier Duo' }
  ],
  FISICA: [
    { categoria: 'OSCILOSCOPIO', marca: 'Tektronix', modelo: 'TBS1052C' },
    { categoria: 'FUENTE', marca: 'GW Instek', modelo: 'GPS-3303' }
  ],
  CIVIL: [
    { categoria: 'PRENSA', marca: 'Humboldt', modelo: 'HM-5030' },
    { categoria: 'TAMIZADORA', marca: 'Controls', modelo: '15-D0407' }
  ]
};

/** Inventario patrimonial completo (todas las salas), determinista. */
export function crearActivosInstitucionales(): OfflinePackAssetDTO[] {
  const rnd = seededRandom(65);
  const out: OfflinePackAssetDTO[] = [];
  let i = 0;
  for (const lab of LABORATORIOS_OPS) {
    const [, area, sala] = lab.codigo_sala.split('-');
    const items = CATALOGO[lab.tipo_laboratorio] ?? CATALOGO.COMPUTO;
    const total = Math.max(8, Math.round(lab.capacidad_puestos * (0.8 + rnd() * 0.6)));
    for (let n = 1; n <= total; n++) {
      const seq = String(n).padStart(4, '0');
      const base = items[Math.floor(rnd() * items.length)];
      out.push({
        codigo_institucional: `UNSCH-${area}${sala}-${seq}`,
        token_publico_qr: `qr${(918273 + i * 7919).toString(36)}${seq}`,
        categoria: base.categoria,
        marca: base.marca,
        modelo: base.modelo,
        laboratorio_id: lab.id,
        codigo_sala: lab.codigo_sala
      });
      i++;
    }
  }
  return out;
}
