# Baseline de Ciberseguridad (AppSec & DevSecOps) — SGL-UNSCH

- **Versión:** 2.0.0 (Cierre F4 / Verificación F5-03)
- **Fecha de actualización:** 2026-12-06
- **Alcance:** Monorepo `sgl-unsch` (`packages/contracts`, `apps/api` NestJS 10 con `155` endpoints activos, `apps/web` Next.js 15, `infra/cloudflare` Edge Gateway + 6 Domain Workers, `database/migrations/001..007` con `63` tablas RLS multi-tenant)
- **Referencias canónicas:** [`docs/backend/BACKEND_ARCHITECTURE.md`](../backend/BACKEND_ARCHITECTURE.md), [`docs/requirements/matriz-rol-operacion.md`](../requirements/matriz-rol-operacion.md), [`docs/seguridad/PROTECCION_DATOS_LEY_29733.md`](PROTECCION_DATOS_LEY_29733.md)

---

## 1. Controles y Protecciones Confirmadas y Verificadas

- **Cabeceras y Rate Limiting (`apps/api/src/app.setup.ts`):** `helmet ^8.3.0` con CSP y `frameAncestors: ['none']`, CORS por lista blanca (`credentials: true`), y `@nestjs/throttler` (`@Throttle` estricto de `10 req/min` en `POST /auth/login`, `POST /auth/jit` y `POST /public/activos/qr/:token/incidencias`).
- **Validación estricta de entradas:** `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` con `class-validator`, `zod` para variables de entorno (`env.schema.ts`), y DTOs compartidos en `@sgl-unsch/contracts`.
- **SQL parametrizado y aislamiento multi-tenant (anti-SQLi & anti-IDOR):** Kysely + `pg` sobre PostgreSQL 16 con políticas Row-Level Security (`SET LOCAL app.tenant_id` vía `DatabaseService.withTenant` y `withHyperdriveTenantTx`).
- **Autenticación, CSRF y RBAC *fail-closed* (`P-03`, `155` endpoints × `6` roles):**
  - `SessionAuthGuard`: cookie `sgl_sid` (`HttpOnly; Secure; SameSite=Strict`) respaldada por Redis (`sess:{sid}`) y `SessionDO` en Cloudflare.
  - `CsrfGuard`: exige `X-CSRF-Token` coincidente con `sgl_csrf` en toda mutación autenticada.
  - `DynamicRbacGuard`: *fail-closed* para los **6 roles canónicos** (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`) y validación de ámbito (`ambitos_usuario`).
  - `MachineTokenGuard`: autenticación dedicada (`X-Telemetry-Token`) para agentes de telemetría (`RF-056`), integración académica (`RF-077`) e ingesta IoT (`RF-089`).
- **Prevención XSS en UI:** `SafeMarkdownView.tsx` renderiza Markdown mediante nodos React puros sin `dangerouslySetInnerHTML`.
- **Almacenamiento seguro (`RNF-SEG-04`):** URLs firmadas en Cloudflare R2 (`POST /api/v1/evidencias`, `GET /api/v1/evidencias/descarga`) validando `tenant_id` y categoría permitida.
- **Inmutabilidad de auditoría WORM:** `auditoria_eventos` protegida mediante `fn_bloquear_mutacion()` y `eventos_dominio` + `outbox_despacho` escritos en la misma transacción.
- **Observabilidad sin fuga de datos:** `nestjs-pino` redacta `authorization`, `cookie`, `x-csrf-token`, `set-cookie`, `password`, `token`; `HttpExceptionFilter` emite RFC 9457 (`application/problem+json`) sin `err.stack`.

---

## 2. Matriz de Cumplimiento OWASP ASVS v4.0 Nivel 2 (`F5-03`)

| Capítulo ASVS | Control aplicado en SGL-UNSCH | Evidencia en repositorio | Estado |
|---|---|---|---|
| **V2 Autenticación** | Hash fuerte de contraseñas, throttling anti-fuerza bruta, auto-registro JIT restringido a `@unsch.edu.pe` (`P-03`) | `auth.service.ts`, `auth.controller.ts`, `jit-and-anonymous-qr.spec.ts` | **Verificado** |
| **V3 Gestión de Sesiones** | `sgl_sid` opaca `HttpOnly`, expiración absoluta e inactividad, revocación inmediata en logout, `SessionDO` | `session-auth.guard.ts`, `session-do.ts` | **Verificado** |
| **V4 Control de Acceso** | `DynamicRbacGuard` *fail-closed*, ámbitos por facultad/laboratorio y RLS PostgreSQL en `63` tablas | `rbac-matrix.e2e-spec.ts` (`155 × 6` roles), `006_multi_tenant_rls.sql`, `007_release2_release3_89rf.sql` | **Verificado** |
| **V5 Validación y Sanitización** | `ValidationPipe` (`forbidNonWhitelisted`), Kysely parametrizado, `SafeMarkdownView` sin HTML crudo | `app.setup.ts`, `SafeMarkdownView.tsx` | **Verificado** |
| **V7 Errores y Logging** | RFC 9457 (`ProblemDetails`), `X-Correlation-Id`, redacción automática de secretos/PII en `pino` | `http-exception.filter.ts`, `problem-details.spec.ts` | **Verificado** |
| **V8 Protección de Datos** | Minimización pública en QR (`RF-047`, `C-08`), telemetría sin PII (`RN-ACT-40`), Ley N.º 29733 | `PROTECCION_DATOS_LEY_29733.md` | **Verificado** |
| **V12 Archivos y Storage** | Whitelist de categorías y URLs firmadas aisladas por `tenant_id` en R2 | `evidencias.controller.ts`, `r2-storage.service.ts` | **Verificado** |
| **V13 API y CSRF** | `CsrfGuard` obligatorio en `POST/PUT/PATCH/DELETE` con sesión; `Idempotency-Key` en mutaciones críticas | `csrf.guard.ts`, `rbac-matrix.e2e-spec.ts` | **Verificado** |

---

## 3. Verificación Automatizada y Gates de Seguridad

- **Pruebas unitarias y E2E API:** `14/14` suites (`1,154` pruebas en verde), incluyendo `rbac-matrix.e2e-spec.ts` (sin sesión → `401`, rol no autorizado → `403`, sin `X-CSRF-Token` → `403`).
- **Detección de secretos:** `.gitleaks.toml` activo y `.env` excluido en `.gitignore`.
- **Pendiente exclusivo de entorno vivo (F6):** ejecutar `pnpm audit --prod --audit-level high` en CI con red y validar certificados TLS `*.unsch.edu.pe` en el proxy inverso de la OTIC.
