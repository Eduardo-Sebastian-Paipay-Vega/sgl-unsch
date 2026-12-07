# 00. Documentación Relacional — SCR-036: Bitácora Experimental de Equipamiento de Alta Gama

> Fuente única de trazabilidad de la pantalla `/bitacora-investigacion` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-036` |
| **Nombre funcional** | Bitácora Experimental de Equipamiento de Alta Gama |
| **Ruta URL** | `/bitacora-investigacion` |
| **Módulo** | `M6 academic` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-085` |
| **Casos de Uso (CU)** | `CU-ACA-85` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_LAB` (catálogo cerrado MVP) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` · Release `R2` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Registro trazable de corridas experimentales y parámetros de operación en instrumental científico de alta gama (cromatógrafos, difractómetros, servidores HPC): control de horas efectivas de encendido, verificación de calibración previa y vinculación con proyectos de investigación VRI-UNSCH (`RF-085`).
1. El responsable de laboratorio o investigador autorizado accede a `/bitacora-investigacion` y selecciona el activo de alta gama (`activos`).
2. Registra una nueva corrida experimental ingresando el código de proyecto VRI-UNSCH, condiciones ambientales/parámetros iniciales y estado de calibración.
3. Al finalizar la corrida, registra las horas efectivas de uso (`> 0`) y observaciones técnicas del instrumental.
4. Los registros alimentan el cálculo de desgaste, mantenimiento predictivo y TCO en M4, así como evidencias para SUNEDU.

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Entidades / Tablas BD relacionadas (`database/migrations/005_academico_analitica.sql` y `001`):**
  - `activos` (equipos científicos de alta gama, código institucional, condición técnica).
  - `laboratorios` (ubicación del equipo científico).
  - `dossiers_acreditacion` (consumo agregado de evidencias SUNEDU/ICACIT).
  - *(Nota de esquema: la tabla específica de corridas experimentales se definirá en migración de Release 2 conforme a `SDD-M4-M6-analytics-academic.md`).*
- **Endpoints API previstos (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/academic/research-log` (`RF-085`, `PLANNED`) — consulta de bitácora por equipo y proyecto.
  - `POST /api/v1/investigacion/corridas-experimentales` (`RF-085`, `PLANNED`) — registro de corrida experimental en equipo de alta gama.
  - Formato de error estándar: **RFC 9457** (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`, `code`, `correlationId`).

## 4. Límites Out-of-Scope
- No incorporar funcionalidades ni campos fuera de `RF-085`.
- No permitir edición retroactiva de horas ya consolidadas en cálculo de TCO/desgaste sin trazabilidad.
