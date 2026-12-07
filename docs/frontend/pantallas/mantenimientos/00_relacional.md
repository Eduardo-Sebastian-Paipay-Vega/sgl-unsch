# 00. Documentación Relacional — SCR-019: Plan y Calendario de Mantenimiento Preventivo

> Fuente única de trazabilidad de la pantalla `/mantenimientos` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-019` |
| **Nombre funcional** | Plan y Calendario de Mantenimiento Preventivo |
| **Ruta URL** | `/mantenimientos` (`apps/web/src/app/(dashboard)/mantenimientos/page.tsx`, renombrada para no colisionar con la pantalla de sistema `503 /mantenimiento`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `MVP` (`RF-026`, `RF-050`) · `R2` (`RF-027`, `RF-028`) |
| **Requisitos Funcionales (RF)** | `RF-026` (Programación de mantenimiento preventivo), `RF-050` (Ejecución de checklist preventivo por activo), `RF-027` (Cálculo de próximo mantenimiento - R2), `RF-028` (Alertas tempranas de vencimiento - R2) |
| **Casos de Uso (CU)** | `CU-MNT-26`, `CU-MAN-50`, `CU-MNT-27`, `CU-MNT-28` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `RESPONSABLE_LAB`, `TECNICO` *(y `ADMIN` en inicio/ejecución según `routes-map.json`)* |
| **Estado / Etapa Datos** | `PLANNED` · `FRONTEND_FIRST_STUB` |

### Matriz RBAC por Operación (`routes-map.json` / P-03)
| Rol Canónico | Consultar Plan / Calendario | Programar Orden (`RF-026`) | Iniciar / Ejecutar Checklist (`RF-050`) | Ver Alertas (`RF-028`, R2) |
| :--- | :---: | :---: | :---: | :---: |
| `RESPONSABLE_LAB` | Sí (su ámbito) | Sí | No | Sí |
| `TECNICO` | Sí (asignadas / ámbito) | No | Sí (técnico asignado) | Sí |
| `ADMIN` | Sí (si aplica) | No (según `routes-map.json`) | Sí (excepción) | No |
| `RESPONSABLE_FACULTAD` | Fuera de alcance en pantalla | No | No | No |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Planificar, programar y ejecutar órdenes de mantenimiento preventivo por activo (`RN-MNT-30`: una orden = un activo), aplicando checklists estandarizados y manteniendo la trazabilidad de condición técnica (`EN_MANTENIMIENTO` durante la ejecución).
1. El usuario accede a `/mantenimientos`, visualiza alertas de vencimiento (R2) y alterna entre vista **Calendario** y vista **Lista** mediante `SelectButton`.
2. `RESPONSABLE_LAB` presiona `+ Programar Mantenimiento` (`RF-026`), selecciona `laboratorio_id`, `activo_id`, `tecnico_asignado_id`, `fecha_programada` y `checklist_plantilla`.
3. En la fecha programada, el `TECNICO` asignado inicia la orden (`PROGRAMADO → EN_EJECUCION`, `RF-050`), lo que exige que el activo esté en `OPERATIVO` y cambia `activos.condicion_tecnica` a `EN_MANTENIMIENTO` (`modelos-estado.md` §1.1, P-05).
4. Durante la ejecución, el técnico marca los ítems de `checklist_ejecutado`, registra `resultado` (`EXITOSO` | `FALLIDO`) y `observaciones`, completando la orden (`COMPLETADO`). Al finalizar, el activo retorna a `OPERATIVO` (o a `EN_FALLA` si se registra una incidencia derivada).

## 3. Flujo de Estados Canónico (`004_soporte_mantenimiento_sst.sql` & `modelos-estado.md` §1.1)
- **Estados de `ordenes_mantenimiento_preventivo.estado`:**
  `PROGRAMADO` → `EN_EJECUCION` → `COMPLETADO` *(o `CANCELADO`)*
  *(Constraint `ck_preventivo_completado`: `COMPLETADO` exige `resultado`, `checklist_ejecutado` y `completado_en` no nulos).*
- **Impacto en `activos.condicion_tecnica`:**
  `OPERATIVO → EN_MANTENIMIENTO` al iniciar (`RF-050`, `RN-MAN-07`); `EN_MANTENIMIENTO → OPERATIVO` al completar (`EXITOSO` o `FALLIDO`).

## 4. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL (`004_soporte_mantenimiento_sst.sql`):**
  - `ordenes_mantenimiento_preventivo`: `id`, `activo_id`, `laboratorio_id`, `programado_por_id`, `tecnico_asignado_id`, `fecha_programada`, `checklist_plantilla` (JSONB), `estado`, `resultado` (`EXITOSO` | `FALLIDO`), `checklist_ejecutado` (JSONB), `observaciones`, `iniciado_en`, `completado_en`, `version`, `creado_en`, `actualizado_en`.
  - Tablas relacionadas: `activos`, `laboratorios`, `usuarios`.
- **Endpoints API (`routes-map.json`):**
  - `POST /api/v1/mantenimientos/programacion` (`PLANNED` · `RF-026` · `RESPONSABLE_LAB`)
  - `POST /api/v1/mantenimientos/preventivos/{id}/iniciar` (`PLANNED` · `RF-050` · `ADMIN, TECNICO`)
  - `POST /api/v1/mantenimientos/preventivos/{id}/ejecutar` (`PLANNED` · `RF-050` · `ADMIN, TECNICO`)
  - `GET /api/v1/mantenimientos/alertas` (`PLANNED` · `RF-028`, R2 · `RESPONSABLE_LAB, TECNICO`)

## 5. Límites Out-of-Scope
- No agrupar múltiples activos en una sola orden preventiva (viola `RN-MNT-30` y el esquema `activo_id NOT NULL`).
- No usar `EN_MANTENIMIENTO` para reparaciones correctivas de incidencias (exclusivo del preventivo, P-05).
- No confundir la ruta `/mantenimientos` con `/mantenimiento` (pantalla de sistema 503).
