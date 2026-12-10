# Auditoría de Arquitectura Actual (`ARCHITECTURE_ASSESSMENT.md`)

> **Estado:** **PROPUESTA** — documento de análisis técnico para evolución futura hacia Cloudflare. No modifica la línea base de requisitos ni sustituye a [`ADR-002`](../adr/ADR-002-estilo-arquitectonico.md) mientras el Gate G1 siga abierto.
> **Fecha:** 2026-12-06
> **Rama y commit auditados:** `dev` @ `45bb790` (24-nov-2026)

---

## 1. Propósito y alcance de la auditoría

Esta auditoría contrasta la documentación del proyecto ([`PLAN_MAESTRO.md`](../../plan/PLAN_MAESTRO.md), [`ADR-002`](../adr/ADR-002-estilo-arquitectonico.md), [`ADR-003`](../adr/ADR-003-persistencia-kysely-sql.md), [`catalogo-rnf.md`](../../requirements/catalogo-rnf.md)) contra el código real en `apps/api`, `apps/web`, `packages/contracts`, `database/migrations` e `infra/docker`.

Parámetros fijados para la evaluación:
- **Capacidad de referencia:** se toma [`RNF-REN-09`](../../requirements/catalogo-rnf.md) (`10.000` activos, `500` laboratorios, `100` usuarios simultáneos y `1` lectura de telemetría por puesto/minuto); cualquier cifra superior queda marcada como **pendiente de confirmación (D-12 / OTIC)**.
- **Importancia del tiempo real:** **Normal** — dashboards y notificaciones ocasionales (`RF-033`, `RF-036`, `RF-044`), sin colaboración multiusuario de alta frecuencia en el MVP.

---

## 2. Desfase entre el Plan Maestro (22-nov) y el código actual (24-nov)

El [`PLAN_MAESTRO.md`](../../plan/PLAN_MAESTRO.md) se redactó antes del commit `c5220a0` (*«completar la fundación técnica de F2»*). Al inspeccionar el código actual se verifican los siguientes avances reales:

| Aspecto | Estado en `PLAN_MAESTRO.md` (22-nov) | Estado verificado en código (`45bb790`) |
|---|---|---|
| Driver PostgreSQL en `apps/api` | Sin driver ni cliente | `pg` (`^8.23.1`) y `kysely` (`^0.28.20`) instalados e integrados en `DatabaseService` |
| Cliente Redis en `apps/api` | Sin cliente Redis | `ioredis` (`^5.11.1`) integrado en `RedisService` |
| Métodos con `NotImplementedException` | 27 métodos | **0** ocurrencias en `apps/api/src/` |
| Migraciones SQL | Solo `001_initial_schema.sql` (11 tablas) | **5 migraciones** (`001` a `005`) con **37 tablas** |
| Sondas de salud (`RF-040`) | Simuladas (`up` fijo) | `HealthService.readiness()` ejecuta `SELECT 1` en PostgreSQL y `PING` en Redis; `/health/live` y `/health/ready` excluidos de `/api/v1` |
| Autenticación y hash | Sin guard JWT/sesión efectivo | `SessionAuthGuard` valida cookie `sgl_sid` contra Redis (`sess:{sid}`) y tokens de máquina (`X-Telemetry-Token` SHA-256 contra `tokens_ingesta`); `password-hasher.ts` usa `node:crypto` `scrypt` |

---

## 3. Inventario real por capa

### 3.1 Backend (`apps/api`)
- **Framework y runtime:** NestJS `^10.4.15` sobre `@nestjs/platform-express`, Node 22 (`@types/node ^22.10.7`), TypeScript `^5.7.3`.
- **Módulos de dominio (7):** `identity`, `assets`, `support`, `academic`, `analytics`, `integrity` y `health`.
- **Seguridad y contratos HTTP (`apps/api/src/app.setup.ts`):**
  - Prefijo global `api/v1` (excepto `health/live` y `health/ready`).
  - `helmet` con CSP configurada, CORS con `credentials: true` y cabeceras `Idempotency-Key`, `If-Match`, `X-CSRF-Token`, `X-Correlation-Id`.
  - Validación de entorno con `zod` (`env.schema.ts`): en `production` exige `DATABASE_URL`, `REDIS_URL` y `JWT_SECRET` (mínimo 32 caracteres).
  - `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`), `HttpExceptionFilter` (formato RFC 9457 declarado en OpenAPI) y `TransformInterceptor`.
- **Cobertura de rutas (`docs/arquitectura/routes-map.json`):** `83` endpoints `IMPLEMENTED`, `68` `PLANNED`, `1` `SIMULATED`, `20` `DEPRECATED` (stubs heredados). Cobertura declarada sobre los 89 RF: `85` con ruta web, `83` con endpoint planificado/implementado.
- **Capacidades aún no instaladas en `apps/api/package.json`:**
  - **Sin WebSockets:** no hay `@nestjs/websockets` ni `socket.io`.
  - **Sin colas BullMQ ni workers:** aunque `RNF-FIA-02` y `ADR-002` §3 mencionan BullMQ, no está instalado aún.
  - **Sin almacenamiento de objetos / upload:** no hay `multer` ni cliente S3/R2.
  - **Eventos de dominio (`eventos_dominio`):** existen en PostgreSQL (migración `002`, trigger `trg_eventos_append_only`) y los escriben `kysely-integrity.repository.ts` y `kysely-analytics.repository.ts` como bitácora append-only, pero no hay aún un despachador *outbox* hacia colas externas.

### 3.2 Uso real de Redis (`apps/api/src`)
Auditar Redis antes de pensar en KV o Durable Objects es obligatorio. Hoy `RedisService` (`ioredis`) soporta:

| Patrón / clave | Archivo | Uso | Criticidad de consistencia |
|---|---|---|---|
| `sess:{sid}` | `session-auth.guard.ts`, `auth.service.ts` | Sesión activa, expiración por inactividad y revocación inmediata | **Alta** (revocación no tolera consistencia eventual larga) |
| `user_sessions:{userId}` | `auth.service.ts` | Índice de sesiones del usuario para cierre global | **Alta** |
| `idempotency:{userId}:{operacion}:{key}` | `idempotency.service.ts` | Modo `'redis'` para idempotencia (24 h) y caché de modo `'durable'` (respaldado en PostgreSQL `idempotencia_operaciones`) | **Media–Alta** (las operaciones patrimoniales críticas usan modo `'durable'` en PostgreSQL) |
| Contadores con TTL (`incrWithTtl`) | `redis.service.ts` | Disponible para bloqueo por intentos de login y limitación de peticiones | **Alta** (atomicidad de incremento) |

### 3.3 Base de datos (`database/migrations/`)
- **Motor:** PostgreSQL 16 (`postgres:16-alpine` en Docker Compose).
- **Acceso:** Kysely + `pg` (`Pool` con `max: 10`, `connectionTimeoutMillis: 2000`, `idleTimeoutMillis: 30000`).
- **Esquema:** `37` tablas repartidas en `5` migraciones (`001_initial_schema.sql`: 11; `002_identidad_integridad.sql`: 4; `003_activos.sql`: 10; `004_soporte_mantenimiento_sst.sql`: 8; `005_academico_analitica.sql`: 4).
- **Inmutabilidad:** triggers `append-only` sobre tablas como `eventos_dominio`.

### 3.4 Frontend (`apps/web`)
- **Framework:** Next.js `^15.1.6` con `output: 'standalone'`, React `^19.0.0`, PrimeReact `^10.9.9` (tema `unsch-lara.css`), Tailwind CSS `^3.4.17`.
- **Middleware (`apps/web/src/middleware.ts`):** verifica presencia de cookie `sgl_sid` en rutas protegidas; la validación real ocurre en la API.
- **Estado de pantallas (`routes-map.json` / `screens-spec.json`):** `50` pantallas especificadas (`14` implementadas, `36` en *stub*); `47` archivos `page.tsx` en `apps/web/src/app`.
- **Uso de APIs de servidor Next.js:** no se encontraron Server Actions (`'use server'`), `generateStaticParams` ni `runtime = 'edge'`; sí `next/image` (2 usos) y rewrites (`/500`, `/503`) en `next.config.ts`.

### 3.5 Infraestructura y pruebas
- **Despliegue actual (`infra/docker/docker-compose.yml`):** 4 contenedores (`sgl-postgres`, `sgl-redis`, `sgl-api`, `sgl-web`) en `sgl-internal-network`.
- **Pruebas:** `22` archivos de prueba en `apps/` (Jest en API, Vitest en Web). No existen aún pruebas de carga `k6` (planificadas para F5).

---

## 4. Objetivos de rendimiento y capacidad verificados en `catalogo-rnf.md`

| RNF | Métrica | Umbral provisional | Percentil |
|---|---|---:|---|
| `RNF-REN-01` | Escritura (con transacción y auditoría) | ≤ 500 ms | p95 |
| `RNF-REN-02` | Consulta de lectura acotada sin caché | ≤ 300 ms | p95 |
| `RNF-REN-03` | Búsquedas y listados paginados (≤ 50 filas) | ≤ 2 s | p95 |
| `RNF-REN-04` | Respuestas desde caché / memoria | ≤ 50 ms | p95 |
| `RNF-REN-05` | Sondas de salud y controles | ≤ 200 ms | p99 |
| `RNF-REN-06` | Lectura masiva (10.000 filas) | ≤ 1 s TTFB · `statement_timeout` 30 s | p95 |
| `RNF-REN-07` | Propagación de eventos en vivo (WebSocket) | ≤ 1 s (50 clientes) | p95 |
| `RNF-REN-09` | Capacidad base | `10.000` activos · `500` labs · `100` usuarios simultáneos | — |
| `RNF-FIA-01` | Disponibilidad mensual (L–S 07:00–22:00) | ≥ 99 % | — |
| `RNF-FIA-03` | Respaldo y recuperación | RPO ≤ 24 h · RTO ≤ 4 h | — |

> [!IMPORTANT]
> Cualquier escenario superior a `100` usuarios simultáneos (por ejemplo `1.000` o `5.000`) **no está respaldado todavía por `RNF-REN-09` ni por pruebas de carga**. Requiere confirmación institucional (`D-12`) y validación con `k6` en F5.

---

## 5. Bloqueos y brechas previas a cualquier evolución cloud

1. **Compuerta G1 abierta:** acta [`acta-linea-base-g1.md`](../../requirements/acta-linea-base-g1.md) sin firmas, `9` decisiones de negocio provisionales (`P-01` a `P-09`) y preguntas abiertas `PM-01`–`PM-06` (catálogo de 4 vs. 8 roles, formato de error, manejo de DNI bajo Ley 29733).
2. **Sin pruebas de carga ni línea base medida:** no hay métricas reales de latencia ni de consumo de conexiones PostgreSQL.
3. **Componentes sin implementar aún en código:** WebSockets (`RF-036`), colas asíncronas (`RF-044`, `RNF-FIA-02`) y almacenamiento de adjuntos (`RF-020`, `RF-080`). Precisamente por no estar construidos todavía, son los mejores candidatos para evaluarse con servicios nativos de Cloudflare sin rehacer código existente.
