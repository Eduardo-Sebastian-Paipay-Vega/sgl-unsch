# Especificación de Pantallas — Módulo: M6 academic

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **4**.

---

## SCR-033 — Gestión de Prácticas Académicas (Puestos, Asistencia y Despacho) (`/practicas`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/practicas` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-054, RF-055, RF-079
- **Casos de Uso (CU):** CU-ACA-54, 55, 79
- **Roles RBAC:** ADMIN, RESPONSABLE_LAB

### 2. Propósito y Flujo de Usuario
- **Propósito:** Control de sesiones de práctica de laboratorio: asignación de puestos de cómputo a estudiantes matriculados, registro de asistencia mediante código QR, control de puntualidad y entrega/recepción de equipamiento especializado para la sesión.
1. Responsable de laboratorio o docente inicia una sesión de práctica programada.
2. El sistema proyecta o muestra el código QR de sesión de práctica.
3. Los estudiantes escanean el QR desde sus terminales o teléfonos, registrando su asistencia y ocupando automáticamente un puesto libre en el mapa.
4. El responsable supervisa en tiempo real el plano de ocupación de puestos y despacha kits complementarios si aplica.
5. Al concluir el turno, cierra la sesión académica emitiendo el consolidado de asistencia.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Plano de puestos en vivo + Tabla de asistencia)
- Barra superior de sesión académica (Asignatura, Docente, Turno, Hora restante) (PrimeReact Toolbar, Tag, Badge)
- Grilla visual interactiva de puestos del laboratorio en tiempo real (PrimeReact DataView, Card, Tag)
- Tabla de estudiantes asistentes con hora de registro y puesto asignado (PrimeReact DataTable, Column, Button)
- Modal de proyección de código QR dinámico de asistencia (PrimeReact Dialog, Image)
- Toast de confirmación (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `codigo_asignatura` | string | Sí | Alfanumérico 4-10 caracteres | formulario |
| `grupo_practica` | string | Sí | Texto máx 10 caracteres | formulario |
| `docente_nombre` | string | Sí | Texto 2-100 caracteres | formulario |
| `laboratorio_id` | uuid | Sí | UUID de sala | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton con plano de puestos y tabla de lista
- **Empty:** Empty State: "No hay sesión de práctica activa en este momento"
- **Error:** ErrorScreen ante fallos de sincronización
- **Móvil (<768px):** En móvil permite al docente pasar asistencia manual con toques sobre la lista de alumnos

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/academic/practices/active, POST /api/v1/academic/practices/start, POST /api/v1/academic/practices/attendance, PATCH /api/v1/academic/practices/:id/close
- [ ] Asigna un puesto de trabajo único por alumno impidiendo colisiones o doble asignación.
- [ ] Registra marcas temporales exactas de ingreso y salida.
- [ ] Exporta la lista de asistencia en formato compatible con el sistema académico.

---

## SCR-034 — Calendario y Reservas Extraordinarias de Laboratorios (`/reservas`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/reservas` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-062, RF-063, RF-076
- **Casos de Uso (CU):** CU-ACA-62, 63, 76
- **Roles RBAC:** ADMIN, RESPONSABLE_LAB

### 2. Propósito y Flujo de Usuario
- **Propósito:** Gestión de solicitudes de uso extraordinario de salas de cómputo y laboratorios: reservas para exámenes de admisión, talleres de extensión, sustentaciones de tesis o contingencias académicas con verificación de disponibilidad de aforo.
1. Usuario autorizado ingresa a /reservas para planificar el uso de salas.
2. Revisa el calendario con la disponibilidad de las salas por franjas horarias.
3. Selecciona una sala, fecha y rango de horas disponible, completando el formulario de solicitud.
4. El responsable de la sala evalúa la petición, autoriza o rechaza con motivo formal.
5. Al confirmarse la reserva, el calendario bloquea la sala evitando duplicidad de programación.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Calendario semanal/mensual de salas + Panel de solicitudes)
- Calendario de reservas por franja horaria (PrimeReact Calendar o vista semanal tipo agenda)
- Filtros por Facultad y Sala (PrimeReact Dropdown)
- Tabla de solicitudes pendientes de aprobación (PrimeReact DataTable, Column, Tag, Button)
- Modal de registro de nueva reserva (PrimeReact Dialog, Calendar, Dropdown, InputText, InputTextarea)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `laboratorio_id` | uuid | Sí | UUID de sala | formulario |
| `fecha_inicio` | datetime | Sí | Fecha y hora futura válida | formulario |
| `fecha_fin` | datetime | Sí | Mayor a fecha_inicio | formulario |
| `motivo_evento` | string | Sí | Mínimo 10 caracteres | formulario |
| `aforo_requerido` | number | Sí | Menor o igual al aforo de la sala | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton de agenda semanal
- **Empty:** Empty State: "No hay reservas programadas para la semana"
- **Error:** ErrorScreen si falla la consulta del calendario
- **Móvil (<768px):** En móvil la vista agenda se convierte en listado cronológico de eventos del día

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/academic/reservations, POST /api/v1/academic/reservations, PATCH /api/v1/academic/reservations/:id/approve
- [ ] Valida que el aforo solicitado no exceda la capacidad máxima del ambiente (RN-ACA-04).
- [ ] Impide solapamiento o traslape de horarios en la misma sala.

---

## SCR-035 — Portal Estudiante / Turnos Libres Open Lab (`/open-lab`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/open-lab` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-083
- **Casos de Uso (CU):** CU-ACA-83
- **Roles RBAC:** ADMIN, DIFERIDO:RF-083/DP-02

### 2. Propósito y Flujo de Usuario
- **Propósito:** Gestión de turnos libres en salas de cómputo para estudiantes fuera del horario de clases regulares: reserva de puesto de estudio individual, consulta de disponibilidad de computadoras en tiempo real y registro de ingreso.
1. Estudiante consulta los laboratorios con puestos disponibles para acceso libre.
2. Selecciona una sala y solicita un turno de uso libre (1 a 2 horas).
3. Al llegar al laboratorio, confirma su llegada escaneando el código QR del puesto asignado.
4. El sistema controla el tiempo de sesión liberando el puesto automáticamente al finalizar.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar (Portal de autoservicio de turnos con tarjetas de salas)
- Tarjetas de salas con contador de puestos libres disponibles (PrimeReact Card, Badge, ProgressBar)
- Modal de reserva de turno libre para estudiante (PrimeReact Dialog, Calendar, Button)
- Toast de confirmación (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `laboratorio_id` | uuid | Sí | UUID de sala con acceso libre | formulario |
| `duracion_horas` | number | Sí | 1 o 2 horas | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Cards de salas
- **Empty:** Empty State: "No hay salas de cómputo en horario de Open Lab en este momento"
- **Error:** ErrorScreen ante desconexión
- **Móvil (<768px):** Adaptado a pantallas móviles de estudiantes con botones táctiles claros

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/academic/open-lab/availability, POST /api/v1/academic/open-lab/reserve
- [ ] Módulo catalogado como Release 2 con rol de acceso de estudiantes regulado por decisión DP-02.
- [ ] Control estricto de aforo sin exceder la capacidad física instalada.

---

## SCR-036 — Bitácora Experimental de Equipamiento de Alta Gama (`/bitacora-investigacion`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/bitacora-investigacion` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-085
- **Casos de Uso (CU):** CU-ACA-85
- **Roles RBAC:** ADMIN, RESPONSABLE_LAB

### 2. Propósito y Flujo de Usuario
- **Propósito:** Registro de uso y parámetros de operación para instrumental científico de alta gama (cromatógrafos, difractómetros de rayos X, servidores de cálculo de alto rendimiento): control de horas de encendido, calibración previa y proyectos de investigación asociados.
1. Investigador o técnico autorizado accede a la bitácora antes de iniciar un experimento.
2. Selecciona el equipo especializado y registra el proyecto de investigación (código VRI-UNSCH).
3. Ingresa las condiciones ambientales y parámetros de operación iniciales.
4. Al concluir, registra las horas efectivas de uso y observaciones técnicas del instrumental.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Listado de proyectos y bitácora de uso)
- Buscador de equipos científicos de alta gama (PrimeReact Dropdown, Card)
- Tabla de registros de la bitácora con horas de uso acumuladas (PrimeReact DataTable, Column, Tag)
- Modal de registro de sesión experimental (PrimeReact Dialog, InputText, Dropdown, InputNumber, InputTextarea)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `activo_id` | uuid | Sí | UUID del equipo de alta gama | formulario |
| `codigo_proyecto_vri` | string | Sí | Código oficial de proyecto de investigación | formulario |
| `horas_uso` | number | Sí | Numérico mayor a 0 | formulario |
| `observaciones` | string | No | Texto libre | formulario |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 5 filas
- **Empty:** Empty State: "Sin registros de uso experimental para este equipo"
- **Error:** ErrorScreen si falla la consulta
- **Móvil (<768px):** En móvil la tabla colapsa a tarjetas de sesión con datos resumidos

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/academic/research-log, POST /api/v1/academic/research-log
- [ ] Soporta evidencias para la Dirección de Investigación y el licenciamiento SUNEDU.
- [ ] Almacena horas de uso para alimentar el cálculo de desgaste y TCO en M4.

---
