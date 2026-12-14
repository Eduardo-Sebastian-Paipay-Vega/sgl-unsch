# C4 Nivel 3 — Núcleos Portables y Workers de Dominio (`ADR-006`)

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** C4 Nivel 3 (Componentes del Núcleo Multi-Modular)  
**Audiencia:** Desarrolladores Backend, Tech Leads, Revisor de Arquitectura  
**Artefactos:** [`c4-n3-nucleos-workers-dominio.drawio`](c4-n3-nucleos-workers-dominio.drawio) · [`c4-n3-nucleos-workers-dominio.svg`](c4-n3-nucleos-workers-dominio.svg) · [`c4-n3-nucleos-workers-dominio.png`](../07-exportaciones/c4-n3-nucleos-workers-dominio.png)

## 1. Principio de Diseño (`ADR-006`, `CHG-0013`)

Cada módulo (`M1–M6`) extrae su lógica de negocio desde el monolito NestJS hacia un paquete portable **`packages/<modulo>-core`** compilable tanto en Workers V8 como en Node.js:

* **`@sgl-unsch/contracts`:** fuente única de DTOs, roles cerrados (`UserRole`), estados canónicos y esquemas **Zod**.
* **`@sgl-unsch/core-kernel`:** provee `RequestContext`, `deriveTenantScope()`, `DbPort` opaco (sin `.query()` fuera de transacción), `SET_RLS_CONTEXT_SQL` con 4 GUCs (`app.tenant_id`, `app.allowed_tenant_ids`, `app.tenant_scope_mode`, `app.tenant_bypass`) y errores RFC 9457.
* **Fronteras estrictas en `eslint.config.mjs` (`M1-01`):** los paquetes `*-core` y `core-kernel` tienen prohibido importar `@nestjs/*`, `ioredis`, `sharp`, `express`, APIs `node:fs`/`node:net` u otros paquetes `../*-core`.

## 2. Piloto M1 Completado (`integrity-core` + `integrity-worker`)

* **`packages/integrity-core`:** implementa `domain/audit-log.ts`, `application/{audit-logs.ts,readiness.ts,ports.ts}` y `infrastructure/kysely-audit.repository.ts` (`kyselyOf(tx)`).
* **`infra/cloudflare/workers/integrity`:** instancia `createDomainWorker()` (Hono), inyecta `HyperdriveDbPort` (pool `pg <= 5` por petición sobre Hyperdrive) y atiende `/health/*`, `/api/v1/integrity/audit-logs`, `/api/v1/integrity/audit-logs/:id` y `/internal/outbox/dispatch` (cron `*/1 * * * *`).
