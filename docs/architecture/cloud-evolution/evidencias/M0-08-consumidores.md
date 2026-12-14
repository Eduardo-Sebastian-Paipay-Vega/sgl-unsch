# Auditoría de consumidores (`M0-08`) — rutas del *tracer bullet* y rutas solo-Worker

**Fecha:** 2026-12-13 · **Método:** búsqueda estática (`apps/web/src`, `apps/api/src`, `tests/`, `scripts/`, `infra/`, `docs/deployment/`, `docs/api/`). **Los clientes externos (agentes IoT desplegados, integraciones del sistema académico `RF-077`) no son visibles desde el repositorio**: se marcan **«sin confirmar»**, nunca «sin consumidor». `routes-map.json` no se tocó (no se ejecutó `extraer --merge`).

| Ruta | Consumidor encontrado | Estado |
| :-- | :-- | :-- |
| `GET /health/live` | `apps/web/src/app/api/health/route.ts` (sonda del front); *keep-alive* del Container (`infra/cloudflare/api-container/src/index.ts`, llamada directa al Container, no pasa por el Gateway); el Gateway la responde por sí mismo | Con consumidor |
| `GET /health/ready` | `healthcheck` de Compose y del orquestador (`docs/deployment/guia-despliegue.md`); `scripts/medir-latencia.mjs` (T-05) | Con consumidor |
| `GET /api/v1/health` | Panel RF-040 (según `guia-despliegue.md`); sin llamada directa en `apps/web/src` | Con consumidor documentado |
| `GET /api/v1/health/metrics` | Operación (`T-04/T-05`); requiere `X-Metrics-Token` | Con consumidor (operación) |
| `GET /api/v1/integrity/audit-logs` y `/:id` | `apps/web/src/modules/integrity/adapters/integrity-audit.adapter.ts` (+ pruebas) | Con consumidor |
| `POST /api/v1/telemetria/lecturas` (alias solo-Worker) | **Solo** `tests/load/rnf-baseline.k6.js:51`. Los agentes IoT (`X-Telemetry-Token`) **no** son visibles | **Sin confirmar** → se conserva **deprecado** (`Deprecation: true`, `Link: successor-version`), decisión `D2(a)` |
| `GET /api/v1/analytics/dashboard` (alias solo-Worker) | Ninguno (el frontend usa `GET /dashboard/resumen`) | Sin consumidor en el repo → manejador **eliminado** |
| `GET /api/v1/auditoria` (alias solo-Worker) | Ninguna llamada de API (las coincidencias en `apps/web` son **rutas de pantalla**) | Sin consumidor → **eliminado**; sustituido por `/integrity/audit-logs` |
| `POST /internal/outbox/dispatch` | Ninguno externo (despacho manual con `X-Edge-Secret`; el *cron* `scheduled()` hace el trabajo) | Ruta **interna** |
| `POST /api/v1/open-lab/reservas` (alias de `academic`) | Ninguno (devolvía `404 NOT_IMPLEMENTED_HERE`) | **Eliminado** (equivalente: el `404` + `X-Strangler-Unhandled` final) |
| `POST /api/v1/integracion/academica/sincronizar` (`RF-077`) | Integración externa del sistema académico: **no verificable desde el repo** | Sin confirmar (fuera del *tracer bullet*) |

**Acción pendiente para el líder:** confirmar con el equipo de OTIC/IoT que ningún agente usa `POST /telemetria/lecturas` antes de retirar el alias; mientras tanto, `k6` debe migrar a `POST /telemetria/ingesta` (**no se modificó** `tests/load/rnf-baseline.k6.js` en esta iteración para no cambiar la carga medida sin tu confirmación).
