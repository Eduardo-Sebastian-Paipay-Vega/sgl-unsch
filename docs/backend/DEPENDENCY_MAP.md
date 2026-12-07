# DEPENDENCY MAP — Grafo de Dependencias del Monorepo y Módulos (`P01`)

- **Fecha:** `2026-11-30`
- **Fuente de fronteras:** [`boundaries.json`](boundaries.json) · [`package.json`](../../apps/api/package.json)

---

## 1. Dependencias entre Paquetes del Monorepo

```mermaid
flowchart LR
    CONTRACTS["@sgl-unsch/contracts (DTOs, Enums, ProblemDetails)"]
    API["@sgl-unsch/api (NestJS 10 + Kysely 0.28 + pg + ioredis)"]
    WEB["@sgl-unsch/web (Next.js 15 + PrimeReact 10.9.9)"]
    DB["database/migrations/001..005 (PostgreSQL 16)"]

    API --> CONTRACTS
    WEB --> CONTRACTS
    API -. "Refleja esquema en database.types.ts (ADR-003)" .-> DB
```

---

## 2. DAG de Dependencias Permitidas entre Módulos NestJS (`boundaries.json`)

Regla `BE-007`: **prohibido** importar `infrastructure/` o `domain/` internos de otro módulo. Toda comunicación inter-módulo ocurre por puertos/servicios públicos exportados o `@nestjs/event-emitter`.

```mermaid
flowchart BT
    INT["M5: integrity (AuditWriterPort, IdempotencyPort)"]
    HLT["M5: health (HealthService)"]
    IDN["M1: identity (IdentityService, AuthSessionService, OrganizationQueryPort)"]
    AST["M2: assets (AssetsService, AssetStatePort, KardexStockPort)"]
    SUP["M3: support (SupportService, MaintenanceStatusPort)"]
    ACA["M6: academic (AcademicService, WorkstationReadinessPort)"]
    ANL["M4: analytics (AnalyticsService, LabLayoutService)"]

    IDN --> INT
    AST --> IDN
    AST --> INT
    SUP --> IDN
    SUP --> AST
    SUP --> INT
    ACA --> IDN
    ACA --> AST
    ACA --> SUP
    ACA --> INT
    ANL --> IDN
    ANL --> AST
    ANL --> SUP
    ANL --> ACA
    ANL --> INT
```

---

## 3. Dependencias NPM en `apps/api/package.json` y Evaluación `AR-02`

- **Instaladas y activas:** `@nestjs/{common,core,platform-express,swagger,throttler}`, `class-validator`, `class-transformer`, `zod`, `kysely` (`0.28.20`), `pg` (`8.23.1`), `ioredis` (`5.11.1`), `helmet` (`8.3.0`), `nestjs-pino`, `pino`, `pino-http`, `rxjs`, `reflect-metadata`.
- **Evaluación `AR-02` (no añadir librerías sin aprobación):**
  - **Hashing de contraseñas (`RF-001`):** Usar `node:crypto` nativo (`scrypt` + `randomBytes` + `timingSafeEqual`) → **0 librerías nuevas** (alternativa `argon2` requiere aprobación explícita en `PD-04`).
  - **Lectura de cookie `sgl_sid`:** Parser ligero tipado sobre `request.headers.cookie` → **0 librerías nuevas** (alternativa `cookie-parser` requiere aprobación en `PD-04`).
  - **Generación QR (`RF-010`) / XLSX (`RF-035`) / BullMQ (`RF-044`) / WebSockets (`RF-036`):** QR en servidor puede devolverse como payload/SVG determinista o diferir dependencias pesadas (`bullmq`, `exceljs`, `@nestjs/websockets`) a R2 o aprobación explícita.
