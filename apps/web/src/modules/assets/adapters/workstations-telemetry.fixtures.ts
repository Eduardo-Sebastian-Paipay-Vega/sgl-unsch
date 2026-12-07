/**
 * @frontend-first-stub
 * Semilla determinista de SCR-016 (RF-056, RF-053). Solo la importa
 * `workstations-telemetry.adapter.ts`. Se elimina en REAL_API (/mock-free-audit).
 *
 * RN-ACT-40: la semilla no contiene usuarios de sesión del SO, correos ni
 * nombres de personas; los hostnames identifican al equipo, no a una persona.
 * RN-ACT-38: solo se guardan huellas de `hash_token`, nunca tokens en claro.
 */
import { LABORATORIOS_OPS, seededRandom } from './ops-catalog.fixtures';
import type { CondicionPuesto } from './workstations-telemetry.types';

export interface PuestoSemilla {
  puesto_id: string;
  laboratorio_id: string;
  codigo_puesto: string;
  coordenada_x_2d: number;
  coordenada_y_2d: number;
  condicion: CondicionPuesto;
  activo: {
    id: string;
    codigo_institucional: string;
    categoria: string;
    marca: string;
    modelo: string;
    condicion_tecnica: 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO';
  } | null;
  /** Minutos desde el último heartbeat al sembrar (null = nunca reportó). */
  heartbeat_offset_min: number | null;
  /** El agente reportó apagado ordenado. */
  apagado: boolean;
  bios_serial: string;
  sistema_operativo: string;
  cpu_modelo: string;
  cpu_nucleos: number;
  ram_total_gb: number;
  disco_total_gb: number;
  disco_usado_pct: number;
  hostname: string;
  ipv4: string;
  mac: string;
  tipo_conexion: 'ETHERNET' | 'WIFI';
  velocidad_mbps: number;
  monitor_codigo: string | null;
  perifericos: string | null;
}

export interface TokenSemilla {
  id: string;
  laboratorio_id: string;
  descripcion: string;
  huella_hash: string;
  revocado_en: string | null;
}

const EQUIPOS: Array<{ marca: string; modelo: string; cpu: string; nucleos: number; ram: number; disco: number }> = [
  { marca: 'Lenovo', modelo: 'ThinkCentre M70q Gen 4', cpu: 'Intel Core i5-13400T', nucleos: 10, ram: 16, disco: 512 },
  { marca: 'HP', modelo: 'ProDesk 400 G9 SFF', cpu: 'Intel Core i7-12700', nucleos: 12, ram: 16, disco: 512 },
  { marca: 'Dell', modelo: 'OptiPlex 7010 Micro Form Factor Plus', cpu: 'Intel Core i5-13500T', nucleos: 14, ram: 32, disco: 1024 }
];

const SISTEMAS = [
  'Microsoft Windows 11 Education 23H2 (build 22631.4460) 64 bits',
  'Ubuntu 24.04.1 LTS (Noble Numbat) kernel 6.8.0-49-generic',
  'Microsoft Windows 10 Education 22H2 (build 19045.5131) 64 bits'
];

/** Puestos con computadora por sala; LAB-CIV-002 queda vacío (Empty first-use). */
const PUESTOS_POR_TIPO: Record<string, number> = {
  COMPUTO: -1,
  BIOMEDICO: 4,
  QUIMICA: 4,
  FISICA: 6,
  CIVIL: 0
};

function hex(rnd: () => number, len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) s += Math.floor(rnd() * 16).toString(16);
  return s;
}

function buildPuestos(): PuestoSemilla[] {
  const out: PuestoSemilla[] = [];
  LABORATORIOS_OPS.forEach((lab, labIndex) => {
    const rnd = seededRandom(56053 + labIndex * 97);
    const n = PUESTOS_POR_TIPO[lab.tipo_laboratorio] === -1 ? lab.capacidad_puestos : PUESTOS_POR_TIPO[lab.tipo_laboratorio];
    const cols = 6;
    for (let i = 0; i < n; i++) {
      const num = String(i + 1).padStart(2, '0');
      const eq = EQUIPOS[Math.floor(rnd() * EQUIPOS.length)];
      const r = rnd();
      // 70 % en línea · 10 % heartbeat vencido · 12 % apagadas · 8 % sin activo/sin lectura
      const sinActivo = r > 0.95;
      const apagado = !sinActivo && r > 0.83;
      const heartbeatVencido = !sinActivo && !apagado && r > 0.73;
      const heartbeat = sinActivo ? null : apagado ? 60 + Math.floor(rnd() * 600) : heartbeatVencido ? 16 + Math.floor(rnd() * 90) : Math.floor(rnd() * 4);
      const discoAlto = rnd() < 0.12;
      const sala = lab.codigo_sala.replace('LAB-', '');
      const seq = String(labIndex * 100 + i + 1).padStart(4, '0');
      out.push({
        puesto_id: `d5e60000-0056-4c0${labIndex + 1}-a000-0000000000${num}`,
        laboratorio_id: lab.id,
        codigo_puesto: `PC-${num}`,
        coordenada_x_2d: (i % cols) * 1.5,
        coordenada_y_2d: Math.floor(i / cols) * 2,
        condicion: rnd() < 0.05 ? 'INHABILITADO' : 'HABILITADO',
        activo: sinActivo
          ? null
          : {
              id: `e6f70000-0056-4d0${labIndex + 1}-b000-0000000000${num}`,
              codigo_institucional: `UNSCH-${sala}-PC${seq}`,
              categoria: 'COMPUTADORA',
              marca: eq.marca,
              modelo: eq.modelo,
              condicion_tecnica: rnd() < 0.08 ? 'EN_FALLA' : 'OPERATIVO'
            },
        heartbeat_offset_min: heartbeat,
        apagado,
        bios_serial: `${eq.marca.slice(0, 2).toUpperCase()}${hex(rnd, 8).toUpperCase()}`,
        sistema_operativo: SISTEMAS[Math.floor(rnd() * SISTEMAS.length)],
        cpu_modelo: eq.cpu,
        cpu_nucleos: eq.nucleos,
        ram_total_gb: eq.ram,
        disco_total_gb: eq.disco,
        disco_usado_pct: discoAlto ? 91 + Math.floor(rnd() * 8) : 35 + Math.floor(rnd() * 45),
        hostname: `${lab.codigo_sala}-PC${num}`,
        ipv4: `10.20.${labIndex + 10}.${i + 11}`,
        mac: `3C:52:82:${hex(rnd, 2)}:${hex(rnd, 2)}:${hex(rnd, 2)}`.toUpperCase(),
        tipo_conexion: rnd() < 0.85 ? 'ETHERNET' : 'WIFI',
        velocidad_mbps: rnd() < 0.85 ? 1000 : 300,
        monitor_codigo: sinActivo ? null : `UNSCH-${sala}-MON${seq}`,
        perifericos: sinActivo ? null : 'Teclado USB, mouse óptico USB'
      });
    }
  });
  return out;
}

export const PUESTOS_SEMILLA: PuestoSemilla[] = buildPuestos();

export const TOKENS_INGESTA_SEMILLA: TokenSemilla[] = LABORATORIOS_OPS.map((lab, i) => {
  const rnd = seededRandom(38000 + i);
  return {
    id: `f7a80000-0038-4e01-c000-00000000000${i + 1}`,
    laboratorio_id: lab.id,
    descripcion: `Agente de telemetría ${lab.codigo_sala}`,
    huella_hash: hex(rnd, 8),
    revocado_en: null
  };
});
