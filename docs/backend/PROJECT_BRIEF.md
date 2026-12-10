# PROJECT BRIEF — Orquestación Backend SGL-UNSCH (`P00`)

- **Identificador:** `SGL-UNSCH-PEF-P00-2026-001`
- **Fecha:** `2026-11-30`
- **Modo de ejecución actual:** `PLAN_ONLY` (con **Gate de Autorización obligatorio al finalizar `P03`** antes de modificar `apps/api/` o `packages/contracts/`).
- **Arquitectura de ejecución:** `MULTI_AGENT` (`AG-ARCH`, `AG-DBSEC`, `AG-BE-CORE`, `AG-BE-MOD`, `AG-QA`).

---

## 1. Variables del Proyecto Resueltas

| Variable | Valor Verificado |
| :--- | :--- |
| `PROJECT_NAME` | `SGL-UNSCH` — Sistema de Gestión Integral de Laboratorios (UNSCH) |
| `PROJECT_TYPE` | Intranet / Sistema de Gestión Institucional (`IS-488`) |
| `REPOSITORY_PATH` | `c:/2026 - 2/sgl-unsch/sgl-unsch` |
| `ACTIVE_BRANCH` | `dev` (265 entradas previas en `git status` preservadas intactas) |
| `TECH_STACK` | Next.js 15 (`apps/web`), NestJS 10 (`apps/api`), Kysely 0.28 + `pg` 8 (sin ORM), Redis 7 (`ioredis`), `pino-http` |
| `DATABASE_ENGINE` | PostgreSQL 16 + Kysely 0.28 + `pg` (migraciones SQL planas `001..005`) |
| `DEPLOYMENT_TARGET` | On-premise OTIC-UNSCH vía Docker Compose (`infra/docker/docker-compose.yml`: `sgl-postgres`, `sgl-redis`, `sgl-api`, `sgl-web`) detrás de Nginx TLS `*.unsch.edu.pe` |
| `DOCUMENTATION_PATH` | `docs/backend/`, `docs/architecture/04-backend.md`, `docs/arquitectura/routes-map.json`, `docs/arquitectura/CATALOGO_RUTAS.md`, `docs/requirements/` |
| `USER_ROLES` | Catálogo cerrado MVP (4 roles, `P-03`): `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` |
| `FUNCTIONAL_REQUIREMENTS` | `89` RFs (`47` Esenciales MVP / `35` Deseables R2 / `7` Opcionales R3) y `89` CUs distribuidos en `M1 (8)`, `M2 (31)`, `M3 (24)`, `M4 (14)`, `M5 (4)`, `M6 (8)` |
| `COMMIT_POLICY` | `MANUAL` (prohibido `git commit`, `git push`, `git reset`, `git clean`) |
| `DEPLOYMENT_POLICY` | `FORBIDDEN` |

---

## 2. Objetivo Técnico, Alcance y Exclusiones

### 2.1. Alcance Positivo (Incluido)
1. **Auditoría (`P01`) y Diagnóstico (`P02`):** Contrastar los 18 adaptadores Frontend-First de `apps/web`, `packages/contracts`, los 7 módulos esqueleto de `apps/api`, las migraciones `001..005` (`37` tablas + `1` secuencia) y la configuración Docker/Redis contra los **89 RF / 89 CU**, `routes-map.json` y `boundaries.json`.
2. **Diseño Técnico (`P03`):** Entregar `TECHNICAL_RFC.md` (15 secciones) con contratos DTO/RFC 9457, estrategia de capas, tipado Kysely, seguridad OWASP ASVS, plan multiagente por oleadas y decisiones pendientes (`PD-01`..`PD-05`) para el **Gate de Autorización**.
3. **Implementación y Validación (`P04`–`P07`, solo tras aprobación del Gate):** Construir el backend real por capas (`presentation / application / domain / infrastructure`), pruebas unitarias/integración/contrato/seguridad y documentación de entrega.

### 2.2. Alcance Negativo (Excluido)
1. **Prohibido** habilitar o implementar las 3 rutas violatorias detectadas en adaptadores FE (`ADAPTER-RULE-VIOLATION`):
   - `POST /api/v1/analytics/consistency/repair` (viola `RF-052` solo lectura).
   - `POST /api/v1/public/incidents/report` (viola decisión `P-02` / `RF-059` que exige sesión activa).
   - `POST /api/v1/assets/workstations/:id/command` (sin respaldo en ningún RF).
2. **Prohibido** reescribir la UI o alterar tokens/componentes del Design System de `apps/web`.
3. **Prohibido** introducir ORMs distintos a Kysely 0.28 + `pg` (`ADR-003`) o roles fuera del catálogo cerrado.
4. **Prohibido** ejecutar migraciones destructivas, `git commit`, `git push` o despliegues.

---

## 3. Alineamiento Arquitectónico (`AR-01` a `AR-08`)

| ID | Dimensión | Compromiso en SGL-UNSCH |
| :--- | :--- | :--- |
| **AR-01** | Arquitectónico | 4 capas estrictas (`presentation / application / domain / infrastructure`), fronteras de `boundaries.json` y reglas `BE-001..BE-008`. |
| **AR-02** | Tecnológico | NestJS 10, Kysely 0.28 + `pg`, Redis 7, `pino-http`, TypeScript 5.7; propuesta base con **0 librerías nuevas** (`node:crypto`). |
| **AR-03** | Funcional | Preservación exacta de los 89 RF / 89 CU, estados de `modelos-estado.md` e invariantes `INV-*` / `RN-*`. |
| **AR-04** | Estructural | Estructura Feature-First por módulo en `apps/api/src/modules/<mod>/` y contratos en `packages/contracts/src/<mod>/`. |
| **AR-05** | Contractual | Resolución trazable de `ADAPTER-API-DRIFT`, `BACKEND-SKELETON-DRIFT`, `replacedBy` en 17 stubs ingleses y errores RFC 9457. |
| **AR-06** | Visual | Cero cambios al Design System de `apps/web`; payloads JSON compatibles con `apiFetch` y pantallas de estado (`401/403/404/429/500/503`). |
| **AR-07** | Datos | Separación estricta de **37 tablas + 1 secuencia `CONFIRMADO` (`001..005`)** vs **33 tablas `POR DEFINIR R2/R3`**, `safeUrl` y WORM `auditoria_eventos`. |
| **AR-08** | Operacional | Compatibilidad total con `routes-cli.mjs`, `build-matriz-roles.mjs`, `check-matriz.mjs`, `autopilot`, `pnpm typecheck/lint/test/build`. |

---

## 4. Contratos Formales de Subagentes (`MULTI_AGENT`)

| `AGENT_ID` | `AGENT_ROLE` | `MISSION` | `ALLOWED_FILES` | `FORBIDDEN_ACTIONS` | `INPUTS` | `OUTPUTS` | `ACCEPTANCE_CRITERIA` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `AG-ARCH` | Architect Agent | Auditar adaptadores FE, `packages/contracts`, módulos `apps/api` y redactar mapa/RFC (`P01`–`P03`). | Solo lectura (`apps/*`, `packages/*`); escritura solo docs en `docs/backend/`. | Modificar `apps/api`, `apps/web`, `packages/`, `database/`. | `routes-map.json`, `boundaries.json`, `m1..m6.md`, adaptadores FE. | Hallazgos arquitectónicos, `ARCHITECTURE_MAP.md`, `TECHNICAL_RFC.md`. | 100% rutas/DTOs verificados sin inventar endpoints. |
| `AG-DBSEC` | Database & Security Agent | Auditar SQL `001..005`, seeds, Docker/Redis, OWASP ASVS, RBAC 4 roles, RFC 9457, `safeUrl` y WORM. | Solo lectura en `P01`–`P03`; en `P04` solo migraciones aditivas aprobadas (`006+`) y seeds/tests BD. | `DROP TABLE`, `TRUNCATE`, editar `001..005`, alterar roles. | `database/migrations/*`, `infra/docker/*`, `apps/api/src/{common,config,infrastructure}/*`. | Catálogo 37+1 tablas, 9 triggers WORM, riesgos OWASP y Docker. | Cero fugas PII, 100% tablas clasificadas `CONFIRMADO` vs `POR DEFINIR`. |
| `AG-BE-CORE` | Backend Core Agent | Implementar núcleo transversal en `P04`: `database.types.ts`, `SessionAuthGuard`, `CsrfGuard`, `DynamicRbacGuard`, `AuditWriterPort`, `IdempotencyPort`. | `apps/api/src/{common,config,infrastructure,modules/integrity,modules/health}/**`, `packages/contracts/src/common/**`. | Tocar `apps/web` o lógica de negocio `M1`–`M4`/`M6`. | `TECHNICAL_RFC.md` aprobado, `boundaries.json`, `001..005`. | Infraestructura transversal + tests unitarios/integración núcleo. | `BE-001..BE-008` en verde; `37+` tests pasando; denegación por defecto. |
| `AG-BE-MOD` | Backend Modules Agent | Implementar módulos `identity`, `assets`, `support`, `analytics`, `academic` por 4 capas en `P04`. | `apps/api/src/modules/{identity,assets,support,analytics,academic}/**`, `packages/contracts/src/{identity,assets,support,analytics,academic}/**`. | Habilitar las 3 rutas prohibidas; importar `infrastructure/` ajeno. | `TECHNICAL_RFC.md`, `SDD-M1..M6`, `m1..m6.md`, `routes-map.json`. | Controladores canónicos en español, use cases ACID, repos Kysely. | 0 `NotImplementedException` en alcance aprobado; `routes-cli audit --strict` = 0/0. |
| `AG-QA` | QA & Integration Agent | Ejecutar las 8 baterías de verificación `P06` y emitir informe `P07`. | `apps/api/test/**`, `docs/backend/**`. | Modificar código productivo sin reporte o ocultar fallos. | Código `P04`, `TECHNICAL_RFC.md`, scripts `routes-cli`/`check-matriz`/`autopilot`. | Evidencia real `P06`, clasificación Preexistente vs Nuevo. | 8 categorías verificadas con salida real; 0 regresiones. |

---

## 5. Gate de Autorización (`P03 → P04`)
El avance hacia `P04` (escritura de código en `apps/api/` o ajuste de `packages/contracts/`) queda **bloqueado** hasta la aprobación explícita del usuario sobre `TECHNICAL_RFC.md` y sus decisiones pendientes (`PD-01`..`PD-05`).
