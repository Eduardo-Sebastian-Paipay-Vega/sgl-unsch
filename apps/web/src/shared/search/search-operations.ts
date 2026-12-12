/**
 * Operaciones concretas que la gente busca, enlazadas a la pantalla donde se hacen. Los roles NO se repiten aquí:
 * se heredan de la pantalla en `navigation.config.ts`, así el buscador nunca ofrece algo que el menú no muestra.
 *
 * Los `pasos` son la fuente de conocimiento "cómo se hace" del asistente de IA (Fase 1 del plan CHG-0007):
 * deben describir solo lo que la pantalla realmente hace.
 */
export interface SearchOperation {
  id: string;
  titulo: string;
  descripcion: string;
  /** Ruta de una pantalla existente en el menú lateral. */
  ruta: string;
  palabrasClave: readonly string[];
  pasos?: readonly string[];
}

export const SEARCH_OPERATIONS: readonly SearchOperation[] = [
  {
    id: 'op-activo-nuevo',
    titulo: 'Registrar un activo nuevo',
    descripcion: 'Da de alta un equipo o bien de laboratorio con su código patrimonial.',
    ruta: '/activos/nuevo',
    palabrasClave: ['crear activo', 'agregar equipo', 'alta de bien', 'computadora', 'sbn', 'patrimonio'],
    pasos: [
      'Abre Activos TI → Nuevo Activo (pantalla «Registrar nuevo activo»).',
      'En «Identidad del bien» escribe el código institucional y, si lo tiene, el código patrimonial SBN.',
      'En «Categoría» elige la clasificación oficial del bien.',
      'En «Ubicación física» elige la sala y el puesto de trabajo.',
      'En «Datos patrimoniales» indica la fecha de adquisición y completa las «Especificaciones técnicas» que pide el tipo de laboratorio.',
      'Pulsa «Guardar y Registrar Activo». El estado inicial lo asigna el sistema y no se puede editar.'
    ]
  },
  {
    id: 'op-activos-importar',
    titulo: 'Importar activos desde un archivo CSV',
    descripcion: 'Carga muchos activos de una vez con revisión previa fila por fila.',
    ruta: '/activos/importar',
    palabrasClave: ['carga masiva', 'subir excel', 'csv', 'lote', 'importar inventario'],
    pasos: [
      'Abre Activos TI → Importar Lote y sube el archivo CSV.',
      'El sistema revisa cada fila sin guardar nada y muestra los errores con su fila y columna.',
      'Corrige el archivo y vuelve a subirlo hasta que no haya errores.',
      'Confirma el lote antes de que venza (15 minutos): se guardan todos los activos o ninguno.'
    ]
  },
  {
    id: 'op-activos-buscar',
    titulo: 'Consultar o buscar un activo',
    descripcion: 'Busca equipos por código, serie, marca o laboratorio y revisa su ficha.',
    ruta: '/activos',
    palabrasClave: ['catálogo', 'inventario', 'serie', 'equipo', 'ficha técnica', 'buscar equipo']
  },
  {
    id: 'op-activos-baja',
    titulo: 'Trasladar o dar de baja un activo',
    descripcion: 'Registra movimientos entre laboratorios y bajas patrimoniales.',
    ruta: '/activos/movimientos',
    palabrasClave: ['baja', 'traslado', 'mover equipo', 'transferir', 'retirar activo'],
    pasos: [
      'Abre Activos TI → Movimientos y Bajas y pulsa «Registrar movimiento».',
      'Elige el tipo: Traslado, Solicitud de baja o Préstamo externo, y selecciona el activo.',
      'Traslado: indica el laboratorio de destino y el motivo. Préstamo externo: indica la entidad prestataria y la devolución prevista. Solicitud de baja: indica el motivo y adjunta el documento de sustento (PDF).',
      'Envía la solicitud: el movimiento aparece en la lista y sigue un trámite de aprobación y, en los traslados, de recepción.',
      'Para seguir un trámite usa las pestañas por tipo y los filtros de estado (por ejemplo Pendiente de aprobación, Pendiente de recepción, Aplicado, Rechazado, Cancelado).'
    ]
  },
  {
    id: 'op-conciliacion',
    titulo: 'Conciliar el inventario con el registro patrimonial',
    descripcion: 'Compara lo que hay en el sistema con el padrón patrimonial.',
    ruta: '/activos/conciliacion',
    palabrasClave: ['conciliación', 'patrimonial', 'diferencias', 'sbn', 'control patrimonial']
  },
  {
    id: 'op-inventario-movil',
    titulo: 'Tomar inventario con el celular',
    descripcion: 'Verifica equipos en el laboratorio escaneando su código QR.',
    ruta: '/inventario-movil',
    palabrasClave: ['qr', 'escanear', 'verificación', 'toma de inventario', 'móvil']
  },
  {
    id: 'op-insumos',
    titulo: 'Controlar insumos y reactivos',
    descripcion: 'Consulta existencias, movimientos del kardex y fichas de seguridad.',
    ruta: '/insumos',
    palabrasClave: ['reactivos', 'kardex', 'stock', 'sustancias', 'msds', 'consumibles']
  },
  {
    id: 'op-licencias',
    titulo: 'Revisar licencias de software y contratos',
    descripcion: 'Controla cupos, vencimientos y asignación de licencias.',
    ruta: '/contratos-licencias',
    palabrasClave: ['licencia', 'software', 'cupos', 'vencimiento', 'contrato']
  },
  {
    id: 'op-incidencia',
    titulo: 'Atender o dar seguimiento a una incidencia',
    descripcion: 'Revisa los reportes de falla, asigna técnico y avanza su estado hasta cerrarla.',
    ruta: '/incidencias',
    palabrasClave: ['falla', 'avería', 'reporte', 'ticket', 'mesa de ayuda', 'problema', 'soporte'],
    pasos: [
      'Abre Soporte y Operaciones → Mesa de Incidencias (Bandeja de Incidencias).',
      'Para reportar una falla pulsa «Registrar Incidencia» y completa activo patrimonial afectado, laboratorio, categoría de falla, severidad, título y descripción técnica con los síntomas; luego «Registrar incidencia».',
      'Para dar seguimiento, ubícala con el buscador o los filtros (estado, prioridad, categoría, laboratorio) y ábrela.',
      'La incidencia avanza por los estados Registrada → Asignada → En diagnóstico → En atención → Resuelta → Cerrada; también puede quedar Cancelada con su motivo.'
    ]
  },
  {
    id: 'op-mantenimiento',
    titulo: 'Programar o registrar un mantenimiento',
    descripcion: 'Planifica mantenimientos preventivos y correctivos de los equipos.',
    ruta: '/mantenimientos',
    palabrasClave: ['preventivo', 'correctivo', 'calendario', 'reparación', 'servicio técnico']
  },
  {
    id: 'op-sst',
    titulo: 'Registrar un evento de seguridad (SST)',
    descripcion: 'Gestiona incidentes, riesgos y condiciones de seguridad del laboratorio.',
    ruta: '/sst',
    palabrasClave: ['accidente', 'riesgo', 'seguridad laboral', 'epp', 'emergencia']
  },
  {
    id: 'op-prestamo',
    titulo: 'Prestar o recibir instrumental',
    descripcion: 'Controla préstamos y devoluciones de instrumental de laboratorio.',
    ruta: '/prestamos-instrumental',
    palabrasClave: ['préstamo', 'devolución', 'herramienta', 'instrumento']
  },
  {
    id: 'op-metrologia',
    titulo: 'Controlar la calibración de instrumentos',
    descripcion: 'Seguimiento de calibraciones y certificados de metrología.',
    ruta: '/metrologia',
    palabrasClave: ['calibración', 'certificado', 'patrón', 'vencimiento de calibración']
  },
  {
    id: 'op-repuestos',
    titulo: 'Consultar el almacén de repuestos',
    descripcion: 'Existencias, entradas y salidas de repuestos y stock mínimo.',
    ruta: '/almacen-repuestos',
    palabrasClave: ['repuesto', 'stock mínimo', 'almacén', 'piezas']
  },
  {
    id: 'op-base-conocimientos',
    titulo: 'Consultar la base de conocimientos',
    descripcion: 'Artículos de ayuda y soluciones a problemas frecuentes.',
    ruta: '/base-conocimientos',
    palabrasClave: ['ayuda', 'manual', 'guía', 'faq', 'preguntas frecuentes', 'solución']
  },
  {
    id: 'op-reservas',
    titulo: 'Reservar un laboratorio en un horario',
    descripcion: 'Agenda y consulta reservas horarias de los laboratorios.',
    ruta: '/reservas',
    palabrasClave: ['reserva', 'horario', 'agendar', 'calendario', 'disponibilidad']
  },
  {
    id: 'op-practicas',
    titulo: 'Gestionar prácticas de laboratorio',
    descripcion: 'Planifica las prácticas de los cursos y sus requerimientos.',
    ruta: '/practicas',
    palabrasClave: ['práctica', 'curso', 'guía de laboratorio', 'docente']
  },
  {
    id: 'op-open-lab',
    titulo: 'Gestionar el uso libre del laboratorio (Open Lab)',
    descripcion: 'Controla el acceso y uso libre de los laboratorios.',
    ruta: '/open-lab',
    palabrasClave: ['uso libre', 'acceso libre', 'open lab']
  },
  {
    id: 'op-bitacora',
    titulo: 'Registrar en la bitácora de investigación',
    descripcion: 'Anota el uso de equipos y laboratorios en proyectos de investigación.',
    ruta: '/bitacora-investigacion',
    palabrasClave: ['bitácora', 'investigación', 'proyecto', 'tesis']
  },
  {
    id: 'op-kpis',
    titulo: 'Ver indicadores y estadísticas',
    descripcion: 'Tablero con indicadores de activos, incidencias y uso.',
    ruta: '/analitica',
    palabrasClave: ['kpi', 'dashboard', 'gráficos', 'estadística', 'indicadores']
  },
  {
    id: 'op-sunedu',
    titulo: 'Generar reportes para SUNEDU',
    descripcion: 'Reportes de evidencia para el licenciamiento institucional.',
    ruta: '/reportes',
    palabrasClave: ['sunedu', 'licenciamiento', 'reporte', 'exportar', 'evidencia']
  },
  {
    id: 'op-icacit',
    titulo: 'Preparar la evidencia de acreditación ICACIT',
    descripcion: 'Reúne evidencia y dossier para la acreditación.',
    ruta: '/acreditacion',
    palabrasClave: ['icacit', 'acreditación', 'dossier', 'evidencia']
  },
  {
    id: 'op-ambiental',
    titulo: 'Revisar temperatura y condiciones ambientales',
    descripcion: 'Monitoreo de temperatura y humedad de los espacios.',
    ruta: '/monitoreo-ambiental',
    palabrasClave: ['temperatura', 'humedad', 'sensor', 'cadena de frío', 'alerta']
  },
  {
    id: 'op-laboratorios',
    titulo: 'Ver laboratorios, estaciones y mapa',
    descripcion: 'Listado de laboratorios con sus estaciones de trabajo y mapa 2D.',
    ruta: '/laboratorios',
    palabrasClave: ['sala', 'estación', 'mapa', 'aula']
  },
  {
    id: 'op-usuario-nuevo',
    titulo: 'Crear un usuario y asignarle un rol',
    descripcion: 'Registra un operador institucional con su rol y ámbito.',
    ruta: '/usuarios',
    palabrasClave: ['nuevo usuario', 'operador', 'cuenta', 'rol', 'permisos', 'contraseña inicial'],
    pasos: [
      'Abre Gobernanza → Usuarios y Roles y pulsa Registrar operador.',
      'Escribe nombres, correo @unsch.edu.pe y, si tiene, el DNI.',
      'Define la contraseña inicial (mínimo 8 caracteres) y elige el rol.',
      'Si el rol no es ADMIN, elige las facultades o laboratorios que podrá gestionar.',
      'Guarda: la persona ya puede iniciar sesión.'
    ]
  },
  {
    id: 'op-usuario-reset',
    titulo: 'Restablecer la contraseña de un usuario',
    descripcion: 'Envía un enlace temporal de restablecimiento al correo del usuario.',
    ruta: '/usuarios',
    palabrasClave: ['olvidó contraseña', 'resetear', 'clave', 'bloqueado', 'suspender cuenta'],
    pasos: [
      'Abre Gobernanza → Usuarios y Roles y ubica a la persona.',
      'Pulsa el icono de llave (Resetear contraseña) y confirma.',
      'Se envía un enlace temporal a su correo y se cierran sus sesiones activas.'
    ]
  },
  {
    id: 'op-organizacion',
    titulo: 'Administrar facultades y laboratorios',
    descripcion: 'Estructura organizacional: facultades, escuelas y laboratorios.',
    ruta: '/organizacion',
    palabrasClave: ['facultad', 'escuela', 'estructura', 'jerarquía', 'laboratorio nuevo']
  },
  {
    id: 'op-portal-imagenes',
    titulo: 'Cambiar las imágenes del portal público',
    descripcion: 'Gestiona el carrusel de portada, las capturas, el logotipo y el patrón.',
    ruta: '/imagenes-portal',
    palabrasClave: ['carrusel', 'portada', 'hero', 'landing', 'logo', 'banner']
  },
  {
    id: 'op-auditoria',
    titulo: 'Revisar quién hizo qué (auditoría)',
    descripcion: 'Pistas de auditoría y registros de acciones del sistema.',
    ruta: '/auditoria',
    palabrasClave: ['logs', 'bitácora de sistema', 'trazabilidad', 'historial', 'acciones']
  },
  {
    id: 'op-consistencia',
    titulo: 'Verificar la integridad de la auditoría',
    descripcion: 'Comprueba que la cadena de registros de auditoría no fue alterada.',
    ruta: '/auditoria/consistencia',
    palabrasClave: ['integridad', 'cadena', 'hash', 'consistencia']
  }
];
