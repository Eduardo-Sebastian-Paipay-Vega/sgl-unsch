# SGL-UNSCH — Arquitectura de infraestructura objetivo (TO-BE)

**Identificador:** SGL-UNSCH-INFRA-TOBE-001
**Versión:** 1.0.0
**Fecha:** 7 de diciembre de 2026
**Parte de:** [`INFRA_AS_IS.md`](./INFRA_AS_IS.md) (situación actual) · [`INFRA_GAP_ROADMAP.md`](./INFRA_GAP_ROADMAP.md) (cómo llegar)
**Estado:** Propuesta. Depende de la decisión **D-12** (topología y volumen reales de la OTIC) y de **DP-02** (almacenamiento de objetos).

> Esta arquitectura **no contrata nada desde el día 1**. Cada componente nuevo tiene un *disparador*: solo se activa cuando una métrica o un RNF lo exige. Los componentes marcados *Fase N* se detallan en el roadmap.

---

## 1. Principios de diseño

1. **Híbrida, no "todo en Edge".** El backend es NestJS/Express con `pg` y `ioredis` sobre TCP, `pino` y un proceso de larga vida (`INFERIDO` incompatible con Cloudflare Workers como runtime principal, ver AS-IS §2.3). Por eso la API, los workers, PostgreSQL y Redis se quedan en un **servidor tradicional** (OTIC-UNSCH, Docker Compose, como fija `AGENTS.md` §11.2). El Edge solo hace lo que hace mejor: DNS, TLS de borde, WAF, mitigación DDoS y caché de estáticos públicos.
2. **PostgreSQL es la única fuente de verdad.** Toda escritura confirma en PostgreSQL. Redis es una copia descartable (caché), un coordinador (rate limit, locks, idempotencia) o un transporte (colas BullMQ con AOF). Si Redis se vacía, el sistema se degrada en latencia, nunca pierde datos de negocio.
3. **Lo privado nunca va a una caché compartida.** Ver §5.
4. **Soberanía de datos.** Los datos personales (Ley 29733) y patrimoniales residen en infraestructura de la UNSCH. Cualquier servicio externo solo recibe contenido público o cifrado.
5. **Crecer por disparador, no por anticipación.** Supuesto ADR-002 §5: 1 servidor de 4 vCPU / 8 GB, 100 usuarios concurrentes. Hasta que las métricas de Fase 5 lo contradigan, todo cabe en un nodo.

---

## 2. Diagrama objetivo

```mermaid
flowchart TB
  subgraph C1["Capa 1 · Perimetral / Edge (SaaS, plan gratuito)"]
    DNS["DNS + proxy Cloudflare<br/>TLS de borde · WAF · DDoS"]
    CDN["CDN: solo /_next/static/*, /brand/*,<br/>landing pública y ficha QR pública"]
  end

  subgraph OTIC["Data center OTIC-UNSCH · Nodo A (Fase 1) · Nodo B (Fase 6)"]
    subgraph C2["Capa 2 · Entrada / Gateway"]
      RP["Proxy inverso Caddy o Nginx<br/>TLS 1.3 · solo 443 abierto<br/>mTLS/Authenticated Origin Pulls · cabeceras · gzip/br"]
    end
    subgraph C3["Capa 3 · Aplicación (contenedores no root)"]
      WEB["sgl-web ×1..2<br/>Next.js standalone"]
      API["sgl-api ×1..N<br/>NestJS · REST + WS"]
      WRK["sgl-worker ×1..N<br/>misma imagen, BullMQ (Fase 3)"]
    end
    subgraph C4["Capa 4 · Datos / Caché / Colas / Objetos"]
      PGB["PgBouncer (Fase 4)"]
      PG[("PostgreSQL 16<br/>FUENTE DE VERDAD")]
      PGR[("Réplica en streaming (Fase 6)")]
      RD[("Redis 7 · AOF<br/>caché · rate limit · sesiones revocadas · BullMQ")]
      S3[("MinIO (API S3) on-prem<br/>adjuntos privados · URL firmadas ≤15 min (Fase 3)")]
    end
    subgraph C5["Capa 5 · Observabilidad (Fase 5)"]
      PROM["Prometheus + Grafana + Alertmanager"]
      LOKI["Loki + Promtail (logs pino JSON)"]
      KUMA["Uptime Kuma: /health/ready cada 1 min"]
    end
  end

  subgraph C6["Capa 6 · Seguridad / Continuidad"]
    BK[("Respaldo externo cifrado<br/>pg_dump diario + WAL (pgBackRest)<br/>servidor secundario OTIC o bucket S3-compatible")]
    SEC["Secretos: Docker secrets / SOPS+age<br/>gitleaks · pnpm audit · Trivy en CI"]
  end

  U["Usuarios autenticados"] --> DNS
  Q["Público (QR / landing)"] --> DNS
  DNS --> CDN --> RP
  DNS -->|"todo lo dinámico y privado: BYPASS de caché"| RP
  RP --> WEB
  RP -->|"/api/v1/*, /ws"| API
  API --> PGB --> PG
  WRK --> PGB
  API --> RD
  WRK --> RD
  API --> S3
  WRK --> S3
  PG -. "streaming" .-> PGR
  PG -. "WAL + dump" .-> BK
  API -. "/metrics" .-> PROM
  KUMA -.-> RP
```

---

## 3. Dónde se aloja cada componente

| # | Componente | Capa | Alojamiento | Fase | Justificación | Disparador de activación |
|---|---|---|---|---|---|---|
| 1 | DNS, proxy de borde, WAF, DDoS | 1 | **Cloudflare (plan gratuito)** o DNS de la OTIC si la política institucional lo exige | 1 | Coste cero, protege el origen y oculta su IP. Solo ve tráfico TLS; no almacena datos privados (§5). | Antes de publicar la ficha QR en internet (ADR-002 §5). |
| 2 | CDN de estáticos y páginas públicas | 1 | Cloudflare Cache | 2 | Descarga a Node del servicio de `/_next/static/*` (hash inmutable). | Pase a producción. |
| 3 | Workers / Pages | 1 | **No se usan** | — | El backend no es compatible y no hay contenido que lo justifique. | Solo si aparece una función stateless pública (p. ej. redirección de QR) que convenga en el borde. |
| 4 | Proxy inverso + TLS 1.3 | 2 | Contenedor Caddy o Nginx en el nodo OTIC | 1 | Único punto de entrada; aplica `trust proxy`, límites de cuerpo, timeouts y cabeceras. | Inmediato. |
| 5 | `sgl-web` (Next.js standalone) | 3 | Contenedor en nodo OTIC | 1 | Renderiza páginas autenticadas con cookies; requiere Node. | — |
| 6 | `sgl-api` (NestJS) | 3 | Contenedor en nodo OTIC, 1 réplica → N | 1 / 4 | Runtime tradicional; acceso TCP a PG y Redis. | 2ª réplica cuando CPU sostenida > 70 % o p95 > umbral RNF-REN. |
| 7 | WebSocket (RNF-REN-07) | 3 | Dentro de `sgl-api` con adaptador Redis (`@socket.io/redis-adapter` o equivalente) | 3 | Evita un servicio extra; Redis sincroniza réplicas. | Cuando se implemente el primer RF en tiempo real. |
| 8 | `sgl-worker` (BullMQ) | 3 | Misma imagen que la API, otro `CMD` | 3 | RNF-FIA-02: trabajos fuera de la petición, reintentos, cola de fallidos. | Primer RF con notificaciones, reportes o tareas programadas. |
| 9 | PostgreSQL 16 | 4 | Contenedor con volumen en disco dedicado del nodo OTIC (o VM dedicada) | 1 | Fuente de verdad; soberanía de datos. | — |
| 10 | PgBouncer (modo *transaction*) | 4 | Contenedor junto a PG | 4 | Con N réplicas × pool 10 se agotan conexiones. | > 2 réplicas de API/worker o `numbackends` > 70 % de `max_connections`. |
| 11 | Réplica de PostgreSQL | 4 | Nodo B OTIC (streaming) | 6 | Failover y lecturas analíticas (M4). | RNF-FIA-01 confirmado por la OTIC por encima del 99 % o RTO < 1 h. |
| 12 | Redis 7 con AOF (`appendfsync everysec`) | 4 | Contenedor en nodo OTIC | 1 | RNF-FIA-04 (Firme). | Inmediato. |
| 13 | Redis Sentinel | 4 | Nodos A y B | 6 | HA de colas y sesiones. | Junto con la réplica de PG. |
| 14 | Almacenamiento de objetos | 4 | **MinIO on-prem (API S3)**; alternativa R2 solo para contenido público | 3 | RNF-SEG-04: fuera de la raíz web, URL firmadas ≤ 15 min. Usar la API S3 permite migrar sin reescribir. | Primer RF con adjuntos (RF-020). |
| 15 | Colas gestionadas (Cloudflare Queues, SQS) | 4 | **No se usan** | — | El consumidor es Node en el servidor; BullMQ sobre Redis ya está decidido (RNF-FIA-02). | — |
| 16 | Hyperdrive | 4 | **No aplica** | — | Solo acelera conexiones desde Workers a PG; no hay Workers que consulten la base. | Solo si se adopta el punto 3 con acceso a datos. |
| 17 | Métricas, logs, alertas, sonda externa | 5 | Contenedores en nodo OTIC (Prometheus, Grafana, Loki, Alertmanager); Uptime Kuma **fuera** del nodo vigilado | 5 | RNF-FIA-01 exige medir `/health/ready` cada minuto. | Antes de la UAT de F5. |
| 18 | Respaldos | 6 (continuidad) | `pg_dump` + `pgBackRest` hacia un segundo servidor OTIC o almacenamiento S3-compatible **cifrado en cliente** | 1 | RNF-FIA-03: RPO ≤ 24 h, RTO ≤ 4 h, copia fuera del servidor. | Inmediato. |
| 19 | Gestión de secretos | 6 | Docker secrets (Compose) o SOPS + age en el servidor | 1 | Retirar secretos en claro de `.env` y del entorno de los procesos. | Inmediato. |

---

## 4. Jerarquía de caché de 4 niveles

`Navegador → CDN → Redis → PostgreSQL`. Cada nivel solo guarda lo que su alcance permite.

| Nivel | Qué se guarda | Qué **nunca** se guarda | Política | Invalidación |
|---|---|---|---|---|
| **N1 · Navegador** | `/_next/static/*` y `/brand/*`; respuestas autenticadas solo en memoria del cliente (estado de React). | Respuestas de API con datos personales en caché HTTP persistente. | Estáticos: `Cache-Control: public, max-age=31536000, immutable`. HTML autenticado y API privada: `Cache-Control: private, no-store`. | Nombre con hash del build. |
| **N2 · CDN (compartida)** | Estáticos con hash, landing pública y, solo si se verifica RNF-SEG-05, la ficha QR pública (`/api/v1/assets/public/qr/*`). | Cualquier ruta con `Cookie` o `Authorization`; `/api/v1/*` salvo la lista blanca; páginas de `(dashboard)` y `(auth)`. | Estáticos: 1 año. Ficha QR: `public, s-maxage=60, stale-while-revalidate=30`. Regla de bypass si hay cookie de sesión. | Purga por URL al cambiar un activo (Fase 2) o TTL corto. |
| **N3 · Redis (privada del servidor)** | Catálogos (facultades, escuelas, roles, tipos de bien), consultas frecuentes de RNF-REN-10, contadores de rate limit, claves de idempotencia, lista de sesiones revocadas, colas BullMQ. | Datos que solo existen en Redis (salvo colas con AOF). | *Cache-aside*, TTL ≤ 60 s (RNF-REN-10). Claves con prefijo por ámbito: `sgl:{ambito}:{recurso}:{id}`; las que dependen del usuario incluyen `u:{usuarioId}`. `maxmemory` + `volatile-lru` (las colas no llevan TTL y no se expulsan). | Borrado de clave tras el `COMMIT` en PostgreSQL. |
| **N4 · PostgreSQL** | Todo dato de negocio, auditoría append-only, configuración. | — | Índices según RNF-MAN-01; `shared_buffers` ≈ 25 % de la RAM asignada. | — (fuente de verdad). |

---

## 5. Reglas de privacidad de caché (obligatorias)

1. **C-01.** Ninguna respuesta que dependa de la identidad, el rol o el ámbito del usuario se guarda en N2 (CDN) ni en caché HTTP compartida. La API añade `Cache-Control: private, no-store` por defecto a todo `/api/v1/*`; solo la lista blanca pública lo sobrescribe.
2. **C-02.** La CDN aplica *bypass* cuando la petición lleva `Cookie` de sesión o `Authorization`, aunque la ruta esté en la lista blanca.
3. **C-03.** La ficha QR pública solo se cachea en N2 si su DTO (`PublicAssetSummaryDto`) pasa la prueba de contrato de RNF-SEG-05: sin nombres, DNI, IP, costos ni responsables.
4. **C-04.** En Redis, una clave con datos de un usuario o laboratorio incluye ese identificador en el nombre; nunca se comparte una entrada entre ámbitos distintos.
5. **C-05.** Cuando exista multi-tenant (`docs/architecture/06-*`), toda clave de Redis y toda ruta de objetos lleva el prefijo `t:{tenantId}`, y la CDN separa por host (subdominio por universidad).
6. **C-06.** Redis no sustituye a PostgreSQL: una lectura que falla en Redis cae a PostgreSQL; una escritura se confirma primero en PostgreSQL y luego invalida Redis.
7. **C-07.** Los adjuntos privados se sirven con URL firmadas de MinIO (≤ 15 min) y `Cache-Control: private, no-store`; nunca a través de la CDN.
8. **C-08.** El borde (Cloudflare) no recibe credenciales de base de datos, de Redis ni de MinIO.

---

## 6. Qué va en Edge y qué en servidor (resumen de la decisión híbrida)

| Edge (Cloudflare, gratuito) | Servidor OTIC (Docker Compose) |
|---|---|
| DNS, TLS de borde, WAF, DDoS, ocultar la IP de origen | Proxy inverso con TLS al origen |
| Caché de estáticos inmutables y páginas públicas | Next.js con sesiones, NestJS, WebSocket, workers BullMQ |
| Rate limiting grueso por IP (regla gratuita) | Rate limiting fino por usuario en Redis |
| — | PostgreSQL (verdad), Redis (caché/colas/coordinación), MinIO (objetos privados) |
| — | Observabilidad y respaldos |

**Alternativa sin proveedor externo** (si la OTIC prohíbe proxies de terceros): DNS institucional, Nginx con `proxy_cache` para estáticos y `limit_req` para rate limit. Se pierde la mitigación DDoS de borde; el resto de la arquitectura no cambia.

---

## 7. Topología por fases

| Hito | Nodos | Servicios |
|---|---|---|
| Fases 1–3 | 1 nodo OTIC (4 vCPU / 8 GB) + destino de respaldo externo | proxy, web, api, (worker), postgres, redis, (minio) |
| Fase 4 | 1 nodo, más réplicas de contenedor | + PgBouncer, api ×2, worker ×2 |
| Fase 5 | 1 nodo + sonda externa | + Prometheus, Grafana, Loki, Alertmanager; Uptime Kuma fuera del nodo |
| Fase 6 | 2 nodos OTIC (A activo, B en espera caliente) | + réplica PG en streaming, Redis Sentinel, IP flotante (keepalived) |

Presupuesto de memoria orientativo para un nodo de 8 GB (Fases 1–3): PostgreSQL 2 GB, Redis 512 MB, API 768 MB, web 512 MB, worker 512 MB, MinIO 512 MB, proxy 128 MB, resto para el SO y la caché de páginas. `INFERIDO` de ADR-002 §5; se ajusta con métricas de Fase 5.
