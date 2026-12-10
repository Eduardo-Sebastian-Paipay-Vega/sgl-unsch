# Especificación de Pantallas — Módulo: M2 assets

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **12**.

---

## SCR-002 — Ficha Pública Segura QR y Reporte Guiado de Fallas (`/qr/[codigo]`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/qr/[codigo]` · **Grupo:** `public` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-047, RF-059
- **Casos de Uso (CU):** CU-ACT-47, CU-MNT-59
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Permitir a estudiantes, docentes o cualquier usuario consultar datos públicos de un activo patrimonial escaneando su etiqueta QR y enviar reportes guiados de fallas sin requerir inicio de sesión.
1. Usuario escanea el código QR de un bien con la cámara de su smartphone o ingresa el código patrimonial en la URL.
2. Visualiza la ficha pública del activo: código, denominación, laboratorio, modelo y estado general de operatividad.
3. Si el equipo presenta fallas, presiona el botón "Reportar Avería o Incidencia".
4. Completa el formulario guiado: tipo de falla, descripción breve, puesto/ubicación y fotografía opcional.
5. Envía el reporte y recibe un código de seguimiento de ticket para verificar su atención.

### 3. Propuesta de Layout y Componentes
- **Layout:** LandingShell (Ficha pública segura aislada orientada a móviles)
- Encabezado institucional con verificación de autenticidad del bien (PrimeReact Tag, Badge)
- Tarjeta de especificaciones públicas del activo (PrimeReact Card, Divider)
- Formulario de reporte guiado de incidencias (PrimeReact InputText, Dropdown, InputTextarea, FileUpload)
- Diálogo modal de confirmación con ticket generado (PrimeReact Dialog, Button)
- Toast de notificaciones y feedback de envío (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `codigo_patrimonial` | string | Sí | Alfanumérico 8-16 caracteres | params.codigo |
| `tipo_falla` | enum | Sí | HARDWARE | SOFTWARE | CONECTIVIDAD | ELECTRICO | formulario |
| `descripcion_falla` | string | Sí | Mínimo 10, máximo 500 caracteres | formulario |
| `correo_reportante` | email | No | Formato email institucional @unsch.edu.pe opcional | formulario |
| `evidencia_foto` | file | No | JPG/PNG máx 5MB | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Card replicando la estructura de la ficha patrimonial
- **Empty:** Empty State ilustrado: "Código QR o bien patrimonial no encontrado"
- **Error:** Error 429 Too Many Requests si se superan 60 consultas/min por IP con temporizador regresivo
- **Móvil (<768px):** Diseño móvil prioritario (Mobile-First 360-480px) con botones de acción grandes de 48px de alto

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/public/assets/:code, POST /api/v1/public/incidents/report
- [ ] No expone datos confidenciales del activo (costo de adquisición, serie de placa madre ni custodio personal).
- [ ] Limita peticiones a 60 req/min por IP (RN-ACT-34) para prevenir recolección masiva de inventario.
- [ ] Reporte guiado genera ticket con estado REGISTRADA en el módulo M3.
- [ ] Accesible por lectores de pantalla y con contraste visual certificado.

---

## SCR-007 — Inventario General de Activos TI e Instrumental (`/activos`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/activos` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-016, RF-017
- **Casos de Uso (CU):** CU-ACT-16, CU-ACT-17
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Bandeja central de consulta, búsqueda multicriterio y auditoría de los activos de laboratorio de la universidad con soporte para los 3 ejes de estado (técnico, disponibilidad, patrimonial), paginación de servidor y exportación.
1. Usuario ingresa a /activos y observa el listado de bienes filtrados por su ámbito de custodia.
2. Utiliza los filtros multicriterio: código patrimonial, sala, condición técnica, disponibilidad y situación patrimonial.
3. Visualiza los resultados en la tabla con resaltado de estado en tags de colores oficiales.
4. Selecciona un activo para ir a su Ficha Integral (/activos/[id]) o para editarlo si tiene permisos.
5. Si tiene rol administrativo, puede presionar "+ Nuevo Activo" o "Importación Masiva".

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Filtros persistentes + DataTable de alto rendimiento)
- Barra superior con botones de acción primaria (+ Nuevo, Importar, Conciliar, Exportar) (PrimeReact Toolbar, Button, SplitButton)
- Panel colapsable de filtros multicriterio (PrimeReact Accordion, Dropdown, MultiSelect, InputText, Calendar)
- Tabla de inventario con vista fija, selección de filas y paginador (PrimeReact DataTable, Column, Paginator)
- Tags semánticos de triple eje de estado (PrimeReact Tag)
- Menú contextual por fila con acciones según rol (PrimeReact ContextMenu)
- Toast de feedback (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `codigo_patrimonial` | string | No | Búsqueda por prefijo o código completo | filtro |
| `laboratorio_id` | uuid | No | UUID de sala | filtro |
| `condicion_tecnica` | enum | No | OPERATIVO | INOPERATIVO | EN_MANTENIMIENTO | OBSOLETO | filtro |
| `disponibilidad` | enum | No | DISPONIBLE | EN_USO | PRESTADO | ASIGNADO_DOCENTE | filtro |
| `situacion_patrimonial` | enum | No | ALTA | PROCESO_BAJA | DADO_DE_BAJA | NO_HABIDO | filtro |
| `tipo_bien` | enum | No | COMPUTO | INSTRUMENTAL | MOBILIARIO | REDES | filtro |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 10 filas y simulación de tags
- **Empty:** Empty State dual: "No se encontraron activos para los filtros" (con botón Limpiar filtros) o "Aún no hay activos registrados" (con botón + Nuevo Activo)
- **Error:** ErrorScreen con código HTTP y botón para reintentar la consulta
- **Móvil (<768px):** En móvil oculta columnas accesorias y ofrece tarjeta resumen expandible para cada bien

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets, GET /api/v1/assets/export
- [ ] Cumple el modelo canónico de tres ejes de estado de docs/requirements/modelos-estado.md (RN-ACT-01).
- [ ] Aplica patrón de Vista Fija: cabecera y paginador inmóviles, scroll vertical confinado a las filas.
- [ ] Permite resaltar la última fila abierta (/resaltar-fila-abierta) al regresar de la ficha de detalle.
- [ ] Paginación de servidor eficiente con soporte para más de 10,000 registros.

---

## SCR-008 — Alta Individual de Activo TI / Instrumental (`/activos/nuevo`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/activos/nuevo` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046
- **Casos de Uso (CU):** CU-ACT-07, CU-ACT-08, CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-ACT-60, CU-ACT-46
- **Roles RBAC:** RESPONSABLE_LAB, ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Formulario estructurado en secciones para el alta individual de un activo: datos patrimoniales, especificaciones técnicas (hardware/red), asignación física a sala/puesto, garantías y generación automática de código QR institucional.
1. Operador autorizado ingresa a /activos/nuevo.
2. Completa Sección 1: Datos Patrimoniales (código patrimonial único, número de serie, marca, modelo, descripción).
3. Completa Sección 2: Categorización (tipo de bien, subcategoría, orden de compra/PECOSA).
4. Completa Sección 3: Especificaciones Técnicas si es cómputo (procesador, RAM, almacenamiento, MAC, IP).
5. Completa Sección 4: Ubicación (facultad, sala de laboratorio, número de puesto).
6. Presiona "Guardar y Registrar Activo"; el sistema valida con Zod y envía cabecera Idempotency-Key.
7. Tras el éxito, muestra diálogo con el código QR generado para impresión inmediata y redirige a la ficha.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Formulario en Cards agrupadas con navegación interna)
- Barra superior con migas de pan y botones Cancelar / Guardar (PrimeReact BreadCrumb, Toolbar, Button)
- Cards agrupadas por sección temática (PrimeReact Card, Divider)
- Campos de entrada con validación inline (PrimeReact InputText, Dropdown, InputNumber, Calendar, InputTextarea)
- Carga de fotografías o ficha técnica PDF (PrimeReact FileUpload)
- Modal de generación de QR imprimible tras el guardado (PrimeReact Dialog, Button)
- Toast de confirmación (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `codigo_patrimonial` | string | Sí | Alfanumérico único 8-16 caracteres | formulario |
| `numero_serie` | string | Sí | Alfanumérico único | formulario |
| `marca` | string | Sí | Texto 2-50 caracteres | formulario |
| `modelo` | string | Sí | Texto 2-50 caracteres | formulario |
| `tipo_bien` | enum | Sí | COMPUTO | INSTRUMENTAL | MOBILIARIO | OTRO | formulario |
| `laboratorio_id` | uuid | Sí | UUID válido de sala permitida | formulario |
| `puesto_numero` | number | No | Entero positivo menor o igual al aforo | formulario |
| `fecha_adquisicion` | date | Sí | Fecha menor o igual a hoy | formulario |
| `mac_address` | string | No | Formato ^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$ | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Form simulando los bloques temáticos durante carga de catálogos auxiliares
- **Empty:** Formulario listo en blanco para captura de datos
- **Error:** Alerta contextual si el código patrimonial o serie ya existen en la base de datos (409 Conflict)
- **Móvil (<768px):** En móvil los formularios colapsan de 2-3 columnas a 1 columna continua con botones fijos al pie

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/identity/organization/laboratories, POST /api/v1/assets
- [ ] Envía cabecera Idempotency-Key obligatoria para garantizar mutaciones patrimoniales atómicas.
- [ ] Verifica unicidad de código patrimonial y número de serie antes del guardado.
- [ ] Genera inmediatamente la etiqueta QR conforme a las especificaciones institucionales (RF-046).
- [ ] Cumple todas las reglas de negocio de M2 y previene campos vacíos requeridos.

---

## SCR-009 — Ficha Integral del Activo (Pestañas Multidimensionales) (`/activos/[id]`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/activos/[id]` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074
- **Casos de Uso (CU):** CU-ACT-15, CU-ACT-14, CU-ACT-10, CU-ANL-31, CU-ACT-64, CU-ACT-57, CU-ACT-74
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Vista de 360 grados de un bien patrimonial con pestañas especializadas: datos generales, hoja de vida técnica, historial de mantenimientos, trazabilidad de traslados/custodios, cálculo de depreciación económica y visor de código QR.
1. Usuario accede a la ficha desde el inventario o escaneando un código QR autenticado.
2. Observa el banner superior con estado del bien (los 3 ejes), código, ubicación y botones de acción rápida.
3. Pestaña 1 (General): Especificaciones, marca, modelo, fotos del equipo.
4. Pestaña 2 (Hoja de Vida): Componentes internos, periféricos y cambios de hardware.
5. Pestaña 3 (Mantenimientos): Tabla de tickets e intervenciones preventivas/correctivas.
6. Pestaña 4 (Trazabilidad): Línea de tiempo de traslados, custodios y resoluciones.
7. Pestaña 5 (Económica): Valor de adquisición, depreciación acumulada y valor residual actual.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Header con badges + TabView con 5 pestañas de contenido)
- Header de ficha con fotografía, triple tag de estado y acciones (PrimeReact Card, Tag, Button, SplitButton)
- Pestañas de detalle por dimensión (PrimeReact TabView, TabPanel)
- Timeline de eventos históricos y traslados (PrimeReact Timeline)
- Tabla de intervenciones técnicas e incidencias (PrimeReact DataTable, Column)
- Visor e impresión de etiqueta QR con formato oficial (PrimeReact Dialog, Image, Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `id` | uuid | Sí | UUID válido en ruta | params.id |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton con header y pestañas animadas mientras recupera la ficha completa
- **Empty:** Empty State en pestañas que aún no posean historial (ej. "Sin incidencias registradas")
- **Error:** Error 404 si el ID no existe o 403 si el bien está fuera del ámbito territorial del usuario
- **Móvil (<768px):** En móvil el encabezado se apila verticalmente y las pestañas se convierten en menú horizontal scrollable

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/:id, GET /api/v1/assets/:id/history, GET /api/v1/assets/:id/maintenance, GET /api/v1/assets/:id/depreciation
- [ ] Muestra de forma destacada el estado en los 3 ejes según docs/requirements/modelos-estado.md.
- [ ] Permite imprimir o descargar la etiqueta QR en alta resolución.
- [ ] Cálculo de depreciación lineal conforme a la directiva patrimonial de la universidad.
- [ ] Botones de acción (Editar, Mantenimiento, Traslado) condicionados estrictamente a los roles permitidos.

---

## SCR-010 — Edición de Activo con Concurrencia Optimista (`/activos/[id]/editar`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/activos/[id]/editar` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-009, RF-011, RF-012, RF-013, RF-039
- **Casos de Uso (CU):** CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-SEG-39
- **Roles RBAC:** RESPONSABLE_LAB, ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Modificar los datos descriptivos, técnicos y de asignación física de un activo, protegiendo la consistencia patrimonial mediante control de concurrencia optimista (cabecera If-Match con número de versión).
1. Operador autorizado ingresa a /activos/[id]/editar desde la ficha del activo.
2. Visualiza los datos actuales precargados en el formulario.
3. Modifica campos permitidos (ubicación, puesto, descripción, componentes, estado de conservación).
4. Campos inmutables como código patrimonial o histórico permanecen de solo lectura.
5. Presiona "Guardar Cambios"; el cliente envía la petición PATCH incluyendo If-Match: <version>.
6. Si otro usuario modificó el bien simultáneamente, el sistema alerta de conflicto (412 Precondition Failed) permitiendo recargar sin perder datos.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Formulario en Cards con barra fija de acciones)
- Barra superior con botón Volver y Guardar Cambios (PrimeReact Toolbar, Button)
- Campos de edición agrupados por sección (PrimeReact InputText, Dropdown, InputTextarea, InputNumber)
- Banner de aviso de concurrencia optimista / versión de registro (PrimeReact Message)
- Diálogo de resolución de conflicto ante error 412 (PrimeReact Dialog, Button)
- Toast de feedback (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `id` | uuid | Sí | UUID del activo | params.id |
| `descripcion` | string | Sí | Texto 5-255 caracteres | formulario |
| `laboratorio_id` | uuid | Sí | UUID de sala | formulario |
| `puesto_numero` | number | No | Entero positivo o nulo | formulario |
| `condicion_tecnica` | enum | Sí | OPERATIVO | INOPERATIVO | EN_MANTENIMIENTO | OBSOLETO | formulario |
| `version` | number | Sí | Número de versión entero para concurrencia | entidad |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Form mientras carga el activo y sus catálogos
- **Empty:** No aplica (carga con datos existentes)
- **Error:** Manejo especial de error 412 Precondition Failed con diálogo de comparación de versiones
- **Móvil (<768px):** En móvil la barra de acciones se ancla en la parte inferior de la pantalla para fácil acceso táctil

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/:id, PATCH /api/v1/assets/:id
- [ ] Envía siempre la cabecera If-Match con la versión actual de la entidad.
- [ ] Bloquea la edición del código patrimonial (inmutable salvo proceso de baja o rectificación formal).
- [ ] Genera diff estructurado en la pista de auditoría inmutable de M5.
- [ ] Valida que los cambios de estado cumplan con las transiciones permitidas en modelos-estado.md.

---

## SCR-011 — Carga Masiva Atómica Prevalidada (Wizard en 3 Pasos) (`/activos/importar`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/activos/importar` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-041
- **Casos de Uso (CU):** CU-ACT-41
- **Roles RBAC:** RESPONSABLE_LAB, ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Importar lotes masivos de activos patrimoniales mediante archivo Excel/CSV con prevalidación en cliente, verificación de integridad SHA-256 e inserción atómica "todo o nada" en el backend.
1. Usuario accede a /activos/importar y descarga la plantilla oficial (.xlsx o .csv).
2. Paso 1: Arrastra el archivo completado a la zona de carga.
3. Paso 2: El sistema computa el hash SHA-256 localmente, pre-valida el esquema y muestra la grilla de vista previa con errores destacados en rojo.
4. Si hay errores, el botón "Confirmar Importación" permanece deshabilitado hasta corregir el archivo.
5. Paso 3: Si 100% de filas son válidas, presiona "Procesar Importación Atómica". El backend ejecuta la carga en una sola transacción SQL.
6. Recibe resumen del lote importado con opción de descargar las etiquetas QR en PDF consolidado.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Asistente Wizard con PrimeReact Steps)
- Indicador de pasos del asistente (PrimeReact Steps)
- Zona interactiva de drag-and-drop de archivos (PrimeReact FileUpload)
- Tabla de previsualización de datos con filtrado de filas con error (PrimeReact DataTable, Column, Tag)
- Botón de descarga de plantilla oficial y descarga de reporte de errores (PrimeReact Button)
- Barra de progreso de validación e ingesta (PrimeReact ProgressBar)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `archivo_lote` | file | Sí | Excel (.xlsx) o CSV UTF-8 máx 15MB | archivo |
| `hash_sha256` | string | Sí | Hash SHA-256 de 64 caracteres hex | computado |
| `laboratorio_destino_id` | uuid | Sí | UUID de sala receptora | formulario |

### 5. Estados UI y Responsividad
- **Loading:** ProgressBar activo durante lectura y cálculo de hash criptográfico en cliente
- **Empty:** Paso 1 esperando arrastrar el archivo con instrucciones claras y enlace a la plantilla
- **Error:** Tabla de previsualización colorea celdas con errores (formatos inválidos, códigos duplicados)
- **Móvil (<768px):** En móvil permite seleccionar el archivo mediante el explorador nativo y ver el resumen del lote

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** POST /api/v1/assets/import/validate, POST /api/v1/assets/import/execute, GET /api/v1/assets/import/template
- [ ] Transacción 100% atómica: si una sola fila falla en servidor, se revierte todo el lote sin inconsistencias.
- [ ] Calcula y envía el hash SHA-256 del archivo para garantizar integridad en tránsito.
- [ ] Muestra con precisión número de fila y nombre de columna de cualquier error de validación.
- [ ] Genera códigos QR para todo el lote con opción de descarga de PDF masivo para imprenta.

---

## SCR-012 — Reconciliación Patrimonial Institucional (Directiva MEF) (`/activos/conciliacion`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/activos/conciliacion` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-069, RF-049
- **Casos de Uso (CU):** CU-INV-69, CU-INV-49
- **Roles RBAC:** ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Herramienta de conciliación física vs contable según normativa MEF: comparar los registros del sistema con el inventario físico anual, detectar sobrantes, faltantes o desubicaciones, y emitir el acta oficial de conciliación.
1. Administrador accede a /activos/conciliacion y crea o selecciona un período de inventario anual.
2. Visualiza las métricas comparativas: Total Registrados, Verificados Físicamente, Faltantes y Sobrantes.
3. Carga el archivo de conteo físico escaneado por los técnicos en campo.
4. La pantalla realiza el cruce automático identificando discrepancias de ubicación o estado.
5. Genera el Informe Oficial de Conciliación Patrimonial exportable en PDF y XLSX para Control Patrimonial.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Dashboard comparativo superior + DataTable de discrepancias)
- Métricas de balance patrimonial en Bento Cards (PrimeReact Card, ProgressBar, Badge)
- Selector de período anual de inventario (PrimeReact Dropdown)
- Filtros por estado de conciliación: CONCILIADO, FALTANTE, SOBRANTE, DESUBICADO (PrimeReact SelectButton)
- Tabla de discrepancias con acciones de regularización (PrimeReact DataTable, Column, Tag, Button)
- Modal de generación de acta oficial de conciliación (PrimeReact Dialog, Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `periodo_anio` | number | Sí | Año de 4 dígitos | formulario |
| `laboratorio_id` | uuid | No | UUID de sala o Todas | filtro |
| `estado_conciliacion` | enum | No | TODOS | COINCIDENTE | FALTANTE | SOBRANTE | DESUBICADO | filtro |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton con métricas y tabla durante el cruce de datos
- **Empty:** Empty State: "No se registran discrepancias en el período seleccionado"
- **Error:** ErrorScreen con opción de reintentar si falla la consulta del balance
- **Móvil (<768px):** En móvil las tarjetas de métricas se apilan y la tabla muestra la vista compacta

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/reconciliation/summary, GET /api/v1/assets/reconciliation/discrepancies, POST /api/v1/assets/reconciliation/generate-report
- [ ] Cumple estrictamente las directivas de la Dirección General de Abastecimiento (DGA-MEF).
- [ ] Genera actas foliadas con firmas de los miembros de la Comisión de Inventario.
- [ ] Registra en la pista de auditoría inmutable de M5 el cierre del proceso de conciliación.

---

## SCR-013 — Traslados, Bajas Patrimoniales y Préstamos Externos (`/activos/movimientos`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/activos/movimientos` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-042, RF-043, RF-048
- **Casos de Uso (CU):** CU-ACT-42, CU-ACT-43, CU-ACT-48
- **Roles RBAC:** RESPONSABLE_LAB, ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Gestionar el ciclo de reubicación y desincorporación de bienes: traslados entre salas o facultades con acta de entrega-recepción, trámites de baja patrimonial por obsolescencia o daño irreparable, y préstamos temporales.
1. Usuario accede a /activos/movimientos para ver las solicitudes activas de traslado y baja.
2. Presiona "+ Registrar Movimiento" y selecciona el tipo: TRASLADO, BAJA o PRESTAMO.
3. Para traslados: selecciona el bien, sala origen, sala destino y motivo justificado.
4. Para bajas: adjunta informe técnico justificatorio y resolución de baja.
5. El sistema actualiza el eje de situación_patrimonial a PROCESO_BAJA o mueve el bien según corresponda.
6. Descarga la papeleta de movimiento autorizada en PDF.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Tabs por tipo de movimiento + DataTable)
- Pestañas para Traslados, Bajas y Préstamos (PrimeReact TabView, TabPanel)
- Toolbar de acciones con botón de nuevo movimiento y filtros de estado (PrimeReact Toolbar, Button, Dropdown)
- Tabla de movimientos históricos y pendientes con tags de aprobación (PrimeReact DataTable, Column, Tag)
- Modal de registro de movimiento con selección de activos (PrimeReact Dialog, AutoComplete, Dropdown, InputTextarea, FileUpload)
- Toast de feedback (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `tipo_movimiento` | enum | Sí | TRASLADO | BAJA | PRESTAMO | formulario |
| `activo_id` | uuid | Sí | UUID del bien | formulario |
| `laboratorio_destino_id` | uuid | No | UUID de sala destino | formulario |
| `motivo` | string | Sí | Mínimo 10 caracteres | formulario |
| `documento_sustento` | file | No | PDF máx 10MB | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 5 filas
- **Empty:** Empty State: "No hay movimientos pendientes de autorización"
- **Error:** ErrorState con botón de reintento si falla la consulta
- **Móvil (<768px):** En móvil la tabla colapsa a tarjetas de resumen con acciones rápidas

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/movements, POST /api/v1/assets/movements, PATCH /api/v1/assets/movements/:id/approve
- [ ] Solo el ADMIN puede autorizar bajas patrimoniales definitivas.
- [ ] Cambia de forma atómica la ubicación física del bien al aprobarse el traslado.
- [ ] Genera el documento oficial de papeleta de desplazamiento de bienes.

---

## SCR-014 — Garantías, Contratos de Soporte y Licencias de Software (`/contratos-licencias`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/contratos-licencias` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-066, RF-067
- **Casos de Uso (CU):** CU-ACT-66, CU-ACT-67
- **Roles RBAC:** ADMIN, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Control de garantías de fábrica de equipamiento de laboratorio, contratos de soporte y licenciamiento de software académico/científico (MATLAB, AutoCAD, Windows, etc.) con alertas de vencimiento temprano.
1. Personal técnico accede a /contratos-licencias para monitorear contratos vigentes y licencias.
2. Observa alertas automáticas de contratos próximos a vencer (en 30, 60 y 90 días).
3. Presiona "+ Registrar Licencia" para agregar un paquete de software y asignar las claves a máquinas específicas.
4. Consulta la relación de equipos cubiertos por póliza de garantía vigente ante fallas.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Alertas superiores + DataTable)
- Alertas de expiración en tarjetas coloreadas (PrimeReact Messages, Card)
- Tabla de licencias con cálculo de asientos utilizados vs disponibles (PrimeReact DataTable, Column, ProgressBar, Tag)
- Modal de alta/edición de contrato o licencia (PrimeReact Dialog, InputText, Calendar, InputNumber, Dropdown)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `nombre_software_contrato` | string | Sí | Texto 2-100 caracteres | formulario |
| `proveedor` | string | Sí | Texto 2-100 caracteres | formulario |
| `cantidad_licencias` | number | Sí | Entero mayor a 0 | formulario |
| `fecha_inicio` | date | Sí | Fecha válida | formulario |
| `fecha_vencimiento` | date | Sí | Mayor a fecha_inicio | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 6 filas
- **Empty:** Empty State: "No se registran licencias ni pólizas configuradas"
- **Error:** ErrorScreen si falla la sincronización con el backend
- **Móvil (<768px):** En móvil la barra de asientos muestra porcentaje compacto

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/contracts, POST /api/v1/assets/contracts, GET /api/v1/assets/licenses, POST /api/v1/assets/licenses
- [ ] Alerta visualmente en color amarillo (60 días) y rojo (30 días) contratos por vencer.
- [ ] Controla que no se asignen más licencias que las adquiridas formalmente.
- [ ] Permite vincular activos físicos específicos a la póliza o licencia.

---

## SCR-015 — Kardex de Insumos, Residuos Peligrosos (RESPEL) y RAEE (`/insumos`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/insumos` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-078, RF-081, RF-086
- **Casos de Uso (CU):** CU-ACT-78, 81, 86
- **Roles RBAC:** RESPONSABLE_LAB

### 2. Propósito y Flujo de Usuario
- **Propósito:** Control de inventario de materiales consumibles de laboratorios (químicos, reactivos, cables, componentes electrónicos), gestión ambiental de residuos peligrosos (RESPEL) y manejo de residuos de aparatos eléctricos y electrónicos (RAEE).
1. Responsable de laboratorio accede a /insumos y consulta las existencias en stock.
2. Registra movimientos de entrada o salida de insumos mediante el Kardex (método PEPS).
3. En la pestaña RESPEL registra la generación de residuos peligrosos vinculándolos a su respectiva hoja de seguridad MSDS.
4. En la pestaña RAEE clasifica componentes dados de baja para disposición ambiental final.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Tabs por categoría de insumos/residuos)
- Pestañas para Insumos Generales, RESPEL y RAEE (PrimeReact TabView, TabPanel)
- Alertas de stock mínimo y fecha de caducidad (PrimeReact Message, Tag)
- Tabla de movimientos Kardex (PrimeReact DataTable, Column, Badge)
- Modal de registro de movimiento o generación de residuo (PrimeReact Dialog, Dropdown, InputNumber, Calendar, InputTextarea)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `denominacion` | string | Sí | Texto 2-100 caracteres | formulario |
| `tipo_material` | enum | Sí | REACTIVO | MATERIAL_CONSUMIBLE | RESPEL | RAEE | formulario |
| `stock_actual` | number | Sí | Numérico >= 0 | formulario |
| `stock_minimo` | number | Sí | Numérico >= 0 | formulario |
| `unidad_medida` | string | Sí | Unidad (kg, l, unidades, etc.) | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 5 filas
- **Empty:** Empty State: "Sin insumos registrados en este laboratorio"
- **Error:** ErrorScreen ante fallas de red
- **Móvil (<768px):** En móvil la tabla ofrece scroll horizontal fluido sin truncar unidades de medida

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/supplies, POST /api/v1/assets/supplies/movement, GET /api/v1/assets/hazardous-waste
- [ ] Alerta cuando el stock actual desciende por debajo del stock mínimo establecido.
- [ ] Exige hoja MSDS obligatoria para cualquier registro de material clasificado como RESPEL.
- [ ] Emite reporte consolidado para la Dirección de Gestión Ambiental de la universidad.

---

## SCR-016 — Estaciones de Trabajo y Telemetría por Computadora (`/laboratorios/[id]/estaciones`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/laboratorios/[id]/estaciones` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-056, RF-053
- **Casos de Uso (CU):** CU-ACT-56, 53
- **Roles RBAC:** ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO

### 2. Propósito y Flujo de Usuario
- **Propósito:** Monitorear en tiempo real el estado de las computadoras asignadas a cada puesto de trabajo en la sala: telemetría del agente local (uptime, uso de CPU/RAM/Disco, software instalado, bloqueos y sesión activa).
1. Usuario accede a la pantalla de estaciones de una sala específica.
2. Observa la cuadrícula de puestos con el estado de cada PC (verde: operativa/en línea, gris: apagada, rojo: alerta o fuera de línea).
3. Hace clic en un puesto para ver los detalles de telemetría: hardware, espacio en disco, último reporte del agente y software.
4. Puede ejecutar acciones remotas autorizadas: solicitar reporte de inventario o emitir bloqueo preventivo.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Selector de sala + Grilla de puestos con telemetría)
- Encabezado con métricas de la sala (% PCs encendidas, ocupadas, alertas) (PrimeReact Card, ProgressBar)
- Grilla de puestos tipo plano con íconos de computadoras (PrimeReact DataView, Tag, Badge)
- Drawer lateral o Dialog con el detalle de telemetría del equipo seleccionado (PrimeReact Sidebar, Divider, Knob)
- Botones de acción de telemetría (PrimeReact Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `laboratorio_id` | uuid | Sí | UUID de sala en ruta | params.id |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Grid de puestos de cómputo
- **Empty:** Empty State: "No hay estaciones de cómputo configuradas en esta sala"
- **Error:** ErrorScreen si falla la conexión con el servicio de telemetría
- **Móvil (<768px):** En móvil la grilla se ajusta a 2 columnas con tarjetas compactas

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/workstations/:labId, GET /api/v1/assets/workstations/:id/telemetry, POST /api/v1/assets/workstations/:id/command
- [ ] Muestra la última señal de vida (heartbeat) de cada PC con antigüedad en minutos.
- [ ] Alerta si el disco duro principal tiene menos de 10% de espacio libre disponible.
- [ ] Sincroniza periódicamente el estado sin recargar la página completa.

---

## SCR-037 — Inventario Móvil Offline-First (Terminal Kiosco) (`/inventario-movil`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/inventario-movil` · **Grupo:** `terminal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-065
- **Casos de Uso (CU):** CU-INV-65
- **Roles RBAC:** TECNICO, RESPONSABLE_LAB

### 2. Propósito y Flujo de Usuario
- **Propósito:** Aplicación web progresiva (PWA) de pantalla completa optimizada para smartphones y terminales de escaneo: permite realizar el inventario físico en sótanos o salas sin cobertura Wi-Fi almacenando lecturas en IndexedDB y sincronizando automáticamente al reconectar.
1. Técnico abre /inventario-movil en su dispositivo móvil antes de iniciar la ronda de campo.
2. Presiona "Descargar Base Local" para almacenar en IndexedDB el catálogo de bienes de la sala objetivo.
3. Activa la cámara o lector láser para escanear de forma continua los códigos QR o de barras de los equipos.
4. La pantalla emite feedback sonoro y háptico confirmando cada lectura y marcando el bien como "Verificado".
5. Al terminar la ronda o detectar conexión de red, presiona "Sincronizar Lote con Servidor" consolidando los datos.

### 3. Propuesta de Layout y Componentes
- **Layout:** TerminalFullScreenLayout (Interfaz oscura de alto contraste sin barra de navegación lateral)
- Visor de cámara para lectura de QR (integración HTML5 QR Scanner + Canvas)
- Contador en tiempo real de bienes escaneados vs pendientes (PrimeReact ProgressBar, Badge)
- Lista rápida de últimos 5 bienes leídos en sesión local (PrimeReact DataTable / DataView)
- Botón gigante de sincronización con indicador de conexión online/offline (PrimeReact Button)
- Toast con feedback auditivo y visual (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `codigo_escaneado` | string | Sí | Código QR o código de barras | escaner |
| `laboratorio_id` | uuid | Sí | UUID de sala seleccionada | almacen_local |

### 5. Estados UI y Responsividad
- **Loading:** Spinner compacto mientras guarda en IndexedDB local
- **Empty:** Estado inicial: "Cámara lista para escanear etiquetas"
- **Error:** Indicador visual si se escanea un código no reconocido o perteneciente a otra sala
- **Móvil (<768px):** 100% diseñado para uso vertical en smartphones con botones de al menos 54px para uso con guantes

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/assets/offline-pack/:labId, POST /api/v1/assets/reconciliation/sync-batch
- [ ] Funciona 100% desconectado de internet una vez descargado el paquete local de la sala.
- [ ] Almacena las lecturas en IndexedDB con marca de tiempo y coordenadas aproximadas.
- [ ] Resuelve conflictos de duplicados en la cola de sincronización de manera determinista.

---
