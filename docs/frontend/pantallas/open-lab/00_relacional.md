# 00. Documentación Relacional — SCR-035: Portal Estudiante / Turnos Libres Open Lab

> Fuente única de trazabilidad de la pantalla `/open-lab` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-035` |
| **Nombre funcional** | Portal Estudiante / Turnos Libres Open Lab |
| **Ruta URL** | `/open-lab` |
| **Módulo** | `M6 academic` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-083` |
| **Casos de Uso (CU)** | `CU-ACA-83` |
| **Actores / Roles RBAC** | `ADMIN`, `DIFERIDO:RF-083/DP-02` *(el acceso de estudiantes se habilita exclusivamente si la decisión `DP-02` de Release 2 aprueba cuentas estudiantiles; en MVP solo `ADMIN` en catálogo cerrado)* |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` · Release `R2` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Gestión de turnos libres en salas de cómputo para estudio individual fuera del horario de clases regulares: consulta de disponibilidad de puestos en tiempo real, reserva de turno (1 a 2 horas) y confirmación de llegada mediante código QR del puesto asignado (`RF-083`).
1. El usuario consulta los laboratorios habilitados para Open Lab con su contador de puestos libres en tiempo real.
2. Selecciona una sala y solicita un turno de uso libre (`1` o `2` horas).
3. Al llegar al laboratorio, confirma su ingreso escaneando el código QR del puesto asignado.
4. El sistema controla el tiempo restante de sesión y libera automáticamente el puesto al concluir.

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Entidades / Tablas BD relacionadas (`database/migrations/005_academico_analitica.sql` y `001`):**
  - `laboratorios` (salas habilitadas para horario Open Lab y aforo máximo).
  - `puestos_trabajo` (`condicion` `'HABILITADO' | 'INHABILITADO'`, `etiqueta`, `version`).
  - `activos` (estaciones de cómputo asociadas a cada puesto).
  - *(Nota de esquema: la tabla de turnos Open Lab se definirá en migración de Release 2 conforme a `SDD-M4-M6-analytics-academic.md` y decisión `DP-02`).*
- **Endpoints API previstos (`docs/arquitectura/routes-map.json` y especificación M6):**
  - `GET /api/v1/academic/open-lab/availability` (`RF-083`, `PLANNED`) — disponibilidad en tiempo real por laboratorio.
  - `POST /api/v1/estudiantes/open-lab/reservar` (`RF-083`, `PLANNED`, permisos `DIFERIDO:RF-083/DP-02`) — reserva de turno libre Open Lab.
  - Formato de error estándar: **RFC 9457** (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`, `code`, `correlationId`).

## 4. Límites Out-of-Scope
- No incorporar funcionalidades ni campos fuera de `RF-083`.
- No crear ni habilitar rol estudiante en el MVP fuera de lo regulado por la decisión diferida `DIFERIDO:RF-083/DP-02`.
- No permitir exceder el aforo físico de `puestos_trabajo` en estado `HABILITADO`.
