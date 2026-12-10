# Especificación de Pantallas — Módulo: M3 support

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **8**.

---

## SCR-017 — Bandeja Operativa de Incidencias y Mesa de Ayuda (`/incidencias`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/incidencias` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-018, RF-019, RF-021, RF-022, RF-030
- **Casos de Uso (CU):** CU-INC-18, 19, 21, 22, 30
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Mesa de ayuda técnica: registrar tickets de falla en equipos o infraestructura, realizar triaje con criticidad (BAJA, MEDIA, ALTA, CRITICA), asignar técnicos responsables y monitorear el flujo de vida del ticket (REGISTRADA -> ASIGNADA -> EN_DIAGNOSTICO -> EN_ATENCION -> RESUELTA -> CERRADA).
1. Usuario accede a /incidencias observando la bandeja según su rol (técnicos ven sus tickets asignados; responsables ven su sala).
2. Filtra por estado del ticket, prioridad o sala de laboratorio.
3. Presiona "+ Registrar Incidencia" para abrir un ticket nuevo vinculando un activo o reportando falla general.
4. Personal autorizado asigna el ticket a un técnico con estimación de tiempo de atención.
5. Hace clic en un ticket para abrir el detalle operativo (/incidencias/[id]).

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (KPIs de tickets superiores + DataTable con vista fija)
- Métricas de tickets (Abiertas, En Atención, Críticas, SLA por vencer) (PrimeReact Card, Badge)
- Barra de herramientas con botón nuevo ticket y filtros rápidos (PrimeReact Toolbar, Button, Dropdown, InputText)
- Tabla de incidencias con tags de estado canónico y prioridad (PrimeReact DataTable, Column, Tag)
- Modal de creación rápida de ticket (PrimeReact Dialog, Dropdown, InputText, InputTextarea, FileUpload)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `titulo` | string | Sí | Texto 5-100 caracteres | formulario |
| `descripcion` | string | Sí | Mínimo 15 caracteres | formulario |
| `laboratorio_id` | uuid | Sí | UUID de sala | formulario |
| `activo_id` | uuid | No | UUID de activo o nulo si es de sala | formulario |
| `prioridad` | enum | Sí | BAJA | MEDIA | ALTA | CRITICA | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 8 filas
- **Empty:** Empty State dual: "Zero Inbox: no hay incidencias pendientes" o "Sin resultados para los filtros"
- **Error:** ErrorScreen con traceId ante fallas en la mesa de ayuda
- **Móvil (<768px):** En móvil la prioridad y estado se presentan en badges condensados sobre la descripción

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/incidents, POST /api/v1/support/incidents, GET /api/v1/support/incidents/stats
- [ ] Cumple estrictamente el flujo de estados canónico de docs/requirements/modelos-estado.md.
- [ ] Al registrar incidencia sobre un activo, actualiza automáticamente el eje de disponibilidad a EN_MANTENIMIENTO.
- [ ] Soporta vista fija y persistencia de filtros entre navegaciones.

---

## SCR-018 — Detalle de Incidencia, Triaje, Diagnóstico y Reparación (`/incidencias/[id]`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/incidencias/[id]` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-023, RF-024, RF-025, RF-020, RF-045
- **Casos de Uso (CU):** CU-INC-23, 24, 25, 20, 45
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Espacio de trabajo del técnico para atender una incidencia: registrar notas de diagnóstico, cambiar estados según el flujo oficial, solicitar repuestos de almacén, adjuntar evidencias fotográficas y registrar la solución técnica para el cierre formal.
1. Técnico abre la incidencia asignada.
2. Examina la información del problema, activo afectado, historial técnico y evidencias iniciales.
3. Cambia el estado a EN_DIAGNOSTICO y luego a EN_ATENCION ingresando bitácora de acciones realizadas.
4. Si requiere repuestos, solicita las piezas desde el botón "Requerir Repuesto".
5. Una vez resuelta la falla, completa el diagnóstico final, causa raíz y solución aplicada, cambiando el estado a RESUELTA.
6. El responsable de laboratorio valida la conformidad y marca el ticket como CERRADA.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Diseño en dos columnas: información principal y bitácora lateral)
- Header con código de ticket, tag de estado y prioridad, y cronómetro de SLA (PrimeReact Card, Tag, Badge)
- Timeline interactivo de avance de la incidencia (PrimeReact Timeline)
- Formulario de actualización de estado y bitácora técnica (PrimeReact Dropdown, InputTextarea, Button)
- Galería de evidencias fotográficas adjuntas (PrimeReact Image, Galleria)
- Diálogo de solicitud de repuestos o cambio de componentes (PrimeReact Dialog, Dropdown, InputNumber)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `id` | uuid | Sí | UUID de incidencia | params.id |
| `nuevo_estado` | enum | Sí | Transición válida según modelos-estado.md | formulario |
| `comentario_bitacora` | string | Sí | Mínimo 10 caracteres | formulario |
| `causa_raiz` | string | No | Requerido para pasar a RESUELTA | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton con layout de 2 columnas
- **Empty:** No aplica (carga con datos del ticket)
- **Error:** Error 404 si la incidencia no existe o 403 si el técnico no tiene asignado el ámbito
- **Móvil (<768px):** En móvil la columna lateral de bitácora se sitúa debajo de la información del problema

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/incidents/:id, PATCH /api/v1/support/incidents/:id/status, POST /api/v1/support/incidents/:id/notes, POST /api/v1/support/incidents/:id/parts-request
- [ ] Impide transiciones de estado ilegales (ej. pasar de REGISTRADA directamente a CERRADA sin pasar por RESUELTA).
- [ ] Registra firma de conformidad y restablece el activo a DISPONIBLE al cerrar el ticket.
- [ ] Mide el tiempo de atención contra el SLA establecido según la prioridad (RN-SOP-05).

---

## SCR-019 — Plan y Calendario de Mantenimiento Preventivo (`/mantenimientos`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/mantenimientos` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-026, RF-050, RF-027, RF-028
- **Casos de Uso (CU):** CU-MNT-26, 50, 27, 28
- **Roles RBAC:** RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Planificación, programación y seguimiento de los planes de mantenimiento preventivo semestrales y anuales de los laboratorios: calendarios de ejecución, listas de chequeo (checklists) estandarizadas y registro de actas de servicio.
1. Personal técnico accede a /mantenimientos para consultar el cronograma del semestre académico.
2. Alterna entre vista Calendario y vista Lista de mantenimientos programados.
3. Presiona "+ Programar Mantenimiento" definiendo sala, rango de fechas y checklist aplicable.
4. Durante la ejecución, marca los ítems de la lista de verificación (limpieza interna, pasta térmica, calibración).
5. Finaliza la orden emitiendo el acta técnica digital.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Conmutador Calendario/Lista + DataTable)
- Selector de vista Calendario / Lista (PrimeReact SelectButton)
- Vista de calendario mensual con eventos coloreados por estado (PrimeReact Calendar integrado o vista FullCalendar)
- Tabla de órdenes preventivas con barra de progreso de checklist (PrimeReact DataTable, Column, ProgressBar, Tag)
- Modal de ejecución de checklist con switches por ítem (PrimeReact Dialog, InputSwitch, InputTextarea, Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `laboratorio_id` | uuid | Sí | UUID de sala | formulario |
| `fecha_programada` | date | Sí | Fecha válida futura o actual | formulario |
| `tipo_mantenimiento` | enum | Sí | PREVENTIVO_HARDWARE | PREVENTIVO_SOFTWARE | CALIBRACION | formulario |
| `tecnico_asignado_id` | uuid | Sí | UUID del técnico | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton de calendario o tabla según la vista activa
- **Empty:** Empty State: "No hay mantenimientos preventivos programados para este mes"
- **Error:** ErrorScreen si falla la carga del calendario
- **Móvil (<768px):** En móvil la vista calendario colapsa a lista cronológica compacta

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/maintenance/plans, POST /api/v1/support/maintenance/plans, PATCH /api/v1/support/maintenance/:id/execute
- [ ] Permite asociar checklists específicos según la familia del activo (computadoras, microscopios, espectrómetros).
- [ ] Cambia el estado de los activos vinculados a EN_MANTENIMIENTO durante la ventana de ejecución.
- [ ] Genera reportes de cumplimiento preventivo para acreditación ICACIT.

---

## SCR-020 — Seguridad y Salud en el Trabajo (SST), Hojas MSDS e Inspecciones (`/sst`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/sst` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-080, RF-082
- **Casos de Uso (CU):** CU-SOP-80, 82
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Gestión de la seguridad física y química de los laboratorios: repositorio digital de hojas de datos de seguridad (MSDS / FDS) accesibles por código QR, registro de inspecciones periódicas de extintores/botiquines y protocolos de emergencia.
1. Usuario accede a /sst para consultar el cumplimiento de seguridad de las salas.
2. Pestaña 1 (Hojas MSDS): Búsqueda rápida de sustancias químicas y visualización de pictogramas de riesgo GHS/NFPA 704.
3. Pestaña 2 (Inspecciones): Registro de chequeos de extintores, lavaojos, rutas de evacuación y botiquines.
4. Pestaña 3 (Reporte de Incidentes SST): Declaración de conatos de incendio, derrames o accidentes en laboratorio.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Tabs temáticos + Tarjetas con pictogramas GHS)
- Pestañas para MSDS, Inspecciones y Reporte de Emergencias (PrimeReact TabView, TabPanel)
- Buscador de sustancias con visualizador de diamantes NFPA y rombos GHS (PrimeReact InputText, Card, Image)
- Tabla de inspecciones de seguridad con semáforos de vencimiento (PrimeReact DataTable, Column, Tag)
- Modal de carga de nueva hoja MSDS en PDF (PrimeReact Dialog, FileUpload, InputText, Dropdown)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `nombre_quimico` | string | Sí | Texto 2-100 caracteres | formulario |
| `numero_cas` | string | No | Formato estándar CAS ^[0-9]{2,7}-[0-9]{2}-[0-9]$ | formulario |
| `rombo_salud` | number | Sí | 0 a 4 | formulario |
| `rombo_inflamabilidad` | number | Sí | 0 a 4 | formulario |
| `rombo_inestabilidad` | number | Sí | 0 a 4 | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton con cuadrícula de tarjetas de seguridad
- **Empty:** Empty State: "No hay hojas MSDS registradas para este laboratorio"
- **Error:** ErrorScreen si falla la consulta del repositorio de seguridad
- **Móvil (<768px):** En móvil los pictogramas de riesgo se visualizan en lista expandible accesible

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/sst/msds, POST /api/v1/support/sst/msds, GET /api/v1/support/sst/inspections, POST /api/v1/support/sst/inspections
- [ ] Cumple los requerimientos de seguridad de SUNEDU (Condición Básica de Calidad IV).
- [ ] Las hojas MSDS deben ser consultables inmediatamente mediante lectura de QR en el frasco o mesa de trabajo.
- [ ] Alerta cuando una inspección de extintor o botiquín esté vencida o por vencer.

---

## SCR-021 — Préstamo de Kits de Instrumental Menor y Firma Digital (`/prestamos-instrumental`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/prestamos-instrumental` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-084
- **Casos de Uso (CU):** CU-SOP-84
- **Roles RBAC:** TECNICO, RESPONSABLE_LAB

### 2. Propósito y Flujo de Usuario
- **Propósito:** Control de despacho y devolución de cajas o kits de herramientas e instrumental (osciloscopios portátiles, multímetros, probadores de cable, material de vidrio) para prácticas de alumnos y docentes con captura de firma digital táctil.
1. Técnico de laboratorio atiende en mostrador al estudiante o docente solicitante.
2. Ingresa el código de matrícula o DNI para verificar habilitación académica.
3. Escanea los ítems o kit de instrumental a entregar.
4. El solicitante firma en la pantalla táctil de la estación o tablet de atención.
5. Al finalizar la práctica, el técnico recibe el kit, verifica operatividad de los ítems y cierra el préstamo.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Terminal de despacho con panel de firma en canvas)
- Buscador de usuario solicitante por DNI/código (PrimeReact InputText, Button, Card)
- Lista de ítems agregados al préstamo con estado de entrega (PrimeReact DataTable, Column, Tag)
- Canvas interactivo de captura de firma manuscrita digital (Componente Canvas personalizado + PrimeReact Button)
- Toast de confirmación (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `solicitante_dni` | string | Sí | 8 dígitos numéricos | formulario |
| `solicitante_nombre` | string | Sí | Texto 2-100 caracteres | formulario |
| `kit_o_activo_id` | uuid | Sí | UUID del instrumental | formulario |
| `firma_base64` | string | Sí | Imagen PNG en base64 de la firma | canvas |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Form durante verificación de usuario
- **Empty:** Formulario listo para nueva atención de préstamo
- **Error:** Alerta si el solicitante tiene préstamos vencidos sin devolver (bloqueo preventivo)
- **Móvil (<768px):** En tablets y pantallas táctiles el canvas de firma se abre en modal de pantalla completa

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/loans/active, POST /api/v1/support/loans, PATCH /api/v1/support/loans/:id/return
- [ ] Almacena la firma digital y emite comprobante digital al correo del solicitante.
- [ ] Impide prestar activos que figuren en estado EN_MANTENIMIENTO o INOPERATIVO.
- [ ] Alerta al técnico de la mora o retraso al finalizar la jornada.

---

## SCR-022 — Protocolos de Calibración y Metrología ISO/IEC 17025 (`/metrologia`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/metrologia` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-061, RF-075
- **Casos de Uso (CU):** CU-MNT-61, 75
- **Roles RBAC:** ADMIN, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Control metrológico de instrumental de alta precisión (balanzas analíticas, espectrofotómetros, termómetros patrón): curvas de calibración, cálculo de incertidumbre, certificados de laboratorio acreditado y trazabilidad ISO/IEC 17025.
1. Usuario accede a /metrologia para revisar el estado metrológico del instrumental.
2. Observa el semáforo de vigencia de calibración de cada equipo.
3. Registra un nuevo certificado de calibración emitido por entidad autorizada (ej. INACAL).
4. Adjunta el informe técnico con puntos de calibración, error e incertidumbre expandida.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Semáforos de vigencia + DataTable)
- Tarjetas de estado metrológico (Vigente, Próximo a calibrar, Vencido) (PrimeReact Card, Tag)
- Tabla de instrumental sujeto a calibración con fecha de vencimiento (PrimeReact DataTable, Column, Badge)
- Modal de registro de certificado metrológico (PrimeReact Dialog, InputText, Calendar, FileUpload, InputNumber)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `activo_id` | uuid | Sí | UUID del instrumento | formulario |
| `numero_certificado` | string | Sí | Alfanumérico 3-50 caracteres | formulario |
| `laboratorio_calibrador` | string | Sí | Entidad emisora | formulario |
| `fecha_calibracion` | date | Sí | Fecha válida | formulario |
| `fecha_proxima_calibracion` | date | Sí | Mayor a fecha_calibracion | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 5 filas
- **Empty:** Empty State: "No hay instrumentos con requerimiento metrológico en esta sala"
- **Error:** ErrorScreen si falla la consulta
- **Móvil (<768px):** En móvil la tabla muestra vista compacta destacando el semáforo de vigencia

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/metrology/certificates, POST /api/v1/support/metrology/certificates
- [ ] Alerta con 60 y 30 días de anticipación el vencimiento de calibración de equipos críticos.
- [ ] Almacena PDF original del certificado para auditorías de acreditación ICACIT.

---

## SCR-023 — Almacén y Despacho de Repuestos Técnicos (`/almacen-repuestos`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/almacen-repuestos` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-068
- **Casos de Uso (CU):** CU-MNT-68
- **Roles RBAC:** ADMIN, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Control de stock de partes y repuestos para mantenimiento (memorias RAM, discos de estado sólido, fuentes de poder, pantallas, cables y fusibles): registro de entradas, despachos asociados a órdenes de trabajo y alertas de stock crítico.
1. Técnico accede a /almacen-repuestos para verificar disponibilidad de piezas antes de atender una falla.
2. Filtra por categoría de componente o busca por modelo/compatibilidad.
3. Genera una orden de despacho vinculando el repuesto al ticket de incidencia correspondiente.
4. El sistema deduce automáticamente las piezas del stock y actualiza el Kardex de repuestos.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Filtros superiores + DataTable de inventario de piezas)
- Alertas de piezas bajo stock mínimo (PrimeReact Message, Card)
- Tabla de repuestos con ubicación en estantería y stock disponible (PrimeReact DataTable, Column, Tag, ProgressBar)
- Modal de registro de entrada de nuevas piezas o ajuste de inventario (PrimeReact Dialog, InputText, Dropdown, InputNumber)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `codigo_parte` | string | Sí | Alfanumérico único | formulario |
| `descripcion` | string | Sí | Texto 3-100 caracteres | formulario |
| `categoria` | enum | Sí | RAM | DISCO | FUENTE | PLACA | CABLE | OTRO | formulario |
| `stock_disponible` | number | Sí | Entero >= 0 | formulario |
| `ubicacion_estante` | string | No | Texto máx 30 caracteres | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 6 filas
- **Empty:** Empty State: "No hay repuestos registrados en almacén"
- **Error:** ErrorScreen ante fallas del servidor
- **Móvil (<768px):** En móvil la tabla prioriza el código, categoría y stock numérico

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/parts, POST /api/v1/support/parts, POST /api/v1/support/parts/dispatch
- [ ] Exige vincular obligatoriamente un ID de incidencia válido para autorizar el despacho de piezas.
- [ ] Alerta cuando el stock llega al límite de seguridad predeterminado.

---

## SCR-024 — Base de Conocimientos Técnicos y Autoservicio (`/base-conocimientos`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/base-conocimientos` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-073
- **Casos de Uso (CU):** CU-MNT-73
- **Roles RBAC:** ADMIN, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Repositorio colaborativo de guías técnicas, manuales de solución a fallas comunes de laboratorio, configuraciones de red y procedimientos operativos estándar (SOP) para estandarizar la atención técnica.
1. Técnico accede a /base-conocimientos y busca guías usando palabras clave o categorías.
2. Consulta artículos con diagramas, pasos de resolución y software recomendado.
3. Si es autor o administrador, presiona "+ Nuevo Artículo" redactando contenido con formato enriquecido.
4. Puede calificar la utilidad del artículo ("Me sirvió") o compartirlo con otros integrantes del equipo.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Buscador central tipo Knowledge Base + Listado de guías en cards)
- Buscador semántico prominente con autocompletado (PrimeReact AutoComplete, InputText)
- Categorías temáticas en chips filtrables (PrimeReact Chip, Tag)
- Grilla de artículos técnicos con métricas de visitas y votos (PrimeReact DataView, Card, Button)
- Modal/Página de redacción de artículos con editor Markdown (PrimeReact Dialog, InputTextarea, Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `titulo` | string | Sí | Texto 5-150 caracteres | formulario |
| `categoria` | string | Sí | Texto | formulario |
| `contenido_markdown` | string | Sí | Mínimo 50 caracteres | formulario |
| `tags` | array | No | Array de strings | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Cards simulando artículos
- **Empty:** Empty State: "No se encontraron guías que coincidan con tu búsqueda"
- **Error:** ErrorScreen si falla la consulta
- **Móvil (<768px):** En móvil la cuadrícula se transforma en lista vertical simple de fácil lectura

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/support/kb/articles, POST /api/v1/support/kb/articles, GET /api/v1/support/kb/articles/:id
- [ ] Permite búsqueda rápida por texto en títulos, etiquetas y contenido.
- [ ] Soporta formato Markdown y enlaces a manuales técnicos oficiales.

---
