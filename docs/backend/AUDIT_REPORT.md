# AUDIT REPORT — Auditoría Técnica Integral Backend (`P01`)

- **Fecha:** `2026-11-30`
- **Alcance auditado (solo lectura):** `apps/api`, `packages/contracts`, `apps/web/src/modules/*/adapters/`, `apps/web/src/shared/api/client.ts`, `database/migrations/001..005`, `database/seeds/`, `infra/docker/docker-compose.yml`, `scripts/run-migrations.mjs`.
- **Fuentes de verificación:** Ejecución directa de `AG-DBSEC` y auditoría directa del Orquestador sobre `apps/api`, `packages/contracts` y los 18 adaptadores de `apps/web`.

---

## 1. Estado Actual de `apps/api` (7 Módulos · 24 Endpoints Declarados)

| Módulo (`apps/api/src/modules/`) | Controlador | Endpoints Actuales | Estado Real | Observación / Reemplazo Canónico (`routes-map.json`) |
|---|---|---|---|---|
| `health` | `health.controller.ts` | `GET /health/live`, `GET /health/ready`, `GET /api/v1/health` | **IMPLEMENTED (3)** | Único módulo productivo; ping real a PostgreSQL y Redis (`503` si falla). |
| `identity` | `identity.controller.ts` | `POST /api/v1/auth/login`, `GET /api/v1/auth/profile/:id` | **STUB (2)** | `NotImplementedException`. `profile/:id` → `GET /api/v1/usuarios/{id}`. Sin `@Roles()`, sin cookie `sgl_sid`, sin `logout`. |
| `assets` | `assets.controller.ts` | `GET /assets`, `GET /assets/:id`, `GET /assets/public/qr/:qrCode`, `POST /assets`, `POST /assets/transfers` | **STUB (5)** | `NotImplementedException`. Todos en inglés; reemplazados por `/api/v1/activos*` y `/api/v1/public/activos/qr/{token}`. |
| `support` | `support.controller.ts` | `GET /incidents`, `POST /incidents`, `POST /incidents/diagnostics`, `POST /incidents/maintenance/corrective`, `POST /incidents/loans/kits` | **STUB (5)** | `NotImplementedException`. En inglés y `@ApiOperation` con RF v1.0 erróneos; reemplazados por `/incidencias*`, `/mantenimientos` y `/prestamos/kits/despacho-checklist`. |
| `analytics` | `analytics.controller.ts` | `GET /analytics/dashboard`, `GET /analytics/reliability`, `GET /analytics/tco/:labId`, `GET /analytics/icacit-dossier` | **STUB (4)** | `NotImplementedException`. Reemplazados por `/dashboard/resumen`, `/analitica/tco/{id}`, `POST /calidad/acreditacion/dossier`. |
| `integrity` | `integrity.controller.ts` | `GET /api/v1/integrity/audit-logs` | **STUB (1)** | `NotImplementedException`. En `integrity.service.ts`, `validateIdempotencyKey()` retorna `true` simulado. |
| `academic` | `academic.controller.ts` | `GET /academic/labs/:labId/seats`, `GET /academic/readiness/:sessionId`, `POST /academic/seats/assign`, `POST /academic/attendance` | **STUB (4)** | `NotImplementedException`. Reemplazados por `/api/v1/academico/*`. |

---

## 2. Auditoría de Contratos Compartidos (`packages/contracts/src/`)

| Paquete | Hallazgos Críticos de Desfase frente a `001..005` y `modelos-estado.md` |
|---|---|
| `common/index.ts` | **Alineado:** `ApiResponse<T>`, `ProblemDetails` (RFC 9457 con `statusCode`, `message`, `path`, `correlationId`), `PaginatedResult<T>`, `HealthCheckResult`. |
| `identity/index.ts` | **Desfase alto:** `AuthTokenResponseDto` modela Bearer (`accessToken`, `refreshToken`) en lugar de cookie `sgl_sid` + `{ usuario, csrfToken }` (`RF-001`, `SDD-M1-M5`). `UserProfileDto.dni` es `string` obligatorio (debe ser opcional por `PM-04`) y usa `estaActivo: boolean` en vez de `estadoCuenta` (`ACTIVO \| SUSPENDIDO \| INACTIVO`). Faltan DTOs de facultades, escuelas, laboratorios, responsables y usuarios. |
| `assets/index.ts` | **Desfase alto:** `AssetTechnicalCondition` incluye `DESCONOCIDO` (no existe en `ck_activos_condicion` de `003_activos.sql`: `OPERATIVO \| EN_FALLA \| EN_MANTENIMIENTO`). `PublicAssetSummaryDto` expone `especificacionesPublicas` (prohibido por `RF-047` / `RN-ACT-32..34`). `AssetSummaryDto` omite `disponibilidad` y `version`. |
| `support/index.ts` | **Desfase crítico:** `IncidentStatus` declara `ABIERTO \| ASIGNADO \| EN_DIAGNOSTICO \| EN_MANTENIMIENTO \| RESUELTO \| CERRADO \| RECHAZADO`, incompatible con `modelos-estado.md` §2 y `ck_tickets_estado` (`REGISTRADA \| ASIGNADA \| EN_DIAGNOSTICO \| EN_ATENCION \| RESUELTA \| CERRADA \| CANCELADA`). `MaintenanceOutcome` incluye `REQUIERE_REPUESTOS` fuera del `CHECK` (`EXITOSO \| FALLIDO`). |
| `academic/index.ts` | **Desfase medio:** `WorkstationCondition` usa `DISPONIBLE \| OCUPADO \| EN_FALLA \| RESERVADO`, mientras `ck_puestos_condicion` (`005`) exige `HABILITADO \| INHABILITADO`. `LabSessionDto` requiere `docenteId` (docentes no tienen cuenta en MVP, `P-03`). |
| `analytics/index.ts` | **Incompleto:** solo define 4 interfaces de salida (`ExecutiveDashboardMetricsDto`, `ReliabilityMetricsDto`, `TcoSummaryDto`, `IcacitEvidenceReportDto`); faltan DTOs de `RF-031`, `RF-058` (layout 2D), `RF-087` (dossiers), `RF-034/035` y R2/R3. |

---

## 3. Auditoría de los 18 Adaptadores Frontend (`apps/web/src/modules/*/adapters/`)

- **Modo de operación actual:** Los 18 adaptadores operan como `@frontend-first-stub` en memoria (`?simular=lento|vacio|error|red|403|404|409|410|412|422|429`). Solo 3 (`assets-ops.adapter.ts`, `assets.adapter.ts`, `workstations-telemetry.adapter.ts`) importan utilidades de `apiFetch`.
- **Nomenclatura (`ADAPTER-API-DRIFT`):** Múltiples adaptadores aún documentan/referencian rutas en inglés (`/api/v1/assets/*`, `/api/v1/incidents/*`, `/api/v1/academic/*`, `/api/v1/analytics/*`, `/api/v1/public/stats`, `/api/v1/public/labs-summary`, `/api/v1/public/assets/:code`) en lugar de las rutas canónicas en español de `routes-map.json`.
- **Rutas en adaptadores sin respaldo en fichas RF:** `GET /api/v1/laboratorios/{id}/summary` (`identity.adapter.ts`), `POST /api/v1/usuarios/{id}/reset-password` (`identity.adapter.ts`), `POST /api/v1/integrity/audit-logs/verify-hash` (`integrity-audit.adapter.ts`).
- **Violaciones bloqueadas (`ADAPTER-RULE-VIOLATION`, 3 rutas prohibidas):**
  1. `POST /api/v1/analytics/consistency/repair` (`integrity-audit.adapter.ts`) → viola `RF-052` (solo lectura).
  2. `POST /api/v1/public/incidents/report` (`qr-public.adapter.ts`) → viola `P-02` / `RF-059` (exige sesión activa en `/incidencias/reporte-guiado`).
  3. `POST /api/v1/assets/workstations/:id/command` (`workstations-telemetry.adapter.ts`) → sin respaldo en ningún RF.

---

## 4. Auditoría de Base de Datos (`001..005`), Seguridad OWASP ASVS e Infraestructura (`AG-DBSEC`)

- **Esquema PostgreSQL (`001..005`):**
  - **`37` tablas + `1` secuencia (`seq_ticket_incidencia`) confirmadas** (`38` entradas en `ownedTablesConfirmed` de `boundaries.json`), cubriendo los **47 RFs Esenciales del MVP**.
  - **`33` tablas `POR DEFINIR R2/R3`** en `boundaries.json` (`M1: 1`, `M2: 14`, `M3: 7`, `M4: 6`, `M5: 0`, `M6: 5`) para los **42 RFs de Release 2 y 3**.
  - **Inmutabilidad WORM:** `fn_bloquear_mutacion()` protege `auditoria_eventos` (`UPDATE/DELETE/TRUNCATE`) y otras 7 tablas *append-only* (`eventos_dominio`, `kardex_movimientos`, `diagnosticos_incidencia`, `mantenimientos_correctivos`, `verificaciones_epp_practica`, `inspecciones_dispositivos_sst`, `dossiers_acreditacion`, estas 7 sin trigger `BEFORE TRUNCATE`). Además existen 4 triggers condicionales (`trg_laboratorios_codigo_inmutable`, `trg_activos_identidad`, `trg_conciliacion_inmutable`, `trg_sesion_cerrada_inmutable`).
  - **Seed `01_catalogo_institucional.sql`:** carga los 4 roles cerrados y las 9 facultades oficiales UNSCH.
  - **`database.types.ts`:** solo tipa `schema_migrations` (`1 / 37` tablas).
- **Seguridad OWASP ASVS (`apps/api/src/{common,config,infrastructure}/`):**
  - `HttpExceptionFilter` (RFC 9457), `correlation-id.ts` (`X-Correlation-Id` validado anti-CRLF), `safeUrl` (limpia `?q=` y oculta token QR) y `LoggingModule` (`pino` redacta `authorization`, `cookie`, `x-csrf-token`, `set-cookie`, `password`, `token`) están bien encaminados.
  - **Gaps críticos:** falta `SessionAuthGuard` (`sgl_sid` en Redis), falta `CsrfGuard` (`X-CSRF-Token`), falta `MachineTokenGuard` (`X-Telemetry-Token`), `DynamicRbacGuard` deja pasar rutas sin `@Roles()` (fail-open) y solo valida `laboratorioId` en `params`/`body` (sin `facultadId`, `query` ni registro `ACCESS_DENIED` en `auditoria_eventos`).
- **Infraestructura (`docker-compose.yml` y `run-migrations.mjs`):**
  - `sgl-redis` arranca sin `--appendonly yes` (riesgo frente a `RNF-FIA-04` para revocaciones).
  - `/docker-entrypoint-initdb.d:ro` solo aplica migraciones con volumen vacío y no monta `database/seeds/`; migraciones `006+` y semillas dependen de `pnpm db:migrate` / carga manual.

---

## 5. Línea Base Verificada (Pre-Implementación)

| Verificación | Resultado Real | Observación (Preexistente vs Nuevo) |
|---|---|---|
| `pnpm --filter @sgl-unsch/api test` | **PASS** (`7 suites, 37 tests`) | Preexistente en verde. |
| `pnpm typecheck` (`contracts`, `api`, `web`) | **PASS** (`0` errores) | Preexistente en verde. |
| `pnpm lint` (`contracts`, `api`, `web`) | **PASS** (`0` errores) | Preexistente en verde. |
| `routes-cli.mjs audit --strict` | **PASS** (`0` errores, `0` avisos) | Línea base rutas al día. |
| `build-matriz-roles.mjs` / `check-matriz.mjs` | **PASS** (`89` fichas `47/35/7`) | Línea base requisitos al día. |
| `autopilot backend auditar --dir apps/api --json` | **PASS** (`criticalOrHighCount: 0`) | 1 aviso `MEDIUM` preexistente (`BE-006` `console.log` en `apps/api/src/export-openapi.ts:22`). |
| `autopilot backend auditar --json` (raíz) | `355` hallazgos preexistentes fuera de `apps/api` | Scripts en `.agents/skills/`, `scripts/` y `fetch` sin `AbortSignal` (`BE-003`) en `apps/web/src/shared/api/client.ts` y `system-states`. |
