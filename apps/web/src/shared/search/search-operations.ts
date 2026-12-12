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
    palabrasClave: ['catálogo', 'inventario', 'serie', 'equipo', 'ficha técnica', 'buscar equipo'],
    pasos: [
      'Abre Activos y Espacios → Activos TI → Catálogo de Activos (Inventario General de Activos).',
      'Busca por código, serie, marca o laboratorio y filtra la lista.',
      'Abre un activo para ver su ficha. Con la selección puedes usar «Exportar seleccionados»; «Nuevo Activo» e «Importar» llevan a esas operaciones.'
    ]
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
    palabrasClave: ['conciliación', 'patrimonial', 'diferencias', 'sbn', 'control patrimonial'],
    pasos: [
      'Abre Activos TI → Conciliación (solo ADMIN) y elige el periodo y el ámbito (institucional o un laboratorio).',
      'Revisa el balance patrimonial físico frente al contable y la lista de diferencias, con el estado de cada bien: Conciliado, Faltante, Sobrante o Desubicado.',
      'Para cargar lo contado en el laboratorio usa «Importar conteo físico».',
      'Abre una diferencia para ver su detalle (código institucional, código SBN, laboratorio esperado y hallado).',
      'Para formalizar el cierre usa «Suscribir acta de conciliación MEF».'
    ]
  },
  {
    id: 'op-inventario-movil',
    titulo: 'Tomar inventario con el celular',
    descripcion: 'Verifica equipos en el laboratorio escaneando su código QR.',
    ruta: '/inventario-movil',
    palabrasClave: ['qr', 'escanear', 'verificación', 'toma de inventario', 'móvil'],
    pasos: [
      'Abre el Inventario Móvil desde el celular o la tableta (técnico o responsable de laboratorio) y elige la sala.',
      'Pulsa «Descargar base local» para poder trabajar aunque falle la conexión.',
      'Apunta la cámara al código QR o de barras del equipo y registra la lectura con «Registrar lectura»; el porcentaje de bienes verificados avanza.',
      'Cuando tengas conexión pulsa «Sincronizar ahora» para enviar las lecturas al sistema.'
    ]
  },
  {
    id: 'op-insumos',
    titulo: 'Controlar insumos y reactivos',
    descripcion: 'Consulta existencias, movimientos del kardex y fichas de seguridad.',
    ruta: '/insumos',
    palabrasClave: ['reactivos', 'kardex', 'stock', 'sustancias', 'msds', 'consumibles'],
    pasos: [
      'Abre Activos y Espacios → Insumos.',
      'Revisa el saldo total y el stock mínimo de cada insumo y sus lotes (se consumen por PEPS: primero en entrar, primero en salir).',
      'Para una entrada o salida abre «Registrar movimiento de Kardex», elige el insumo y registra la cantidad y el motivo; el sistema muestra el saldo resultante.'
    ]
  },
  {
    id: 'op-licencias',
    titulo: 'Revisar licencias de software y contratos',
    descripcion: 'Controla cupos, vencimientos y asignación de licencias.',
    ruta: '/contratos-licencias',
    palabrasClave: ['licencia', 'software', 'cupos', 'vencimiento', 'contrato'],
    pasos: [
      'Abre Activos y Espacios → Contratos y Licencias (garantías, contratos de soporte y licencias).',
      'Filtra por proveedor, estado o vencimiento para ver qué está por vencer.',
      'Para registrar o editar un contrato o licencia, completa proveedor, fecha de inicio y fecha de vencimiento y guarda.',
      'Para repartir cupos de una licencia usa la asignación de puestos y «Guardar asignación».'
    ]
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
    palabrasClave: ['preventivo', 'correctivo', 'calendario', 'reparación', 'servicio técnico'],
    pasos: [
      'Abre Soporte y Operaciones → Mantenimientos (Mantenimiento Preventivo).',
      'Pulsa «+ Programar Mantenimiento», elige el activo patrimonial y el laboratorio, la fecha programada, el técnico asignado y la plantilla de checklist; luego «Programar orden».',
      'Cambia entre calendario y listado con «Cambiar vista de mantenimientos» y filtra las órdenes por laboratorio o estado.',
      'El día del trabajo, el técnico pulsa «Iniciar», marca el checklist y completa con «Completar mantenimiento» agregando las observaciones técnicas.'
    ]
  },
  {
    id: 'op-sst',
    titulo: 'Registrar un evento de seguridad (SST)',
    descripcion: 'Gestiona incidentes, riesgos y condiciones de seguridad del laboratorio.',
    ruta: '/sst',
    palabrasClave: ['accidente', 'riesgo', 'seguridad laboral', 'epp', 'emergencia'],
    pasos: [
      'Abre Soporte y Operaciones → Seguridad y SST.',
      'En «Verificación de EPP» pulsa «+ Verificar EPP», elige el laboratorio y la sesión o práctica, marca la conformidad del EPP exigido, agrega observaciones y «Guardar verificación».',
      'En «Dispositivos e Inspecciones SST» usa «Inspeccionar» sobre un dispositivo (por ejemplo, con su vencimiento de carga) y «Registrar inspección» con las observaciones.',
      'Para ver las hojas MSDS y los pictogramas SGA de una sustancia usa «Ver ficha e instrucciones».'
    ]
  },
  {
    id: 'op-prestamo',
    titulo: 'Prestar o recibir instrumental',
    descripcion: 'Controla préstamos y devoluciones de instrumental de laboratorio.',
    ruta: '/prestamos-instrumental',
    palabrasClave: ['préstamo', 'devolución', 'herramienta', 'instrumento'],
    pasos: [
      'Abre Soporte y Operaciones → Préstamo Instrumental (Terminal de Préstamos de Kits e Instrumental).',
      'Para entregar un kit pulsa «Registrar Despacho»: elige el kit y el laboratorio de despacho, indica el nombre y el DNI o código del receptor, completa el checklist y captura la firma táctil (puedes ampliarla con «Ampliar firma») y «Confirmar firma».',
      'Para recibirlo pulsa «Registrar devolución», revisa el kit, anota las observaciones de devolución y «Confirmar devolución».',
      'Filtra los préstamos por estado para ver los pendientes.'
    ]
  },
  {
    id: 'op-metrologia',
    titulo: 'Controlar la calibración de instrumentos',
    descripcion: 'Seguimiento de calibraciones y certificados de metrología.',
    ruta: '/metrologia',
    palabrasClave: ['calibración', 'certificado', 'patrón', 'vencimiento de calibración'],
    pasos: [
      'Abre Soporte y Operaciones → Metrología y Calib. (Metrología y Calibración ISO/IEC 17025).',
      'Mira los indicadores: Vigentes, Próximos a vencer y Vencidos; filtra por laboratorio.',
      'En el instrumento pulsa «Calibrar» y registra la fecha de calibración, el laboratorio calibrador, la incertidumbre expandida, la próxima calibración y las observaciones de ensayo; luego «Guardar calibración».',
      'Para adjuntar el certificado usa «Registrar certificado»: número de certificado, fecha de emisión y el archivo PDF.'
    ]
  },
  {
    id: 'op-repuestos',
    titulo: 'Consultar el almacén de repuestos',
    descripcion: 'Existencias, entradas y salidas de repuestos y stock mínimo.',
    ruta: '/almacen-repuestos',
    palabrasClave: ['repuesto', 'stock mínimo', 'almacén', 'piezas'],
    pasos: [
      'Abre Soporte y Operaciones → Almacén Repuestos.',
      'Busca el repuesto o filtra por categoría y nivel de stock; las alertas indican stock crítico frente al mínimo.',
      'Para ingresar stock usa «Registrar Entrada»: código de parte, descripción técnica, categoría, cantidad de ingreso y stock mínimo.',
      'Para usar un repuesto en una reparación pulsa «Despachar», indica la cantidad, la incidencia abierta asociada y una observación de salida opcional, y «Confirmar Despacho».'
    ]
  },
  {
    id: 'op-base-conocimientos',
    titulo: 'Consultar la base de conocimientos',
    descripcion: 'Artículos de ayuda y soluciones a problemas frecuentes.',
    ruta: '/base-conocimientos',
    palabrasClave: ['ayuda', 'manual', 'guía', 'faq', 'preguntas frecuentes', 'solución'],
    pasos: [
      'Abre Soporte y Operaciones → Base Conocimientos (guías operativas, diagnóstico de fallas y protocolos SST).',
      'Escribe en «Buscar artículos técnicos» o filtra por categoría o por equipo relacionado.',
      'Abre una guía con «Leer guía» y, si te resolvió el problema, pulsa «Me sirvió».',
      'Para publicar una guía nueva pulsa «+ Nuevo Artículo»: título, categoría, equipo relacionado, etiquetas opcionales y el contenido en Markdown; luego «Publicar Artículo».'
    ]
  },
  {
    id: 'op-reservas',
    titulo: 'Reservar un laboratorio en un horario',
    descripcion: 'Agenda y consulta reservas horarias de los laboratorios.',
    ruta: '/reservas',
    palabrasClave: ['reserva', 'horario', 'agendar', 'calendario', 'disponibilidad'],
    pasos: [
      'Abre Gestión Académica → Reservas Horarias.',
      'En «Bandeja de Solicitudes y Auditoría Previa» revisa las solicitudes pendientes (solicitante, laboratorio, fecha y franja, motivo); «Ejecutar Auditoría Ahora» corre la auditoría previa de las solicitudes.',
      'Para rechazar una solicitud pulsa rechazar, escribe el «Motivo formal de rechazo» y confirma con «Confirmar Rechazo».',
      'Si el laboratorio pedido no está disponible, usa «Contingencia: Buscar Laboratorios Alternativos» indicando el aforo mínimo y elige otro con «Elegir».',
      'Consulta la ocupación en «Agenda Semanal» o «Vista Mensual».'
    ]
  },
  {
    id: 'op-practicas',
    titulo: 'Gestionar prácticas de laboratorio',
    descripcion: 'Planifica las prácticas de los cursos y sus requerimientos.',
    ruta: '/practicas',
    palabrasClave: ['práctica', 'curso', 'guía de laboratorio', 'docente'],
    pasos: [
      'Abre Gestión Académica → Prácticas de Lab y elige el laboratorio y el grupo de práctica en los filtros.',
      'Pulsa «Iniciar Sesión» para abrir la práctica; «Proyectar QR» muestra el código para que los estudiantes registren su ingreso.',
      'Registra la asistencia con «Registrar QR» escribiendo o escaneando el código QR o de estudiante.',
      'Si la práctica consume materiales usa «Despachar Insumos». Al terminar «Cerrar Sesión» y, si lo necesitas, «Exportar Asistencia».'
    ]
  },
  {
    id: 'op-open-lab',
    titulo: 'Gestionar el uso libre del laboratorio (Open Lab)',
    descripcion: 'Controla el acceso y uso libre de los laboratorios.',
    ruta: '/open-lab',
    palabrasClave: ['uso libre', 'acceso libre', 'open lab'],
    pasos: [
      'Abre Gestión Académica → Open Lab Libre (Portal Open Lab · Turnos Libres).',
      'Elige una sala de cómputo que esté en horario de Open Lab (si no hay ninguna, el sistema lo indica).',
      'Completa apellidos y nombres, el código de estudiante (supervisado) y la fecha y hora de inicio en formato 24 h.',
      'Pulsa «Confirmar Turno».'
    ]
  },
  {
    id: 'op-bitacora',
    titulo: 'Registrar en la bitácora de investigación',
    descripcion: 'Anota el uso de equipos y laboratorios en proyectos de investigación.',
    ruta: '/bitacora-investigacion',
    palabrasClave: ['bitácora', 'investigación', 'proyecto', 'tesis'],
    pasos: [
      'Abre Gestión Académica → Bitácora Investigación (Bitácora Experimental de Equipamiento Científico).',
      'Pulsa «Registrar Corrida» y elige el equipo científico de alta gama.',
      'Completa el código de proyecto VRI-UNSCH, el investigador principal, las horas de uso, la temperatura (°C), la humedad (%) y las observaciones y parámetros técnicos.',
      'Pulsa «Guardar Corrida». Puedes filtrar el historial por equipo y ver el resumen de equipamiento.'
    ]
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
    palabrasClave: ['icacit', 'acreditación', 'dossier', 'evidencia'],
    pasos: [
      'Abre Analítica y Calidad → Acreditación ICACIT (Dossier de Acreditación Universitaria).',
      'Selecciona el programa académico a evaluar.',
      'Revisa los criterios normativos de acreditación y compila el dossier completo; el sistema le calcula una huella SHA-256 para garantizar su integridad.'
    ]
  },
  {
    id: 'op-ambiental',
    titulo: 'Revisar temperatura y condiciones ambientales',
    descripcion: 'Monitoreo de temperatura y humedad de los espacios.',
    ruta: '/monitoreo-ambiental',
    palabrasClave: ['temperatura', 'humedad', 'sensor', 'cadena de frío', 'alerta'],
    pasos: [
      'Abre Analítica y Calidad → Monitoreo Ambiental.',
      'Mira los medidores ambientales instantáneos de la sala y la tabla de alertas.',
      'Alterna entre el plano 2D y la tabla accesible de sensores. Si la sala no tiene sensores IoT registrados, el sistema lo indica.'
    ]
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
    palabrasClave: ['carrusel', 'portada', 'hero', 'landing', 'logo', 'banner'],
    pasos: [
      'Abre Gobernanza y Sistema → Imágenes del Portal (solo ADMIN).',
      'Elige la colección (portada, capturas de escritorio, capturas móviles) o los slots fijos (logotipo y patrón andino).',
      'Para sumar una foto pulsa «Agregar imagen»; para cambiar sus textos usa «Editar datos»; para cambiar solo el archivo usa «Reemplazar archivo».',
      'Para quitarla pulsa «Eliminar» y confirma. «Restaurar» devuelve la imagen original empaquetada con el sitio.',
      'Los cambios aparecen en el portal público en pocos segundos, sin publicar una versión nueva.'
    ]
  },
  {
    id: 'op-auditoria',
    titulo: 'Revisar quién hizo qué (auditoría)',
    descripcion: 'Visor de pistas de auditoría inmutables con el antes y el después de cada cambio.',
    ruta: '/auditoria',
    palabrasClave: ['logs', 'bitácora de sistema', 'trazabilidad', 'historial', 'acciones', 'worm', 'inmutable', 'encadenamiento'],
    pasos: [
      'Abre Gobernanza y Sistema → Auditoría y Logs → Pistas de Auditoría (solo ADMIN).',
      'El visor lista las pistas de auditoría inmutables; abre una para ver la comparación del contenido antes y después del cambio y el encadenamiento criptográfico del bloque.'
    ]
  },
  {
    id: 'op-consistencia',
    titulo: 'Revisar inconsistencias operacionales',
    descripcion: 'Lista las inconsistencias detectadas por severidad y permite regularizarlas.',
    ruta: '/auditoria/consistencia',
    palabrasClave: ['inconsistencia', 'regularizar', 'severidad', 'consistencia', 'datos incorrectos'],
    pasos: [
      'Abre Gobernanza y Sistema → Auditoría y Logs → Consistencia (solo ADMIN).',
      'Revisa el conteo de inconsistencias por severidad y el listado de las detectadas.',
      'Para corregir una, pulsa «Regularizar» sobre ella.'
    ]
  }
];
