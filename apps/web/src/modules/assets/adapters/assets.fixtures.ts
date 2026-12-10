/**
 * @frontend-first-stub
 * Datos semilla en memoria SOLO para el modo FRONTEND_FIRST_STUB de M2.
 * Ningún componente visual importa este archivo: lo consumen exclusivamente
 * assets.adapter.ts y qr-public.adapter.ts. Se elimina al pasar a REAL_API.
 * Catálogo de categorías: database/migrations/003_activos.sql (RF-011).
 */
import type {
  ActivoDetalleDTO,
  CategoriaDTO,
  CondicionTecnica,
  Disponibilidad,
  EsquemaAtributosDTO,
  EspecificacionesTecnicas,
  EventoHistorialDTO,
  LaboratorioDTO,
  MantenimientoDTO,
  PuestoDTO,
  SituacionPatrimonial,
  TipoLaboratorio
} from './assets.types';

export const CATEGORIAS: CategoriaDTO[] = [
  { codigo: 'COMPUTADORA', nombre: 'Computadoras', requiere_serie: true },
  { codigo: 'LAPTOP', nombre: 'Laptops', requiere_serie: true },
  { codigo: 'SERVIDOR', nombre: 'Servidores', requiere_serie: true },
  { codigo: 'MONITOR', nombre: 'Monitores', requiere_serie: false },
  { codigo: 'PROYECTOR', nombre: 'Proyectores', requiere_serie: true },
  { codigo: 'SWITCH', nombre: 'Switches', requiere_serie: true },
  { codigo: 'ROUTER', nombre: 'Routers', requiere_serie: true },
  { codigo: 'ACCESS_POINT', nombre: 'Access Points', requiere_serie: true },
  { codigo: 'IMPRESORA', nombre: 'Impresoras', requiere_serie: false },
  { codigo: 'UPS', nombre: 'Sistemas UPS', requiere_serie: false },
  { codigo: 'IOT', nombre: 'Dispositivos IoT', requiere_serie: false },
  { codigo: 'PERIFERICO', nombre: 'Periféricos', requiere_serie: false }
];

export const LABORATORIOS: LaboratorioDTO[] = [
  { id: '6f1c2a10-0001-4a1b-9c01-000000000001', codigo_sala: 'LAB-IS-101', nombre_lab: 'Laboratorio de Ingeniería de Software I', pabellon: 'Pabellón E — Ingeniería de Sistemas', piso: 1, tipo_laboratorio: 'COMPUTO' },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000002', codigo_sala: 'LAB-IS-204', nombre_lab: 'Laboratorio de Redes y Telecomunicaciones', pabellon: 'Pabellón E — Ingeniería de Sistemas', piso: 2, tipo_laboratorio: 'COMPUTO' },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000003', codigo_sala: 'LAB-BIO-110', nombre_lab: 'Laboratorio de Biología Molecular y Biotecnología Aplicada', pabellon: 'Pabellón B — Ciencias Biológicas', piso: 1, tipo_laboratorio: 'BIOMEDICO' },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000004', codigo_sala: 'LAB-QUI-301', nombre_lab: 'Laboratorio de Química Analítica', pabellon: 'Pabellón Q — Ingeniería Química', piso: 3, tipo_laboratorio: 'QUIMICA' },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000005', codigo_sala: 'LAB-FIS-105', nombre_lab: 'Laboratorio de Física General', pabellon: 'Pabellón F — Ciencias Físico-Matemáticas', piso: 1, tipo_laboratorio: 'FISICA' },
  { id: '6f1c2a10-0001-4a1b-9c01-000000000006', codigo_sala: 'LAB-CIV-002', nombre_lab: 'Laboratorio de Mecánica de Suelos y Ensayo de Materiales', pabellon: 'Pabellón C — Ingeniería Civil', piso: 0, tipo_laboratorio: 'CIVIL' }
];

export const PUESTOS: PuestoDTO[] = LABORATORIOS.flatMap((lab, li) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: `7a2d3b20-${String(li + 1).padStart(4, '0')}-4c2d-8d02-${String(i + 1).padStart(12, '0')}`,
    laboratorio_id: lab.id,
    codigo_puesto: `P-${String(i + 1).padStart(2, '0')}`
  }))
);

const ESQUEMA_BASE: Record<TipoLaboratorio, EsquemaAtributosDTO['atributos']> = {
  COMPUTO: [
    { clave: 'procesador', etiqueta: 'Procesador', tipo: 'texto', requerido: true },
    { clave: 'ram_gb', etiqueta: 'Memoria RAM', tipo: 'numero', requerido: true, unidad: 'GB', minimo: 1, maximo: 1024 },
    { clave: 'almacenamiento_gb', etiqueta: 'Almacenamiento', tipo: 'numero', requerido: true, unidad: 'GB', minimo: 16, maximo: 65536 },
    { clave: 'tipo_almacenamiento', etiqueta: 'Tipo de almacenamiento', tipo: 'opcion', requerido: true, opciones: ['SSD', 'HDD', 'NVME'] },
    { clave: 'direccion_mac', etiqueta: 'Dirección MAC', tipo: 'texto', requerido: false, patron: '^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$', mensaje_patron: 'Formato AA:BB:CC:DD:EE:FF', sensible: true },
    { clave: 'direccion_ip', etiqueta: 'Dirección IP', tipo: 'texto', requerido: false, patron: '^((25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(25[0-5]|2[0-4]\\d|1?\\d?\\d)$', mensaje_patron: 'IPv4 válida, p. ej. 10.20.1.15', sensible: true }
  ],
  BIOMEDICO: [
    { clave: 'rango_medicion', etiqueta: 'Rango de medición', tipo: 'texto', requerido: true },
    { clave: 'requiere_calibracion', etiqueta: 'Requiere calibración', tipo: 'opcion', requerido: true, opciones: ['SI', 'NO'] },
    { clave: 'potencia_w', etiqueta: 'Potencia', tipo: 'numero', requerido: false, unidad: 'W', minimo: 0, maximo: 20000 }
  ],
  QUIMICA: [
    { clave: 'material', etiqueta: 'Material de construcción', tipo: 'texto', requerido: true },
    { clave: 'capacidad_ml', etiqueta: 'Capacidad', tipo: 'numero', requerido: false, unidad: 'mL', minimo: 0, maximo: 100000 },
    { clave: 'clase_riesgo', etiqueta: 'Clase de riesgo', tipo: 'opcion', requerido: true, opciones: ['BAJO', 'MEDIO', 'ALTO'] }
  ],
  FISICA: [
    { clave: 'magnitud', etiqueta: 'Magnitud medida', tipo: 'texto', requerido: true },
    { clave: 'resolucion', etiqueta: 'Resolución', tipo: 'texto', requerido: false }
  ],
  CIVIL: [
    { clave: 'capacidad_kn', etiqueta: 'Capacidad de carga', tipo: 'numero', requerido: true, unidad: 'kN', minimo: 0, maximo: 5000 },
    { clave: 'norma_ensayo', etiqueta: 'Norma de ensayo', tipo: 'texto', requerido: false }
  ]
};

export const ESQUEMAS: EsquemaAtributosDTO[] = (Object.keys(ESQUEMA_BASE) as TipoLaboratorio[]).map(
  (tipo, i) => ({
    id: `8b3e4c30-0000-4e3f-9e03-${String(i + 1).padStart(12, '0')}`,
    tipo_laboratorio: tipo,
    version_esquema: 1,
    atributos: ESQUEMA_BASE[tipo]
  })
);

const MARCAS: Record<string, [string, string][]> = {
  COMPUTADORA: [['Lenovo', 'ThinkCentre M70q Gen 4'], ['HP', 'ProDesk 400 G9 SFF'], ['Dell', 'OptiPlex 7010 Micro']],
  LAPTOP: [['Lenovo', 'ThinkPad E14 Gen 5'], ['HP', 'ProBook 450 G10']],
  SERVIDOR: [['Dell', 'PowerEdge R650xs'], ['HPE', 'ProLiant DL380 Gen11']],
  MONITOR: [['LG', '24MK430H'], ['Samsung', 'S24C310EAL']],
  PROYECTOR: [['Epson', 'PowerLite E20'], ['ViewSonic', 'PA503W']],
  SWITCH: [['Cisco', 'Catalyst 9200L-24T-4G'], ['TP-Link', 'TL-SG3428']],
  ROUTER: [['MikroTik', 'RB4011iGS+RM'], ['Cisco', 'ISR 1121-8P']],
  ACCESS_POINT: [['Ubiquiti', 'UniFi U6 Pro'], ['TP-Link', 'EAP650']],
  IMPRESORA: [['Epson', 'EcoTank L6270'], ['HP', 'LaserJet Pro M404dn']],
  UPS: [['APC', 'Smart-UPS SMT1500RMI2U'], ['Forza', 'FDC-2002T']],
  IOT: [['Raspberry Pi', '4 Model B 8GB'], ['Arduino', 'Opta WiFi']],
  PERIFERICO: [['Logitech', 'MK270 Combo inalámbrico'], ['Genius', 'Scanner ColorPage-HR8']]
};

const CONDICIONES: CondicionTecnica[] = ['OPERATIVO', 'OPERATIVO', 'OPERATIVO', 'OPERATIVO', 'EN_FALLA', 'EN_MANTENIMIENTO'];
const DISPONIBILIDADES: Disponibilidad[] = ['DISPONIBLE', 'DISPONIBLE', 'DISPONIBLE', 'PRESTADO', 'EN_TRASLADO'];
const SITUACIONES: SituacionPatrimonial[] = ['ACTIVO', 'ACTIVO', 'ACTIVO', 'ACTIVO', 'ACTIVO', 'ACTIVO', 'BAJA_EN_TRAMITE', 'DE_BAJA'];

const CUSTODIOS = ['Mg. Rosa Quispe Huamán', 'Ing. Julio Cárdenas Prado', 'Dr. Andrés Palomino Rojas', 'Lic. Carmen Vílchez Soto'];

function specsFor(tipo: TipoLaboratorio, seed: number): EspecificacionesTecnicas {
  switch (tipo) {
    case 'COMPUTO':
      return {
        procesador: seed % 2 ? 'Intel Core i5-13500' : 'AMD Ryzen 5 PRO 7530U',
        ram_gb: [8, 16, 32][seed % 3],
        almacenamiento_gb: [256, 512, 1024][seed % 3],
        tipo_almacenamiento: ['SSD', 'NVME', 'HDD'][seed % 3],
        direccion_mac: `3C:52:82:${(seed % 256).toString(16).padStart(2, '0').toUpperCase()}:1A:${((seed * 7) % 256).toString(16).padStart(2, '0').toUpperCase()}`,
        direccion_ip: `10.20.${(seed % 8) + 1}.${(seed % 200) + 10}`
      };
    case 'BIOMEDICO':
      return { rango_medicion: '0.1 – 1000 µL', requiere_calibracion: 'SI', potencia_w: 450 };
    case 'QUIMICA':
      return { material: 'Vidrio borosilicato', capacidad_ml: 500, clase_riesgo: 'MEDIO' };
    case 'FISICA':
      return { magnitud: 'Tensión eléctrica', resolucion: '0.01 V' };
    case 'CIVIL':
      return { capacidad_kn: 1000, norma_ensayo: 'NTP 339.034' };
  }
}

function isoDaysAgo(days: number): string {
  return new Date(Date.UTC(2026, 10, 20) - days * 86_400_000).toISOString();
}

function buildAsset(i: number): ActivoDetalleDTO {
  const cat = CATEGORIAS[i % CATEGORIAS.length];
  const lab = LABORATORIOS[i % LABORATORIOS.length];
  const puestosLab = PUESTOS.filter((p) => p.laboratorio_id === lab.id);
  const puesto = i % 4 === 0 ? null : puestosLab[i % puestosLab.length];
  const [marca, modelo] = MARCAS[cat.codigo][i % MARCAS[cat.codigo].length];
  const esquema = ESQUEMAS.find((e) => e.tipo_laboratorio === lab.tipo_laboratorio)!;
  const situacion = SITUACIONES[i % SITUACIONES.length];
  const condicion = situacion === 'DE_BAJA' ? 'EN_FALLA' : CONDICIONES[i % CONDICIONES.length];
  const disponibilidad = situacion === 'DE_BAJA' ? 'DISPONIBLE' : DISPONIBILIDADES[(i * 3) % DISPONIBILIDADES.length];
  const seq = String(i + 1).padStart(5, '0');
  return {
    id: `5e0a1b00-${String(i + 1).padStart(4, '0')}-4a00-8a00-${String(i + 1).padStart(12, '0')}`,
    codigo_institucional: `UNSCH-${lab.codigo_sala.split('-')[1]}-${seq}`,
    codigo_patrimonial_sbn: i % 3 === 0 ? null : `74089950${String(1000 + i).slice(-4)}`,
    categoria: cat.codigo,
    categoria_nombre: cat.nombre,
    marca,
    modelo,
    numero_serie: cat.requiere_serie || i % 2 ? `SN${(48213 + i * 97).toString(36).toUpperCase()}${seq}` : null,
    condicion_tecnica: condicion,
    disponibilidad,
    situacion_patrimonial: situacion,
    laboratorio_id: lab.id,
    nombre_lab: lab.nombre_lab,
    codigo_sala: lab.codigo_sala,
    pabellon: lab.pabellon,
    puesto_id: puesto?.id ?? null,
    codigo_puesto: puesto?.codigo_puesto ?? null,
    posicion_fisica: puesto ? `Fila ${(i % 3) + 1}, columna ${(i % 4) + 1}` : 'Gabinete de equipos',
    responsable_custodio_nombre: CUSTODIOS[i % CUSTODIOS.length],
    tipo_laboratorio: lab.tipo_laboratorio,
    esquema_atributos_id: esquema.id,
    esquema_version: esquema.version_esquema,
    especificaciones_tecnicas: specsFor(lab.tipo_laboratorio, i),
    notas_internas: i % 5 === 0 ? 'Equipo asignado a prácticas de la asignatura IS-488. Revisar ventiladores en cada preventivo.' : null,
    fecha_adquisicion: isoDaysAgo(400 + i * 11).slice(0, 10),
    garantia_hasta: isoDaysAgo(-200 + i * 5).slice(0, 10),
    token_publico_qr: `qr${(918273 + i * 7919).toString(36)}${seq}`,
    version: 1 + (i % 4),
    actualizado_en: isoDaysAgo(i % 90),
    valor_adquisicion: 1200 + ((i * 137) % 9800),
    vida_util_anios: [4, 5, 8, 10][i % 4]
  };
}

/** Tabla `activos` simulada (mutable durante la sesión del navegador). */
export const ACTIVOS: ActivoDetalleDTO[] = Array.from({ length: 137 }, (_, i) => buildAsset(i));

export function historialPara(activo: ActivoDetalleDTO): EventoHistorialDTO[] {
  const base = Date.parse(activo.fecha_adquisicion ?? '2024-01-01');
  const day = 86_400_000;
  const eventos: EventoHistorialDTO[] = [
    { id: `${activo.id}-h1`, tipo: 'ALTA', fecha: new Date(base).toISOString(), actor: 'Ing. Julio Cárdenas Prado', descripcion: 'Alta patrimonial del bien en el sistema.', valor_previo: null, valor_nuevo: activo.codigo_institucional },
    { id: `${activo.id}-h2`, tipo: 'CUSTODIA', fecha: new Date(base + 3 * day).toISOString(), actor: 'Unidad de Control Patrimonial', descripcion: 'Asignación de responsable custodio.', valor_previo: null, valor_nuevo: activo.responsable_custodio_nombre },
    { id: `${activo.id}-h3`, tipo: 'TRASLADO', fecha: new Date(base + 120 * day).toISOString(), actor: 'Mg. Rosa Quispe Huamán', descripcion: 'Traslado aplicado entre laboratorios (RF-042).', valor_previo: 'LAB-IS-204', valor_nuevo: activo.codigo_sala }
  ];
  if (activo.condicion_tecnica !== 'OPERATIVO') {
    eventos.push({ id: `${activo.id}-h4`, tipo: 'CAMBIO_ESTADO', fecha: activo.actualizado_en, actor: 'Sistema (incidencia registrada)', descripcion: 'Cambio de condición técnica.', valor_previo: 'OPERATIVO', valor_nuevo: activo.condicion_tecnica });
  }
  return eventos.sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
}

export function mantenimientosPara(activo: ActivoDetalleDTO): MantenimientoDTO[] {
  const n = Number.parseInt(activo.id.slice(-3), 10) % 7;
  const estados: MantenimientoDTO['estado'][] = ['CERRADA', 'RESUELTA', 'EN_ATENCION', 'CERRADA', 'CANCELADA', 'CERRADA', 'REGISTRADA'];
  return Array.from({ length: n * 5 }, (_, i) => ({
    id: `${activo.id}-m${i}`,
    codigo_ticket: `INC-2026-${String(400 + n * 10 + i).padStart(5, '0')}`,
    titulo_falla: i % 3 === 0 ? 'Mantenimiento preventivo semestral programado' : 'Equipo no enciende tras corte eléctrico en el pabellón',
    tipo: i % 3 === 0 ? 'PREVENTIVO' : 'CORRECTIVO',
    estado: estados[i % estados.length],
    fecha: isoDaysAgo(10 + i * 17),
    tecnico: i % 4 === 3 ? null : 'Téc. Wilber Ayala Ccente'
  }));
}
