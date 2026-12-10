# Especificación de Pantallas — Módulo: M4 analytics

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **7**.

---

## SCR-025 — Dashboard Operativo por Laboratorio en Tiempo Real (`/inicio`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/inicio` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-033, RF-036
- **Casos de Uso (CU):** CU-ANL-33, 36
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Pantalla principal de inicio tras el login: panel de control gerencial y operativo que presenta en tiempo real la disponibilidad global de laboratorios (% puestos operativos), métricas MTBF/MTTR, volumen de incidencias activas y alertas urgentes de mantenimiento.
1. Usuario autenticado ingresa a /inicio.
2. El sistema adapta automáticamente el alcance del dashboard a su rol territorial (UNSCH global para ADMIN, Facultad para RESPONSABLE_FACULTAD, salas propias para RESPONSABLE_LAB).
3. Visualiza las tarjetas de KPIs principales (Disponibilidad global, Activos operativos, Incidencias abiertas, MTTR promedio).
4. Revisa los gráficos de tendencia de incidencias y uso de laboratorios.
5. Accede a la lista de accesos directos y notificaciones prioritarias del sistema.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Bento Grid superior de KPIs + Gráficos interactivos + Listas de actividad)
- Selector de laboratorio o ámbito territorial (PrimeReact Dropdown)
- Bento Grid de 4 KPIs ejecutivos con barras de progreso circulares (PrimeReact Card, Knob, Tag)
- Gráficos interactivos de disponibilidad y tiempos de respuesta (PrimeReact Chart o gráficos SVG institucionales)
- Tabla compacta de últimas incidencias reportadas (PrimeReact DataTable, Column, Tag)
- Panel lateral de avisos y alertas críticas del sistema (PrimeReact Messages, Card)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `ambito_filtro_id` | uuid | No | UUID opcional de sala/facultad | filtro |
| `rango_fechas` | string | No | HOY | SEMANA | MES | SEMESTRE | filtro |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Bento Grid con placeholders para KPIs y gráficos
- **Empty:** Empty State si no se registran actividades recientes en el ámbito
- **Error:** ErrorScreen si los servicios de analítica no responden
- **Móvil (<768px):** En móvil el Bento Grid colapsa a tarjetas individuales de 1 columna con navegación vertical fluida

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/analytics/dashboard/kpis, GET /api/v1/analytics/dashboard/charts, GET /api/v1/analytics/dashboard/recent-activity
- [ ] Calcula en tiempo real la métrica de disponibilidad: puestos operativos / puestos totales (RF-033).
- [ ] Calcula MTBF (Mean Time Between Failures) y MTTR (Mean Time To Repair) conforme a RF-036.
- [ ] Respeta estrictamente el catálogo de 4 roles cerrados y el alcance territorial.

---

## SCR-026 — Visualizador Interactivo 2D de Mapas de Laboratorio (`/laboratorios/[id]/mapa`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/laboratorios/[id]/mapa` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-058
- **Casos de Uso (CU):** CU-ANL-58
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Plano interactivo en 2D de la distribución física de puestos, mesas, racks, equipos de cómputo y salidas de emergencia de un laboratorio: permite identificar visualmente qué puestos presentan fallas, cuáles están ocupados y acceder a la ficha del equipo con un clic.
1. Usuario accede al mapa de una sala específica.
2. Visualiza el plano arquitectónico en SVG/Canvas con la disposición de mesas y puestos de trabajo.
3. Los puestos se colorean dinámicamente según su estado (verde: operativo, rojo: con incidencia activa, amarillo: mantenimiento, gris: vacío).
4. Al hacer clic o tap en un puesto, se abre una tarjeta flotante (Popover) con los datos del activo y botón para abrir ticket.
5. Si tiene rol de administrador o responsable, puede alternar a modo edición para reorganizar las coordenadas de los puestos.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Lienzo interactivo 2D a pantalla completa con controles de zoom y leyenda)
- Lienzo de dibujo 2D interactivo con pan & zoom (SVG/Canvas estructurado con Tailwind y CSS tokens)
- Controles de zoom (+, -, reset) y selector de capas (PrimeReact Button, SelectButton)
- Leyenda semántica flotante con conteo de puestos por estado (PrimeReact Card, Tag)
- Tarjeta flotante (OverlayPanel) al seleccionar un puesto con resumen del bien (PrimeReact OverlayPanel, Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `laboratorio_id` | uuid | Sí | UUID de sala en ruta | params.id |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton simulando el plano de la sala mientras descarga la disposición
- **Empty:** Empty State: "Esta sala aún no tiene configurado un mapa de distribución física"
- **Error:** ErrorScreen si falla la carga de la configuración espacial
- **Móvil (<768px):** En móvil habilita gestos táctiles pinch-to-zoom y doble tap para centrar la vista

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/analytics/maps/:labId, PATCH /api/v1/analytics/maps/:labId/layout
- [ ] Renderiza el mapa en tiempo real sincronizado con el estado de incidencias y operatividad del activo.
- [ ] Pasa pruebas de rendimiento con al menos 60 puestos simultáneos a 60 fps.
- [ ] Ofrece alternativa accesible en tabla para usuarios con tecnologías de asistencia.

---

## SCR-027 — Centro de Reportes Estructurados y Exportación CSV/XLSX (`/reportes`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/reportes` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-034, RF-035
- **Casos de Uso (CU):** CU-ANL-34, 35
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Generador de reportes técnicos y patrimoniales con filtros multicriterio avanzados, plantillas predefinidas (inventario, hojas de vida, órdenes de trabajo, consumo de insumos) y exportación en formatos estándar CSV, XLSX y PDF foliado.
1. Usuario accede a /reportes y selecciona una plantilla predefinida o crea una consulta personalizada.
2. Configura los filtros: rango de fechas, facultades, tipo de activo, estado técnico.
3. Presiona "Previsualizar Reporte" para ver las primeras 50 filas en pantalla.
4. Selecciona el formato de exportación deseado (Excel con formato institucional, CSV o PDF oficial).
5. Descarga el archivo generado por el servidor con nombre estandarizado.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Generador de consultas superior + Previsualización en tabla)
- Catálogo de reportes preconfigurados en tarjetas (PrimeReact Card, Button)
- Formulario de filtros de fecha y ámbito (PrimeReact Calendar, Dropdown, MultiSelect)
- Tabla de previsualización de datos (PrimeReact DataTable, Column)
- Botones de descarga con íconos de formato (PrimeReact Button, SplitButton)
- Toast de feedback (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `tipo_reporte` | enum | Sí | INVENTARIO | INCIDENCIAS | MANTENIMIENTOS | DEPRECIACION | formulario |
| `fecha_inicio` | date | Sí | Fecha válida | formulario |
| `fecha_fin` | date | Sí | Mayor o igual a fecha_inicio | formulario |
| `formato` | enum | Sí | XLSX | CSV | PDF | formulario |

### 5. Estados UI y Responsividad
- **Loading:** ProgressBar mientras el servidor compila y genera el archivo de exportación
- **Empty:** Empty State: "Selecciona una plantilla o parámetros para previsualizar el reporte"
- **Error:** ErrorScreen si los filtros generan un conjunto de datos excesivo (>100,000 filas)
- **Móvil (<768px):** En móvil permite solicitar el reporte y recibir enlace de descarga por correo institucional

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** POST /api/v1/analytics/reports/generate, GET /api/v1/analytics/reports/templates
- [ ] Los archivos XLSX generados incluyen logotipo oficial de la UNSCH y metadatos de autoría.
- [ ] Tiempos de generación menores a 3 segundos para reportes de hasta 5,000 registros.

---

## SCR-028 — Analítica Económica (TCO), Riesgo y Detección de Anomalías (`/analitica`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/analitica` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-070, RF-071, RF-032, RF-072
- **Casos de Uso (CU):** CU-REP-70, 71, 32, 72
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Módulo de inteligencia y costos de propiedad: cálculo del Costo Total de Propiedad (TCO = adquisición + mantenimientos + licencias + energía), detección de anomalías en consumo o frecuencia de averías, y matriz de riesgo tecnológico.
1. Usuario accede a /analitica para evaluar la eficiencia del gasto tecnológico en laboratorios.
2. Analiza las gráficas de TCO por sala y modelo de equipamiento para identificar equipos que superan su costo de reemplazo.
3. Revisa la lista de anomalías detectadas (ej. computadoras con fallas recurrentes o consumo anómalo).
4. Evalúa las recomendaciones automáticas de renovación tecnológica.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Bento Grid analítico + Gráficos comparativos)
- Tarjetas con métricas de TCO acumulado y costo promedio por hora de uso (PrimeReact Card, Tag)
- Gráficos de dispersión y barras de costo acumulado vs valor de reposición (PrimeReact Chart o SVG tokenizados)
- Tabla de equipos candidatos a recambio por obsolescencia económica (PrimeReact DataTable, Column, Badge)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `facultad_id` | uuid | No | UUID de facultad | filtro |
| `umbral_costo_reemplazo` | number | No | Porcentaje (ej. 70%) | filtro |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton con gráficos animados
- **Empty:** Empty State: "No se registran suficientes datos históricos para el cálculo de TCO"
- **Error:** ErrorScreen si falla el motor analítico
- **Móvil (<768px):** En móvil los gráficos se simplifican a métricas numéricas con tarjetas de resumen

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/analytics/tco/summary, GET /api/v1/analytics/anomalies, GET /api/v1/analytics/risk-matrix
- [ ] Calcula el TCO incorporando el historial completo de intervenciones del módulo M3.
- [ ] Emite alertas cuando el costo acumulado de mantenimiento supera el 50% del valor de reposición del bien.

---

## SCR-029 — Dossier de Acreditación Universitaria ICACIT / SUNEDU (`/acreditacion`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/acreditacion` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-087, RF-088
- **Casos de Uso (CU):** CU-ANA-87, 88
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Generador automatizado del dossier documental de evidencias de infraestructura de laboratorios para procesos de evaluación externa de calidad: licenciamiento institucional SUNEDU (CBC IV) y acreditación de programas de ingeniería ICACIT (Criterio 6).
1. Responsable de calidad o administrador ingresa a /acreditacion.
2. Selecciona el marco de evaluación objetivo: SUNEDU CBC IV o ICACIT Criterio 6 (Instalaciones y Equipamiento).
3. El sistema audita automáticamente el cumplimiento de los estándares requeridos y marca en semáforo el estado de cada evidencia.
4. Visualiza evidencias adjuntas: inventarios al día, planes de mantenimiento ejecutados, hojas MSDS y registros metrológicos.
5. Presiona "Compilar Dossier Completo" para generar un paquete consolidado en PDF con índice interactivo y sellos digitales.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Checklist de estándares con semáforos de cumplimiento)
- Selector de marco de acreditación (PrimeReact SelectButton)
- Resumen de porcentaje de cumplimiento por estándar (PrimeReact ProgressBar, Badge)
- Acordeón interactivo con cada criterio normativo y sus evidencias vinculadas (PrimeReact Accordion, AccordionTab)
- Tabla de evidencias con botones de previsualización de documentos (PrimeReact DataTable, Column, Button)
- Botón de compilación masiva de dossier (PrimeReact Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `marco_normativo` | enum | Sí | SUNEDU_CBC_IV | ICACIT_CRITERIO_6 | formulario |
| `escuela_id` | uuid | Sí | UUID de programa académico | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton con barras de progreso de estándares
- **Empty:** Empty State: "Selecciona un programa académico para evaluar el dossier"
- **Error:** ErrorScreen si falla la verificación de evidencias
- **Móvil (<768px):** En móvil el acordeón colapsa las descripciones largas y permite ver el estado general

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/analytics/accreditation/status, POST /api/v1/analytics/accreditation/compile
- [ ] Mapea exactamente los indicadores del Modelo de Licenciamiento Institucional de SUNEDU y los Criterios ICACIT.
- [ ] Genera índice y numeración correlativa en el PDF del dossier compilado.

---

## SCR-030 — Monitoreo Ambiental IoT (Temperatura, Humedad, Energía) (`/monitoreo-ambiental`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/monitoreo-ambiental` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-089
- **Casos de Uso (CU):** CU-ANA-89
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Tablero de telemetría de sensores IoT instalados en centros de datos, cuartos de servidores y laboratorios especializados: monitoreo de temperatura ambiente, humedad relativa, presencia de humo y consumo eléctrico en tiempo real.
1. Usuario accede a /monitoreo-ambiental seleccionando una sala equipada con sensores.
2. Observa las lecturas en tiempo real de temperatura (°C) y humedad (% RH) con medidores tipo reloj (Knob).
3. Revisa el histórico de las últimas 24 horas para detectar picos de calor o fallas en el aire acondicionado.
4. Si una variable sale de los umbrales de seguridad, el sistema genera una alerta visual y notifica a los técnicos.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Indicadores Knob superiores + Gráfico de serie temporal)
- Medidores circulares de temperatura y humedad con colores según umbral (PrimeReact Knob, Card, Tag)
- Gráfico de serie temporal con líneas de umbral crítico (PrimeReact Chart o SVG interactivo)
- Tabla de eventos y alertas ambientales registradas (PrimeReact DataTable, Column, Tag)
- Toast de alertas inmediatas (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `laboratorio_id` | uuid | Sí | UUID de sala | filtro |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Knobs con efecto pulsante
- **Empty:** Empty State: "Esta sala no cuenta con sensores ambientales IoT registrados"
- **Error:** ErrorScreen si se pierde la telemetría del gateway IoT
- **Móvil (<768px):** En móvil los medidores se organizan en 2 columnas y el gráfico permite scroll horizontal táctil

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/analytics/iot/readings/:labId, GET /api/v1/analytics/iot/alerts
- [ ] Actualiza las lecturas automáticamente cada 30 segundos sin refresco de página completa.
- [ ] Alerta de forma inmediata si la temperatura supera los 24°C en salas de servidores o centros de cómputo.

---

## SCR-032 — Auditoría Automatizada de Consistencia Operacional (`/auditoria/consistencia`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/auditoria/consistencia` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-052
- **Casos de Uso (CU):** CU-AUD-52
- **Roles RBAC:** ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Herramienta de diagnóstico de integridad de datos entre módulos: detecta inconsistencias operativas como activos en uso con tickets de reparación abiertos, custodios asignados a salas inexistentes, discrepancias de estados en los 3 ejes o registros huérfanos.
1. Administrador accede a /auditoria/consistencia y presiona "Ejecutar Diagnóstico de Reglas".
2. El sistema evalúa las 245 reglas únicas del proyecto y muestra el panel de discrepancias detectadas.
3. Examina la lista de anomalías clasificadas por severidad (ALTA, MEDIA, BAJA).
4. Selecciona una inconsistencia y ejecuta la acción de regularización guiada o automática.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Resumen de salud de datos + Tabla de inconsistencias)
- Panel de estado de consistencia de la base de datos (PrimeReact Card, ProgressBar, Badge)
- Tabla de inconsistencias con descripción del conflicto y sugerencia de corrección (PrimeReact DataTable, Column, Tag, Button)
- Modal de confirmación de reparación atómica de datos (PrimeReact ConfirmDialog)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `severidad` | enum | No | TODAS | ALTA | MEDIA | BAJA | filtro |
| `modulo` | enum | No | TODOS | IDENTIDAD | ACTIVOS | SOPORTE | ACADEMICO | filtro |

### 5. Estados UI y Responsividad
- **Loading:** ProgressBar animado durante el análisis cruzado de reglas
- **Empty:** Empty State de felicitación: "100% de coherencia: cero inconsistencias detectadas"
- **Error:** ErrorScreen si falla el script de auditoría
- **Móvil (<768px):** En móvil apila las anomalías en tarjetas descriptivas con botón de acción

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/analytics/consistency/check, POST /api/v1/analytics/consistency/repair
- [ ] Verifica el cumplimiento de todas las invariantes de modelos-estado.md.
- [ ] Las correcciones automáticas se ejecutan en transacciones atómicas con registro en M5.

---
