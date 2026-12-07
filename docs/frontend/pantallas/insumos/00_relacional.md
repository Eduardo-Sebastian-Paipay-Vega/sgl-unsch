# 00. Documentación Relacional — SCR-015: Kardex de Insumos, Residuos Peligrosos (RESPEL) y RAEE

> Fuente única de trazabilidad de la pantalla `/insumos` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-015` |
| **Nombre funcional** | Kardex de Insumos, Residuos Peligrosos (RESPEL) y RAEE |
| **Ruta URL** | `/insumos` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-078` (MVP), `RF-081` (R2), `RF-086` (R2) |
| **Casos de Uso (CU)** | `CU-ACT-78`, `CU-ACT-81`, `CU-ACT-86` |
| **Actores / Roles RBAC** | `RESPONSABLE_LAB` (`ADMIN` en consulta/custodia `RF-086`; nota `routes-map.json`: la ficha `RF-086` cita «Analista de Laboratorio», mapeado al rol canónico `RESPONSABLE_LAB`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Controlar el inventario de materiales consumibles por laboratorio y lote bajo método **PEPS** (`RF-078`, MVP), así como la gestión ambiental de residuos peligrosos (`RESPEL`) y `RAEE` con hoja MSDS obligatoria (`RF-081`, R2) y la cadena de custodia de muestras (`RF-086`, R2).
1. `RESPONSABLE_LAB` accede a `/insumos` y visualiza alertas de stock por debajo de `stock_minimo` y lotes próximos a vencer.
2. Registra movimientos en el Kardex (`INGRESO`, `SALIDA`, `DEVOLUCION`, `AJUSTE`, `MERMA`) consumiendo lotes según orden PEPS (`fecha_vencimiento NULLS LAST`). Para `AJUSTE` o `MERMA`, el `motivo` es obligatorio (`ck_kardex_motivo`).
3. En la pestaña **RESPEL / RAEE (`RF-081`)** registra residuos vinculando obligatoriamente su hoja de seguridad `hojas_seguridad_msds` para RESPEL.
4. En la pestaña **Cadena de Custodia (`RF-086`)** registra entrega, recepción y trazabilidad de muestras de laboratorio.

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Tablas PostgreSQL verificadas (`database/migrations/`):**
  - `insumos` (`003_activos.sql`): `id`, `laboratorio_id`, `codigo` (mayúsculas), `nombre`, `unidad_medida`, `stock_minimo` (`NUMERIC(12,3)`), `version`.
  - `insumo_lotes` (`003_activos.sql`): `id`, `insumo_id`, `lote_codigo`, `fecha_vencimiento`, `saldo` (`NUMERIC(12,3) >= 0`), `version`. Índice PEPS `idx_lotes_peps`.
  - `kardex_movimientos` (`003_activos.sql`): `id`, `lote_id`, `tipo_movimiento` (`INGRESO` | `SALIDA` | `DEVOLUCION` | `AJUSTE` | `MERMA`), `cantidad` (`> 0`), `saldo_resultante`, `referencia_sesion_id`, `motivo` (obligatorio en `AJUSTE`/`MERMA`), `usuario_id`, `registrado_en`. Protegida por `trg_kardex_append_only` (append-only).
  - `hojas_seguridad_msds` (`004_soporte_mantenimiento_sst.sql`): vinculación obligatoria de hoja MSDS para RESPEL.
  - `laboratorios` (`001_initial_schema.sql`): ámbito del laboratorio.
  - *Nota R2 (`RF-081`, `RF-086`):* tablas dedicadas de `residuos_peligrosos_raee` y `custodia_muestras` pendientes de migración R2 posterior a `005`.
- **Endpoints API (`docs/arquitectura/routes-map.json` + `m2-assets.md`):**
  - `POST /api/v1/materiales/kardex/movimiento` (`RF-078`, `CU-ACT-78`, JWT, `RESPONSABLE_LAB`, MVP)
  - `POST /api/v1/gestion-ambiental/residuos/registro` (`RF-081`, `CU-ACT-81`, JWT, `RESPONSABLE_LAB`, R2)
  - `POST /api/v1/laboratorios/muestras/custodia` (`RF-086`, `CU-ACT-86`, JWT, `ADMIN`, `RESPONSABLE_LAB`, R2)
  - Previstos `m2-assets.md`: `GET /api/v1/assets/supplies`, `POST /api/v1/assets/supplies/movement`, `GET /api/v1/assets/hazardous-waste`.

## 4. Límites Out-of-Scope
- No permitir editar ni eliminar registros históricos de `kardex_movimientos` (tabla `append-only`, `trg_kardex_append_only`).
- No permitir registrar `RESPEL` sin hoja de seguridad `MSDS` asociada.
- No crear el rol «Analista de Laboratorio» en el sistema (catálogo cerrado de 4 roles en `PLAN_MAESTRO.md` §VI).
