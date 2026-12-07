# 00. Documentación Relacional — SCR-033: Gestión de Prácticas Académicas (Puestos, Asistencia y Despacho)

> Fuente única de trazabilidad de la pantalla `/practicas` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-033` |
| **Nombre funcional** | Gestión de Prácticas Académicas (Puestos, Asistencia y Despacho) |
| **Ruta URL** | `/practicas` |
| **Módulo** | `M6 academic` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-054`, `RF-055`, `RF-079` |
| **Casos de Uso (CU)** | `CU-ACA-54`, `CU-ACA-55`, `CU-ACA-79` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_LAB` (catálogo cerrado MVP; docentes/estudiantes no tienen cuenta) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` · Release `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Control integral de sesiones de práctica de laboratorio: asignación nominal de puestos de cómputo a estudiantes matriculados por grupo (`RF-054`), apertura/cierre inmutable de sesión con registro de asistencia (`RF-055`) y despacho/recepción de insumos o kits complementarios vinculados a la sesión (`RF-079`).
1. El responsable de laboratorio selecciona laboratorio, periodo académico y grupo de práctica (`grupos_practica`), verificando o asignando puestos nominales sin colisiones (`matriculas_puesto_grupo`, `RF-054`).
2. Inicia una sesión de práctica (`sesiones_practica` en estado `ABIERTA`) con tema y guía de práctica, generando el código QR dinámico de asistencia (`RF-055`).
3. Supervisa en vivo el mapa de ocupación de puestos (`puestos_trabajo` con condición `HABILITADO` / `INHABILITADO`) y la tabla de asistencia (`asistencias_detalle`).
4. Registra el despacho de insumos o kits desde almacén hacia la sesión activa (`kardex_movimientos.referencia_sesion_id`, `RF-079`).
5. Al concluir el turno, cierra la sesión (`estado = 'CERRADA'`, cálculo de `hash_bitacora` SHA-256 inmutable vía trigger `fn_sesion_cerrada_inmutable`) y exporta el consolidado de asistencia.

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Entidades / Tablas BD relacionadas (`database/migrations/005_academico_analitica.sql` y `001`):**
  - `laboratorios` (sala, aforo y ubicación física).
  - `puestos_trabajo` (`condicion` `'HABILITADO' | 'INHABILITADO'`, `etiqueta`, `version`).
  - `grupos_practica` (`laboratorio_id`, `periodo_academico`, `codigo_asignatura`, `nombre_asignatura`, `grupo_codigo`, `docente_responsable_nombre`, `version`).
  - `matriculas_puesto_grupo` (`grupo_id`, `puesto_id`, `codigo_estudiante`, `nombre_estudiante`; constraints `uq_grupo_puesto` y `uq_grupo_estudiante`).
  - `sesiones_practica` (`grupo_id`, `laboratorio_id`, `tema_practica`, `guia_practica_codigo`, `estado` `'ABIERTA' | 'CERRADA'`, `asistencias_detalle` JSONB, `incidencias_observadas`, `hash_bitacora`, `version`).
  - `activos` (equipos asociados a cada puesto de trabajo).
  - `kardex_movimientos` (FK `referencia_sesion_id` → `sesiones_practica.id` para `RF-079`).
- **Endpoints API previstos (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/academic/labs/:labId/seats` (`RF-054`, `STUB`) — consulta de puestos del laboratorio.
  - `POST /api/v1/academic/seats/assign` (`RF-054`, `STUB`) — asignación de puesto a estudiante.
  - `POST /api/v1/academico/grupos/{id}/matriculas` (`RF-054`, `PLANNED`) — matrícula nominal puesto–grupo.
  - `POST /api/v1/academico/sesiones/abrir` (`RF-055`, `PLANNED`) — apertura de sesión de práctica.
  - `POST /api/v1/academic/attendance` (`RF-055`, `STUB`) — registro de asistencia por QR o manual.
  - `POST /api/v1/academico/sesiones/cerrar` (`RF-055`, `PLANNED`) — cierre inmutable de sesión.
  - `POST /api/v1/academico/sesiones/{id}/despacho-insumos` (`RF-079`, `PLANNED`) — despacho de insumos vinculados a la sesión.
  - Formato de error estándar: **RFC 9457** (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`, `code`, `correlationId`).

## 4. Límites Out-of-Scope
- No incorporar funcionalidades ni campos fuera de `RF-054`, `RF-055` y `RF-079`.
- No crear cuentas de usuario para docentes o estudiantes en el MVP (los estudiantes/docentes se registran como datos nominales en `grupos_practica` y `matriculas_puesto_grupo`).
- No permitir edición ni eliminación de una sesión en estado `CERRADA` (inmutabilidad garantizada por BD).
