# C4 Nivel 2 — Contenedores en Cloudflare + Neon PostgreSQL (ADR-006)

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** C4 Nivel 2 (Contenedores)  
**Audiencia:** Arquitectos, Tech Leads, DevSecOps, Evaluadores  
**Artefactos:** [`c4-n2-contenedores-cloudflare.drawio`](c4-n2-contenedores-cloudflare.drawio) · [`c4-n2-contenedores-cloudflare.svg`](c4-n2-contenedores-cloudflare.svg) · [`c4-n2-contenedores-cloudflare.png`](../07-exportaciones/c4-n2-contenedores-cloudflare.png)

## 1. Arquitectura Híbrida Strangler Fig (`ADR-006`)

El sistema opera bajo un patrón **Strangler Fig** detrás de `sgl-unsch-edge-gateway` (`Hono`):

* **Portal Web (`sgl-unsch-web`):** Next.js 15 + React 19 + PrimeReact 10.9.9 ejecutado mediante `@opennextjs/cloudflare`.
* **Edge Gateway (`sgl-unsch-edge-gateway`):** gestiona `ROUTE_TABLE` (169 rutas congeladas de `openapi.v1.json`), CORS, validación Turnstile, sesión vía `SessionDO`, servicio directo de `landing-media` desde **R2** (2 endpoints) y enrutamiento por `ROUTE_OWNERSHIP` KV (`nest | shadow | canary | worker`) con `RouteBreaker`.
* **6 Workers de Dominio (`infra/cloudflare/workers/`):** `integrity-worker` (Piloto M1 completado con `@sgl-unsch/integrity-core` + `HyperdriveDbPort` + cron `*/1` outbox) más `identity`, `assets`, `support`, `analytics` y `academic` listos para migración gradual en Olas `O1–O6`.
* **Workers de Soporte (`CHG-0008`):** `notifications-worker` (Cloudflare Email Service + Queues + digest `0 13 * * *`) y `evidence-pdf-worker` (Cloudflare Browser Rendering + Puppeteer hacia R2).
* **Contenedor Transitorio (`sgl-unsch-api-container`):** NestJS 10 sobre Express dentro de Cloudflare Containers (`*/10` cron calentamiento); atiende `135` endpoints solo-NestJS y tráfico `nest`/`shadow` hasta su retiro planificado en la Ola `M8`.
* **Persistencia Única:** Neon Serverless PostgreSQL 16 (`63` tablas de negocio, `57` con `FORCE ROW LEVEL SECURITY` jerárquico) vía Cloudflare Hyperdrive (`<=5` conexiones/isolate).
