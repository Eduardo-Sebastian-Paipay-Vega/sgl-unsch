# Reporte de Implementación Backend SGL-UNSCH (P04 → P06 → P07)

**Fecha:** 2026-11-30  
**Rama activa:** `dev`  
**Stack:** NestJS 10 + Kysely 0.28 (`pg`, sin ORM) + Redis 7 + `@sgl-unsch/contracts`  
**Alcance ejecutado:** 47 RF Esenciales (MVP) sobre las 37 tablas confirmadas + 1 secuencia de `database/migrations/001..005`.

---

## 1. Decisiones de Gate Aplicadas (`PD-01` .. `PD-05`)

| Decisión | Opción aplicada | Detalle |
| :--- | :---: | :--- |
| **PD-01** | **(A)** | Implementación de los **47 RF Esenciales (MVP)** sobre las **37 tablas + 1 secuencia (`001..005`)**. Los 42 RF de Release 2/3 (33 tablas `POR DEFINIR`) quedan diferidos sin datos simulados ni migraciones `006+`. |
| **PD-02** | **(A)** | Reemplazo directo de stubs heredados en inglés por rutas canónicas en español según `docs/arquitectura/routes-map.json` (20 entradas legacy marcadas `DEPRECATED`). |
| **PD-03** | **(A)** | Reconciliación de enums y DTOs en `packages/contracts/src/` y ajuste mínimo compatible en `apps/web/src/shared/components/status-badge.tsx` sin alterar UI ni Design System. |
| **PD-04** | **(A)** | **0 dependencias NPM nuevas** (`node:crypto` `scrypt` para contraseñas y parser nativo de cabecera `Cookie` en `apps/api/src/common/http/cookies.ts`). |
| **PD-05** | **(B)** | `infra/docker/docker-compose.yml` no fue modificado. Nota operativa: para despliegue en producción/OTIC-UNSCH, habilitar persistencia AOF en Redis (`--appendonly yes`) para durabilidad de sesiones e índices de revocación. |

---

## 2. Arquitectura e Implementación por Módulo y Capa

Todos los módulos siguen arquitectura limpia en 4 capas (`presentation / application / domain / infrastructure`) y comparten contratos tipados en `packages/contracts/src/`:

- **Core, Infraestructura & Seguridad (`apps/api/src/common/`, `infrastructure/`):**
  - `database.types.ts`: tipado estricto Kysely de las 37 tablas confirmadas (`001..005`).
  - `database.service.ts` y `redis.service.ts`: fail-fast con `ServiceUnavailableException` si faltan `DATABASE_URL` o `REDIS_URL`; helpers transaccionales y operaciones Redis JSON/Sets/TTL.
  - `logging.module.ts`: redacción PII (`*.passwordHash`, `*.password_hash`, `*.tokenPublicoQr`, `*.token_publico_qr`, `*.dni`).
  - `SessionAuthGuard`, `CsrfGuard`, `DynamicRbacGuard` (denegación por defecto salvo `@Public()` o `@MachineAuth()`, validación de ámbito por `facultadIds`/`laboratorioIds`), `ThrottlerGuard`.
  - `password-hasher.ts` (`scrypt`), `cookies.ts` (`sgl_sid` `HttpOnly` + `sgl_csrf`), `etag.ts` (`If-Match` / `ETag`).
- **M5 Integridad (`apps/api/src/modules/integrity/`):**
  - Módulo `@Global()` con `AuditWriterService` (registro WORM en `auditoria_eventos` y `eventos_dominio`) e `IdempotencyService` (`idempotencia_operaciones`).
- **M1 Identidad y Organización (`apps/api/src/modules/identity/`):**
  - Autenticación con cookies `HttpOnly` + CSRF (`POST /auth/login`, `POST /auth/logout`, `GET /auth/me`), lockout al 5.º intento fallido (`429`), gestión de usuarios con 4 roles cerrados (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) y estructura organizacional (`facultades`, `escuelas`, `laboratorios`).
- **M2 Inventario y Activos TI (`apps/api/src/modules/assets/`):**
  - Máquina de estados de 3 ejes desacoplados (`condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`), `If-Match`/`ETag` optimista, ficha QR pública cerrada sin PII (`GET /public/activos/qr/:token`, `RF-047`), importación masiva prevalidar/confirmar, catálogos, insumos/lotes/Kardex y conciliación patrimonial.
- **M3 Soporte, Mantenimiento y SST (`apps/api/src/modules/support/`):**
  - FSM de incidencias (`REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA` / `CANCELADA`), triaje automático `C-21`, mantenimientos preventivos/correctivos, MSDS, EPP, dispositivos SST y préstamo de kits.
- **M4 Analítica y Calidad (`apps/api/src/modules/analytics/`):**
  - Resumen de KPIs con caché Redis (`GET /dashboard/resumen`), línea de tiempo (`GET /activos/:id/historial`), layout 2D (`GET/PUT /laboratorios/:id/layout`), dossiers de acreditación SUNEDU/ICACIT con hash SHA-256 (`RF-087`) y portal público sin PII (`GET /public/estadisticas`, `GET /public/laboratorios`).
- **M6 Académico (`apps/api/src/modules/academic/`):**
  - Puestos de trabajo, grupos de práctica, matrícula estudiante-puesto (`RF-057`), apertura/cierre inmutable de sesiones con hash SHA-256 de bitácora (`RF-055`) y despacho de insumos integrado con Kardex de M2 (`RF-079`).

---

## 3. Exclusiones Estrictas Verificadas

Las 3 rutas prohibidas permanecen ausentes del código y devuelven `404 Not Found` (verificado en `apps/api/test/e2e/mvp-backend.e2e-spec.ts`):
- `POST /api/v1/analytics/consistency/repair`
- `POST /api/v1/public/incidents/report`
- `POST /api/v1/assets/workstations/:id/command`

---

## 4. Resultados de Verificación (P06)

### Nuevas verificaciones y suite del monorepo (código implementado)

| Verificación | Comando | Resultado |
| :--- | :--- | :--- |
| Typecheck monorepo | `pnpm typecheck` | **OK (exit 0)** — `contracts`, `api`, `web` |
| Lint monorepo | `pnpm lint` | **OK (exit 0)** — 0 errores en `contracts`, `api`, `web` |
| Pruebas unitarias + E2E | `pnpm test` | **OK (exit 0)** — `apps/api` (9 suites, incluye `dynamic-rbac.guard.spec.ts`, `domain-policies.spec.ts`, `mvp-backend.e2e-spec.ts`) y `apps/web` (Vitest) |
| Build monorepo | `pnpm build` | **OK (exit 0)** — `contracts`, `api` (`nest build`), `web` (`next build`, 45 páginas) |
| Exportación OpenAPI | `pnpm --filter @sgl-unsch/api openapi:export` | **OK (exit 0)** — `apps/api/dist/openapi.json` (**70 rutas**) |
| Auditoría de rutas | `node .claude/skills/routes-architect/scripts/routes-cli.mjs audit --strict` | **OK (exit 0)** — **0 errores, 0 avisos** |
| Matriz rol × operación | `node scripts/requirements/build-matriz-roles.mjs` | **OK (exit 0)** — Matriz al día |
| Coherencia 89 RF / RNF | `node scripts/requirements/check-matriz.mjs` | **OK (exit 0)** — 89 fichas (47/35/7), 6 módulos, 245 reglas únicas, 33 RNF |
| Auditoría backend | `autopilot backend auditar --dir apps/api --strict` | **OK (exit 0)** — 93 archivos, **0 CRITICAL/HIGH** |

### Condiciones preexistentes del entorno (separadas de errores nuevos)

1. **PostgreSQL local sin credenciales activas en shell:** `pnpm db:migrate:check` falló previamente por autenticación (`sgl_user`) al no existir instancia PostgreSQL/Redis local levantada en el entorno de ejecución. La verificación E2E de `P06` se ejecutó contra el harness en memoria de `Kysely` + `Redis` (`apps/api/test/helpers/in-memory-backend.harness.ts`), manteniendo `apps/api/src/` 100% libre de mocks.
2. **Escaneo previo `autopilot` en `apps/web`:** Hallazgo preexistente `BE-003` en `apps/web/src/shared/api/client.ts:111`, ajeno a `apps/api`.
3. **Nota `BE-008` de `autopilot backend auditar --dir apps/api --strict`:** Al ejecutarse con `--dir apps/api`, el CLI busca `apps/api/docs/backend/BACKEND_ARCHITECTURE.md`, mientras que el documento oficial reside en la raíz del repositorio (`docs/backend/BACKEND_ARCHITECTURE.md`).
