# TECHNICAL RFC — Orquestación e Implementación Backend SGL-UNSCH (`P03`)

- **Identificador:** `RFC-SGL-UNSCH-BE-001`
- **Fecha:** `2026-11-30`
- **Estado:** **ESPERANDO AUTORIZACIÓN EN GATE P03** (`EXECUTION_MODE = PLAN_ONLY`)
- **Documentos base:** [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md) · [`AUDIT_REPORT.md`](AUDIT_REPORT.md) · [`IMPACT_ANALYSIS.md`](IMPACT_ANALYSIS.md) · [`boundaries.json`](boundaries.json) · [`routes-map.json`](../arquitectura/routes-map.json)

---

## 1. Scope & Objectives
- **Objetivo:** Diseñar e implementar por oleadas el backend real en **NestJS 10 + Kysely 0.28 + `pg` + Redis 7** cubriendo los **89 RF / 89 CU** (`47` Esenciales MVP sobre migraciones confirmadas `001..005`, y `42` R2/R3 según decisión `PD-01`), alineado a las necesidades reales de las 47 pantallas de `apps/web`, bajo las 4 capas estrictas y reglas `BE-001..BE-008`.
- **Exclusiones taxativas:** Se prohíbe implementar `POST /api/v1/analytics/consistency/repair`, `POST /api/v1/public/incidents/report` y `POST /api/v1/assets/workstations/:id/command`; prohibido usar ORMs, roles fuera de los 4 cerrados (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) o mocks en producción.

## 2. Current Architecture
- **Backend actual (`apps/api`):** Esqueleto F2 con `HttpExceptionFilter` (RFC 9457), `TransformInterceptor`, `LoggingModule` (`pino-http` + `safeUrl`), `ThrottlerGuard` en memoria, `DatabaseService` (Kysely tipado solo con `schema_migrations`), `RedisService`, `health` (`3` endpoints `IMPLEMENTED`) y `6` módulos de dominio con `21` métodos `NotImplementedException` en inglés. `DynamicRbacGuard` es fail-open sin `@Roles()` y no existe `SessionAuthGuard` ni `CsrfGuard`.
- **Contratos y FE:** `packages/contracts/src/` presenta desfases críticos (`IncidentStatus`, `AssetTechnicalCondition`, `WorkstationCondition`, `AuthTokenResponseDto`, `PublicAssetSummaryDto`). Los `18` adaptadores de `apps/web` corren en memoria (`?simular=`).

## 3. Proposed Architecture
1. **Pipeline de seguridad transversal (`common/guards`):**
   - `SessionAuthGuard` (lee cookie `sgl_sid`, valida sesión en Redis `sess:{sid}`, verifica expiración absoluta 60m e inactividad 30m, puebla `request.user`; permite `@Public()` y `@MachineAuth()` para `X-Telemetry-Token`).
   - `CsrfGuard` (valida cabecera `X-CSRF-Token` en mutaciones autenticadas por cookie).
   - `DynamicRbacGuard` (denegación por defecto si falta `@Public()` y `@Roles()`; verifica rol contra `matriz-rol-operacion.md`, valida ámbito territorial `facultadId` / `laboratorioId` / recurso consultado en `ambitos_usuario`, y registra `ACCESS_DENIED` en `auditoria_eventos`).
2. **Arquitectura de 4 capas por módulo (`boundaries.json`):**
   - `presentation/` (Controllers en español + `ParseUUIDPipe` + rutas estáticas antes que `:id`) → `application/` (Use Cases en `db.transaction().execute(...)` + `AuditWriterPort` WORM + `IdempotencyPort`) → `domain/` (FSM `modelos-estado.md`, invariantes puras `INV-*`) → `infrastructure/` (Repositorios Kysely parametrizados con `version` / `If-Match` y `SELECT ... FOR UPDATE`).
3. **Resiliencia Redis & Logging:** Ajustar `RedisService` para reconexión segura sin bloquear arranque ni falsear `/health/ready` (`503` si cae), y ampliar `redact.paths` en `LoggingModule` con `*.dni`, `*.passwordHash`, `*.tokenPublicoQr`.

## 4. Affected Modules
- **`@sgl-unsch/contracts`:** `common`, `identity`, `assets`, `support`, `analytics`, `academic`.
- **`apps/api` núcleo (`AG-BE-CORE`):** `common/{decorators,filters,guards,http}`, `infrastructure/{database,redis,logging}`, `modules/integrity`, `modules/health`, `app.module.ts`, `export-openapi.ts`.
- **`apps/api` dominio (`AG-BE-MOD`):** `modules/identity` (M1), `modules/assets` (M2), `modules/support` (M3), `modules/analytics` (M4), `modules/academic` (M6).

## 5. Affected Files (Modificar / Crear / Protegidos sin Tocar)
- **A modificar en `P04`:**
  - `apps/api/src/infrastructure/database/database.types.ts` (tipar las 37 tablas de `001..005`)
  - `apps/api/src/infrastructure/redis/redis.service.ts` y `logging/logging.module.ts`
  - `apps/api/src/common/guards/dynamic-rbac.guard.ts`, `apps/api/src/app.module.ts`, `apps/api/src/export-openapi.ts` (`BE-006`)
  - `apps/api/src/modules/{identity,assets,support,analytics,integrity,academic}/*`
  - `packages/contracts/src/{identity,assets,support,analytics,academic}/index.ts` (sujeto a `PD-03`)
  - `infra/docker/docker-compose.yml` (solo `--appendonly yes` en `sgl-redis`, sujeto a `PD-05`)
- **A crear en `P04`:**
  - `apps/api/src/common/decorators/{public.decorator.ts,machine-auth.decorator.ts,idempotent.decorator.ts}`
  - `apps/api/src/common/guards/{session-auth.guard.ts,csrf.guard.ts,machine-token.guard.ts}`
  - Subcarpetas `presentation/`, `application/`, `domain/`, `infrastructure/` dentro de cada módulo en `apps/api/src/modules/` + suites `apps/api/test/{identity,assets,support,analytics,integrity,academic}/*.spec.ts`.
  - Migraciones aditivas `database/migrations/006_*.sql` **únicamente si `PD-01` aprueba R2/R3**.
- **Protegidos (PROHIBIDO TOCAR):**
  - `docs/fase de rfh/fichas_rf/RF-001..RF-089.md`
  - `database/migrations/001_initial_schema.sql` .. `005_academico_analitica.sql`
  - UI visual, páginas y Design System de `apps/web/src/{app,shared/components,shared/prime,shared/system-states}/`

## 6. API & Data Contracts (OpenAPI / DTOs / RFC 9457 / `replacedBy`)
- **Sobre canónico:** Éxito `{ success: true, data, timestamp }` (`PaginatedResult<T>` en listados). Error `application/problem+json` (RFC 9457) con `{ type, title, status, detail, instance, code, errors?, statusCode, message, path, timestamp, correlationId }`.
- **Cabeceras obligatorias:** `Idempotency-Key` (`RF-038`), `If-Match` / `ETag` (`RF-039`), `X-CSRF-Token` (`RF-001`), `X-Correlation-Id`, `X-Telemetry-Token` (`RF-056`/`RF-089`).
- **Reconciliación de contratos (`packages/contracts`):**
  - `identity`: `LoginResponseDto { usuario: UserProfileDto; csrfToken: string }` (cookie `sgl_sid`), `UserProfileDto.dni?: string` (`PM-04`), `estadoCuenta: 'ACTIVO' | 'SUSPENDIDO' | 'INACTIVO'`.
  - `assets`: `AssetTechnicalCondition` = `OPERATIVO | EN_FALLA | EN_MANTENIMIENTO` (eliminar `DESCONOCIDO`), `PublicAssetSummaryDto` estrictamente cerrado a `{ codigoInstitucional, categoria, marca, modelo, condicionTecnica, disponibilidad, nombreLaboratorio, pabellon }` (`RN-ACT-32..34`).
  - `support`: `IncidentStatus` = `REGISTRADA | ASIGNADA | EN_DIAGNOSTICO | EN_ATENCION | RESUELTA | CERRADA | CANCELADA` (`modelos-estado.md` §2), `MaintenanceOutcome` = `EXITOSO | FALLIDO`.
  - `academic`: `WorkstationCondition` = `HABILITADO | INHABILITADO` (`005_academico_analitica.sql`).
- **Stubs ingleses (`17` con `replacedBy`):** Política de reemplazo directo vs alias `@Deprecated` definida en `PD-02`. Las `3` rutas prohibidas (`ADAPTER-RULE-VIOLATION`) quedan bloqueadas.

## 7. Database Changes & Migrations (`001..005` vs `POR DEFINIR R2/R3`)
- **Oleada MVP (`47` RFs Esenciales):** **0 cambios DDL requeridos**. Las **37 tablas + 1 secuencia (`seq_ticket_incidencia`)** de `001..005` ya cubren el 100% del MVP. Solo se tipan en `database.types.ts` y se ejecuta `pnpm db:migrate:check`.
- **Oleada R2/R3 (`42` RFs):** Requiere migraciones aditivas `006+` para las **33 tablas `POR DEFINIR R2/R3`** de `boundaries.json` (solo si `PD-01` las autoriza en esta fase).
- **Nota WORM:** Si se aprueba migración aditiva menor, añadir triggers `BEFORE TRUNCATE` a las 7 tablas *append-only* restantes.

## 8. Step-by-Step Task Breakdown (Multiagente tras Gate P03)

| Oleada | ID Tarea | Responsable | Alcance y Entregable | Criterio de Cierre |
|---|---|---|---|---|
| **0. Núcleo** | `T-CORE-01` | `AG-DBSEC` | Tipar las 37 tablas + `seq_ticket_incidencia` en `database.types.ts`; validar `001..005` + seed + `PD-05` Redis AOF. | `typecheck` verde; `db:migrate` idempotente. |
| **0. Núcleo** | `T-CORE-02` | `AG-BE-CORE` | `SessionAuthGuard`, `CsrfGuard`, `MachineTokenGuard`, `DynamicRbacGuard` (deny-by-default + ámbito + `ACCESS_DENIED`), `AuditWriterPort`, `IdempotencyPort` real, `redact.paths`, `export-openapi.ts` (`BE-006`). | Tests unitarios/integración de guards, WORM e idempotencia en verde. |
| **1. Inc. 1** | `T-M1-01` | `AG-BE-MOD` | Módulo `identity` (`RF-001..006`, `RF-051`) + `integrity` (`RF-037`, `RF-040`): login cookie `sgl_sid`, logout Redis, `/auth/me`, facultades, escuelas, laboratorios, responsables, usuarios, visor auditoría. | `auth.e2e`, `rbac-scope`, `organizacion`, `usuarios`, `audit-worm` en verde. |
| **2. Inc. 2** | `T-M2-01` | `AG-BE-MOD` | Módulo `assets` MVP (`17` RFs): CRUD activos, 3 ejes, QR interno/público sin PII, importación masiva 2 pasos, telemetría, conciliación MEF, kardex PEPS con `FOR UPDATE`. | `create-asset`, `asset-states`, `bulk-import`, `public-qr`, `kardex-peps` en verde. |
| **3. Inc. 3** | `T-M3-01` | `AG-BE-MOD` | Módulo `support` MVP (`14` RFs): incidencias + `seq_ticket_incidencia` + triaje + FSM, diagnóstico 2 pasos, correctivo (`INV-ACT-03/04`), preventivos, reporte guiado QR (`P-02`), SST (`RF-080/082`), kits (`RF-084`). | `incident-fsm`, `corrective`, `preventive`, `guided-qr`, `sst`, `kits` en verde. |
| **4. Inc. 4** | `T-M4M6-01` | `AG-BE-MOD` | Módulos `analytics` MVP (`RF-031`, `033`, `058`, `087` + `/public/{estadisticas,laboratorios}`) y `academic` MVP (`RF-054`, `055`, `079`). | `dashboard`, `layout-2d`, `dossier`, `seat-allocation`, `practice-session` en verde. |
| **5. R2/R3** | `T-R2R3-01` | `AG-DBSEC` / `AG-BE-MOD` | *(Condicional a `PD-01`)* Migraciones aditivas `006+` para 33 tablas R2/R3 e implementación de 42 RFs R2/R3. | Tests R2/R3 + `db:migrate:check` verde. |
| **6. QA P06** | `T-QA-01` | `AG-QA` | Ejecutar las 8 baterías `P06`, verificar `routes-cli audit --strict`, `autopilot backend auditar`, `pnpm test/lint/typecheck/build` y entregar `P07`. | 0 regresiones, 89/89 RFs trazados. |

*(Contingencia operativa: si durante `P04` algún subagente alcanza límite de cuota `429`, el Orquestador ejecutará directamente la tarea asignada siguiendo exactamente este RFC).*

## 9. Dependencies
- **Propuesta base (`AR-02` = 0 dependencias nuevas):** Hashing con `node:crypto` (`scrypt`, `randomBytes`, `timingSafeEqual`) y lectura de cookies con parser tipado sobre `req.headers.cookie`.
- **Diferido a R2/R3:** `bullmq` (`RF-044`/`RF-028`), `@nestjs/websockets` (`RF-036`), `exceljs` (`RF-035`).

## 10. Regression Risks & Mitigation
- **Shadowing de rutas (`LATENT-PARAM-SHADOWING`):** Declarar todas las rutas estáticas (`/activos/importar/*`, `/mantenimientos/programacion|alertas|preventivos`, `/academico/sesiones/abrir|cerrar`) antes que `:id` y aplicar `ParseUUIDPipe`.
- **Tests actuales (`37/37`):** Mantener `health` intacto y actualizar `app.e2e-spec.ts` / `dynamic-rbac.guard.spec.ts` al activar denegación por defecto.
- **Compatibilidad `apps/web`:** Verificar `pnpm --filter @sgl-unsch/web typecheck` inmediatamente tras cualquier cambio en `packages/contracts`.

## 11. Security Considerations (OWASP ASVS)
- **V2/V3 Auth & Session:** Cookie `sgl_sid` (`HttpOnly; Secure; SameSite=Strict`), 60m abs / 30m idle en Redis `sess:{sid}` con AOF, bloqueo 15m tras 5 fallos (`429`, `Retry-After: 900`).
- **V4 Access Control:** 4 roles cerrados (`P-03`), verificación de ámbito `ambitos_usuario`, denegación por defecto y registro `ACCESS_DENIED` en `auditoria_eventos`.
- **V5 Input & SQLi:** `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) + Kysely 100% parametrizado.
- **V7/V9/V14 Logging, PII & WORM:** RFC 9457 sin stack trace en prod, `safeUrl`, `pino` redactando secretos/DNI/tokens, `X-Correlation-Id`, CSRF `X-CSRF-Token` y triggers WORM `fn_bloquear_mutacion()`.

## 12. Verification Strategy (`P06` + Matriz ATDD)
1. **Unitarias:** Políticas de dominio, máquinas de estado (`modelos-estado.md`), `scrypt`, `DynamicRbacGuard`.
2. **Integración:** Repositorios Kysely contra PostgreSQL 16 real + Redis 7 (`sess:*`, `idempotency:*`).
3. **Contrato API:** Validación OpenAPI (`openapi:export`), sobres `{ success, data }`, RFC 9457, compatibilidad con `apiFetch` y bloqueo de las 3 rutas prohibidas.
4. **Base de datos:** `pnpm db:migrate` x2 (idempotencia), triggers WORM (`UPDATE/DELETE` rechazados), `SELECT ... FOR UPDATE`.
5. **E2E por rol:** Flujos completos para `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB` y `TECNICO` (verificando `403 OUT_OF_SCOPE` cruzado).
6. **Regresión:** `routes-cli.mjs audit --strict`, `build-matriz-roles.mjs`, `check-matriz.mjs`, `autopilot backend auditar --dir apps/api --strict`.
7. **Seguridad:** Pruebas negativas CSRF, força bruta `429`, fuga PII en QR público (`RF-047`) y logs.
8. **Build & Estático:** `pnpm build`, `pnpm typecheck`, `pnpm lint`, separando explícitamente errores preexistentes (`client.ts` `BE-003`) de nuevos.

## 13. Acceptance Criteria
- [ ] Todos los RFs del alcance aprobado (`PD-01`) implementados sin `NotImplementedException` y con tests en verde.
- [ ] `DynamicRbacGuard` + `SessionAuthGuard` + `CsrfGuard` activos con 4 roles cerrados y ámbito territorial.
- [ ] `0` rutas prohibidas implementadas; `routes-cli audit --strict`, `check-matriz.mjs`, `build-matriz-roles.mjs`, `pnpm typecheck/lint/build/test` en verde.

## 14. Rollback Strategy
- Ejecución por oleadas incrementales (`0 → 1 → 2 → 3 → 4`): cada módulo está desacoplado por `boundaries.json`. Ante fallo en una oleada, se revierte únicamente la carpeta del módulo afectado o los archivos de esa oleada (sin `git reset --hard` ni pérdida de cambios previos) manteniendo `health` y oleadas previas operativas. En BD, las migraciones `001..005` no se alteran.

## 15. Pending Decisions (Gate de Autorización `P03 → P04`)

| ID | Decisión Requerida del Usuario | Opciones | Recomendación del Arquitecto |
|---|---|---|---|
| **`PD-01`** | **Alcance de implementación en `P04`:** | **(A)** Implementar primero los **47 RFs Esenciales del MVP** sobre las 37 tablas confirmadas (`001..005`) por incrementos (`Inc.1 → Inc.4`); **(B)** Incluir también migraciones aditivas `006+` y los **42 RFs R2/R3**. | **Opción (A)** para garantizar MVP sólido y verificable sin bloquear por tablas R2/R3 aún no migradas. |
| **`PD-02`** | **Política sobre los `17` stubs en inglés con `replacedBy`:** | **(A)** Reemplazar directamente por las rutas canónicas en español de `routes-map.json`; **(B)** Mantener alias `@Deprecated` temporales en `apps/api`. | **Opción (A)** (alineado a `routes-map.json` `API-LANG-DRIFT` antes de conectar `apps/web`). |
| **`PD-03`** | **Sincronización de `packages/contracts` y adaptadores de `apps/web`:** | **(A)** Corregir los desfases de `packages/contracts` (`IncidentStatus`, `AssetTechnicalCondition`, `WorkstationCondition`, `LoginResponseDto`, `PublicAssetSummaryDto`) actualizando solo los imports afectados en `apps/web` si hubiera error TS; **(B)** Conectar además los adaptadores de `apps/web` a `apiFetch` retirando las 3 rutas prohibidas. | **Opción (A)** en `P04` (y luego conectar adaptadores FE en una fase dedicada de integración E2E). |
| **`PD-04`** | **Dependencias NPM (`AR-02`):** | **(A)** `0` librerías nuevas (`node:crypto` `scrypt` + parser `Cookie` propio); **(B)** Autorizar instalar `argon2` y `cookie-parser`. | **Opción (A)** (cumple `AR-02` sin ampliar superficie de dependencias). |
| **`PD-05`** | **Persistencia Redis AOF en Docker (`RNF-FIA-04`):** | **(A)** Autorizar añadir `--appendonly yes` a `sgl-redis` en `infra/docker/docker-compose.yml`; **(B)** Dejar `docker-compose.yml` sin tocar. | **Opción (A)** (evita pérdida de revocaciones de sesión tras reinicio). |
