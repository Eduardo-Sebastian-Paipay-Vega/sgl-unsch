# Blueprint Técnico Backend — M4: Analítica, Reportes y Calidad (`analytics`)

- **Módulo NestJS:** `analytics` (`apps/api/src/modules/analytics`)
- **Fecha:** `2026-11-30`
- **RFs cubiertos (14):** **4 MVP** (`RF-031`, `RF-033`, `RF-058`, `RF-087`), **8 R2** (`RF-034`, `RF-035`, `RF-036`, `RF-052`, `RF-070`, `RF-071`, `RF-088`, `RF-089`), **2 R3** (`RF-032`, `RF-072`)
- **Casos de uso (14):** `CU-ANL-31`..`36`, `CU-AUD-52`, `CU-ANL-58`, `CU-REP-70`..`72`, `CU-ANA-87`..`89`
- **Contratos enlazados:** [`routes-map.json`](../../arquitectura/routes-map.json) · [`SDD-M4-M6`](../../architecture/sdd/SDD-M4-M6-analytics-academic.md) · [`boundaries.json`](../boundaries.json)

---

## 1. Frontera del Módulo
- **Responsabilidad única:** Tableros operativos con caché Redis, línea de tiempo técnica del activo, editor/visor de mapa 2D de laboratorios, generación y verificación de dossiers SUNEDU/ICACIT, reportes/exportaciones CSV/XLSX, tiempo real vía WebSocket (R2), telemetría IoT ambiental (R2) y auditoría de consistencia estrictamente en solo lectura (`RF-052`). Además expone los 2 endpoints agregados sin PII para el portal público (`/`).
- **Tablas propias (`CONFIRMADO` en `005_academico_analitica.sql`):** `dossiers_acreditacion` (+ lectura mediante puertos/vistas sobre `puestos_trabajo`, `eventos_dominio`, `activos`, `tickets_incidencia`, `insumo_lotes`).
- **Tablas propias (`POR DEFINIR R2/R3`):** `encuestas_post_practica`, `analitica_tco_activos`, `analitica_riesgos_academicos`, `telemetria_anomalias_detectadas`, `iot_telemetria_ambiental`, `vm_rendimiento_lab`.
- **Interfaz pública exportada:** `AnalyticsService`, `LabLayoutService`.
- **Dependencias permitidas:** `identity`, `assets`, `support`, `academic`, `integrity` (solo lectura de puertos/servicios públicos), `DatabaseService`, `RedisService`.
- **Fuera de alcance (Out-of-Scope):** Mutar activos, incidencias o usuarios desde reportes o desde auditoría de consistencia (`RF-052` prohíbe reparaciones automáticas).

---

## 2. Matriz RF → CU → Funcionalidad → Rutas Backend

| RF | CU | Funcionalidad | Método y Ruta Canónica | Roles RBAC | Cabeceras Clave | Release |
|---|---|---|---|---|---|---|
| `RF-031` | `CU-ANL-31` | Timeline auditable del activo | `GET /api/v1/activos/{id}/historial` | 4 roles (ámbito) | Cookie `sgl_sid` | **MVP** |
| `RF-033` | `CU-ANL-33` | Dashboard operativo por laboratorio | `GET /api/v1/dashboard/resumen` | 4 roles (ámbito) | Cookie `sgl_sid` | **MVP** |
| `RF-058` | `CU-ANL-58` | Mapa 2D interactivo de laboratorio | `GET /api/v1/laboratorios/{id}/layout`, `PUT /api/v1/laboratorios/{id}/layout` | `GET`: 4 roles; `PUT`: `ADMIN`, `R.LAB` | `If-Match`, `X-CSRF-Token` | **MVP** |
| `RF-087` | `CU-ANA-87` | Dossier de acreditación SUNEDU / ICACIT | `GET /api/v1/calidad/acreditacion/dossiers`, `POST /api/v1/calidad/acreditacion/dossier` | 4 roles (ámbito) | `Idempotency-Key`, `X-CSRF-Token` | **MVP** |
| *(Portal)* | — | Estadísticas y directorio público `/` | `GET /api/v1/public/estadisticas`, `GET /api/v1/public/laboratorios` | `publico` (sin PII) | — | **MVP** |
| `RF-034`, `RF-035` | `CU-ANL-34`, `35` | Reportes y exportación CSV/XLSX | `GET /api/v1/reportes/{tipo}`, `GET /api/v1/exportacion/{recurso}` | 4 roles (ámbito) | Cookie `sgl_sid` | **R2** |
| `RF-036` | `CU-ANL-36` | Dashboard en tiempo real | `WS /ws/v1/laboratorios/{id}` | JWT handshake | Cookie `sgl_sid` | **R2** |
| `RF-052` | `CU-AUD-52` | Auditoría automatizada de consistencia (solo lectura) | `GET /api/v1/auditoria/consistencia`, `POST /api/v1/auditoria/consistencia/ejecutar` | `ADMIN` | `X-CSRF-Token` | **R2** |
| `RF-070`, `RF-071`, `RF-032`, `RF-072` | `CU-REP-70`, `71`, `CU-ANL-32`, `CU-REP-72` | TCO, riesgos, fallas recurrentes y anomalías | `GET /analitica/tco/{id}`, `POST /analitica/riesgos/evaluar-impacto`, `GET /analitica/fallas-recurrentes`, `POST /telemetria/analizar-anomalias` | 4 roles (ámbito) | Cookie `sgl_sid` | **R2** / **R3** |
| `RF-088`, `RF-089` | `CU-ANA-88`, `89` | Encuestas post-práctica e IoT ambiental | `POST /calidad/encuestas-post-practica`, `POST /iot/telemetria-ambiental/ingesta`, `GET /iot/telemetria-ambiental/{lecturas/{labId},alertas}` | `ingesta`: `token-de-maquina`; resto: roles matriz | `X-Telemetry-Token` | **R2** |

---

## 3. Mapa de Capas Objetivo (`apps/api/src/modules/analytics/`)

| Capa | Ruta de Archivo | Responsabilidad |
|---|---|---|
| `presentation/` | `dashboard.controller.ts`, `layout-2d.controller.ts`, `acreditacion.controller.ts`, `reportes.controller.ts`, `public-portal.controller.ts`, `analytics.gateway.ts` (R2) | DTOs, `@Roles()`, `@Public()` en portal público |
| `application/` | `get-dashboard-summary.use-case.ts`, `generate-dossier.use-case.ts`, `update-lab-layout.use-case.ts`, `run-consistency-audit.use-case.ts` | Caché Redis ≤ 60 s, hash SHA-256 en dossiers, auditoría de exportaciones (`RF-035`) |
| `domain/` | `dossier-hash.policy.ts`, `consistency-rules.ts` (`AC-01`..`AC-14`) | Reglas puras de consistencia sin mutación |
| `infrastructure/` | `kysely-analytics.repository.ts`, `redis-dashboard.cache.ts`, `xlsx-exporter.adapter.ts` | Consultas agregadas optimizadas (p95 ≤ 300 ms) y lectura `READ ONLY` para `RF-052` |

---

## 4. Transacciones, Idempotencia, Concurrencia e Invariantes
- **Integridad de evidencias (`RNF-INT-04`):** `dossiers_acreditacion` almacena `hash_integridad` SHA-256 canónico del payload.
- **Concurrencia:** `PUT /api/v1/laboratorios/{id}/layout` valida `If-Match` / `version` de los puestos actualizados.
- **Invariante `RF-052`:** Las consultas de auditoría de consistencia corren en transacción `READ ONLY` y nunca modifican filas.

---

## 5. Matriz de Errores (RFC 9457) y Privacidad
- `401` / `403` (exportación o tablero fuera de ámbito) · `404` · `412 PRECONDITION_FAILED` (layout 2D).
- **Privacidad (`RN-ANL-17`):** Eventos WebSocket (`/ws/v1/laboratorios/{id}`) solo emiten IDs y códigos de estado sin payloads con PII; códigos de cierre `4401` (sesión inválida) y `4403` (canal fuera de ámbito).

---

## 6. Brechas Actuales y Estrategia de Pruebas
- **Brechas:** `analytics.controller.ts` tiene 4 stubs en inglés (`/analytics/dashboard`, `/tco/:labId`, `/icacit-dossier`, `/reliability`) reemplazados por rutas en español. `integrity-audit.adapter.ts` incluye `POST /api/v1/analytics/consistency/repair` (**EXCLUIDO** por `ADAPTER-RULE-VIOLATION`, viola `RF-052`).
- **Pruebas objetivo:** `dashboard-summary.spec.ts`, `asset-timeline.spec.ts`, `lab-layout-2d.spec.ts`, `icacit-sunedu-dossier.spec.ts`.
