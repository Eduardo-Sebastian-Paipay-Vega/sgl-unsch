# Hoja de Ruta de Transición (`MIGRATION_ROADMAP.md`)

> **Estado:** **PROPUESTA** — plan por fases desde el monolito modular actual (`dev` @ `45bb790`) hacia la plataforma Cloudflare modular distribuida, serverless, event-driven y multi-tenant.
> **Fecha:** 2026-12-06

---

## 1. Principio de ejecución

La transición **no detiene el cierre de F1** ni reescribe todo el repositorio de golpe. Cada fase tiene una compuerta (*gate*) verificable.

```mermaid
flowchart LR
  G1["Gate G1: Firma acta + P-01..09 + PM-01..06"]
  F1["Fase 1: Edge + Tunnel + Base Multi-Tenant (RLS)"]
  F2["Fase 2: R2 + Queues (Outbox) + Durable Objects (WS y Sesiones)"]
  F3["Fase 3: Hyperdrive + Migración de Workers por dominio"]
  F4["Fase 4: Frontend vinext + Validación k6 (RNF-REN-09)"]

  G1 --> F1 --> F2 --> F3 --> F4
```

---

## 2. Fases, entregables y compuertas

| Fase | Alcance técnico | Entregables | Criterio de salida (Gate) |
|---|---|---|---|
| **Fase 0: Cierre G1** *(bloqueante)* | Firmar `acta-linea-base-g1.md`, cerrar `P-01..09` y `PM-01..06` (roles, DNI, formato error), confirmar `D-12` | Tag `rf-baseline-v1.0` | Acta firmada; 0 conflictos abiertos |
| **Fase 1: Edge y Base Multi-Tenant** | Activar DNS, WAF, CDN y Rate Limit en Cloudflare; conectar red OTIC vía Tunnel si aplica; añadir `tenant_id` + RLS en migración SQL `006+` | Políticas WAF/Rate Limit; migración RLS | `/qr/[codigo]` protegido; pruebas de aislamiento RLS entre 2 facultades/tenants en verde |
| **Fase 2: Servicios Event-Driven, R2 y Tiempo Real** | Crear tabla `outbox_despacho` sobre `eventos_dominio`; desplegar **R2** (evidencias `RF-020`, MSDS `RF-080`), **Queues** (`RF-044`), **Workflows** (`RF-041`, `RF-087`), `SessionDO` y `LabRoomDO` (WebSocket Hibernation `RF-036`) | Workers consumidores idempotentes; DOs de sesión y sala; bucket R2 | 0 pérdida de eventos en prueba de fallo; p95 WS ≤ 1 s; sesiones revocables al instante |
| **Fase 3: Migración de NestJS a Workers por dominio** | Configurar **Hyperdrive** (`Kysely` + `pg`, `max: 5`); extraer módulos de `apps/api/src/modules/` a Workers independientes (`identity`, `assets`, `support`, `academic`, `analytics`, `integrity`) conservando `packages/contracts` y `/api/v1` | 6 Workers de dominio + API Gateway Worker | Paridad 100 % en pruebas de contrato OpenAPI y e2e frente al backend actual |
| **Fase 4: Frontend en Edge y Validación de Escala** | Ejecutar `migrate-to-vinext` sobre `apps/web` (Next.js 15); desplegar en Workers; ejecutar suite `k6` (`SCALABILITY_PLAN.md`) | `apps/web` en Cloudflare + reporte `k6` F5 | Cumple `RNF-REN-01..10` y `RNF-FIA-01..04`; retiro de contenedores NestJS/Redis |

---

> **Nota 2026-12-13:** la ejecución detallada de la Fase 3 (olas, criterios de paridad, reversión y retiro) está en [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md). El criterio «Paridad 100 %» de la Fase 3 se entiende como la *Definición de Migrado* de ese plan (§9).

## 3. Dependencias clave que vigilar

1. **No retirar Redis ni NestJS antes de completar las Fases 2 y 3:** durante la transición conviven el núcleo NestJS (con sus rutas ya conectadas) y los primeros servicios en Cloudflare.
2. **Contratos congelados:** `packages/contracts` es la frontera compartida; ningún Worker puede romper el esquema OpenAPI ni los códigos de error (`403`, `409`/`412`, `422`) definidos para el frontend.
