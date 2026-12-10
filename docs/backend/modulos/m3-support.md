# Blueprint Técnico Backend — M3: Soporte, Mantenimiento, Metrología y SST (`support`)

- **Módulo NestJS:** `support` (`apps/api/src/modules/support`)
- **Fecha:** `2026-11-30`
- **RFs cubiertos (24):** **14 MVP** (`RF-018`, `RF-019`, `RF-021`, `RF-022`, `RF-023`, `RF-024`, `RF-025`, `RF-026`, `RF-030`, `RF-050`, `RF-059`, `RF-080`, `RF-082`, `RF-084`), **9 R2** (`RF-020`, `RF-027`, `RF-028`, `RF-044`, `RF-045`, `RF-061`, `RF-068`, `RF-073`, `RF-075`), **1 R3** (`RF-029`)
- **Casos de uso (24):** `CU-INC-18`, `19`, `21`, `22`, `23`, `24`, `30`, `CU-EVI-20`, `CU-MAN-25`, `CU-MNT-26..29`, `CU-MNT-44`, `45`, `CU-MAN-50`, `CU-MNT-59`, `61`, `68`, `73`, `75`, `CU-SOP-80`, `82`, `84`
- **Contratos enlazados:** [`routes-map.json`](../../arquitectura/routes-map.json) · [`SDD-M3`](../../architecture/sdd/SDD-M3-support.md) · [`boundaries.json`](../boundaries.json)

---

## 1. Frontera del Módulo
- **Responsabilidad única:** Mesa de ayuda técnica con máquina de estados finita única de incidencias (`modelos-estado.md` §2), mantenimiento correctivo y preventivo, reporte guiado QR autenticado (`P-02`), seguridad de laboratorio SST (MSDS, EPP, dispositivos de emergencia), préstamo de kits de instrumental y metrología/repuestos/base de conocimientos (R2/R3).
- **Tablas propias (`CONFIRMADO` en `001_initial_schema.sql` + `004_soporte_mantenimiento_sst.sql`):** `tickets_incidencia`, `seq_ticket_incidencia`, `diagnosticos_incidencia`, `mantenimientos_correctivos`, `ordenes_mantenimiento_preventivo`, `hojas_seguridad_msds`, `verificaciones_epp_practica`, `dispositivos_emergencia_sst`, `inspecciones_dispositivos_sst`, `prestamos_kits_instrumental`.
- **Tablas propias (`POR DEFINIR R2/R3`):** `evidencias`, `notificaciones`, `instrumento_calibraciones`, `instrumentos_certificados_metrologicos`, `repuestos_kardex`, `mantenimiento_repuestos`, `conocimiento_articulos`.
- **Interfaz pública exportada:** `SupportService`, `MaintenanceStatusPort`.
- **Dependencias permitidas:** `identity` (`OrganizationQueryPort`), `assets` (`AssetStatePort`), `integrity` (`AuditWriterPort`), `DatabaseService`, `RedisService` (BullMQ en R2 para `RF-044` y `RF-028`).
- **Fuera de alcance (Out-of-Scope):** Mutar directamente la tabla `activos` saltando `AssetStatePort`, o permitir reportes anónimos sin sesión (`P-02`).

---

## 2. Matriz RF → CU → Funcionalidad → Rutas Backend

| RF | CU | Funcionalidad | Método y Ruta Canónica | Roles RBAC | Cabeceras Clave | Release |
|---|---|---|---|---|---|---|
| `RF-018`, `RF-019`, `RF-021`, `RF-022`, `RF-030` | `CU-INC-18`, `19`, `21`, `22`, `30` | Bandeja, detalle, alta con correlativo/triaje y FSM | `GET /api/v1/incidencias`, `GET /api/v1/incidencias/{id}`, `POST /api/v1/incidencias`, `PATCH /api/v1/incidencias/{id}/estado` | `GET`: 4 roles; `POST`: `R.LAB`, `TEC`; `estado`: `ADMIN`, `R.LAB`, `TEC` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | **MVP** |
| `RF-023`, `RF-024`, `RF-025` | `CU-INC-23`, `24`, `CU-MAN-25` | Asignación, diagnóstico en 2 pasos y mantenimiento correctivo | `PATCH /api/v1/incidencias/{id}/asignacion`, `PATCH /api/v1/incidencias/{id}/diagnostico`, `POST /api/v1/mantenimientos` | `asignacion`: `ADMIN`, `R.LAB`; `diagnostico`/`mantenimientos`: `TEC` | `If-Match`, `Idempotency-Key`, `X-CSRF-Token` | **MVP** |
| `RF-026`, `RF-050`, `RF-027` | `CU-MNT-26`, `CU-MAN-50`, `CU-MNT-27` | Calendario, ejecución preventiva y cálculo próxima fecha | `GET /api/v1/mantenimientos/preventivos`, `POST /api/v1/mantenimientos/programacion`, `POST /api/v1/mantenimientos/preventivos/{id}/iniciar`, `POST /api/v1/mantenimientos/preventivos/{id}/ejecutar` | `GET`: 4 roles; `programacion`: `R.LAB`; `iniciar/ejecutar`: `ADMIN`, `TEC` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | **MVP** (`RF-027` R2) |
| `RF-059` | `CU-MNT-59` | Reporte guiado QR con árbol diagnóstico | `POST /api/v1/incidencias/reporte-guiado` | `R.LAB`, `TEC` (`P-02`) | `Idempotency-Key`, `X-CSRF-Token` | **MVP** |
| `RF-080`, `RF-082` | `CU-SOP-80`, `CU-SOP-82` | Hojas MSDS, verificación EPP e inspecciones SST | `GET /api/v1/sst/hojas-seguridad`, `GET/POST /api/v1/sst/verificaciones-epp`, `GET /api/v1/sst/dispositivos-emergencia`, `POST /api/v1/sst/inspecciones-dispositivos` | `GET`: 4 roles; `POST`: `ADMIN`, `R.LAB`, `TEC` | `X-CSRF-Token` | **MVP** |
| `RF-084` | `CU-SOP-84` | Préstamo y devolución de kits de instrumental | `GET /api/v1/prestamos/kits`, `POST /api/v1/prestamos/kits/despacho-checklist`, `PATCH /api/v1/prestamos/kits/{id}/devolucion` | `GET`: 4 roles; mutación: `R.LAB`, `TEC` | `Idempotency-Key`, `If-Match` | **MVP** |
| `RF-020`, `RF-028`, `RF-029`, `RF-044`, `RF-045`, `RF-061`, `RF-068`, `RF-073`, `RF-075` | `CU-EVI-20`, `CU-MNT-28..29`, `44..45`, `61`, `68`, `73`, `75` | Evidencias, alertas, repuestos, notificaciones BullMQ, conformidad, metrología y conocimiento | `POST /evidencias`, `GET /mantenimientos/alertas`, `POST /mantenimientos/{id}/repuestos`, `PATCH /incidencias/{id}/conformidad`, `GET/POST /instrumentos/{id}/calibraciones` (`/metrologia/calibraciones`), `GET/POST /metrologia/certificados`, `GET /mantenimiento/repuestos`, `POST /mantenimiento/repuestos/despacho`, `GET/POST /conocimiento/articulos` | Según `matriz-rol-operacion.md` | `Idempotency-Key`, `If-Match` | **R2** (`RF-029` R3) |

---

## 3. Mapa de Capas Objetivo (`apps/api/src/modules/support/`)

| Capa | Ruta de Archivo | Responsabilidad |
|---|---|---|
| `presentation/` | `incidencias.controller.ts`, `mantenimientos.controller.ts`, `sst.controller.ts`, `kits.controller.ts`, `metrologia.controller.ts` | Declarar `/mantenimientos/programacion|alertas|preventivos` antes de `:id`; `@Roles()` y DTOs |
| `application/` | `create-incident.use-case.ts`, `transition-incident.use-case.ts`, `corrective-maintenance.use-case.ts`, `preventive-execution.use-case.ts`, `sst-audit.use-case.ts` | Transacciones ACID con `AssetStatePort`, `auditoria_eventos` y `seq_ticket_incidencia` |
| `domain/` | `incident-fsm.ts`, `triage-matrix.policy.ts`, `preventive-checklist.policy.ts` | FSM única (`REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA` o `CANCELADA`), `DEC-01`, `INV-INC-01..05` |
| `infrastructure/` | `kysely-incidents.repository.ts`, `kysely-maintenance.repository.ts`, `kysely-sst.repository.ts`, `notifications.queue.ts` | Queries tipadas Kysely + cola BullMQ (`RF-044`) + job de cierre tácito a los 7 días (`P-04`) |

---

## 4. Transacciones, Idempotencia, Concurrencia e Invariantes
- **Inmutabilidad regulatoria (`RNF-INT-04`):** `diagnosticos_incidencia`, `mantenimientos_correctivos`, `verificaciones_epp_practica` e `inspecciones_dispositivos_sst` bloquean `UPDATE` y `DELETE` mediante triggers `fn_bloquear_mutacion()`.
- **Concurrencia:** `If-Match` (`version`) en asignación, diagnóstico, transición de estado, preventivos y devolución de kits; secuencia atómica `seq_ticket_incidencia` (`INC-YYYY-NNNNNN`).
- **Invariantes:** Un mantenimiento correctivo `FALLIDO` bloquea el paso del activo a `OPERATIVO` (`INV-ACT-03/04`); no se permite reporte sobre activo `DE_BAJA` (`422 ASSET_DECOMMISSIONED`).

---

## 5. Matriz de Errores (RFC 9457) y Privacidad
- `409` / `412 PRECONDITION_FAILED` · `422 ILLEGAL_STATE_TRANSITION` / `ASSET_DECOMMISSIONED` / `INCOMPLETE_CHECKLIST`.
- **Privacidad (`P-08`):** `informante_externo` (`RF-059`) y datos del receptor en `prestamos_kits_instrumental` se anonimizan a los 5 años de la baja del activo asociado (`RN-INC-21`).

---

## 6. Brechas Actuales y Estrategia de Pruebas
- **Brechas:** `support.controller.ts` usa prefijo inglés `/incidents/*` (5 stubs) reemplazados por `/incidencias/*`, `/mantenimientos/*` y `/prestamos/kits/*`. En `qr-public.adapter.ts` existe `POST /api/v1/public/incidents/report` (**EXCLUIDO** por `ADAPTER-RULE-VIOLATION`, viola `P-02`).
- **Pruebas objetivo:** `incident-state-machine.spec.ts`, `diagnostic-fsm.spec.ts`, `corrective-maintenance.spec.ts`, `preventive-execution.spec.ts`, `guided-qr-report.spec.ts`, `sst-msds-epp.spec.ts`, `kit-loans.spec.ts`.
