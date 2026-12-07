# Arquitectura Objetivo: Modular Distribuida, Serverless, Event-Driven y Multi-Tenant (`TARGET_ARCHITECTURE.md`)

> **Estado:** **PROPUESTA** — arquitectura objetivo sobre Cloudflare para SGL-UNSCH, alineada con [`ADR_CLOUD_EVOLUTION.md`](ADR_CLOUD_EVOLUTION.md).
> **Fecha:** 2026-12-06

---

## 1. Vista C4 — Nivel 1: Contexto del sistema

```mermaid
flowchart LR
  U1["Personal Institucional (ADMIN, RESP_FACULTAD, RESP_LAB, TECNICO)"]
  U2["Visitantes / Estudiantes (QR público RF-047)"]
  U3["Agentes de Telemetría y Sensores IoT (RF-056, RF-089)"]
  SGL["Plataforma SGL-UNSCH (Cloudflare Edge + Workers + PostgreSQL)"]
  EXT["Sistemas Institucionales (RF-077, Notificaciones Email)"]

  U1 -->|HTTPS / WebSocket| SGL
  U2 -->|HTTPS Escaneo QR| SGL
  U3 -->|HTTPS + X-Telemetry-Token| SGL
  SGL -->|Eventos / Correo / Ingesta| EXT
```

---

## 2. Vista C4 — Nivel 2: Contenedores en Cloudflare

```mermaid
flowchart TD
  CLI["Clientes: Next.js 15 (vinext / Workers Assets) · Móvil QR · Agentes"]
  EDGE["Cloudflare Edge: DNS · CDN · WAF · DDoS · Rate Limiting"]
  GW["API Gateway Worker (/api/v1/*): Auth · Tenant Context · Validación Zod"]

  subgraph DOM["Workers de Dominio (Modular Distribuido)"]
    W1["identity-worker (M1)"]
    W2["assets-worker (M2)"]
    W3["support-worker (M3)"]
    W4["analytics-worker (M4)"]
    W5["academic-worker (M6)"]
    W6["integrity-worker (M5 + Health)"]
  end

  subgraph EVT["Capa Event-Driven y Tiempo Real"]
    Q["Cloudflare Queues (eventos_dominio)"]
    WF["Cloudflare Workflows (cargas RF-041, dossiers RF-087)"]
    DO_S["Durable Objects: Sesiones y Rate Limit"]
    DO_R["Durable Objects: Salas WebSocket (tenant:lab)"]
  end

  subgraph DATA["Capa de Datos"]
    HD["Cloudflare Hyperdrive"]
    PG["PostgreSQL 16 (37 tablas + RLS Multi-Tenant)"]
    KV["Workers KV (Catálogos y Configs <= 60s)"]
    R2["Cloudflare R2 (Evidencias, MSDS, Dossiers)"]
    AE["Analytics Engine (Métricas y Telemetría)"]
  end

  CLI --> EDGE --> GW
  GW --> W1 & W2 & W3 & W4 & W5 & W6
  GW --> DO_S
  CLI -->|WebSocket| DO_R
  W1 & W2 & W3 & W4 & W5 & W6 --> HD --> PG
  W2 & W3 & W4 --> R2
  W1 & W2 & W4 --> KV
  PG -->|Outbox Dispatcher| Q
  Q --> W3 & W4 & DO_R
  W2 & W4 --> WF
  W4 --> AE
```

---

## 3. Vista C4 — Nivel 3: Organización interna de cada Worker de dominio

Para reemplazar los controladores de NestJS sin perder la arquitectura limpia de `apps/api/src/modules/`, cada Worker adopta **Arquitectura Hexagonal + DDD**:

```text
workers/<modulo>/
├── presentation/   # Router ligero (Hono/itty-router), validación Zod, DTOs de packages/contracts
├── application/    # Casos de uso (Commands / Queries), idempotencia, emisión Outbox
├── domain/         # Entidades, políticas (identity.policies, asset-state-machine, etc.)
└── infrastructure/ # Adaptadores: Kysely + Hyperdrive, R2, Queues, KV, Durable Objects
```

### Separación de dominios (conserva los 7 módulos actuales)
| Worker / Servicio | Módulo RF | Responsabilidad principal |
|---|---|---|
| `identity-worker` | M1 | Autenticación, sesiones DO, roles, facultades, escuelas, laboratorios, responsables |
| `assets-worker` | M2 | Inventario, QR público, traslados, bajas, conciliación MEF, kardex insumos, telemetría |
| `support-worker` | M3 | Incidencias, triaje, diagnósticos, correctivo/preventivo, metrología, SST, préstamos |
| `analytics-worker` | M4 | Dashboards, mapa 2D, TCO, dossiers SUNEDU/ICACIT, reportes |
| `integrity-worker` | M5 | Auditoría inmutable (`auditoria_eventos`), idempotencia, `/health/live`, `/health/ready` |
| `academic-worker` | M6 | Puestos de práctica, asistencia, reservas, despacho de insumos, Open Lab |

---

## 4. Modelo Multi-Tenant (Facultades e Instituciones)

Siguiendo [`06-preparacion-comercial-multi-universidad.md`](../06-preparacion-comercial-multi-universidad.md) (Modelo B) y la necesidad de aislar facultades dentro de la UNSCH:
- **Nivel 1 (`tenant_id`):** identifica la institución/cliente (UNSCH por defecto en el despliegue inicial).
- **Nivel 2 (`facultad_id` / `laboratorio_id`):** ámbito organizacional dentro del tenant (`RF-002`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`).
- **Regla estricta:** el `tenant_id` y los ámbitos se resuelven **en el servidor** desde la sesión en el Durable Object y se inyectan en cada transacción PostgreSQL (`SET LOCAL app.tenant_id = ...`) para que **Row-Level Security (RLS)** bloquee cualquier fuga cruzada entre facultades o clientes.

---

## 5. Configuración dinámica distribuida

El servicio transversal de configuración administra parámetros globales, por tenant/facultad, por módulo y *feature flags*:
- **Fuente de verdad:** PostgreSQL 16 (con auditoría).
- **Distribución de lectura:** Workers KV con versionado de clave (`cfg:{tenant_id}:v{version}`) e invalidación explícita al confirmar cambios administrativos.
