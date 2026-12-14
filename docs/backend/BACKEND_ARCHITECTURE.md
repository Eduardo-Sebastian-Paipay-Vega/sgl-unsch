# Arquitectura Interna de Backend — SGL-UNSCH

- **Sistema:** Sistema de Gestión Integral de Laboratorios de la UNSCH (`sgl-unsch`)
- **Fecha de actualización:** `2026-12-13` (`ADR-006` / `CHG-0012`)
- **Arquitectura objetivo vigente:** **Multi-modular distribuida por dominios** (`packages/core-kernel`, `packages/<modulo>-core` + Workers en `infra/cloudflare/workers/<modulo>` + `edge-gateway`, sobre Neon PostgreSQL RLS vía Hyperdrive y `SessionDO`). `apps/api` (NestJS `10.4.x` + `ioredis`) opera como origen transitorio *Strangler Fig* hasta completar las olas `O1–O6` ([`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](../architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)).
- **Stack detectado:**
  - **Runtime objetivo / transitorio:** Cloudflare Workers (`Hono + @hono/zod-openapi` en transición) y NestJS `10.4.x` (Node.js 20/24 LTS, TypeScript `5.x`, Express).
  - **Persistencia:** Kysely `0.28.x` + `pg` `8.x` sobre PostgreSQL 16 / Neon (migraciones SQL `database/migrations/001..009`; **sin ORM de modelos**, `ADR-003`).
  - **Sesiones / Caché / Eventos:** `SessionDO` (Durable Object) + Transactional Outbox (`eventos_dominio` + `outbox_despacho`) + Cloudflare Queues + KV (catálogos `TTL ≤ 60 s`). Redis (`ioredis`) permanece solo en `apps/api` transitorio hasta `M8`.
  - **Validación y Contratos:** Zod (`@sgl-unsch/contracts`), snapshot congelado [`docs/api/openapi.v1.json`](../api/openapi.v1.json) y `class-validator` en el adaptador NestJS.
  - **Observabilidad y Seguridad:** `nestjs-pino` / `pino-http` + `safeUrl`, `helmet`, `@nestjs/throttler`
- **Referencias cruzadas obligatorias:**
  - Mapa único de rutas: [`docs/arquitectura/routes-map.json`](../arquitectura/routes-map.json) y [`docs/arquitectura/CATALOGO_RUTAS.md`](../arquitectura/CATALOGO_RUTAS.md)
  - Índice maestro RF/CU/Backend: [`docs/backend/00_INDICE_RUTAS_BACKEND_RF_CU.md`](00_INDICE_RUTAS_BACKEND_RF_CU.md)
  - Fronteras formales de módulos: [`docs/backend/boundaries.json`](boundaries.json)
  - Matriz RBAC: [`docs/requirements/matriz-rol-operacion.md`](../requirements/matriz-rol-operacion.md)
  - Modelos de estado canónicos: [`docs/requirements/modelos-estado.md`](../requirements/modelos-estado.md)
  - Decisiones arquitectónicas: [`ADR-002`](../architecture/adr/ADR-002-estilo-arquitectonico.md) y [`ADR-003`](../architecture/adr/ADR-003-persistencia-kysely-sql.md)
  - SDDs de módulos (F3): [`SDD-M1-M5`](../architecture/sdd/SDD-M1-M5-identity-integrity.md), [`SDD-M2`](../architecture/sdd/SDD-M2-assets.md), [`SDD-M3`](../architecture/sdd/SDD-M3-support.md), [`SDD-M4-M6`](../architecture/sdd/SDD-M4-M6-analytics-academic.md)

---

## 1. Separación de Capas Obligatoria (`apps/api/src/modules/<modulo>/`)

Cada módulo de dominio (`identity`, `assets`, `support`, `analytics`, `academic`, `integrity`, `health`) debe estructurarse de adentro hacia afuera en 4 capas estrictas:

1. **`presentation/` (`*.controller.ts`, DTOs desde `@sgl-unsch/contracts`):**
   - Solo parseo de petición, validación de DTO (`ValidationPipe`), decoradores `@Roles()`, `@Public()`, `@Throttle()`, documentación OpenAPI (`@ApiOperation`) y retorno de respuesta canónica.
   - **Prohibido (`BE-001`):** consultas SQL/Kysely directas, lógica de negocio o acceso a repositorios de otros módulos.
2. **`application/` (`use-cases/` o `*.service.ts`):**
   - Orquesta el caso de uso (`CU-*`), abre/cierra transacciones atómicas (`db.transaction().execute(...)`), verifica idempotencia (`RF-038`), exige la escritura de auditoría inmutable (`RF-037`, `RN-SEG-20`) dentro de la misma transacción y emite eventos internos (`@nestjs/event-emitter`) post-commit o dentro del mismo flujo controlado.
   - Única puerta de entrada pública permitida entre módulos.
3. **`domain/` (entidades, máquinas de estado puras, políticas/invariantes):**
   - Implementa las máquinas de estado de `modelos-estado.md` (activo en 3 ejes: `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`; incidencia FSM única `REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA` o `CANCELADA`) y las invariantes `INV-ACT-01..07`, `INV-INC-01..05`, `INV-TRA-01..07`.
   - Cero dependencias de HTTP, NestJS, Express o Kysely.
4. **`infrastructure/` (repositorios Kysely y adaptadores Redis/archivos/correo):**
   - Consultas SQL tipadas y parametrizadas con Kysely (cero interpolación de cadenas, `BE-002`), paginación real, locking optimista (`WHERE id = $1 AND version = $2`) y locking pesimista (`SELECT ... FOR UPDATE` en saldos PEPS de `insumo_lotes`).
   - Todo cliente HTTP externo declara `timeout` / `AbortSignal` explícito (`BE-003`), reintentos con backoff y validación de respuesta.

---

## 2. Los 8 Pilares Inquebrantables de Producción

1. **Fronteras de Módulos (`boundaries.json`):** Ningún módulo importa `infrastructure/` o `domain/` internos de otro módulo (`BE-007`). Toda comunicación inter-módulo ocurre mediante el servicio público exportado o eventos internos (`@nestjs/event-emitter`). `DatabaseService` y `RedisService` son módulos globales de infraestructura.
2. **Transacciones y Auditoría Inmutable (`RF-037`, `C-17`, `RN-SEG-20`):** Toda mutación crítica escribe su registro en `auditoria_eventos` (tabla *append-only* protegida por triggers `fn_bloquear_mutacion()`) y, cuando corresponde, su evento de negocio en `eventos_dominio` (`C-13`) dentro del mismo `db.transaction().execute(...)`. Si falla la auditoría, se revierte toda la transacción.
3. **Idempotencia Híbrida (`RF-038`, `ADR-002` §3.4):**
   - Operaciones patrimoniales críticas (`POST /api/v1/activos/importar/confirmar`, `POST /api/v1/activos/traslados/solicitar`, `POST /api/v1/activos/{id}/baja/*`) persisten la clave `Idempotency-Key` en PostgreSQL (`idempotencia_operaciones`, caducidad 24 h) con Redis como caché rápida.
   - Otras mutaciones sensibles usan Redis (`idempotency:*`).
4. **Concurrencia Segura (`RF-039`):** Todas las entidades mutables incluyen columna `version INTEGER`. Las actualizaciones usan `If-Match` / `version` y devuelven `409 Conflict` o `412 Precondition Failed` si la versión no coincide. Operaciones de saldo (`insumo_lotes`, correlativos `seq_ticket_incidencia`) usan bloqueo transaccional/secuencia atómica.
5. **Excepciones Estandarizadas (RFC 9457, decisión `PM-03`):** `HttpExceptionFilter` emite `application/problem+json` con `{ type, title, status, detail, instance, code, statusCode, message, path, correlationId, timestamp }`. Prohibido exponer `err.stack` (`BE-005`), SQL crudo o secretos. Códigos estándar: `400`, `401`, `403`, `404`, `409`, `410`, `412`, `422`, `429`, `500`, `503`.
6. **Background Jobs y Colas (R2 / tareas programadas):** Procesos diferidos (`RF-028` alertas, `RF-035` exportaciones pesadas, `RF-044` notificaciones multicanal, job diario de cierre tácito a los 7 días `P-04`) corren en colas durables BullMQ sobre Redis (`ADR-002`), nunca bloqueando la petición HTTP ni usando `setTimeout`.
7. **Resiliencia en Integraciones Externas:** Clientes externos (`RF-077` interoperabilidad académica en R2) exigen `timeout` explícito (`BE-003`), manejo de `429/5xx`, backoff exponencial + jitter e idempotencia.
8. **Observabilidad y Privacidad (Ley N.º 29733):** Logger estructurado `pino-http` con `X-Correlation-Id`. `safeUrl` elimina query strings (`?q=`) y enmascara tokens QR; `pino` redacta `Authorization`, `Cookie`, `X-CSRF-Token`, `password` y `token`. Prohibido usar `console.log` en código productivo (`BE-006`).

---

## 3. Seguridad, RBAC Canónico y Sesiones

- **Catálogo cerrado de roles MVP (6 roles, `P-03 (b)` / `RN-SEG-24`):**
  - `ADMIN` (ámbito global)
  - `RESPONSABLE_FACULTAD` (ámbito por facultad en `ambitos_usuario`)
  - `RESPONSABLE_LAB` (ámbito por laboratorio en `ambitos_usuario`)
  - `TECNICO` (ámbito por laboratorio en `ambitos_usuario`)
  - `DOCENTE` (auto-registro JIT `@unsch.edu.pe`)
  - `ESTUDIANTE` (auto-registro JIT `@unsch.edu.pe` y Open Lab)
- **Accesos especiales:** `publico` (landing, `/qr/[codigo]`, reporte QR anónimo `P-02 (b)`, `/login`, `/health/live`, `/health/ready`) · `token-de-maquina` (`X-Telemetry-Token` para `RF-056`, `RF-077`, `RF-089`).
- **Sesión y CSRF (`RF-001`):** Cookie `sgl_sid` (`HttpOnly; Secure; SameSite=Strict`, expiración absoluta 60 min / inactividad 30 min, `C-23`), almacenamiento/revocación en **`SessionDO`** (Redis solo en adaptador local/transitorio), protección CSRF con `X-CSRF-Token` y bloqueo de fuerza bruta tras 5 intentos fallidos (`429`, `Retry-After: 900`).

---

## 4. Reglas Activas de Auditoría (`autopilot backend auditar --strict`)

- `BE-001`: Cero SQL/ORM/Kysely directo en controllers/routes.
- `BE-002`: Cero interpolación de variables en sentencias SQL (SQLi).
- `BE-003`: Todo cliente HTTP externo debe declarar `timeout` o `AbortSignal`.
- `BE-004`: Cero bloques `catch` vacíos o silenciados.
- `BE-005`: Cero fuga de `err.stack` en respuestas HTTP.
- `BE-006`: Usar logger estructurado (`pino`) en lugar de `console.log`.
- `BE-007`: Respetar fronteras de módulos (no importar `infrastructure/` o `domain/` internos de otro módulo).
- `BE-008`: Mantener vigentes `docs/backend/BACKEND_ARCHITECTURE.md` y `docs/backend/boundaries.json`.
