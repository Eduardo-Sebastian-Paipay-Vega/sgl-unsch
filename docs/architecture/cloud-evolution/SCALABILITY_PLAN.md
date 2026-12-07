# Plan de Escalabilidad y Pruebas de Carga (`SCALABILITY_PLAN.md`)

> **Estado:** **PROPUESTA** — objetivos medibles, límites de plataforma y matriz de verificación.
> **Fecha:** 2026-12-06

---

## 1. Línea base de capacidad y SLO (`catalogo-rnf.md`)

La capacidad objetivo adoptada para el proyecto proviene de [`RNF-REN-09`](../../requirements/catalogo-rnf.md) (pendiente de ratificación institucional con `D-12`):
- **Volumen base:** `10.000` activos, `500` laboratorios, `100` usuarios simultáneos y `1` lectura de telemetría por puesto/minuto.
- **Cualquier meta superior** (p. ej. `1.000` o `5.000` usuarios concurrentes multi-universidad) se clasifica como **escenario de crecimiento futuro** que debe validarse con pruebas de carga antes de comprometer SLOs.

| Indicador | Fuente RNF | Objetivo provisional |
|---|---|---|
| Disponibilidad mensual (L–S 07:00–22:00) | `RNF-FIA-01` | ≥ 99 % |
| Escritura HTTP (con transacción + auditoría) | `RNF-REN-01` | p95 ≤ 500 ms |
| Lectura HTTP acotada sin caché | `RNF-REN-02` | p95 ≤ 300 ms |
| Búsquedas y listados (≤ 50 filas) | `RNF-REN-03` | p95 ≤ 2 s |
| Caché / memoria | `RNF-REN-04` | p95 ≤ 50 ms |
| Sondas de salud | `RNF-REN-05` | p99 ≤ 200 ms |
| Propagación WebSocket (`50` clientes) | `RNF-REN-07` | p95 ≤ 1 s |
| Lectura masiva (`10.000` filas) | `RNF-REN-06` | ≤ 1 s TTFB · `statement_timeout` 30 s |

---

## 2. Estrategia de escalabilidad por capa

| Capa | Estrategia | Cuello de botella a vigilar |
|---|---|---|
| **Edge / Estáticos** | Cloudflare CDN + Cache API (`RF-047` QR y catálogos) | Invalidación tras cambios en catálogos (`TTL ≤ 60 s`) |
| **Workers** | Escalamiento automático por *isolate*; exportación por **Web Streams** | Límite de **128 MB RAM** por *isolate*: prohibido cargar 10.000 filas en memoria |
| **PostgreSQL 16 + Hyperdrive** | `Pool max: 5` por isolate, índices por `(tenant_id, laboratorio_id)`, `statement_timeout` 30 s | Contención en tablas calientes (`puestos_trabajo`, `tickets_incidencia`, `activos`) |
| **Eventos** | Cloudflare Queues con consumidores desacoplados e idempotentes | Reintentos infinitos si no hay `ack()` individual ni DLQ |
| **Tiempo real** | Durable Objects particionados por `tenant:lab` con *Hibernation* | Nunca concentrar todos los clientes en un solo DO global |
| **Archivos** | Cloudflare R2 + URLs firmadas (sin pasar bytes por el Worker cuando no sea necesario) | Tamaño de adjuntos (`RNF-SEG-04`) |

---

## 3. Matriz de pruebas de carga y resiliencia (F5)

| Prueba | Qué verifica | Criterio de aceptación |
|---|---|---|
| **Carga base (`k6`)** | `100` usuarios simultáneos + telemetría `1/min` por puesto | Cumple p95 de `RNF-REN-01..06` con 0 errores 5xx |
| **Picos (*Spike*)** | Inicio de semestre / matrículas de puestos (`RF-054`) y escaneo QR masivo (`RF-047`) | Sin agotamiento de conexiones PostgreSQL en Hyperdrive |
| **Concurrencia SQL** | `N` peticiones simultáneas sobre el mismo puesto/activo con `If-Match` | Solo 1 gana; el resto recibe HTTP `409`/`412` sin duplicados |
| **WebSocket** | `50`+ clientes suscritos por sala `LabRoomDO` + reconexión | p95 ≤ 1 s (`RNF-REN-07`) y recuperación sin pérdida de estado |
| **Resiliencia Queues** | Entrega duplicada simulada y caída temporal de consumidor | 0 efectos duplicados (`idempotencia_operaciones`) |
| **Estabilidad (*Soak*)** | Carga sostenida durante varias horas | Sin fugas de memoria ni degradación en `Pool` |
