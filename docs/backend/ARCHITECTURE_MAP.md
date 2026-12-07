# ARCHITECTURE MAP — Mapa Arquitectónico Actual vs. Objetivo (`P01`)

- **Fecha:** `2026-11-30`
- **Referencia:** [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md) · [`boundaries.json`](boundaries.json) · [`04-backend.md`](../architecture/04-backend.md)

---

## 1. Arquitectura Actual (`apps/api` — Esqueleto F2)

```mermaid
flowchart LR
    WEB["apps/web (47 pantallas STUB con 18 adaptadores en memoria)"]
    API_COMMON["apps/api common: HttpExceptionFilter (RFC 9457), TransformInterceptor, DynamicRbacGuard (fail-open sin @Roles), ThrottlerGuard (memoria)"]
    API_INFRA["apps/api infrastructure: DatabaseService (Kysely, solo schema_migrations), RedisService (sin auth store), LoggingModule (pino-http + safeUrl)"]
    MOD_HEALTH["health (IMPLEMENTED: /health/live, /health/ready, /api/v1/health)"]
    MOD_STUBS["identity, assets, support, analytics, integrity, academic (21 métodos NotImplementedException en inglés)"]
    PG[("PostgreSQL 16 (37 tablas + 1 seq en 001..005)")]
    RD[("Redis 7 (sin AOF en compose)")]

    WEB -. "No conectado aún (salvo /api/health)" .-> API_COMMON
    API_COMMON --> MOD_HEALTH
    API_COMMON --> MOD_STUBS
    MOD_HEALTH --> API_INFRA
    API_INFRA --> PG
    API_INFRA --> RD
```

---

## 2. Arquitectura Objetivo por Capas (`P04` — Monolito Modular NestJS)

```mermaid
flowchart TB
    subgraph EDGE["Borde HTTP y Seguridad Transversal (apps/api/src/common)"]
        PX["Nginx TLS *.unsch.edu.pe"] --> HLM["Helmet + CORS + pino-http (X-Correlation-Id + safeUrl)"]
        HLM --> AUTH["SessionAuthGuard (cookie sgl_sid en Redis) / @Public() / MachineTokenGuard"]
        AUTH --> CSRF["CsrfGuard (X-CSRF-Token en mutaciones)"]
        CSRF --> THR["ThrottlerGuard (límite global + @Throttle en login/QR)"]
        THR --> RBAC["DynamicRbacGuard (4 roles P-03 + ámbito facultad/lab + audit ACCESS_DENIED)"]
        RBAC --> PIPE["ValidationPipe (whitelist + forbidNonWhitelisted + ParseUUIDPipe)"]
    end

    subgraph MOD["Módulo NestJS (identity | assets | support | analytics | academic | integrity | health)"]
        PRES["1. presentation/ (*.controller.ts: rutas canónicas en español, @Roles, DTOs @sgl-unsch/contracts)"]
        APP["2. application/ (use-cases: db.transaction, IdempotencyPort, AuditWriterPort WORM, DomainEvents)"]
        DOM["3. domain/ (entidades, FSM modelos-estado.md, invariantes INV-* puras sin HTTP/SQL)"]
        INF["4. infrastructure/ (repositorios Kysely parametrizados, version/If-Match, SELECT FOR UPDATE, Redis)"]
        PRES --> APP --> DOM
        APP --> INF
    end

    subgraph DATA["Persistencia"]
        PG[("PostgreSQL 16 (37 tablas + 1 seq 001..005, triggers WORM)")]
        RD[("Redis 7 AOF (sess:{sid}, idempotency:*, caché dashboard ≤60s)")]
    end

    PIPE --> PRES
    INF --> PG
    INF --> RD
    APP -. "En error" .-> FILT["HttpExceptionFilter (RFC 9457 application/problem+json)"]
    APP -. "En éxito" .-> TRANS["TransformInterceptor ({ success: true, data, timestamp })"]
```
