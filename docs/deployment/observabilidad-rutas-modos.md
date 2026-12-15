# Observabilidad por Ruta y Modo (`M1-08` / `E0-06`)

**Documento de referencia:** [`PLAN_EJECUCION_MIGRACION_WORKERS.md`](../architecture/cloud-evolution/PLAN_EJECUCION_MIGRACION_WORKERS.md) (`E0-06`), [`ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md`](../architecture/cloud-evolution/ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md) §D-6.

## 1. Trazabilidad en cabeceras HTTP

Todas las respuestas que pasan por `infra/cloudflare/edge-gateway/src/index.ts` incluyen:

| Cabecera | Valores posibles | Uso |
| :-- | :-- | :-- |
| `X-Correlation-Id` | UUID o identificador validado | Correlación extremo a extremo web → Gateway → Worker / NestJS |
| `X-Served-By` | `nest`, `worker`, `canary`, `edge` | Quién generó la respuesta final |
| `X-Route-Mode` | `nest`, `shadow`, `canary`, `worker` | Modo operativo vigente en `ROUTE_OWNERSHIP` (o catálogo base si la tabla está apagada) |

## 2. Métricas en Cloudflare Analytics Engine

`withEdgeObservability` (`infra/cloudflare/shared/observability.ts`) emite por cada petición un punto en el dataset `sgl_unsch_edge_metrics_{staging|production}`:

- `blobs`: `[serviceName, method, pathname, correlationId, routeKey, servedBy, routeMode]`
- `doubles`: `[status, durationMs, is5xx, isFallback, is4xx]`

Además, `owned-route.ts` y `shadow.ts` emiten eventos indexados bajo `fallback_total` y `paridad_diff_total`.

## 3. Consultas y panel local

- Consultas SQL listas para el dashboard de Cloudflare Analytics Engine: [`analytics-engine-queries.sql`](../../infra/cloudflare/observability/analytics-engine-queries.sql).
- Generación de tabla resumen desde puntos capturados: `node scripts/cloud/panel-observabilidad.mjs --input <archivo.json>`.
