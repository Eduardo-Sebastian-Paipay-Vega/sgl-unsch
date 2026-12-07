# 00. Documentación Relacional — SCR-028: Analítica Económica (TCO), Riesgo y Detección de Anomalías

> Fuente única de trazabilidad de la pantalla `/analitica` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-028` |
| **Nombre funcional** | Analítica Económica (TCO), Riesgo y Detección de Anomalías |
| **Ruta URL** | `/analitica` |
| **Módulo** | `M4 analytics` |
| **Grupo / Superficie** | `internal` |
| **Release** | `R2` |
| **Requisitos Funcionales (RF)** | `RF-070`, `RF-071`, `RF-032`, `RF-072` |
| **Casos de Uso (CU)** | `CU-REP-70`, `CU-REP-71`, `CU-ANL-32`, `CU-REP-72` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` *(Nota: `routes-map.json` advierte que el actor «Director de Escuela» citado en fichas previas no es canónico)* |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` (página existente en `apps/web/src/app/(dashboard)/analitica/page.tsx` como `STUB`) |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Tablero de inteligencia financiera y operativa: cálculo del Costo Total de Propiedad (`TCO` = adquisición + mantenimientos + licencias + energía, `RF-070`), evaluación de matriz de riesgo e impacto (`RF-071`), análisis de fallas recurrentes (`RF-032`) y detección de anomalías en telemetría (`RF-072`).
1. Usuario accede a `/analitica` y filtra por ámbito (`facultad_id` / `laboratorio_id`) y `umbral_costo_reemplazo` (ej. `50%`–`70%`).
2. Analiza las tarjetas de resumen TCO y el gráfico comparativo de costo acumulado vs. valor de reposición (`RF-070`).
3. Revisa la matriz de riesgo tecnológico / impacto operativo (`RF-071`) y el ranking de fallas recurrentes (`RF-032`).
4. Inspecciona la tabla de anomalías detectadas en telemetría o frecuencia de averías (`RF-072`) y ejecuta análisis bajo demanda.

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `002`, `003`):**
  - `activos` (`id`, `codigo_institucional`, `categoria`, `marca`, `modelo`, `condicion_tecnica`, `laboratorio_id`, `fecha_adquisicion`)
  - `laboratorios`, `facultades`, `escuelas`
  - `tickets_incidencia` (`id`, `activo_id`, `laboratorio_id`, `prioridad`, `estado`, `fecha_creacion`, `fecha_resolucion`)
  - `telemetria_lecturas` (`id`, `activo_id`, `laboratorio_id`, `bios_serial`, `hardware_specs`, `red_specs`, `recibido_en`)
  - `eventos_dominio` (`id`, `entidad`, `entidad_id`, `tipo_evento`, `datos`, `ocurrido_en`)
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/analitica/tco/{id}` (`RF-070`, `PLANNED`, reemplaza al `STUB` `GET /api/v1/analytics/tco/:labId`).
  - `POST /api/v1/analitica/riesgos/evaluar-impacto` (`RF-071`, `PLANNED`).
  - `GET /api/v1/analitica/fallas-recurrentes` (`RF-032`, `PLANNED`).
  - `POST /api/v1/telemetria/analizar-anomalias` (`RF-072`, `PLANNED`).

## 4. Límites Out-of-Scope
- No ejecutar bajas patrimoniales ni órdenes de compra directamente desde `/analitica`; derivar al flujo de movimientos/bajas de `M2 assets`.
- No introducir el rol «Director de Escuela» fuera del catálogo cerrado de 4 roles (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`).
