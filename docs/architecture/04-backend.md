# SGL-UNSCH — Arquitectura Backend Institucional

**Identificador:** SGL-UNSCH-BE-2026-001  
**Versión:** 2.0.0  
**Fecha:** 30 de noviembre de 2026  
**Sistema:** Sistema de Gestión Integral de Laboratorios de la UNSCH (`sgl-unsch`, IS-488)  
**Tecnología Base (`ADR-006` / `CHG-0012`):** **Arquitectura Multi-Modular Distribuida** en Cloudflare Workers (`infra/cloudflare/workers/<modulo>`) + paquetes portables (`packages/core-kernel`, `packages/<modulo>-core`) + Kysely `0.28.x` sobre Neon PostgreSQL 16 RLS (vía Hyperdrive, sin ORM de modelos, [`ADR-003`](adr/ADR-003-persistencia-kysely-sql.md)), `SessionDO` y contrato congelado [`docs/api/openapi.v1.json`](../api/openapi.v1.json). `apps/api` (NestJS `10.4.x` + Redis `ioredis` en WSL/Container) opera únicamente como origen transitorio *Strangler Fig* hasta completar las olas `O1–O6` ([`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)).

---

## 1. Principios de Diseño Backend (`ADR-006` Vigente)

1. **Arquitectura Multi-Modular con Fronteras Estrictas ([`ADR-006`](adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)):**
   * Los 6 dominios (`identity`, `assets`, `support`, `analytics`, `integrity` + `health`, `academic`) se desacoplan en núcleos portables `packages/<modulo>-core/` y Workers independientes en `infra/cloudflare/workers/<modulo>/`. `apps/api` es adaptador transitorio.
   * **Prohibido importar entre paquetes `*-core` de distintos módulos** ni introducir dependencias NestJS/Node-only en ellos (regla ESLint en CI). La comunicación inter-módulo ocurre únicamente vía `@sgl-unsch/contracts` o eventos de dominio (Transactional Outbox + Queues).
2. **Persistencia Explícita sin ORM ([`ADR-003`](adr/ADR-003-persistencia-kysely-sql.md)):**
   * El esquema vive en migraciones SQL versionadas (`database/migrations/001..009`) y semillas (`database/seeds/`), ejecutadas mediante `scripts/run-migrations.mjs`.
   * En `packages/*-core`, los repositorios Kysely consumen `DbPort` (implementado por Hyperdrive con `set_config(..., true)` en Workers y `pg` directo con `TenantAwareDriver` en NestJS transitorio). Todas las consultas son parametrizadas.
3. **Separación Estricta de Capas (Clean Architecture / `BACKEND_ARCHITECTURE.md`):**
   * **`presentation/` (Controllers / DTOs):** Exposición de endpoints REST bajo `/api/v1/*` (excepto `/health/live` y `/health/ready` fuera de prefijo), validación de payloads con `class-validator` / `zod` y DTOs desde `@sgl-unsch/contracts`, decoradores `@Roles()`, `@Public()`, `@Throttle()` y `@ApiOperation()`. Prohibido SQL/Kysely directo en controladores.
   * **`application/` (Use Cases / Services):** Orquestación de casos de uso (`CU-*`), apertura de transacciones ACID (`db.transaction().execute(...)`), verificación de idempotencia (`RF-038`) y escritura transaccional obligatoria en `auditoria_eventos` (`RF-037`, `RN-SEG-20`).
   * **`domain/` (Entities / Policies / State Machines):** Invariantes puras (`INV-ACT-01..07`, `INV-INC-01..05`, `INV-TRA-01..07`) y máquinas de estado de [`modelos-estado.md`](../requirements/modelos-estado.md) sin acoplamiento a HTTP ni SQL.
   * **`infrastructure/` (Repositories / Adapters):** Repositorios Kysely con locking optimista (`WHERE id = $1 AND version = $2` para `If-Match`) y locking pesimista (`SELECT ... FOR UPDATE` en saldos PEPS de `insumo_lotes`), además de adaptadores Redis y clientes externos con `timeout` explícito.
4. **Control de Acceso Basado en Roles y Ámbito (`P-03 (b)`):**
   * Catálogo cerrado de **6 roles** en el MVP: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE` y `ESTUDIANTE` (estos dos últimos por auto-registro JIT `@unsch.edu.pe`, más reporte QR público anónimo `P-02 (b)`).
   * La autorización verifica rol contra [`matriz-rol-operacion.md`](../requirements/matriz-rol-operacion.md) y ámbito territorial en `ambitos_usuario` (facultad o laboratorio).
   * Autenticación por cookie `sgl_sid` (`HttpOnly; Secure; SameSite=Strict`) en **`SessionDO`** (Cloudflare Durable Objects; Redis solo en adaptador local/transitorio hasta M8) y protección CSRF con `X-CSRF-Token`.
5. **Idempotencia, Concurrencia y Auditoría WORM:**
   * **Idempotencia (`RF-038`):** Híbrida (`idempotencia_operaciones` en PostgreSQL 24 h para importación masiva `RF-041`, traslados `RF-042` y bajas `RF-043`; Redis `idempotency:*` para el resto).
   * **Concurrencia optimista (`RF-039`):** Cabecera `If-Match` / columna `version` → `409 Conflict` / `412 Precondition Failed`.
   * **Auditoría inmutable (`RF-037`, `C-17`):** Se escribe dentro de la misma transacción en `auditoria_eventos` (protegida por triggers `fn_bloquear_mutacion()`), separada del historial de negocio en `eventos_dominio` (`C-13`). *Nota:* el antiguo `AuditLogInterceptor` fue eliminado en F2.

---

## 2. Organización Estructural de Directorios (`apps/api`)

### 2.1. Estructura real actual (F2) vs. capas objetivo por módulo (F4)
```text
apps/api/src/
├── common/
│   ├── filters/http-exception.filter.ts       # RFC 9457 (Problem Details) + correlationId
│   ├── guards/dynamic-rbac.guard.ts           # 4 roles canónicos + ámbito de laboratorio
│   ├── http/correlation-id.ts                 # X-Correlation-Id
│   ├── http/safe-url.ts                       # Sanitización PII en URLs y tokens QR
│   └── interceptors/transform.interceptor.ts  # Sobre { success: true, data, timestamp }
├── config/
│   ├── config.module.ts
│   ├── env.schema.ts                          # Validación Zod de variables de entorno
│   └── load-env-file.ts
├── infrastructure/
│   ├── database/                              # DatabaseModule, DatabaseService (Kysely + pg), database.types.ts
│   ├── logging/logging.module.ts              # pino-http con redacción de secretos/PII
│   └── redis/                                 # RedisModule, RedisService (ioredis)
├── modules/
│   ├── identity/                              # M1: Auth, Usuarios, Roles, Ámbitos, Organización
│   ├── assets/                                # M2: Activos TI, QR, Importación, Telemetría, Kardex
│   ├── support/                               # M3: Incidencias, Mantenimiento, SST, Kits
│   ├── analytics/                             # M4: Dashboard, Mapa 2D, Reportes, Acreditación, IoT
│   ├── integrity/                             # M5: Auditoría WORM, Idempotencia, Concurrencia
│   ├── health/                                # M5: Sondas /health/live, /health/ready, /api/v1/health
│   └── academic/                              # M6: Puestos, Grupos, Sesiones, Reservas, Open Lab
│       # Capas objetivo en F4 dentro de cada módulo:
│       # ├── presentation/                      # Controllers + Swagger + @Roles()
│       # ├── application/                       # Use cases transaccionales + auditoría
│       # ├── domain/                            # Entidades, FSM, invariantes puras
│       # ├── infrastructure/                    # Repositorios Kysely + adaptadores
│       # └── <modulo>.module.ts
├── app.module.ts
├── app.setup.ts
├── export-openapi.ts
└── main.ts
```

---

## 3. Manejo de Errores y Contrato HTTP (RFC 9457)

Conforme a la decisión `PM-03` resuelta en F2, `HttpExceptionFilter` emite `application/problem+json` siguiendo **RFC 9457** (conservando `statusCode`, `message`, `path` y `correlationId` para compatibilidad con `apiFetch`):

```json
{
  "type": "https://sgl.unsch.edu.pe/errors/ASSET_NOT_FOUND",
  "title": "Recurso no encontrado",
  "status": 404,
  "detail": "El activo solicitado no fue encontrado en el ámbito autorizado",
  "instance": "/api/v1/activos/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "code": "ASSET_NOT_FOUND",
  "statusCode": 404,
  "message": "El activo solicitado no fue encontrado en el ámbito autorizado",
  "path": "/api/v1/activos/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "correlationId": "req-18a7-9f4c",
  "timestamp": "2026-11-30T18:00:00.000Z"
}
```

* **400 Bad Request:** Payload malformado o violación de reglas de validación de DTO.
* **401 Unauthorized:** Cookie `sgl_sid` ausente, expirada o revocada en Redis.
* **403 Forbidden:** Rol no autorizado en `matriz-rol-operacion.md` o recurso fuera del ámbito en `ambitos_usuario` (registra `ACCESS_DENIED`).
* **404 Not Found:** Recurso inexistente o inaccesible dentro del ámbito del usuario.
* **409 Conflict / 412 Precondition Failed:** Duplicado (`DUPLICATE_ASSET_CODE`) o desfase de versión optimista (`If-Match`, `RF-039`).
* **410 Gone:** Lote de prevalidación de importación expirado (`> 15 min`, `RF-041`).
* **422 Unprocessable Entity:** Violación de invariante de dominio o máquina de estados (`ILLEGAL_STATE_TRANSITION`, `ASSET_DECOMMISSIONED`, `INSUFFICIENT_LOT_BALANCE`).
* **429 Too Many Requests:** Bloqueo por límite de peticiones (`ThrottlerGuard` / fuerza bruta `RF-001` / QR `RF-047`), incluye `Retry-After`.
* **500 / 503:** Error interno (`correlationId` para trazabilidad sin exponer `stack`) o dependencia crítica caída (`/health/ready`).

---

## 4. Mapa de Contratos Vivos del Backend

| Artefacto | Propósito | Enlace |
|---|---|---|
| **Mapa Único de Rutas** | Fuente de verdad de rutas FE, endpoints REST, WS y hallazgos | [`docs/arquitectura/routes-map.json`](../arquitectura/routes-map.json) |
| **Catálogo de Rutas** | Vista Markdown generada con diagrama Mermaid | [`docs/arquitectura/CATALOGO_RUTAS.md`](../arquitectura/CATALOGO_RUTAS.md) |
| **Arquitectura Interna y Fronteras** | Capas obligatorias, 8 pilares y `boundaries.json` | [`docs/backend/BACKEND_ARCHITECTURE.md`](../backend/BACKEND_ARCHITECTURE.md) |
| **Índice Maestro RF / CU / Backend** | Trazabilidad completa de los 89 RFs y 89 CUs a endpoints y tablas | [`docs/backend/00_INDICE_RUTAS_BACKEND_RF_CU.md`](../backend/00_INDICE_RUTAS_BACKEND_RF_CU.md) |
| **Blueprints por Módulo (M1–M6)** | Diseño por capas, tablas, invariantes y brechas de cada módulo | [`docs/backend/modulos/`](../backend/modulos/) |
| **SDDs de Fase F3** | Diseño detallado IEEE 1016 de M1–M6 | [`docs/architecture/sdd/`](sdd/) |
| **Matriz Rol × Operación** | Permisos canónicos generados desde `routes-map.json` | [`docs/requirements/matriz-rol-operacion.md`](../requirements/matriz-rol-operacion.md) |

---

## 5. Guía para Implementar un Caso de Uso en Fase F4

1. **Verificar Contrato y SDD:** Consultar el RF/CU en [`00_INDICE_RUTAS_BACKEND_RF_CU.md`](../backend/00_INDICE_RUTAS_BACKEND_RF_CU.md), el blueprint del módulo en [`docs/backend/modulos/`](../backend/modulos/) y su SDD en [`docs/architecture/sdd/`](sdd/).
2. **Definir DTOs Compartidos:** Declarar Request/Response DTOs y enums en `packages/contracts/src/<modulo>/`.
3. **Implementar Dominio e Infraestructura:** Codificar entidades/invariantes puras en `domain/` y repositorios Kysely parametrizados en `infrastructure/` (usando `WHERE id = $1 AND version = $2` cuando aplique `If-Match`).
4. **Implementar Caso de Uso (`application/`):** Ejecutar la mutación dentro de `db.transaction().execute(...)` escribiendo en `auditoria_eventos` (`RF-037`) y `eventos_dominio`.
5. **Exponer en Controlador (`presentation/`):** Usar rutas canónicas en español de `routes-map.json` (declarando rutas estáticas antes que `:id` con `ParseUUIDPipe`), `@Roles()` según `matriz-rol-operacion.md` y `@ApiOperation()`.
6. **Verificar:** Ejecutar `node .claude/skills/routes-architect/scripts/routes-cli.mjs audit --strict`, `autopilot backend auditar --dir apps/api --strict`, `pnpm --filter @sgl-unsch/api test`, `pnpm --filter @sgl-unsch/api build` y `pnpm --filter @sgl-unsch/api openapi:export`.
