# 00. Documentación Relacional — SCR-018: Detalle de Incidencia, Triaje, Diagnóstico y Reparación

> Fuente única de trazabilidad de la pantalla `/incidencias/[id]` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-018` |
| **Nombre funcional** | Detalle de Incidencia, Triaje, Diagnóstico y Reparación |
| **Ruta URL** | `/incidencias/[id]` (`apps/web/src/app/(dashboard)/incidencias/[id]/page.tsx`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `MVP` (`RF-023`, `RF-024`, `RF-025`) · `R2` (`RF-020`, `RF-045`) · *(R3: `RF-029` listado en `routes-map.json`)* |
| **Requisitos Funcionales (RF)** | `RF-023` (Asignación de técnico), `RF-024` (Diagnóstico técnico), `RF-025` (Mantenimiento correctivo), `RF-020` (Evidencias multimedia - R2), `RF-045` (Conformidad de cierre / reapertura - R2) |
| **Casos de Uso (CU)** | `CU-INC-23`, `CU-INC-24`, `CU-MAN-25`, `CU-EVI-20`, `CU-MNT-45` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_FACULTAD` (solo lectura), `RESPONSABLE_LAB`, `TECNICO` |
| **Estado / Etapa Datos** | `PLANNED` · `FRONTEND_FIRST_STUB` |

### Matriz RBAC por Operación (`routes-map.json` & `modelos-estado.md` §2.1)
| Rol Canónico | Consultar Detalle | Asignar Técnico (`RF-023`) | Diagnóstico (`RF-024`) | Mantenimiento Correctivo (`RF-025`) | Evidencias (`RF-020`, R2) | Cierre / Disconformidad (`RF-045`, R2) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `ADMIN` | Sí | Sí | Sí (excepción) | Sí (excepción) | Sí | No (solo `RESPONSABLE_LAB` o cierre tácito) |
| `RESPONSABLE_FACULTAD` | Sí | No | No | No | No | No |
| `RESPONSABLE_LAB` | Sí | Sí | No | No | Sí | Sí (`RESUELTA → CERRADA` o `EN_ATENCION`) |
| `TECNICO` | Sí | No | Sí (asignado) | Sí (asignado) | Sí | No |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Espacio de trabajo operativo del ticket de incidencia para ejecutar el ciclo completo de atención técnica sobre el activo afectado: asignación, diagnóstico preliminar (append-only), ejecución de mantenimiento correctivo (append-only), adjunción de evidencias (R2) y validación de conformidad/cierre (R2).
1. Usuario abre `/incidencias/[id]` y visualiza cabecera con `codigo_ticket`, prioridad, estado canónico, laboratorio, activo afectado (`condicion_tecnica`) y `Timeline` cronológico.
2. Si está en `REGISTRADA`, `RESPONSABLE_LAB` o `ADMIN` asigna un `tecnico_asignado_id` activo en el laboratorio (`REGISTRADA → ASIGNADA`).
3. El `TECNICO` asignado inicia diagnóstico (`ASIGNADA → EN_DIAGNOSTICO`) y registra `diagnosticos_incidencia` (`causa_raiz`, `accion_propuesta`, `tiempo_estimado_minutos`, `requiere_repuestos`, `detalle_repuestos`), avanzando a `EN_ATENCION` si no hay repuestos pendientes.
4. En `EN_ATENCION`, el `TECNICO` registra `mantenimientos_correctivos` (`acciones_realizadas`, `resultado`: `EXITOSO` | `FALLIDO`, `duracion_minutos`, `observaciones`).
   - Si `resultado = 'EXITOSO'`, la incidencia pasa a `RESUELTA` y el activo vuelve a `OPERATIVO` solo si no tiene otras incidencias abiertas `ALTA`/`CRITICA` (`INV-ACT-04`).
   - Si `resultado = 'FALLIDO'`, la incidencia permanece en `EN_ATENCION` y el activo sigue `EN_FALLA` (`INV-INC-03`, `INV-ACT-03`).
5. En `RESUELTA`, el `RESPONSABLE_LAB` registra conformidad (`RESUELTA → CERRADA`) o disconformidad con observación obligatoria (`RESUELTA → EN_ATENCION`, devolviendo el activo a `EN_FALLA`, `INV-INC-04`). A los 7 días naturales sin observación opera el cierre tácito (`SISTEMA:cierre-tacito`).

## 3. Flujo de Estados Canónico (`docs/requirements/modelos-estado.md` §2)
- `REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA` (o `RESUELTA → EN_ATENCION` por disconformidad, o `→ CANCELADA` con motivo desde estados abiertos).
- **Invariantes:** `INV-INC-01` (validación centralizada en backend + `version` optimista), `INV-INC-02` (sin saltos ilegales, HTTP `422 ILLEGAL_STATE_TRANSITION`).

## 4. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL (`001_initial_schema.sql` y `004_soporte_mantenimiento_sst.sql`):**
  - `tickets_incidencia`: cabecera del ticket, `estado`, `prioridad`, `tecnico_asignado_id`, `observacion_reapertura`, `fecha_resolucion`, `fecha_cierre`, `version`.
  - `diagnosticos_incidencia` (*append-only* via `trg_diagnosticos_append_only`): `incidencia_id`, `tecnico_id`, `causa_raiz`, `accion_propuesta`, `tiempo_estimado_minutos`, `requiere_repuestos`, `detalle_repuestos`, `registrado_en`.
  - `mantenimientos_correctivos` (*append-only* via `trg_mantenimientos_corr_append_only`): `incidencia_id`, `activo_id`, `tecnico_id`, `acciones_realizadas`, `resultado` (`EXITOSO` | `FALLIDO`), `observaciones`, `duracion_minutos`, `ejecutado_en`.
  - Tablas relacionadas: `activos`, `laboratorios`, `usuarios`, `auditoria_eventos`.
- **Endpoints API (`routes-map.json`):**
  - `PATCH /api/v1/incidencias/{id}/asignacion` (`PLANNED` · `RF-023` · `RESPONSABLE_LAB, ADMIN`)
  - `PATCH /api/v1/incidencias/{id}/diagnostico` (`PLANNED` · `RF-024` · `TECNICO`)
  - `POST /api/v1/incidents/diagnostics` (`STUB` · `RF-024`)
  - `POST /api/v1/mantenimientos` (`PLANNED` · `RF-025` · `TECNICO`) y `POST /api/v1/incidents/maintenance/corrective` (`STUB` · `RF-025`)
  - `POST /api/v1/evidencias` (`PLANNED` · `RF-020`, R2 · `ADMIN, RESPONSABLE_LAB, TECNICO`)
  - `PATCH /api/v1/incidencias/{id}/conformidad` (`PLANNED` · `RF-045`, R2 · `RESPONSABLE_LAB`)
  - `PATCH /api/v1/incidencias/{id}/estado` (`PLANNED` · `RF-030` · `ADMIN, RESPONSABLE_LAB, TECNICO`)

## 5. Límites Out-of-Scope
- Consumo/despacho de repuestos (`RF-029` en R3 / `RF-068` en R2) solo se referencia informativamente en `detalle_repuestos` en MVP; la gestión de almacén pertenece a `SCR-023`.
- No permitir edición ni eliminación de registros ya insertados en `diagnosticos_incidencia` o `mantenimientos_correctivos` (son tablas *append-only* en PostgreSQL).
- No habilitar botones de transición que violen `modelos-estado.md` §2.1.
