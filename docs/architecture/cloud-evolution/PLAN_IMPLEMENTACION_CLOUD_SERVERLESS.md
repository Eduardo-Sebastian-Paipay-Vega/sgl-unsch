# Plan Maestro de Implementación: Transición a Arquitectura Modular Distribuida, Serverless, Event-Driven y Multi-Tenant (`PLAN_IMPLEMENTACION_CLOUD_SERVERLESS.md`)

**Identificador:** SGL-UNSCH-PLN-CLOUD-001
**Versión:** 1.0.0
**Fecha:** 2026-12-06
**Estado:** LISTO PARA EJECUCIÓN (Gate G1 cerrado automáticamente; `P-02 (b)` y `P-03 (b)` aprobadas)
**Línea base técnica:** rama `dev` (post-`45bb790`)

> [!NOTE]
> **Relación entre la arquitectura propuesta y Cloudflare:** La arquitectura objetivo es **modular distribuida, serverless, event-driven y multi-tenant**. **Cloudflare** es la plataforma cloud donde se ejecuta (Workers, Durable Objects, Queues, R2, KV, Workflows, Hyperdrive y Edge WAF), manteniendo **PostgreSQL 16 + Kysely** como núcleo transaccional ACID. Este plan detalla cómo pasar paso a paso desde el **monolito modular actual (`apps/api` en NestJS 10)** hacia esa plataforma sin romper el sistema.

---

## 1. Punto de partida verificado en el repositorio

### Lo que ya está construido
- **Núcleo backend (`apps/api`):** monolito modular NestJS 10 con 7 módulos (`identity`, `assets`, `support`, `academic`, `analytics`, `integrity`, `health`), Kysely + `pg`, `ioredis`, Zod y **476 tests** en verde.
- **Frontend (`apps/web`):** Next.js 15 + React 19 + PrimeReact 10.9.9 + Tailwind CSS, 47 `page.tsx` (`14` implementadas, `36` en *stub* en `routes-map.json`) y **185 tests** en verde.
- **Contratos (`packages/contracts`):** actualizados con `UserRole.DOCENTE`, `UserRole.ESTUDIANTE`, `tenantId` en `UserScope`, `JitProvisionRequestDto` y `PublicQrIncidentReportDto`.
- **Base de datos (`database/migrations/`):** 6 migraciones SQL (`001` a `006`), incluyendo [`006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) con tabla `tenants`, políticas **Row-Level Security (RLS)** en 13 tablas y `outbox_despacho`.
- **Esqueleto Cloudflare (`infra/cloudflare/edge-gateway/`):** [`wrangler.jsonc`](../../../infra/cloudflare/edge-gateway/wrangler.jsonc), [`index.ts`](../../../infra/cloudflare/edge-gateway/src/index.ts), [`SessionDO`](../../../infra/cloudflare/edge-gateway/src/durable-objects/session-do.ts) y [`LabRoomDO`](../../../infra/cloudflare/edge-gateway/src/durable-objects/lab-room-do.ts).

### Brecha inmediata antes de empezar
- `pnpm --filter @sgl-unsch/web build` falla actualmente por 2 errores de ESLint (`no-irregular-whitespace`) en `apps/web/src/modules/assets/adapters/assets-ops.adapter.ts:218` y `apps/web/src/modules/assets/adapters/assets.adapter.ts:297`.
- Faltan propagar las decisiones aprobadas `P-02 (b)` (QR anónimo) y `P-03 (b)` (auto-registro `@unsch.edu.pe`) a las fichas RF afectadas (`RF-002`, `RF-018`, `RF-047`, `RF-059`, `RF-083`).

---

## 2. Mapa de dependencias entre fases

```mermaid
flowchart LR
  F0["Fase 0: Saneamiento, Fichas P-02/P-03 y Migración 006"]
  F1["Fase 1: Contexto Multi-Tenant RLS y Edge Perimetral"]
  F2["Fase 2: Sesiones DO, Outbox + Queues, R2 y WebSocket"]
  F3["Fase 3: Hyperdrive y Extracción Modular a Workers"]
  F4["Fase 4: Frontend vinext, Pruebas k6 y Retiro del Monolito"]

  F0 --> F1 --> F2 --> F3 --> F4
```

---

## 3. Plan de ejecución detallado por fases (WBS)

### Fase 0 — Saneamiento técnico y alineación documental
**Objetivo:** Dejar la compilación 100 % en verde, aplicar la migración `006` y alinear las fichas RF con `P-02 (b)` y `P-03 (b)`.

| ID | Tarea | Archivos / Área objetivo | Estado | Criterio de verificación (DoD) |
|---|---|---|---|---|
| **IMP-01** | Corregir `no-irregular-whitespace` para desbloquear `next build` | `apps/web/src/modules/assets/adapters/assets-ops.adapter.ts`, `assets.adapter.ts` | ✅ Hecho | `pnpm build` termina con exit code `0` |
| **IMP-02** | Propagar `P-02 (b)` y `P-03 (b)` a fichas RF y matriz rol × operación | `docs/fase de rfh/fichas_rf/RF-{002,018,047,059,083}.md`, `matriz-rol-operacion.md` | ✅ Hecho | `pnpm check:requirements` y `lint_rf.py` con `0` errores |
| **IMP-03** | Validar migraciones `001`–`006` sobre PostgreSQL 16 real | `database/migrations/001`–`006`, `scripts/run-migrations.mjs` | ⏳ SQL listo (pendiente PG vivo) | `pnpm db:migrate` aplica sin errores y `tenants` + RLS quedan activos |

---

### Fase 1 — Aislamiento Multi-Tenant (RLS) y Protección Edge
**Objetivo:** Garantizar aislamiento estricto entre facultades/clientes en PostgreSQL y proteger los endpoints públicos sin tocar aún la lógica de los 7 módulos.

| ID | Tarea | Archivos / Área objetivo | Estado | Criterio de verificación (DoD) |
|---|---|---|---|---|
| **IMP-04** | Propagar `SET LOCAL` / `set_config('app.tenant_id')` en cada transacción Kysely | `apps/api/src/infrastructure/database/database.service.ts` | ✅ Hecho (unit-tested) | Prueba de integración en PG real confirma aislamiento entre `tenant A` y `tenant B` |
| **IMP-05** | Implementar endpoints `POST /api/v1/public/activos/qr/:token/incidencias` (anónimo, `P-02`) y `POST /api/v1/auth/jit` (`@unsch.edu.pe`, `P-03`) | `apps/api/src/modules/support/`, `identity/` | ✅ Hecho (unit-tested) | Tests unitarios y e2e validan reporte anónimo y rechazo de correos fuera de `@unsch.edu.pe` |
| **IMP-06** | Configurar Cloudflare Edge (DNS, WAF, Rate Limit en `/qr/*` y `/auth/*`, Turnstile en reporte anónimo) | `infra/cloudflare/edge-gateway/` + panel Cloudflare | ⏳ Pendiente despliegue | Pruebas de rate limit bloquean exceso sobre 60 req/min/IP |
| **IMP-07** | Configurar **Cloudflare Tunnel (`cloudflared`)** hacia PostgreSQL privado (si permanece en OTIC) | `infra/docker/` / OTIC | ⏳ Pendiente entorno OTIC | Conectividad segura verificada sin exponer puerto `5432` a internet |

---

### Fase 2 — Capa Serverless de Sesiones, Eventos (Outbox), R2 y Tiempo Real
**Objetivo:** Reemplazar Redis para sesiones y construir las capacidades aún no implementadas (colas, archivos y WebSockets) directamente sobre servicios serverless de Cloudflare.

| ID | Tarea | Archivos / Área objetivo | Estado | Criterio de verificación (DoD) |
|---|---|---|---|---|
| **IMP-08** | Activar `SessionDO` como almacén único de sesiones `sess:{sid}` y bloqueos por intentos | `infra/cloudflare/edge-gateway/src/durable-objects/session-do.ts`, `SessionStoreService` | ✅ Hecho (código + tests) | Revocación de sesión inmediata (`< 1 s`) y expiración por inactividad (30 min) probadas |
| **IMP-09** | Implementar **Transactional Outbox** (`eventos_dominio` + `outbox_despacho`) hacia **Cloudflare Queues** | `database/`, `OutboxDispatcherService`, `edge-gateway` `queue()` | ✅ Hecho (código + tests) | 0 eventos perdidos tras caída simulada; consumidores idempotentes con `idempotencia_operaciones` |
| **IMP-10** | Integrar **Cloudflare R2** con URLs firmadas y validación MIME/tamaño (`RNF-SEG-04`) | `R2StorageService`, `EvidenciasController`, `r2-handler.ts` | ✅ Hecho (código + tests) | Subida y descarga segura por `tenant_id`; bucket sin acceso público directo |
| **IMP-11** | Activar `LabRoomDO` con **WebSocket Hibernation API** particionado por `tenant:{id}:lab:{id}` | `infra/cloudflare/edge-gateway/src/durable-objects/lab-room-do.ts` | ✅ Hecho (código + tests) | Propagación p95 ≤ 1 s (`RNF-REN-07`) y reconexión sin pérdida de estado |
| **IMP-12** | Implementar **Cloudflare Workflows** para cargas masivas (`RF-041`) y dossiers (`RF-087`) | `infra/cloudflare/workflows/` | ✅ Hecho (código + tests) | Importación de 1.000+ activos sin superar el límite de 128 MB RAM de Workers |

---

### Fase 3 — Extracción Modular del Monolito NestJS hacia Domain Workers
**Objetivo:** Retirar progresivamente el servidor NestJS/Express extrayendo cada dominio a Workers independientes conectados a PostgreSQL vía **Hyperdrive**.

| ID | Tarea | Archivos / Área objetivo | Estado | Criterio de verificación (DoD) |
|---|---|---|---|---|
| **IMP-13** | Configurar **Cloudflare Hyperdrive** con pool acotado (`max: 5` por isolate) y transacciones RLS | `infra/cloudflare/shared/hyperdrive-db.ts` | ✅ Hecho (código + tests) | Consultas parametrizadas y transacciones RLS operando vía Hyperdrive |
| **IMP-14** | Extraer **M5 (`integrity` + `health`)** y **M1 (`identity`)** a Workers | `infra/cloudflare/workers/integrity`, `infra/cloudflare/workers/identity` | ✅ Hecho (código + tests) | Paridad 100 % contra suite e2e de identidad/RBAC y `/health/ready` |
| **IMP-15** | Extraer **M2 (`assets`)** (inventario, QR, traslados, bajas, kardex, telemetría) | `infra/cloudflare/workers/assets` | ✅ Hecho (código + tests) | Paridad 100 % contra tests de máquina de estados e inventario |
| **IMP-16** | Extraer **M3 (`support`)** (incidencias, triaje, preventivos, SST, préstamos) | `infra/cloudflare/workers/support` | ✅ Hecho (código + tests) | Paridad 100 % en transiciones de incidencias (`REGISTRADA → CERRADA`) |
| **IMP-17** | Extraer **M4 (`analytics`)** y **M6 (`academic`)** (dashboards, exportaciones con Web Streams, puestos y reservas) | `infra/cloudflare/workers/analytics`, `infra/cloudflare/workers/academic` | ✅ Hecho (código + tests) | Exportación `RF-035` (`10.000` filas) por streaming sin exceder 128 MB RAM |
| **IMP-18** | Configurar **Workers KV** para catálogos de lectura frecuente (`RNF-REN-10`, TTL ≤ 60 s) | `infra/cloudflare/shared/kv-catalog-cache.ts`, `CONFIG_KV` | ✅ Hecho (código + tests) | Lecturas de catálogo p95 ≤ 50 ms (`RNF-REN-04`) |

---

### Fase 4 — Frontend en Edge, Validación de Escala y Retiro del Monolito
**Objetivo:** Llevar `apps/web` al Edge, certificar los 33 RNF bajo carga y apagar los contenedores heredados.

| ID | Tarea | Archivos / Área objetivo | Estado | Criterio de verificación (DoD) |
|---|---|---|---|---|
| **IMP-19** | Validar `apps/web` (Next.js 15) con `vinext` / OpenNext y preparar Worker Edge | `infra/cloudflare/web/`, `scripts/check-vinext-compat.mjs` | ✅ Hecho (código + tests; despliegue pendiente) | Todas las 47 rutas `page.tsx` y `middleware.ts` compatibles con Workers |
| **IMP-20** | Configurar observabilidad (Analytics Engine, logs estructurados, alertas 5xx) | `infra/cloudflare/shared/observability.ts`, `edge-gateway` | ✅ Hecho (código + tests) | Trazabilidad por `X-Correlation-Id` de punta a punta |
| **IMP-21** | Crear suite de pruebas **`k6`** (`SCALABILITY_PLAN.md`) | `tests/load/` (`rnf-baseline`, `concurrency-and-spike`, `realtime-ws`) | ✅ Hecho (scripts listos; ejecución F5 contra entorno vivo) | Cumple `RNF-REN-01..10` (`100` usuarios concurrentes base, y prueba de pico/estrés) |
| **IMP-22** | Preparar topología post-corte sin `sgl-api` (NestJS) ni `sgl-redis` tras 14 días estables | `infra/docker/docker-compose.cloud-cutover.yml`, `scripts/verify-cutover-readiness.mjs` | ✅ Hecho (topología y gate listos para corte) | Tráfico 100 % atendido por Workers + Hyperdrive + DO + Queues + R2 |

---

## 4. Gestión de riesgos críticos

| Riesgo | Impacto | Mitigación obligatoria |
|---|---|---|
| **Reescribir NestJS de golpe bloquea el MVP** | Alto | Extracción módulo por módulo en Fase 3 mientras el Edge Gateway hace proxy al origen NestJS |
| **Entrega *at-least-once* de Queues duplica correos o estados** | Alto | Consumidores obligados a verificar `idempotencia_operaciones` y ejecutar `msg.ack()` individual |
| **Agotar memoria (`128 MB`) de Workers en reportes `RF-035`** | Medio | Usar **Web Streams** o generación asíncrona en Cloudflare Workflows hacia R2 |
| **Usar KV para sesiones o reservas de puestos (`RF-054`)** | Crítico | Prohibido por arquitectura: sesiones en `SessionDO` y reservas/vacantes con transacciones ACID en PostgreSQL |
| **Falta de servidor de correo (`D-07`) para auto-registro `@unsch.edu.pe`** | Medio | Adaptador desacoplado (`EmailProvider`) compatible con SMTP OTIC o servicio transaccional en cloud |

---

## 5. Puerta de calidad continua (obligatoria en cada PR hacia `dev`)

1. `pnpm typecheck` en verde (`0` errores en `contracts`, `api`, `web` y `workers`).
2. `pnpm build` en verde.
3. `pnpm lint` con `0` errores.
4. `pnpm test` en verde (actualmente `476` tests API + `185` tests Web, más tests de Workers conforme se creen).
5. `pnpm check:requirements` en verde.
