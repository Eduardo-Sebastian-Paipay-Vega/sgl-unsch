/**
 * @frontend-first-stub
 * Datos semilla de SCR-012 (conciliación MEF) y SCR-013 (movimientos).
 * Solo `assets-ops.adapter.ts` importa este archivo; ningún componente visual
 * lo hace. Se elimina al conectar la API real (REAL_API) y se audita con
 * /mock-free-audit.
 */
import { LABORATORIOS_OPS, seededRandom, type LaboratorioOpsDTO } from './ops-catalog.fixtures';
import type {
  ActivoOpsDTO,
  CondicionTecnicaOps,
  DiscrepanciaDTO,
  ExpedienteBajaDTO,
  LaboratorioRefDTO,
  PrestamoDTO,
  TrasladoDTO
} from './assets-ops.types';

export const LABS_OPS: LaboratorioRefDTO[] = LABORATORIOS_OPS.map((l) => ({
  id: l.id,
  codigo_sala: l.codigo_sala,
  nombre_lab: l.nombre_lab,
  facultad: l.facultad
}));

/** Laboratorio a cargo de la sesión simulada RESPONSABLE_LAB (LAB-IS-204). */
export const LAB_SESION_RESPONSABLE_ID = LABORATORIOS_OPS[1].id;

/** Ejercicios fiscales con conteo físico precargado y acta suscrita de ejemplo. */
export const EJERCICIOS_CON_CONTEO = [2025, 2026];
export const EJERCICIO_SUSCRITO = 2025;
export const EJERCICIOS_SUGERIDOS = [2022, 2023, 2024, 2025, 2026, 2027];

const CATALOGO: Record<LaboratorioOpsDTO['tipo_laboratorio'], Array<[string, string, string]>> = {
  COMPUTO: [
    ['Computadora de escritorio Core i7 13.ª gen., 32 GB RAM, SSD 1 TB', 'Lenovo', 'ThinkCentre M90q'],
    ['Monitor LED 24 pulgadas Full HD', 'Dell', 'P2422H'],
    ['Switch gestionable capa 3 de 24 puertos PoE+ con 4 uplinks SFP+', 'Cisco', 'Catalyst 9200L'],
    ['Proyector multimedia 4000 lúmenes', 'Epson', 'PowerLite X49'],
    ['Router de servicios integrados', 'Cisco', 'ISR 4331'],
    ['Estación de trabajo para modelado y simulación con GPU dedicada', 'HP', 'Z4 G5']
  ],
  BIOMEDICO: [
    ['Microscopio binocular de contraste de fases', 'Olympus', 'CX43'],
    ['Centrífuga refrigerada de alta velocidad', 'Eppendorf', '5430 R'],
    ['Cabina de bioseguridad clase II tipo A2 con filtro HEPA', 'Esco', 'Airstream AC2'],
    ['Termociclador para PCR en tiempo real', 'Bio-Rad', 'CFX96']
  ],
  QUIMICA: [
    ['Espectrofotómetro UV-Vis de doble haz', 'Shimadzu', 'UV-1900i'],
    ['Balanza analítica 0.1 mg', 'Sartorius', 'Quintix 224'],
    ['Campana extractora de gases con sistema de alarma de flujo', 'Labconco', 'Protector XStream'],
    ['pH-metro de mesa', 'Hanna', 'HI5221']
  ],
  FISICA: [
    ['Osciloscopio digital 4 canales 200 MHz', 'Tektronix', 'TBS2204B'],
    ['Fuente de alimentación DC regulable', 'Rigol', 'DP832'],
    ['Kit de óptica geométrica y ondulatoria', 'PASCO', 'OS-8515C']
  ],
  CIVIL: [
    ['Prensa hidráulica para ensayo de compresión de probetas de concreto', 'ELE International', 'ADR Touch 2000'],
    ['Tamizadora electromagnética', 'Retsch', 'AS 200'],
    ['Equipo de corte directo para suelos', 'Humboldt', 'HM-5750']
  ]
};

function ref(lab: LaboratorioOpsDTO): LaboratorioRefDTO {
  return { id: lab.id, codigo_sala: lab.codigo_sala, nombre_lab: lab.nombre_lab, facultad: lab.facultad };
}

function pad(n: number, size: number): string {
  return String(n).padStart(size, '0');
}

/** Bienes registrados por laboratorio (base para conciliación y movimientos). */
function buildActivos(): ActivoOpsDTO[] {
  const rnd = seededRandom(4242);
  const out: ActivoOpsDTO[] = [];
  let seq = 1;
  LABORATORIOS_OPS.forEach((lab, li) => {
    const catalogo = CATALOGO[lab.tipo_laboratorio];
    const cantidad = 14 + Math.floor(rnd() * 10);
    for (let i = 0; i < cantidad; i++) {
      const [descripcion, marca, modelo] = catalogo[i % catalogo.length];
      const r = rnd();
      const condicion: CondicionTecnicaOps = r < 0.8 ? 'OPERATIVO' : r < 0.93 ? 'EN_FALLA' : 'EN_MANTENIMIENTO';
      out.push({
        id: `a0b1c2d3-0000-4000-8000-${pad(seq, 12)}`,
        codigo_institucional: `UNSCH-${lab.codigo_sala.replace('LAB-', '')}-${pad(i + 1, 4)}`,
        codigo_patrimonial_sbn: rnd() < 0.92 ? `7408${pad(li + 1, 2)}${pad(Math.floor(rnd() * 999999), 6)}` : null,
        descripcion,
        marca,
        modelo,
        laboratorio_id: lab.id,
        condicion_tecnica: condicion,
        disponibilidad: 'DISPONIBLE',
        situacion_patrimonial: 'ACTIVO',
        version: 1
      });
      seq++;
    }
  });
  return out;
}

export function seedActivosOps(): ActivoOpsDTO[] {
  return buildActivos();
}

/**
 * Resultado del cruce físico vs. contable de un ejercicio y laboratorio.
 * Determinista por (ejercicio, laboratorio) para que el estado sea estable.
 */
export function seedDiscrepancias(ejercicio: number, lab: LaboratorioOpsDTO, activos: ActivoOpsDTO[]): DiscrepanciaDTO[] {
  const rnd = seededRandom(ejercicio * 97 + LABORATORIOS_OPS.indexOf(lab) * 13 + 7);
  const propios = activos.filter((a) => a.laboratorio_id === lab.id);
  const otros = LABORATORIOS_OPS.filter((l) => l.id !== lab.id);
  const out: DiscrepanciaDTO[] = propios.map((a, i) => {
    const r = rnd();
    const tipo = r < 0.76 ? 'CONCILIADO' : r < 0.88 ? 'FALTANTE' : 'DESUBICADO';
    const hallado = tipo === 'CONCILIADO' ? ref(lab) : tipo === 'DESUBICADO' ? ref(otros[Math.floor(rnd() * otros.length)]) : null;
    return {
      id: `dsc-${ejercicio}-${lab.codigo_sala}-${pad(i + 1, 3)}`,
      activo_id: a.id,
      codigo_institucional: a.codigo_institucional,
      codigo_patrimonial_sbn: a.codigo_patrimonial_sbn,
      descripcion: a.descripcion,
      marca: a.marca,
      modelo: a.modelo,
      laboratorio_esperado: ref(lab),
      laboratorio_hallado: hallado,
      tipo,
      regularizada: false,
      observacion_regularizacion: null,
      regularizada_en: null
    };
  });
  const sobrantes = 1 + Math.floor(rnd() * 3);
  const catalogo = CATALOGO[lab.tipo_laboratorio];
  for (let s = 0; s < sobrantes; s++) {
    const [descripcion, marca, modelo] = catalogo[Math.floor(rnd() * catalogo.length)];
    out.push({
      id: `dsc-${ejercicio}-${lab.codigo_sala}-S${pad(s + 1, 2)}`,
      activo_id: null,
      codigo_institucional: `SOB-${ejercicio}-${lab.codigo_sala.replace('LAB-', '')}-${pad(s + 1, 2)}`,
      codigo_patrimonial_sbn: null,
      descripcion: `${descripcion} (sin etiqueta patrimonial)`,
      marca,
      modelo,
      laboratorio_esperado: null,
      laboratorio_hallado: ref(lab),
      tipo: 'SOBRANTE',
      regularizada: false,
      observacion_regularizacion: null,
      regularizada_en: null
    });
  }
  return out;
}

/* ------------------------------ Movimientos ------------------------------ */

const DIA = 86_400_000;
function haceDias(base: number, dias: number): string {
  return new Date(base - dias * DIA).toISOString();
}

export interface MovimientosSeed {
  traslados: TrasladoDTO[];
  bajas: ExpedienteBajaDTO[];
  prestamos: PrestamoDTO[];
}

/**
 * Siembra movimientos coherentes con los ejes del activo: aplica sobre `activos`
 * los efectos de cada solicitud vigente (EN_TRASLADO, BAJA_EN_TRAMITE, PRESTADO…).
 */
export function seedMovimientos(activos: ActivoOpsDTO[], now = Date.UTC(2026, 10, 20, 15, 0, 0)): MovimientosSeed {
  const labById = new Map(LABORATORIOS_OPS.map((l) => [l.id, l]));
  const porLab = (labId: string) => activos.filter((a) => a.laboratorio_id === labId);
  const L = LABORATORIOS_OPS;

  const traslados: TrasladoDTO[] = [];
  const planTraslados: Array<{ origen: number; destino: number; idx: number; estado: TrasladoDTO['estado']; dias: number; motivo: string }> = [
    { origen: 0, destino: 1, idx: 2, estado: 'PENDIENTE_RECEPCION', dias: 1, motivo: 'Reubicación del switch para ampliar la red del laboratorio de redes.' },
    { origen: 1, destino: 2, idx: 1, estado: 'PENDIENTE_APROBACION', dias: 2, motivo: 'Préstamo institucional permanente de monitor para el área de microscopía digital de Biología.' },
    { origen: 3, destino: 1, idx: 0, estado: 'PENDIENTE_APROBACION', dias: 3, motivo: 'Espectrofotómetro requerido para prácticas de instrumentación en la Escuela de Sistemas.' },
    { origen: 4, destino: 0, idx: 1, estado: 'APLICADO', dias: 20, motivo: 'Fuente de alimentación asignada a prácticas de arquitectura de computadoras.' },
    { origen: 2, destino: 3, idx: 1, estado: 'RECHAZADO', dias: 34, motivo: 'Centrífuga solicitada por Química; el destino no cuenta con instalación eléctrica adecuada.' },
    { origen: 5, destino: 4, idx: 2, estado: 'CANCELADO', dias: 41, motivo: 'Equipo de corte directo; la escuela de origen desistió por calendario de ensayos.' },
    { origen: 1, destino: 0, idx: 3, estado: 'PENDIENTE_RECEPCION', dias: 0, motivo: 'Proyector multimedia para sustentaciones de tesis del semestre 2026-II en la sala LAB-IS-101 y auditorio anexo.' },
    { origen: 0, destino: 5, idx: 4, estado: 'APLICADO', dias: 60, motivo: 'Router para la red de sensores del laboratorio de suelos.' }
  ];
  planTraslados.forEach((p, i) => {
    const origen = L[p.origen];
    const destino = L[p.destino];
    const activo = porLab(origen.id)[p.idx];
    if (!activo) return;
    const inter = origen.facultad !== destino.facultad;
    const vigente = p.estado === 'PENDIENTE_APROBACION' || p.estado === 'PENDIENTE_RECEPCION';
    if (vigente) activo.disponibilidad = 'EN_TRASLADO';
    if (p.estado === 'APLICADO') {
      activo.laboratorio_id = destino.id;
      activo.version += 1;
    }
    const aprobado = inter && (p.estado === 'PENDIENTE_RECEPCION' || p.estado === 'APLICADO');
    traslados.push({
      id: `tra-0000-${pad(i + 1, 4)}`,
      codigo_solicitud: `TRA-2026-${pad(i + 1, 4)}`,
      activo: { ...activo },
      laboratorio_origen: ref(origen),
      laboratorio_destino: ref(destino),
      inter_facultad: inter,
      estado: p.estado,
      motivo: p.motivo,
      solicitado_por: 'Responsable de Laboratorio',
      solicitado_en: haceDias(now, p.dias),
      documento_sustento: aprobado ? `MEMO-${pad(120 + i, 4)}-2026-UCP` : null,
      aprobado_por: aprobado ? 'Control Patrimonial (ADMIN)' : null,
      aprobado_en: aprobado ? haceDias(now, Math.max(p.dias - 1, 0)) : null,
      recibido_en: p.estado === 'APLICADO' ? haceDias(now, Math.max(p.dias - 2, 0)) : null,
      cancelado_en: p.estado === 'CANCELADO' || p.estado === 'RECHAZADO' ? haceDias(now, p.dias - 1) : null,
      observacion: p.estado === 'RECHAZADO' ? 'Rechazado por el laboratorio de destino.' : null,
      adjunto_nombre: i % 2 === 0 ? `sustento-traslado-${i + 1}.pdf` : null
    });
  });

  const bajas: ExpedienteBajaDTO[] = [];
  const planBajas: Array<{ lab: number; idx: number; etapa: 'SOLICITUD' | 'DICTAMEN' | 'DE_BAJA'; dias: number; motivo: string }> = [
    { lab: 0, idx: 5, etapa: 'SOLICITUD', dias: 2, motivo: 'Estación de trabajo con placa base dañada por descarga eléctrica; reparación no viable.' },
    { lab: 1, idx: 4, etapa: 'DICTAMEN', dias: 9, motivo: 'Router con obsolescencia tecnológica y sin soporte del fabricante.' },
    { lab: 3, idx: 3, etapa: 'DE_BAJA', dias: 45, motivo: 'pH-metro con electrodo descontinuado y carcasa fracturada.' },
    { lab: 2, idx: 3, etapa: 'SOLICITUD', dias: 1, motivo: 'Termociclador con falla recurrente del módulo Peltier, tres correctivos fallidos en el año.' }
  ];
  planBajas.forEach((p, i) => {
    const lab = L[p.lab];
    const activo = porLab(lab.id).find((a, k) => k >= p.idx && a.disponibilidad === 'DISPONIBLE');
    if (!activo) return;
    activo.condicion_tecnica = 'EN_FALLA';
    activo.situacion_patrimonial = p.etapa === 'DE_BAJA' ? 'DE_BAJA' : 'BAJA_EN_TRAMITE';
    activo.version += 1;
    bajas.push({
      id: `baj-0000-${pad(i + 1, 4)}`,
      codigo_expediente: `BAJ-2026-${pad(i + 1, 4)}`,
      activo: { ...activo },
      laboratorio: ref(labById.get(activo.laboratorio_id) ?? lab),
      situacion_patrimonial: activo.situacion_patrimonial,
      motivo: p.motivo,
      solicitado_por: 'Responsable de Laboratorio',
      solicitado_en: haceDias(now, p.dias),
      dictamen:
        p.etapa === 'SOLICITUD'
          ? null
          : {
              numero_informe: `INF-TEC-${pad(30 + i, 3)}-2026`,
              texto: 'Se verificó la falla irreparable; el costo de reparación supera el 60 % del valor de reposición.',
              emitido_por: 'Técnico de Soporte',
              emitido_en: haceDias(now, p.dias - 3)
            },
      numero_resolucion: p.etapa === 'DE_BAJA' ? `RD-${pad(210 + i, 4)}-2026-UNSCH-DGA` : null,
      autorizado_por: p.etapa === 'DE_BAJA' ? 'Control Patrimonial (ADMIN)' : null,
      autorizado_en: p.etapa === 'DE_BAJA' ? haceDias(now, p.dias - 10) : null,
      adjunto_nombre: `informe-baja-${i + 1}.pdf`
    });
  });

  const prestamos: PrestamoDTO[] = [];
  const planPrestamos: Array<{ lab: number; idx: number; devuelto: boolean; dias: number; prestatario: string }> = [
    { lab: 4, idx: 0, devuelto: false, dias: 5, prestatario: 'Universidad Nacional de Huancavelica — Facultad de Ingeniería' },
    { lab: 0, idx: 3, devuelto: true, dias: 30, prestatario: 'Gobierno Regional de Ayacucho — Feria de Ciencia y Tecnología' }
  ];
  planPrestamos.forEach((p, i) => {
    const lab = L[p.lab];
    const activo = porLab(lab.id).find(
      (a, k) => k >= p.idx && a.disponibilidad === 'DISPONIBLE' && a.situacion_patrimonial === 'ACTIVO' && a.condicion_tecnica === 'OPERATIVO'
    );
    if (!activo) return;
    if (!p.devuelto) activo.disponibilidad = 'PRESTADO';
    prestamos.push({
      id: `pre-0000-${pad(i + 1, 4)}`,
      codigo_prestamo: `PRE-2026-${pad(i + 1, 4)}`,
      activo: { ...activo },
      laboratorio: ref(lab),
      prestatario: p.prestatario,
      motivo: 'Préstamo para actividad académica interinstitucional.',
      prestado_en: haceDias(now, p.dias),
      devolucion_prevista: haceDias(now, p.dias - 14),
      devuelto_en: p.devuelto ? haceDias(now, p.dias - 12) : null,
      devuelto_con_danos: p.devuelto ? false : null
    });
  });

  return { traslados, bajas, prestamos };
}

/** Hash SHA-256 (hex) de ejemplo del acta suscrita sembrada en 2025. */
export function seedHashActa(seed: number): string {
  const rnd = seededRandom(seed);
  let out = '';
  for (let i = 0; i < 64; i++) out += Math.floor(rnd() * 16).toString(16);
  return out;
}
