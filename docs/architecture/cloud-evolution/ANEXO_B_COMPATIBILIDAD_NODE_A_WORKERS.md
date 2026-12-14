# Anexo B — Compatibilidad Node → Workers (`ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md`)

**Identificador:** SGL-UNSCH-PLN-MIG-001-B · **Versión:** 1.0.0 · **Fecha:** 2026-12-13
**Plan padre:** [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)

> [!IMPORTANT]
> **Qué es y qué no es este anexo.** Inventaría **todas las dependencias de ejecución de `apps/api`** y decide qué ocurre con cada una al pasar a Workers. La columna *Veredicto* distingue **lo comprobado en el repositorio** de **lo que debe validarse en el *spike* M0-05**. No afirmo compatibilidad de una API de Cloudflare que no haya medido: donde dice «validar», el veredicto es una hipótesis, y los límites numéricos (tamaño de script, CPU por petición, subrequests) deben leerse de la documentación vigente de Cloudflare el día del *spike*, porque cambian.

## B-00 Estado del *spike*

| Pregunta | Veredicto | Evidencia | Fecha |
| :-- | :-: | :-- | :-- |
| S-1 Kysely + `pg` + Hyperdrive en Worker | ✅ viable (local) | Caso de uso real de `integrity-core` en `workerd`: JSON idéntico a NestJS real en 4/4 consultas; 200 peticiones sin fallos. [Informe](evidencias/M0-05/INFORME_SPIKE_M0-05.md) | 2026-12-13 |
| S-2 `scrypt` y coste de CPU | 🟡 viable con reservas | `scrypt` disponible; ≈47 ms de pared por verificación (Free 10 ms de CPU lo excluiría; Paid 30 s holgado). CPU real solo medible en plataforma | 2026-12-13 |
| S-3 Tamaño de *bundle* Hono + Zod-OpenAPI | ✅ viable | Worker `integrity` completo: 708 KiB / 125,6 KiB gzip = 1,08 % de 64 MiB. `@hono/zod-openapi` no medido | 2026-12-13 |
| S-4 Aislamiento `set_config(…, true)` bajo *pooling* | ✅ viable (local) | 100 tx intercaladas, `max:1` y `max:5`: 0 fugas; el control con `false` sí filtra. Falta el modo transacción de Hyperdrive real | 2026-12-13 |
| S-5 Bloqueos `FOR UPDATE` vía Hyperdrive | ✅ viable (local) | 50 reservas simultáneas: 1 éxito, 49 conflictos, 0 *deadlocks*. Falta *pinning* real de Hyperdrive | 2026-12-13 |
| S-6 Sustituto de `sharp` | ⏸ Pendiente | No ejecutado: requiere Cloudflare Images (acción remota). No bloquea M1 | 2026-12-13 |
| S-7 Latencia Worker→Hyperdrive→Neon frente a Container→Neon | ⏸ Pendiente (a) / 🟡 (b) | (a) requiere Neon + Hyperdrive reales; (b) cabeceras y errores OK; *streaming* y *passthrough* de cuerpo no verificables en `wrangler dev` local | 2026-12-13 |

Valores de veredicto: ✅ viable · 🟡 viable con cambio · ⛔ no viable · ⏸ pendiente.

## B-01 Inventario de dependencias de `apps/api` (ítems B-01 a B-18)

Origen: `apps/api/package.json` (`dependencies`) y búsquedas de uso en `apps/api/src`.

| ID | Dependencia | Uso en el repositorio | Se porta a Worker | Reemplazo / acción | Veredicto |
| :-- | :-- | :-- | :-: | :-- | :-: |
| B-01 | `@nestjs/common`, `core`, `platform-express` | Todo el backend (módulos, DI, controladores, *pipes*) | No | Adaptadores finos: Hono en Worker (D-MIG-03); Nest se conserva solo mientras dure la convivencia | ✅ (decisión) |
| B-02 | `kysely` + `pg` | `DatabaseService`, 24 archivos lo consumen; repositorios `kysely-*.repository.ts` | **Sí (clave del plan)** | `DbPort` con implementación Hyperdrive; transacciones con `set_config(…, true)` | ⏸ S-1, S-4 |
| B-03 | `node:crypto` `scrypt` (`password-hasher.ts`) | Hash/verificación de contraseñas, formato `scrypt$<sal>$<hash>` | Por validar | S-2. Alternativa: PBKDF2 (WebCrypto) con formato versionado y *rehash* en el siguiente login correcto. Alternativa B: login en Container | ⏸ S-2 |
| B-04 | Recuperación de contraseña (`password-reset.service.ts`) + Turnstile | Token, correo, restablecimiento | Sí, con cola | Reutilizar Worker `notifications` y `/internal/notifications/ingest` (ya existen); validar Turnstile en el Worker | 🟡 |
| B-05 | `ioredis` | `session-auth.guard`, `auth.service`, `idempotency.service`, `assets.service`, `analytics.service`, `health.service`, `redis.service` | No | Ver sección B-A (D-MIG-04) | 🟡 |
| B-06 | `sharp` | `landing-media.image.ts` y `landing-media.service.ts` (542 líneas) | **No** (binario nativo) | Cloudflare Images / Image Transformations (CHG-0010, PROPOSED) **o** dejar el landing media en Container | ⏸ S-6 |
| B-07 | `helmet` | Cabeceras de seguridad HTTP | No | Middleware propio en `createDomainWorker()` + reglas del borde; **pruebas de cabeceras idénticas** (M1-04) | ✅ |
| B-08 | `@nestjs/throttler` | Límite de peticiones | No | WAF + Rate Limiting del borde ([`waf-rate-limiting.json`](../../../infra/cloudflare/security/waf-rate-limiting.json)) y, si hace falta límite por usuario, `SessionDO` | 🟡 |
| B-09 | `nestjs-pino`, `pino`, `pino-http` | Registro estructurado | No | `console` en JSON + [`observability.ts`](../../../infra/cloudflare/shared/observability.ts); mismo esquema de campos (`correlationId`, `tenantId`, `route`) | ✅ |
| B-10 | `class-validator`, `class-transformer` | DTOs de NestJS (`*.dtos.ts`) | No | Zod desde `packages/contracts` (Zod ya es dependencia de la API). **Riesgo:** diferencias sutiles de validación ⇒ pruebas negativas (Anexo C §C-3) | 🟡 |
| B-11 | `@nestjs/swagger` | Genera OpenAPI | No | `@hono/zod-openapi` genera el contrato desde Zod; el *snapshot* de NestJS (M0-04) es el árbitro | 🟡 |
| B-12 | `reflect-metadata`, `rxjs` | Infraestructura de Nest | No | Desaparecen con el adaptador Nest | ✅ |
| B-13 | `zod` | Validación de entorno y esquemas | Sí | Se comparte tal cual | ✅ |
| B-14 | `node:fs` (`load-env-file.ts`, `export-openapi.ts`) | Solo herramientas de desarrollo | No aplica | No se portan | ✅ |
| B-15 | CSRF (`csrf.guard.ts`) | Token por sesión (`csrfToken` en `StoredSessionRecord`) | Sí | Middleware idéntico; mismo nombre de cabecera y semántica | ✅ |
| B-16 | R2 desde NestJS (`r2-storage.service.ts`, `assets-r2.service.ts` 1 023 líneas, `academic-r2.service.ts`) | Evidencias y archivos de dominio | Sí | Binding R2 directo en el Worker; se eliminan saltos HTTP al Gateway cuando el dueño del dato es el Worker | 🟡 |
| B-17 | Outbox dispatcher (`OutboxDispatcherService`) | Despacho a Queues vía `/internal/queues/ingest` | Sí | El Worker de dominio inserta en Outbox en la misma transacción; el dispatcher es el existente en `integrity` | ✅ |
| B-18 | `main.ts`/`app.setup.ts` | Prefijo `api/v1`, excepciones (`/health/*`), Swagger fuera de producción | Sí | `createDomainWorker()` replica prefijo y exclusiones | ✅ |

## B-A Sustitución de cada uso de Redis (cierre de D-CF-01)

| Archivo | Para qué usa Redis hoy | Sustituto | Notas |
| :-- | :-- | :-- | :-- |
| `infrastructure/session/session-store.service.ts` | Sesión, intentos de login, bloqueo | **`SessionDO`** (el servicio ya tiene modo `durable-object`) | Es el único almacén de sesión; el modo Redis se elimina en M8 |
| `common/guards/session-auth.guard.ts` | Lectura de sesión | `SessionDO` | Vía `SessionPort` |
| `modules/identity/application/auth.service.ts` | Intentos y bloqueo | `SessionDO` | Mantener 5 intentos / 15 min |
| `modules/integrity/application/idempotency.service.ts` | Claves de idempotencia de operaciones | Tabla `idempotencia_operaciones` (PostgreSQL) o DO por clave | Debe ser **atómico** y con TTL; evaluar contención |
| `modules/assets/assets.service.ts` | Estado de lotes de importación (prevalidación → confirmación con caducidad de 15 min, `LOTE_EXPIRADO`) | R2 + tabla de lotes, o DO del lote | **Atención:** el comportamiento de expiración está cubierto por una verificación pendiente (Fase D del plan de cierre) |
| `modules/analytics/analytics.service.ts` | Caché/contadores | Workers KV (TTL ≤ 60 s) | Prohibido KV para estado transaccional |
| `modules/health/health.service.ts` | Ping de Redis en `/health/ready` | Se elimina | `/health/ready` verifica PostgreSQL/Hyperdrive |
| `infrastructure/redis/*` | Cliente | Se elimina en M8 | — |

## B-B Hash de contraseñas — plan de contingencia

El hash actual es `scrypt$<sal>$<derivado>` ([`password-hasher.ts`](../../../apps/api/src/common/security/password-hasher.ts)).

| Escenario del spike S-2 | Decisión |
| :-- | :-- |
| `scrypt` disponible y dentro del presupuesto de CPU | Reutilizar sin cambios |
| `scrypt` disponible pero costoso | Medir p95 de CPU; si compromete el límite, ver siguiente |
| No disponible o inviable | Añadir formato `pbkdf2$<iteraciones>$<sal>$<hash>` con WebCrypto. **Verificación** acepta ambos formatos; **tras un login correcto** con `scrypt$…` se reescribe a `pbkdf2$…` (rehash transparente). Nadie pierde acceso ni se fuerza reinicio |
| Ninguna opción cabe | Dejar `/auth/login` en el Container (híbrido B) |

Cualquier cambio de algoritmo exige revisión con `security-ciberseguridad-appsec` y aprobación explícita (es una decisión de seguridad con persistencia de datos).

## B-C Límites de plataforma a verificar (sin cifras inventadas)

| Límite | Dónde importa | Qué hacer en el *spike* |
| :-- | :-- | :-- |
| Memoria de isolate (128 MB, ya citada en el repositorio) | Importación, exportación, dossier, analítica | Pruebas de volumen (Anexo C §C-7); *streams*; Workflows |
| Tiempo de CPU por petición | Hash de contraseñas, analítica, serialización de listas grandes | Medir CPU por ruta con el perfil de carga real |
| Tamaño del script (*bundle*) | Workers por módulo con muchas rutas (`assets`: 57) | S-3; dividir por recurso si hace falta |
| Subrequests por petición | Endpoints que agregan varias consultas | Agrupar en una transacción; usar `Promise.all` con cuidado |
| Conexiones a la base por isolate | Hyperdrive con `max: 5` | Ya fijado por IMP-13; validar bajo carga |
| Duración de solicitud/Worker | Endpoints largos | Pasar a Workflow o cola |

> Estos límites los publica Cloudflare y pueden cambiar. **No** se copian cifras a este documento: se enlazan en el informe del *spike* con fecha de consulta.

## B-D Equivalencias semánticas que más se rompen

| Tema | NestJS hoy | Worker | Riesgo si se ignora |
| :-- | :-- | :-- | :-- |
| Alcance del tenant en BD | `set_config(…, false)` por **sesión** (`TenantAwareDriver`) | `set_config(…, true)` por **transacción** | Consulta fuera de transacción sin tenant ⇒ 0 filas o fuga |
| Transacciones | `DatabaseService.transaction()` con contexto de tenant | `withHyperdriveTenantTx` | Olvidar la transacción en una lectura ⇒ pierde el alcance |
| Errores | Filtros globales de NestJS | `handleWorkerError` | Cuerpo/código distinto ⇒ el frontend interpreta mal (`403`, `409`/`412`, `422`) |
| Validación | `class-validator` (+ `whitelist`/`transform`) | Zod | Campos extra o coerciones distintas (*mass assignment*) |
| Cabeceras de seguridad | `helmet` | Middleware propio | Pérdida de HSTS/CSP/`X-Content-Type-Options` |
| Paginación | Parámetros y límites de los repositorios | Debe ser **la misma** del repositorio compartido | Listados con `LIMIT 100` fijo en lugar de paginar |
| Tiempos | `Date.now()`/zona horaria del servidor | Reloj inyectable (`ClockPort`) | Pruebas no deterministas; diferencias de zona |
| `Buffer`/streams | Node | Web Streams / `ArrayBuffer` | Fallos al portar utilidades de archivos |

## B-E Criterios de aceptación del anexo

El anexo se considera cerrado cuando: (1) B-00 no tiene filas ⏸; (2) cada dependencia con 🟡 o ⛔ tiene decisión registrada en ADR-006; (3) las contingencias de las secciones B-A y B-B están aprobadas por el líder.
