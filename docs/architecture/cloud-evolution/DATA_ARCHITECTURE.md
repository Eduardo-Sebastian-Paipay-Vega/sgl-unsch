# Arquitectura de Datos, Eventos y Consistencia (`DATA_ARCHITECTURE.md`)

> **Estado:** **PROPUESTA** — diseño de persistencia, caché y mensajería para la arquitectura serverless multi-tenant.
> **Fecha:** 2026-12-06

---

## 1. Clasificación de datos por naturaleza y consistencia

| Tipo de dato | Tecnología | Consistencia | Ejemplos en SGL-UNSCH |
|---|---|---|---|
| **Transaccional y relacional** | **PostgreSQL 16 + Hyperdrive** (`Kysely` + `pg`) | **ACID fuerte** | `activos`, `tickets_incidencia`, `traslados`, `bajas`, `puestos_trabajo`, `auditoria_eventos`, `idempotencia_operaciones` |
| **Sesiones, bloqueos y contadores críticos** | **Durable Objects** (SQLite/transactional storage) | **Fuerte (por clave/usuario)** | `sess:{sid}`, `user_sessions:{userId}`, contador de intentos fallidos de login, rate limit por IP/usuario |
| **Lectura frecuente y catálogos** | **Workers KV / Cache API** | **Eventual** | Catálogos maestros (`RF-046`), facultades/escuelas públicas, configuraciones no críticas (`RNF-REN-10`, TTL ≤ 60 s) |
| **Archivos y evidencias** | **Cloudflare R2** | **Fuerte por objeto** | Evidencias fotográficas (`RF-020`), hojas MSDS (`RF-080`), certificados metrológicos (`RF-075`), dossiers (`RF-087`) |
| **Analítica y telemetría de alto volumen** | **Analytics Engine** + PostgreSQL agregado | **Eventual** | Lecturas de telemetría (`RF-056`, `RF-089`), métricas de uso de API |

---

## 2. Acceso a PostgreSQL mediante Hyperdrive y Kysely

Se conserva el motor PostgreSQL 16 (37 tablas en `database/migrations/001`–`005`) y el constructor tipado **Kysely + `pg`**:
- Cada Worker instancia su `Pool` de `pg` apuntando a `env.HYPERDRIVE.connectionString` con **`max: 5`** conexiones por *isolate* para no agotar los sockets de PostgreSQL.
- Si PostgreSQL permanece en la red privada de OTIC-UNSCH, Hyperdrive se conecta a través de **Cloudflare Tunnel (`cloudflared`)**.
- Se agregan columnas `tenant_id UUID NOT NULL` y políticas **Row-Level Security (RLS)** en las tablas de negocio para aislar facultades y clientes en la capa SQL.

---

## 3. Patrón Transactional Outbox + Cloudflare Queues

Para garantizar que ningún evento se pierda ni se publique sin confirmación en base de datos:

```mermaid
sequenceDiagram
  participant W as Worker de Dominio
  participant PG as PostgreSQL (Hyperdrive)
  participant D as Outbox Dispatcher / Cron Worker
  participant Q as Cloudflare Queues
  participant C as Consumer Worker

  W->>PG: BEGIN TRANSACTION
  W->>PG: INSERT/UPDATE entidad + auditoria_eventos
  W->>PG: INSERT eventos_dominio (estado = PENDIENTE)
  W->>PG: COMMIT
  D->>PG: SELECT eventos_dominio WHERE estado = PENDIENTE FOR UPDATE SKIP LOCKED
  D->>Q: sendBatch(eventos)
  D->>PG: UPDATE eventos_dominio SET estado = PUBLICADO
  Q->>C: Entrega lote (at-least-once)
  C->>C: Verificar Idempotency-Key / event_id
  C->>Q: message.ack() individual
```

- **Reutilización directa:** la tabla `eventos_dominio` ya existe en `002_identidad_integridad.sql` (con trigger `trg_eventos_append_only`). Para el patrón Outbox se separa el estado de despacho en una tabla auxiliar `outbox_despacho` (para no mutar la bitácora inmutable `eventos_dominio`).
- **Idempotencia obligatoria:** como Queues entrega **at-least-once**, cada consumidor verifica `event_id` contra `idempotencia_operaciones` (PostgreSQL) antes de enviar correos (`RF-044`), actualizar proyecciones (`RF-033`) o notificar WebSockets (`RF-036`), y ejecuta `ack()` por mensaje individual.

---

## 4. Procesos de larga duración (Cloudflare Workflows)

Las operaciones que exceden el tiempo o memoria (`128 MB`) de una petición HTTP estándar se delegan a **Cloudflare Workflows**:
- **Carga masiva de activos (`RF-041`):** parseo por *streams*, prevalidación, inserción por lotes transaccionales y reporte de errores.
- **Generación de dossiers SUNEDU / ICACIT (`RF-087`):** recopilación de evidencias en R2, armado del paquete documental y notificación al finalizar.
- **Exportaciones masivas (`RF-035`, `10.000+` filas):** generación asíncrona hacia R2 con descarga por URL firmada temporal.
