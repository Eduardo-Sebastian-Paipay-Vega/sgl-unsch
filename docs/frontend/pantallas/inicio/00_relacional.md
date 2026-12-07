# 00. Documentación Relacional — SCR-025: Dashboard Operativo por Laboratorio en Tiempo Real

> Fuente única de trazabilidad de la pantalla `/inicio` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-025` |
| **Nombre funcional** | Dashboard Operativo por Laboratorio en Tiempo Real |
| **Ruta URL** | `/inicio` |
| **Módulo** | `M4 analytics` |
| **Grupo / Superficie** | `internal` |
| **Release** | `MVP` (R2: actualización en tiempo real vía WebSocket) |
| **Requisitos Funcionales (RF)** | `RF-033`, `RF-036` |
| **Casos de Uso (CU)** | `CU-ANL-33`, `CU-ANL-36` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN` (ámbito global UNSCH), `RESPONSABLE_FACULTAD` (facultades asignadas), `RESPONSABLE_LAB` (laboratorios asignados), `TECNICO` (laboratorios asignados) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Pantalla principal de inicio tras el login: panel de control gerencial y operativo que presenta la disponibilidad global de laboratorios (% puestos operativos sobre puestos totales), métricas de confiabilidad (`MTBF`/`MTTR`), volumen de incidencias activas y alertas urgentes de mantenimiento.
1. El usuario autenticado ingresa a `/inicio`.
2. El sistema adapta automáticamente el alcance del dashboard según su rol y registros en `ambitos_usuario` (global para `ADMIN`, facultades para `RESPONSABLE_FACULTAD`, laboratorios para `RESPONSABLE_LAB` y `TECNICO`).
3. Visualiza las tarjetas de KPIs principales: Disponibilidad global (`RF-033`), Activos operativos, Incidencias abiertas y `MTBF`/`MTTR` promedio (`RF-036`).
4. Revisa los gráficos de tendencia de incidencias y disponibilidad por laboratorio, filtrando por ámbito (`ambito_filtro_id`) y rango temporal (`HOY | SEMANA | MES | SEMESTRE`).
5. Inspecciona la tabla compacta de actividad reciente / incidencias críticas y navega a `/incidencias/[id]` o `/laboratorios/[id]/mapa`.

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `002`, `003`, `005`):**
  - `laboratorios` (`id`, `escuela_id`, `codigo_sala`, `nombre_lab`, `capacidad_puestos`, `esta_activo`)
  - `puestos_trabajo` (`id`, `laboratorio_id`, `codigo_puesto`, `condicion` IN `('HABILITADO', 'INHABILITADO')`)
  - `activos` (`id`, `laboratorio_id`, `puesto_id`, `condicion_tecnica` IN `('OPERATIVO', 'EN_FALLA', 'EN_MANTENIMIENTO')`, `disponibilidad` IN `('DISPONIBLE', 'PRESTADO', 'EN_TRASLADO')`, `situacion_patrimonial` IN `('ACTIVO', 'BAJA_EN_TRAMITE', 'DE_BAJA')`)
  - `tickets_incidencia` (`id`, `codigo_ticket`, `activo_id`, `laboratorio_id`, `prioridad`, `estado`, `fecha_creacion`, `fecha_resolucion`)
  - `eventos_dominio` (`id`, `entidad`, `entidad_id`, `tipo_evento`, `estado_previo`, `estado_nuevo`, `ocurrido_en`)
  - `ambitos_usuario` (`usuario_id`, `facultad_id`, `laboratorio_id`) — filtrado territorial RBAC.
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/dashboard/resumen` (`RF-033`, `PLANNED`, reemplaza al `STUB` `GET /api/v1/analytics/dashboard`).
  - `GET /api/v1/analytics/reliability` (`STUB`, métricas `MTBF`/`MTTR`; pendiente de conciliación con `RF-036`/`RF-032`).
  - `WSS /ws/v1/laboratorios/{id}` (`RF-036`, `PLANNED` R2, canal en tiempo real; fallback SSE pendiente de `DP-01`).
  - *(Nota: `m4-analytics.md` referencia además `GET /api/v1/analytics/dashboard/charts` y `GET /api/v1/analytics/dashboard/recent-activity` como desglose frontend-first).*

## 4. Límites Out-of-Scope
- No incluir datos académicos de estudiantes, notas, matrícula ni roles fuera del catálogo cerrado (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`).
- No permitir edición directa de activos o cierre de incidencias desde el dashboard; toda mutación redirige a `/activos/[id]` o `/incidencias/[id]`.
- En MVP no exigir conexión WebSocket activa si `BE_WS` aún está en `PLANNED` (R2); degradar limpiamente a polling o recarga manual.
