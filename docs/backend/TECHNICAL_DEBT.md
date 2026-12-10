# TECHNICAL DEBT — Registro de Deuda Técnica Backend (`P01`)

- **Fecha:** `2026-11-30`

| ID | Categoría | Descripción Verificada | Ubicación | Severidad | Origen |
|---|---|---|---|---|---|
| `TD-01` | Backend Skeleton | `21` métodos lanzan `NotImplementedException` y usan rutas en inglés (`BACKEND-SKELETON-DRIFT`). | `apps/api/src/modules/{identity,assets,support,analytics,integrity,academic}/` | **Crítica** | Preexistente F2 |
| `TD-02` | Contratos | `IncidentStatus` (`support/index.ts`), `AssetTechnicalCondition` (`DESCONOCIDO`), `WorkstationCondition` y `AuthTokenResponseDto` (Bearer) contradicen `modelos-estado.md` y `001..005`. | `packages/contracts/src/` | **Crítica** | Preexistente F2 |
| `TD-03` | Seguridad / Auth | Sin `SessionAuthGuard` (`sgl_sid` Redis), sin `CsrfGuard` (`X-CSRF-Token`), sin `MachineTokenGuard`; `DynamicRbacGuard` es fail-open sin `@Roles()` y no valida `facultadId` ni registra `ACCESS_DENIED`. | `apps/api/src/common/guards/` | **Crítica** | Preexistente F2 |
| `TD-04` | Persistencia Kysely | `database.types.ts` solo tipa `schema_migrations` (`1 / 37` tablas confirmadas). | `apps/api/src/infrastructure/database/database.types.ts` | **Alta** | Preexistente F2 |
| `TD-05` | Idempotencia | `IntegrityService.validateIdempotencyKey()` devuelve `true` hardcodeado en lugar de consultar `idempotencia_operaciones` + Redis. | `apps/api/src/modules/integrity/integrity.service.ts` | **Alta** | Preexistente F2 |
| `TD-06` | Privacidad QR | `PublicAssetSummaryDto` expone `especificacionesPublicas`, prohibido por `RF-047` / `RN-ACT-32..34`. | `packages/contracts/src/assets/index.ts` | **Alta** | Preexistente F2 |
| `TD-07` | Adaptadores FE | Los `18` adaptadores de `apps/web` operan en memoria (`?simular=`) y usan rutas inglesas (`ADAPTER-API-DRIFT`). | `apps/web/src/modules/*/adapters/*.ts` | **Alta** | Preexistente FE |
| `TD-08` | Reglas Negocio | `3` llamadas en adaptadores FE violan reglas de negocio (`ADAPTER-RULE-VIOLATION`) y deben retirarse/bloquearse. | `integrity-audit`, `qr-public`, `workstations-telemetry` adapters | **Alta** | Preexistente FE |
| `TD-09` | Infraestructura Redis | `sgl-redis` no tiene `--appendonly yes` (riesgo ante reinicio para revocación `RNF-FIA-04`); `RedisService` usa `retryStrategy: () => null`. | `infra/docker/docker-compose.yml`, `redis.service.ts` | **Media** | Preexistente F2 |
| `TD-10` | Esquema R2/R3 | Faltan migraciones `006+` para `33` tablas `POR DEFINIR R2/R3` (solo `001..005` MVP están creadas). | `database/migrations/` | **Media** | Planeado F7/R2 |
| `TD-11` | Swagger / OpenAPI | `@ApiOperation` en controladores actuales cita códigos RF de matriz v1.0 (`SWAGGER-RF-MISLABEL`). | `apps/api/src/modules/*/*.controller.ts` | **Baja** | Preexistente F2 |
| `TD-12` | Logging / PII | `LoggingModule` redacta headers/tokens, pero no incluye `*.dni`, `*.passwordHash`, `*.tokenPublicoQr` en `redact.paths`. | `apps/api/src/infrastructure/logging/logging.module.ts` | **Media** | Preexistente F2 |
| `TD-13` | Trigger WORM | `8` de `9` tablas *append-only* protegen `UPDATE/DELETE` con `fn_bloquear_mutacion()`, pero solo `auditoria_eventos` bloquea `TRUNCATE`. | `database/migrations/002..005` | **Baja** | Preexistente F3 |
| `TD-14` | Estático `apps/api` | `console.log` en `apps/api/src/export-openapi.ts:22` (`BE-006`). | `apps/api/src/export-openapi.ts` | **Baja** | Preexistente F2 |
| `TD-15` | Estático `apps/web` | `fetch` sin `AbortSignal` (`BE-003`) en `apps/web/src/shared/api/client.ts:111` y `system-states`. | `apps/web/src/shared/api/client.ts` | **Baja** | Preexistente FE |
