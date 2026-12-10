/**
 * @frontend-first-stub
 * Semillas deterministas de SCR-015 `/insumos` (RF-078, RF-081, RF-086).
 * Solo `supplies-kardex.adapter.ts` importa este archivo; ningún componente visual.
 * Se elimina al pasar a REAL_API (auditar con /mock-free-audit).
 *
 * Las fechas se calculan relativas a la fecha de carga para que siempre existan
 * lotes vencidos, por vencer (≤ 30 días) y vigentes. LAB-IS-101 queda sin insumos
 * a propósito (Empty first-use).
 */
import { LABORATORIOS_OPS, seededRandom } from './ops-catalog.fixtures';
import type {
  CustodiaEventoDTO,
  HojaSeguridadMsdsDTO,
  InsumoConLotesDTO,
  InsumoLoteDTO,
  KardexMovimientoDTO,
  LaboratorioInsumosDTO,
  ResiduoRegistroDTO
} from './supplies-kardex.types';

const DAY = 86_400_000;

function isoDate(offsetDays: number, base: number): string {
  return new Date(base + offsetDays * DAY).toISOString().slice(0, 10);
}

function uuid(prefix: string, n: number): string {
  return `${prefix}-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
}

export const LABORATORIOS_INSUMOS: Omit<LaboratorioInsumosDTO, 'total_insumos'>[] = LABORATORIOS_OPS.map((l) => ({
  id: l.id,
  codigo_sala: l.codigo_sala,
  nombre_lab: l.nombre_lab
}));

/** Laboratorio sin insumos (Empty first-use). */
export const LAB_SIN_INSUMOS = LABORATORIOS_OPS[0].id;

const USUARIOS = [
  { id: '7a000000-0000-4000-8000-000000000101', nombre: 'Q.F. Rosa Huamaní Quispe' },
  { id: '7a000000-0000-4000-8000-000000000102', nombre: 'Ing. Carlos Palomino Ayala' },
  { id: '7a000000-0000-4000-8000-000000000103', nombre: 'Blga. Milagros Cárdenas Tenorio' }
];
export const USUARIO_SESION = USUARIOS[0];

type Plantilla = { codigo: string; nombre: string; unidad: string; minimo: number };

const PLANTILLAS: Record<string, Plantilla[]> = {
  QUIMICA: [
    { codigo: 'HCL-37', nombre: 'Ácido clorhídrico 37 % p.a. ACS', unidad: 'L', minimo: 2.5 },
    { codigo: 'NAOH-PEL', nombre: 'Hidróxido de sodio en lentejas p.a.', unidad: 'kg', minimo: 1 },
    { codigo: 'ETOH-96', nombre: 'Etanol absoluto 96 % grado reactivo', unidad: 'L', minimo: 5 },
    { codigo: 'FENOLF-1', nombre: 'Fenolftaleína solución indicadora al 1 %', unidad: 'mL', minimo: 250 },
    { codigo: 'AGNO3-01N', nombre: 'Nitrato de plata solución valorada 0,1 N', unidad: 'mL', minimo: 500 },
    { codigo: 'PAP-FIL-W42', nombre: 'Papel filtro Whatman N.º 42 cuantitativo (caja de 100 discos de 125 mm)', unidad: 'caja', minimo: 3 },
    { codigo: 'GUA-NIT-M', nombre: 'Guantes de nitrilo talla M', unidad: 'par', minimo: 100 }
  ],
  BIOMEDICO: [
    { codigo: 'AGAR-MH', nombre: 'Agar Mueller-Hinton deshidratado', unidad: 'g', minimo: 500 },
    { codigo: 'TAQ-POL', nombre: 'Taq ADN polimerasa 5 U/µL', unidad: 'µL', minimo: 50 },
    { codigo: 'PUN-200', nombre: 'Puntas para micropipeta 200 µL con filtro', unidad: 'unidad', minimo: 960 },
    { codigo: 'ETBR-10', nombre: 'Bromuro de etidio 10 mg/mL', unidad: 'mL', minimo: 1 },
    { codigo: 'TUB-EPP-15', nombre: 'Tubos Eppendorf 1,5 mL', unidad: 'unidad', minimo: 500 }
  ],
  FISICA: [
    { codigo: 'PIL-AA', nombre: 'Pilas alcalinas AA', unidad: 'unidad', minimo: 24 },
    { codigo: 'CAB-BAN', nombre: 'Cables banana-banana 1 m', unidad: 'unidad', minimo: 20 },
    { codigo: 'RES-KIT', nombre: 'Kit de resistencias 1/4 W surtidas', unidad: 'kit', minimo: 2 }
  ],
  CIVIL: [
    { codigo: 'CEM-PT1', nombre: 'Cemento Portland tipo I', unidad: 'kg', minimo: 42.5 },
    { codigo: 'ARE-NOR', nombre: 'Arena normalizada ASTM C778', unidad: 'kg', minimo: 25 },
    { codigo: 'PAR-SOL', nombre: 'Parafina sólida para ensayos', unidad: 'kg', minimo: 2 }
  ],
  COMPUTO: [
    { codigo: 'PAS-TER', nombre: 'Pasta térmica de alto rendimiento', unidad: 'g', minimo: 20 },
    { codigo: 'ALC-ISO', nombre: 'Alcohol isopropílico 99 % para limpieza de equipos', unidad: 'L', minimo: 1 },
    { codigo: 'CON-RJ45', nombre: 'Conectores RJ45 Cat 6', unidad: 'unidad', minimo: 100 }
  ]
};

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export interface SuppliesSeed {
  insumos: InsumoConLotesDTO[];
  kardex: KardexMovimientoDTO[];
  msds: HojaSeguridadMsdsDTO[];
  residuos: ResiduoRegistroDTO[];
  custodias: CustodiaEventoDTO[];
  /** Códigos institucionales válidos para vincular RAEE. */
  codigosActivos: string[];
}

export function crearSemillaInsumos(now = Date.now()): SuppliesSeed {
  const rnd = seededRandom(78);
  const insumos: InsumoConLotesDTO[] = [];
  const kardex: KardexMovimientoDTO[] = [];
  let insumoN = 1;
  let loteN = 1;
  let movN = 1;

  for (const lab of LABORATORIOS_OPS) {
    if (lab.id === LAB_SIN_INSUMOS) continue;
    const plantillas = PLANTILLAS[lab.tipo_laboratorio] ?? [];
    for (const p of plantillas) {
      const insumoId = uuid('51000000', insumoN++);
      const lotes: InsumoLoteDTO[] = [];
      const nLotes = 1 + Math.floor(rnd() * 3);
      for (let i = 0; i < nLotes; i++) {
        // Distribución: vencidos, por vencer (≤30 d), vigentes y sin vencimiento.
        const r = rnd();
        const venc =
          r < 0.12 ? isoDate(-Math.ceil(rnd() * 40), now)
          : r < 0.35 ? isoDate(Math.ceil(rnd() * 28), now)
          : r < 0.85 ? isoDate(45 + Math.ceil(rnd() * 500), now)
          : null;
        const ingreso = round3(p.minimo * (0.6 + rnd() * 2.4));
        const salida = round3(ingreso * rnd() * 0.85);
        const saldo = round3(Math.max(0, ingreso - salida));
        const loteId = uuid('52000000', loteN);
        const creado = new Date(now - (120 - i * 20) * DAY).toISOString();
        lotes.push({
          id: loteId,
          insumo_id: insumoId,
          lote_codigo: `L${(2600 + loteN).toString()}-${p.codigo.slice(0, 3)}`,
          fecha_vencimiento: venc,
          saldo,
          version: salida > 0 ? 2 : 1,
          creado_en: creado
        });
        const base = {
          lote_id: loteId,
          referencia_sesion_id: null,
          lote_codigo: lotes[lotes.length - 1].lote_codigo,
          insumo_id: insumoId,
          insumo_codigo: p.codigo,
          insumo_nombre: p.nombre,
          unidad_medida: p.unidad,
          sentido_ajuste: null
        };
        const u1 = USUARIOS[Math.floor(rnd() * USUARIOS.length)];
        kardex.push({
          ...base,
          id: uuid('53000000', movN++),
          tipo_movimiento: 'INGRESO',
          cantidad: ingreso,
          saldo_resultante: ingreso,
          motivo: null,
          usuario_id: u1.id,
          usuario_nombre: u1.nombre,
          registrado_en: creado
        });
        if (salida > 0) {
          const esMerma = rnd() < 0.2;
          const u2 = USUARIOS[Math.floor(rnd() * USUARIOS.length)];
          kardex.push({
            ...base,
            id: uuid('53000000', movN++),
            tipo_movimiento: esMerma ? 'MERMA' : 'SALIDA',
            cantidad: salida,
            saldo_resultante: saldo,
            referencia_sesion_id: esMerma ? null : uuid('54000000', movN),
            motivo: esMerma ? 'Derrame accidental durante el trasvase; registrado en bitácora SST.' : null,
            usuario_id: u2.id,
            usuario_nombre: u2.nombre,
            registrado_en: new Date(new Date(creado).getTime() + (5 + Math.floor(rnd() * 40)) * DAY).toISOString()
          });
        }
        loteN++;
      }
      insumos.push({
        id: insumoId,
        laboratorio_id: lab.id,
        codigo: p.codigo,
        nombre: p.nombre,
        unidad_medida: p.unidad,
        stock_minimo: p.minimo,
        version: 1,
        lotes
      });
    }
  }

  const msds: HojaSeguridadMsdsDTO[] = [
    { id: uuid('55000000', 1), codigo_sustancia: 'HCL-37', nombre_sustancia: 'Ácido clorhídrico 37 %', pictogramas_sga: ['GHS05', 'GHS07'], epp_obligatorio: ['Guantes de nitrilo', 'Lentes de seguridad', 'Mandil'], instrucciones_emergencia: 'Lavar con abundante agua durante 15 minutos.', documento_url: '/msds/HCL-37.pdf', vigente: true, version: 3 },
    { id: uuid('55000000', 2), codigo_sustancia: 'ETBR-10', nombre_sustancia: 'Bromuro de etidio', pictogramas_sga: ['GHS06', 'GHS08'], epp_obligatorio: ['Guantes de nitrilo doble', 'Lentes', 'Mandil'], instrucciones_emergencia: 'Descontaminar con carbón activado; no verter al desagüe.', documento_url: '/msds/ETBR-10.pdf', vigente: true, version: 2 },
    { id: uuid('55000000', 3), codigo_sustancia: 'AGNO3', nombre_sustancia: 'Nitrato de plata', pictogramas_sga: ['GHS03', 'GHS05', 'GHS09'], epp_obligatorio: ['Guantes', 'Lentes'], instrucciones_emergencia: 'Evitar contacto con materia orgánica.', documento_url: '/msds/AGNO3.pdf', vigente: true, version: 1 },
    { id: uuid('55000000', 4), codigo_sustancia: 'XILOL', nombre_sustancia: 'Xilol (mezcla de isómeros)', pictogramas_sga: ['GHS02', 'GHS07', 'GHS08'], epp_obligatorio: ['Respirador con filtro orgánico', 'Guantes'], instrucciones_emergencia: 'Ventilar el área; mantener lejos de fuentes de ignición.', documento_url: '/msds/XILOL.pdf', vigente: false, version: 1 }
  ];

  const labQuimica = LABORATORIOS_OPS[3].id;
  const labBio = LABORATORIOS_OPS[2].id;
  const residuos: ResiduoRegistroDTO[] = [
    { id: uuid('56000000', 1), laboratorio_id: labQuimica, tipo_residuo: 'RESPEL', descripcion: 'Soluciones ácidas residuales de titulación', hoja_msds_id: msds[0].id, hoja_msds_codigo: msds[0].codigo_sustancia, codigo_activo: null, cantidad: 4.75, unidad_medida: 'L', fecha_generacion: isoDate(-12, now), observaciones: 'Neutralizadas parcialmente; bidón rotulado N.º 14.', registrado_por: USUARIOS[0].nombre, registrado_en: new Date(now - 12 * DAY).toISOString() },
    { id: uuid('56000000', 2), laboratorio_id: labQuimica, tipo_residuo: 'RAEE', descripcion: 'Balanza analítica con tarjeta madre quemada', hoja_msds_id: null, hoja_msds_codigo: null, codigo_activo: 'UNSCH-QUI-0042', cantidad: 1, unidad_medida: 'unidad', fecha_generacion: isoDate(-30, now), observaciones: null, registrado_por: USUARIOS[1].nombre, registrado_en: new Date(now - 30 * DAY).toISOString() },
    { id: uuid('56000000', 3), laboratorio_id: labBio, tipo_residuo: 'RESPEL', descripcion: 'Geles de agarosa con bromuro de etidio', hoja_msds_id: msds[1].id, hoja_msds_codigo: msds[1].codigo_sustancia, codigo_activo: null, cantidad: 0.85, unidad_medida: 'kg', fecha_generacion: isoDate(-3, now), observaciones: 'Contenedor amarillo de bioseguridad.', registrado_por: USUARIOS[2].nombre, registrado_en: new Date(now - 3 * DAY).toISOString() }
  ];

  const custodias: CustodiaEventoDTO[] = [
    { id: uuid('57000000', 1), laboratorio_id: labBio, codigo_muestra: 'MU-2026-0187', tipo_evento: 'RECEPCION', entregado_por: 'Dr. Julio Mendoza (Proyecto FOCAM)', recibido_por: USUARIOS[2].nombre, fecha_evento: new Date(now - 6 * DAY).toISOString(), precinto: 'PR-55120', observaciones: 'Cadena de frío conservada (4 °C).', registrado_en: new Date(now - 6 * DAY).toISOString() },
    { id: uuid('57000000', 2), laboratorio_id: labBio, codigo_muestra: 'MU-2026-0187', tipo_evento: 'ENTREGA', entregado_por: USUARIOS[2].nombre, recibido_por: 'Laboratorio externo DIGESA Ayacucho', fecha_evento: new Date(now - 2 * DAY).toISOString(), precinto: 'PR-55121', observaciones: null, registrado_en: new Date(now - 2 * DAY).toISOString() },
    { id: uuid('57000000', 3), laboratorio_id: labQuimica, codigo_muestra: 'MU-2026-0203', tipo_evento: 'RECEPCION', entregado_por: 'Municipalidad de Huamanga — agua potable', recibido_por: USUARIOS[0].nombre, fecha_evento: new Date(now - 1 * DAY).toISOString(), precinto: null, observaciones: 'Frasco ámbar de 1 L.', registrado_en: new Date(now - 1 * DAY).toISOString() }
  ];

  const codigosActivos = ['UNSCH-QUI-0042', 'UNSCH-QUI-0057', 'UNSCH-BIO-0011', 'UNSCH-IS-0120', 'UNSCH-FIS-0008', 'UNSCH-CIV-0031'];

  return { insumos, kardex, msds, residuos, custodias, codigosActivos };
}
