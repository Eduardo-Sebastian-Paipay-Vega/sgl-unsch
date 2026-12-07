# ADR-CLOUD-001: Transición a Arquitectura Modular Distribuida, Serverless, Event-Driven y Multi-Tenant (`ADR_CLOUD_EVOLUTION.md`)

> **Estado:** **PROPUESTA** — mandato arquitectónico objetivo definido el 2026-12-06. **No altera** la línea base actual hasta que se apruebe el Gate G1 (`rf-baseline-v1.0`), pero fija el destino técnico al que debe converger la transición desde el monolito modular.
> **Fecha:** 2026-12-06
> **Basado en:** [`ARCHITECTURE_ASSESSMENT.md`](ARCHITECTURE_ASSESSMENT.md) y [`CLOUDFLARE_COMPATIBILITY.md`](CLOUDFLARE_COMPATIBILITY.md).

---

## 1. Contexto

El repositorio actual (`dev` @ `45bb790`) implementa un monolito modular en `NestJS 10 + PostgreSQL 16 + Redis 7` sobre Docker Compose ([`ADR-002`](../adr/ADR-002-estilo-arquitectonico.md)). Sin embargo, por decisión del proyecto, SGL-UNSCH debe evolucionar **obligatoriamente** hacia una plataforma **modular distribuida, serverless, event-driven y multi-tenant** sobre **Cloudflare**, capaz de aislar datos tanto entre **facultades de la UNSCH** como entre **futuras instituciones/clientes** ([`06-preparacion-comercial-multi-universidad.md`](../06-preparacion-comercial-multi-universidad.md)).

---

## 2. Decisión arquitectónica objetivo

Se aprueba como arquitectura objetivo la transición progresiva desde el monolito modular hacia una **plataforma Cloudflare-native** con cinco principios:

1. **Modular distribuida:** los 7 dominios actuales (`identity`, `assets`, `support`, `academic`, `analytics`, `integrity`, `health`) conservan sus límites estrictos y contratos (`packages/contracts`), ejecutándose en **Cloudflare Workers** (enrutamiento ligero tipado, p. ej. Hono/itty-router, sin el runtime Express de NestJS).
2. **Serverless:** cómputo bajo demanda en Workers (`apps/api` migrado por módulos), frontend Next.js 15 adaptado vía `vinext` o Workers Assets, almacenamiento en **R2**, caché de lectura en **Workers KV** y coordinación en **Durable Objects**.
3. **Event-driven:** patrón **Transactional Outbox** sobre `eventos_dominio` en PostgreSQL → **Cloudflare Queues** (entrega *at-least-once* con consumidores idempotentes) + **Cloudflare Workflows** para procesos prolongados (cargas masivas `RF-041`, dossiers `RF-087`).
4. **Multi-tenant nativo:** aislamiento lógico obligatorio por `tenant_id` (institución/universidad) + ámbito organizacional (`facultad_id`, `laboratorio_id`) reforzado con **Row-Level Security (RLS)** en PostgreSQL 16. El backend determina el contexto desde la sesión y nunca confía en un `tenant_id` enviado por el cliente.
5. **Núcleo transaccional en PostgreSQL 16 + Hyperdrive:** se conserva PostgreSQL 16 + Kysely (`pg`) conectado mediante **Cloudflare Hyperdrive** (y Cloudflare Tunnel mientras la base resida en red privada). Se descarta migrar las 37 tablas a D1 por integridad ACID, concurrencia y el límite de 10 GB por base D1.

---

## 3. Reglas que se conservan durante la transición

- **Contratos y seguridad:** prefijo `/api/v1`, PK UUID, código patrimonial estable, auditoría en la misma transacción, `If-Match`, `Idempotency-Key`, `X-Telemetry-Token` y ficha pública QR sin datos sensibles (`RF-047`).
- **Roles y estados:** catálogo de roles y máquinas de estado de `modelos-estado.md` hasta que G1 cierre `PM-01`.
- **Sesiones y consistencia fuerte:** las sesiones (`sess:{sid}`), bloqueos por intentos fallidos y contadores críticos **no** se almacenan en Workers KV; pasan de Redis a **Durable Objects** con almacenamiento transaccional fuerte.

---

## 4. Documentación derivada

- [`TARGET_ARCHITECTURE.md`](TARGET_ARCHITECTURE.md) — diagramas C4 y estructura modular distribuida.
- [`DATA_ARCHITECTURE.md`](DATA_ARCHITECTURE.md) — PostgreSQL/Hyperdrive, Outbox + Queues, KV, DO y R2.
- [`REALTIME_ARCHITECTURE.md`](REALTIME_ARCHITECTURE.md) — Durable Objects + WebSocket Hibernation.
- [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md) — Edge WAF, aislamiento multi-tenant RLS y sesiones.
- [`SCALABILITY_PLAN.md`](SCALABILITY_PLAN.md) — línea base `RNF-REN-09`, límites Workers y matriz de pruebas.
- [`MIGRATION_ROADMAP.md`](MIGRATION_ROADMAP.md) — fases de transición desde el monolito NestJS sin detener el MVP.
