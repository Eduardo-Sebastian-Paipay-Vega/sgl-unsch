# 00. Documentación Relacional — SCR-013: Traslados, Bajas Patrimoniales y Préstamos Externos

> Fuente única de trazabilidad de la pantalla `/activos/movimientos` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-013` |
| **Nombre funcional** | Traslados, Bajas Patrimoniales y Préstamos Externos |
| **Ruta URL** | `/activos/movimientos` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-042` (R2), `RF-043` (R2), `RF-048` (R3, diferido por P-09) |
| **Casos de Uso (CU)** | `CU-ACT-42`, `CU-ACT-43`, `CU-ACT-48` |
| **Actores / Roles RBAC** | `RESPONSABLE_LAB`, `ADMIN` (y `TECNICO` para dictamen técnico en `POST /api/v1/activos/{id}/baja/dictamen` de `RF-043`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Gestionar el ciclo de reubicación y desincorporación de bienes patrimoniales respetando el modelo canónico de tres ejes (`modelos-estado.md` §1 y §3):
  1. **Traslados (`RF-042`):** En misma facultad nace en `PENDIENTE_RECEPCION`; entre facultades distintas nace en `PENDIENTE_APROBACION` (requiere aprobación de `ADMIN` / Control Patrimonial). Los activos pasan a `disponibilidad = EN_TRASLADO` al solicitar y cambian `laboratorio_id`/`responsable_custodio_id` una sola vez al pasar a `APLICADO` (`INV-TRA-01..07`).
  2. **Bajas Patrimoniales (`RF-043`):** Flujo en 3 etapas: `RESPONSABLE_LAB` solicita (`ACTIVO → BAJA_EN_TRAMITE`), `TECNICO` emite dictamen técnico, y solo `ADMIN` autoriza la baja definitiva (`BAJA_EN_TRAMITE → DE_BAJA`, estado terminal, `INV-ACT-01`).
  3. **Préstamos (`RF-048`, R3):** Registro de préstamo (`DISPONIBLE → PRESTADO`, exige `condicion_tecnica = OPERATIVO`) y devolución (`PRESTADO → DISPONIBLE`).

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Tablas PostgreSQL verificadas (`database/migrations/`):**
  - `activos` (`001_initial_schema.sql`, `003_activos.sql`): `id`, `codigo_institucional` (inmutable tras traslado, `INV-TRA-07`), `condicion_tecnica`, `disponibilidad` (`DISPONIBLE` | `PRESTADO` | `EN_TRASLADO`), `situacion_patrimonial` (`ACTIVO` | `BAJA_EN_TRAMITE` | `DE_BAJA`), `laboratorio_id`, `responsable_custodio_id`, `version`. Restricción `ck_activos_baja_sin_movimiento`.
  - `laboratorios`, `escuelas`, `facultades` (`001_initial_schema.sql`): determinan si el traslado es intra-facultad o inter-facultad (`INV-TRA-01`).
  - `usuarios` (`001_initial_schema.sql`): solicitante, custodio destino y autorizador.
  - `auditoria_eventos` (`001_initial_schema.sql`): trazabilidad WORM de cada transición.
  - *Nota R2/R3:* tablas dedicadas de `solicitudes_traslado`, `expedientes_baja` y `prestamos` pendientes de migración posterior a `005`.
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `POST /api/v1/activos/traslados/solicitar` (`RF-042`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R2)
  - `PATCH /api/v1/activos/traslados/{id}/aprobar` (`RF-042`, JWT, `ADMIN`, R2)
  - `PATCH /api/v1/activos/traslados/{id}/recibir` (`RF-042`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R2)
  - `PATCH /api/v1/activos/traslados/{id}/cancelar` (`RF-042`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R2)
  - `POST /api/v1/assets/transfers` (`RF-042`, STUB)
  - `POST /api/v1/activos/{id}/baja/solicitar` (`RF-043`, JWT, `RESPONSABLE_LAB`, R2)
  - `POST /api/v1/activos/{id}/baja/dictamen` (`RF-043`, JWT, `TECNICO`, R2)
  - `POST /api/v1/activos/{id}/baja/autorizar` (`RF-043`, JWT, `ADMIN`, R2)
  - `POST /api/v1/prestamos` y `PATCH /api/v1/prestamos/{id}/devolucion` (`RF-048`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R3)

## 4. Límites Out-of-Scope
- No permitir trasladar o prestar un activo con `situacion_patrimonial = 'DE_BAJA'` (`INV-ACT-01`) o `disponibilidad != 'DISPONIBLE'` (`INV-ACT-06`).
- No usar el estado `RESERVADO` (excluido del MVP en `modelos-estado.md` §1).
- No incorporar roles fuera de `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
