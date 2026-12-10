# 00. Documentación Relacional — SCR-027: Centro de Reportes Estructurados y Exportación CSV/XLSX

> Fuente única de trazabilidad de la pantalla `/reportes` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-027` |
| **Nombre funcional** | Centro de Reportes Estructurados y Exportación CSV/XLSX |
| **Ruta URL** | `/reportes` |
| **Módulo** | `M4 analytics` |
| **Grupo / Superficie** | `internal` |
| **Release** | `R2` |
| **Requisitos Funcionales (RF)** | `RF-034`, `RF-035` |
| **Casos de Uso (CU)** | `CU-ANL-34`, `CU-ANL-35` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (filtrado territorial según `ambitos_usuario`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Generador de reportes técnicos y patrimoniales con filtros multicriterio avanzados, plantillas predefinidas (inventario, incidencias, mantenimientos, depreciación/hojas de vida) y exportación estandarizada en `XLSX` institucional, `CSV` y `PDF` foliado.
1. Usuario accede a `/reportes` y selecciona una plantilla predefinida (`tipo_reporte`: `INVENTARIO | INCIDENCIAS | MANTENIMIENTOS | DEPRECIACION`).
2. Configura filtros de ámbito (`facultad_id`, `laboratorio_id`), `categoria`, estado técnico y rango de fechas (`fecha_inicio`, `fecha_fin >= fecha_inicio`).
3. Ejecuta "Previsualizar Reporte" para inspeccionar las primeras 50 filas en la tabla de vista previa (`RF-034`).
4. Selecciona el formato de salida (`XLSX | CSV | PDF`) y descarga el archivo compilado por el servidor con logotipo UNSCH y metadatos de autoría (`RF-035`).

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `002`, `003`, `005`):**
  - `activos` (`id`, `codigo_institucional`, `codigo_patrimonial_sbn`, `categoria`, `marca`, `modelo`, `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`, `laboratorio_id`, `fecha_adquisicion`)
  - `laboratorios`, `escuelas`, `facultades` (jerarquía institucional para filtros y agrupación)
  - `tickets_incidencia` (`id`, `codigo_ticket`, `activo_id`, `laboratorio_id`, `prioridad`, `estado`, `fecha_creacion`, `fecha_resolucion`)
  - `eventos_dominio` (`id`, `entidad`, `entidad_id`, `tipo_evento`, `ocurrido_en`)
  - `ambitos_usuario` (restricción de ámbito territorial por rol)
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/reportes/{tipo}` (`RF-034`, `PLANNED`, consulta estructurada y exportación según parámetros `formato`, `fecha_inicio`, `fecha_fin`, ámbito).
  - *(Nota: `m4-analytics.md` referencia además `GET /api/v1/analytics/reports/templates` y `POST /api/v1/analytics/reports/generate` como contrato frontend-first para plantillas y generación asíncrona de archivos grandes).*

## 4. Límites Out-of-Scope
- No generar reportes de calificaciones, matrícula ni asistencia escolar (ajeno a SGL-UNSCH).
- No permitir consultas sin límite de filas en exportación síncrona (>100,000 registros deben rechazarse o derivarse a cola/notificación).
- No modificar registros patrimoniales ni incidencias desde la vista previa de reportes.
