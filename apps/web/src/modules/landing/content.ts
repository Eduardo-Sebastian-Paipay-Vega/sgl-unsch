/**
 * Contenido del landing público "UNSCH Labs".
 *
 * Todo el texto es propio y está redactado a partir de ABOUT.md (módulos M1–M6,
 * modalidades de despliegue y marco normativo). Ningún texto, logo ni recurso
 * proviene del sitio de referencia: solo se replicó su composición visual.
 *
 * Coordenadas (x, y, w) de la escena hero en el sistema de 1440 px de ancho
 * medido en la referencia (ver docs/reference-audit.md §1 y §4).
 */

/** Marca pública del landing (logotipo en scr/logos/unsch labs.png). */
export const LANDING_BRAND = 'unsch labs';

export type ScreenKind =
  | 'dashboard'
  | 'qr'
  | 'seats'
  | 'tickets'
  | 'chart'
  | 'kardex'
  | 'scan';

export interface HeroWindow {
  id: string;
  caption: string;
  screen: ScreenKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Ventanas flotantes del hero (posiciones medidas en la referencia, contenido propio). */
export const HERO_WINDOWS: HeroWindow[] = [
  { id: 'w1', caption: 'inventario-qr.mov', screen: 'qr', x: 527, y: 25, w: 182, h: 135 },
  { id: 'w2', caption: 'aforo-sala-l3.mov', screen: 'seats', x: 996, y: 62, w: 250, h: 152 },
  { id: 'w3', caption: 'escaneo-en-aula.mov', screen: 'scan', x: 125, y: 75, w: 123, h: 239 },
  { id: 'w4', caption: 'tickets-otic.mov', screen: 'tickets', x: 1262, y: 378, w: 147, h: 282 },
  { id: 'w5', caption: 'kardex-reactivos.mov', screen: 'kardex', x: 38, y: 405, w: 222, h: 157 }
];

export interface HeroKaomoji {
  text: string;
  x: number;
  y: number;
  size: number;
  rotate: number;
}

/** Kaomojis tipográficos (texto genérico, no protegido). */
export const HERO_KAOMOJI: HeroKaomoji[] = [
  { text: '^ ω ^', x: 381, y: 118, size: 20, rotate: -8 },
  { text: '{ ^-^ }', x: 1182, y: 388, size: 20, rotate: 7 },
  { text: '(¬_¬)', x: 287, y: 458, size: 13, rotate: -7.7 },
  { text: '¯\\_(ツ)_/¯', x: 867, y: 77, size: 14, rotate: -7.7 }
];

export const NAV_LINKS = [
  { href: '#modulos', label: 'módulos' },
  { href: '#impacto', label: 'impacto' },
  { href: '#testimonios', label: 'testimonios' },
  { href: '#faq', label: 'preguntas' },
  { href: '/laboratorios', label: 'laboratorios' }
];

export interface Feature {
  id: string;
  title: string;
  description: string;
  windowTitle: string;
  screen: ScreenKind;
  align: 'left' | 'right';
}

export const FEATURES: Feature[] = [
  {
    id: 'f1',
    title: 'inventario con código qr',
    description:
      'del microscopio a la pc del aula 204: escaneas el qr y ves estado, custodio, código patrimonial y mantenimientos.',
    windowTitle: 'Inventario patrimonial',
    screen: 'qr',
    align: 'left'
  },
  {
    id: 'f2',
    title: 'reporta fallas en segundos',
    description:
      'si un puesto no enciende, el docente lo reporta desde el aula y otic recibe el ticket con su sla.',
    windowTitle: 'Mesa de ayuda OTIC',
    screen: 'tickets',
    align: 'right'
  },
  {
    id: 'f3',
    title: 'evidencia para acreditar',
    description:
      'horas de uso, aforo y bitácoras se consolidan solas en reportes para sunedu e icacit. sin hojas de cálculo.',
    windowTitle: 'Analítica y acreditación',
    screen: 'chart',
    align: 'left'
  }
];

export const MANIFESTO = {
  label: 'la visión',
  windowTitle: 'notas',
  paragraphs: [
    { text: 'tenemos laboratorios increíbles, pero pocos saben qué equipos hay y en qué estado.' },
    { text: 'creemos que es un problema de información, no de presupuesto.' },
    {
      before: 'queremos reunir inventario, tickets y aforo en un solo lugar para ',
      ink: 'dejar atrás el papeleo y las hojas de cálculo sueltas.',
      after: ''
    },
    { text: 'construimos el sistema que la universidad pública merece.' },
    { text: 'es una versión temprana. pruébalo y cuéntanos qué te falta.' }
  ],
  signName: 'equipo sgl,',
  signRole: 'unsch · is-488'
};

export interface Testimonial {
  name: string;
  handle: string;
  text: string;
  time: string;
  reposts?: number;
  likes?: number;
  tint: string; // color rgb "r, g, b" de la barra de título
  avatar: string; // color del avatar de iniciales
}

/** Testimonios ILUSTRATIVOS (roles genéricos, sin personas reales). */
export const TESTIMONIALS: Testimonial[][] = [
  [
    { name: 'jefatura lab. física', handle: '@lab.fisica', text: 'por fin sabemos quién tiene el osciloscopio.', time: '14/10/26, 10:22 a. m.', reposts: 12, likes: 87, tint: '52, 199, 89', avatar: '#2f8f5b' },
    { name: 'técnico otic', handle: '@otic.soporte', text: 'los tickets llegan con el código del puesto y una foto. atendemos el doble.', time: '02/10/26, 3:21 p. m.', reposts: 4, likes: 54, tint: '0, 195, 208', avatar: '#0f7c86' },
    { name: 'docente de redes', handle: '@docente.redes', text: 'reservé la sala l3 desde el celular.', time: '30/09/26, 6:12 p. m.', likes: 14, tint: '255, 102, 102', avatar: '#a33b3b' }
  ],
  [
    { name: 'escuela de sistemas', handle: '@ep.sistemas', text: 'el reporte de horas de uso para icacit salió en un clic. antes era una semana.', time: '21/09/26, 6:12 p. m.', likes: 151, tint: '0, 136, 255', avatar: '#1f5fa8' },
    { name: 'decanatura', handle: '@decanatura.fiq', text: 'el tablero de disponibilidad es lo primero que reviso en la mañana.', time: '18/09/26, 1:51 p. m.', reposts: 19, likes: 126, tint: '255, 141, 40', avatar: '#b0601c' },
    { name: 'delegado estudiantil', handle: '@delegado.ing', text: 'ahora vemos qué puestos están libres antes de subir al laboratorio.', time: '15/09/26, 8:01 p. m.', reposts: 28, tint: '0, 200, 179', avatar: '#0d8a7c' }
  ],
  [
    { name: 'lab. de química', handle: '@lab.quimica', text: 'kardex de reactivos y hojas msds juntos 👀', time: '12/09/26, 2:12 p. m.', reposts: 4, likes: 102, tint: '255, 102, 102', avatar: '#8a2f2f' },
    { name: 'control patrimonial', handle: '@patrimonio', text: 'la conciliación con el catálogo del mef dejó de ser una pesadilla.', time: '06/09/26, 5:46 p. m.', likes: 38, tint: '255, 204, 0', avatar: '#9a7a00' },
    { name: 'investigador', handle: '@inv.biotec', text: 'pude separar turno nocturno para mis cultivos sin mandar tres correos.', time: '25/08/26, 11:39 p. m.', likes: 30, tint: '52, 199, 89', avatar: '#2f8f5b' }
  ]
];

export type Era = 'antes' | 'despues';

export interface ImpactCard {
  id: 'inventario' | 'soporte' | 'acreditacion';
  name: string;
  tagline: string;
  who: string;
  /** Valor grande y nota por estado del selector. */
  value: Record<Era, string>;
  note: Record<Era, string>;
  /** Insignia junto al valor (solo en "con unsch labs"). */
  tag?: string;
  points: Record<Era, string[]>;
  cta: string;
  ctaHref: string;
  featured?: boolean;
  badge?: string;
}

/**
 * Antes y después (PRESENTACION_PROYECTO.md §2 y criterio de éxito §6).
 * "con unsch labs" describe el alcance funcional diseñado, no métricas medidas.
 */
export const IMPACT: ImpactCard[] = [
  {
    id: 'inventario',
    name: 'inventario',
    tagline: 'qué hay y dónde está.',
    who: 'para técnicos y control patrimonial',
    value: { antes: '?', despues: '1 qr' },
    note: { antes: 'equipos sin código ni ubicación', despues: 'por activo, con código patrimonial' },
    tag: 'directiva mef',
    points: {
      antes: ['inventario en hojas sueltas', 'lo físico no cuadra con lo contable', 'traslados sin registro', 'bajas sin trazabilidad', 'garantías que nadie recuerda'],
      despues: ['código patrimonial único', 'conteos físicos con conciliación', 'traslados y bajas en 3 etapas', 'cadena de custodia completa', 'garantías y licencias al día']
    },
    cta: 'ver inventario',
    ctaHref: '/activos'
  },
  {
    id: 'soporte',
    name: 'mesa de ayuda',
    tagline: 'ninguna falla se pierde.',
    who: 'para docentes, estudiantes y otic',
    value: { antes: '0', despues: '24/7' },
    note: { antes: 'fallas con seguimiento y plazo', despues: 'reporte desde el qr del puesto' },
    tag: 'con otic',
    points: {
      antes: ['reportes de palabra o por chat', 'equipos averiados por semanas', 'sin historial de reparaciones', 'prácticas suspendidas sin aviso', 'mantenimiento solo cuando falla'],
      despues: ['ticket al escanear el puesto', 'triaje y prioridad automáticos', 'historial íntegro por equipo', 'plan b si un puesto falla', 'mantenimiento preventivo']
    },
    cta: 'reportar una falla',
    ctaHref: '/incidencias',
    featured: true,
    badge: 'día a día'
  },
  {
    id: 'acreditacion',
    name: 'acreditación',
    tagline: 'evidencia sin perseguir a nadie.',
    who: 'para decanos y directores',
    value: { antes: 'semanas', despues: '1 clic' },
    note: { antes: 'reuniendo evidencia a mano', despues: 'dossier para sunedu, icacit y abet' },
    tag: 'automático',
    points: {
      antes: ['evidencias dispersas en correos', 'indicadores calculados a mano', 'reactivos y msds sin control', 'datos personales sin bitácora', 'auditorías con sorpresas'],
      despues: ['indicadores en tiempo real', 'dossier de acreditación', 'kardex, msds y residuos (ley 29783)', 'bitácora inmutable (ley 29733)', 'reportes en csv y xlsx']
    },
    cta: 'ver indicadores',
    ctaHref: '/analitica'
  }
];

export const FAQS: { q: string; a: string }[] = [
  {
    q: '¿qué es unsch labs?',
    a: 'es el sistema de gestión de laboratorios de la universidad: inventario patrimonial con qr, mesa de ayuda con otic, mantenimiento, aforo de salas y analítica en una sola plataforma web.'
  },
  {
    q: '¿mis datos están protegidos?',
    a: 'sí. el sistema registra quién consulta datos personales y cuándo, según la ley n.º 29733, y la información viaja cifrada. cada universidad controla sus propios datos.'
  },
  {
    q: '¿quiénes pueden ingresar?',
    a: 'docentes, estudiantes, técnicos y autoridades con su correo institucional. cada rol ve solo lo que corresponde a su facultad, escuela o laboratorio.'
  },
  {
    q: '¿qué laboratorios cubre?',
    a: 'cómputo, ciencias básicas y talleres especializados. el inventario admite equipos ti, instrumental científico y reactivos.'
  },
  {
    q: '¿cómo se reporta una falla?',
    a: 'escaneas el qr del puesto o eliges el equipo, describes el problema y otic recibe el ticket con prioridad y tiempo de atención.'
  },
  {
    q: '¿sirve para la acreditación?',
    a: 'sí. genera evidencias de horas de uso, aforo, disponibilidad de estaciones por estudiante y licencias de software vigentes para sunedu e icacit.'
  },
  {
    q: '¿lo puede usar otra universidad?',
    a: 'sí. es marca blanca: nombre, logo y colores se configuran sin tocar el código, en la nube o en servidores propios.'
  },
  {
    q: '¿cómo se implementa?',
    a: 'se empieza con un piloto en los laboratorios la-18 y la-30 y luego se extiende por convenio institucional, en la nube (saas) o en servidores propios de la universidad.'
  },
  {
    q: '¿qué pasa con mis hojas de cálculo actuales?',
    a: 'el inventario existente se puede importar y conciliar con el catálogo patrimonial del mef antes de empezar.'
  },
  {
    q: '¿dónde pido ayuda?',
    a: 'escríbenos al correo de soporte de laboratorios. respondemos en horario académico.'
  }
];
