# SGL-UNSCH — Brechas y hoja de ruta de infraestructura (Gap Roadmap)

**Identificador:** SGL-UNSCH-INFRA-GAP-001
**Versión:** 1.1.0
**Fecha:** 7 de diciembre de 2026
**Desde:** [`INFRA_AS_IS.md`](./INFRA_AS_IS.md) · **Hacia:** [`INFRA_TO_BE.md`](./INFRA_TO_BE.md) · **Línea base:** [`infra-baseline.json`](./infra-baseline.json)

> Orden obligatorio: **1. Fundamentos → 2. Rendimiento → 3. Procesamiento → 4. Escalabilidad → 5. Observabilidad → 6. Alta Disponibilidad.**
> No se pasa a la Fase 3 ni posteriores sin cerrar las Fases 1 y 2. Cada fase tiene criterio de salida verificable.
> Este documento **no modifica código**: cada tarea se ejecutará en su propio PR hacia `dev` (política de ramas de `AGENTS.md` §4).

---

## Matriz de brechas

| ID | Brecha | Estado AS-IS | RNF / riesgo | Fase |
|---|---|---|---|---|
| G-01 | Respaldos automáticos con copia externa y restauración probada | `AUSENTE` | RNF-FIA-03, R-01 | 1 |
| G-02 | Redis con AOF y `maxmemory` | `AUSENTE` | RNF-FIA-04, R-02 | 1 |
| G-03 | Proxy inverso versionado con TLS; API y web sin puertos públicos | `AUSENTE` / `CONFIRMADO` 0.0.0.0 | RNF-SEG-03, R-03, R-04 | 1 |
| G-04 | `trust proxy` en Express | `AUSENTE` | R-05 | 1 |
| G-05 | Contenedores no root, límites de recursos, `read_only` | `AUSENTE` | R-06 | 1 |
| G-06 | `docker build` de ambas imágenes + escaneo (Trivy) en CI | `AUSENTE` | R-07 | 1 |
| G-07 | Gestión de secretos (Docker secrets o SOPS) | `AUSENTE` | RNF-SEG-02 | 1 |
| G-08 | Seeds institucionales en el arranque de un entorno nuevo | `AUSENTE` | R-11 | 1 |
| G-09 | Privilegios WORM en `auditoria_eventos` (`REVOKE UPDATE, DELETE`) | `NO IDENTIFICADO` | RNF-INT-04 | 1 |
| G-10 | Política `Cache-Control` explícita (web y API) | `NO IDENTIFICADO` | §5 TO-BE | 2 |
| G-11 | CDN / borde con reglas de bypass | `AUSENTE` | RNF-REN-08 | 2 |
| G-12 | Caché *cache-aside* en Redis con invalidación | `AUSENTE` | RNF-REN-10 | 2 |
| G-13 | Throttler con almacenamiento en Redis | `CONFIRMADO` en memoria | R-08 | 2 |
| G-14 | Línea base de carga (k6) | `AUSENTE` | RNF-REN-01..03, 09 | 2 |
| G-15 | Worker BullMQ separado con DLQ | `AUSENTE` | RNF-FIA-02 | 3 |
| G-16 | Almacenamiento de objetos con URL firmadas | `AUSENTE` | RNF-SEG-04 | 3 |
| G-17 | WebSocket con adaptador Redis | `AUSENTE` | RNF-REN-07 | 3 |
| G-18 | PgBouncer y réplicas de API | `AUSENTE` | RNF-REN-09, CB-02 | 4 |
| G-19 | Aislamiento multi-tenant (`tenant_id` + RLS) | `AUSENTE` | doc 06 | 4 (condicional) |
| G-20 | Métricas, logs centralizados, alertas, sonda externa | `AUSENTE` | RNF-FIA-01, R-09 | 5 |
| G-21 | Réplica de PG, Redis Sentinel, segundo nodo, PITR | `AUSENTE` | R-10 | 6 |
| G-22 | Pipeline de despliegue (CD) con smoke test | `AUSENTE` | — | 1 (manual guiado) → 4 (automático) |

---

## Fase 1 — Fundamentos (seguridad mínima y recuperabilidad)

**Objetivo:** que un fallo del servidor no pierda datos y que el único punto de entrada sea TLS.
**Coste:** 0 (software libre en el servidor existente) + almacenamiento de respaldo externo.

| # | Tarea | Ubicación del cambio (PR futuro) | Brecha |
|---|---|---|---|
| 1.1 | Script `pg_dump -Fc` diario 02:00 (UTC-5) con `zstd`, cifrado (`age`), retención 7 diarios / 4 semanales / 6 mensuales, copia local en volumen separado y copia externa cuando exista destino (estándar 3-2-1, TO-BE §8.4). | `infra/backup/` + cron/systemd timer | G-01 |
| 1.2 | Simulacro de restauración documentado (medir RTO real) y prueba mensual automatizada sobre una base efímera. | `infra/backup/restore-test.sh`, runbook | G-01 |
| 1.3 | Redis: `--appendonly yes --appendfsync everysec --maxmemory 384mb --maxmemory-policy volatile-lru`. | `infra/docker/docker-compose.yml` | G-02 |
| 1.4 | Servicio `sgl-proxy` (Caddy o Nginx) en 80/443; quitar `ports` de `sgl-api` y `sgl-web` (solo `expose`). | `infra/proxy/`, compose | G-03 |
| 1.5 | `app.set('trust proxy', 1)` (un salto) para que throttler y logs vean la IP real. | `apps/api/src/app.setup.ts` | G-04 |
| 1.6 | `USER node` en ambos Dockerfiles; `mem_limit`/`cpus`, `read_only: true` + `tmpfs` donde aplique; `security_opt: no-new-privileges`. | `infra/docker/*` | G-05 |
| 1.7 | Job de CI `imagenes`: `docker build` de api y web + `trivy image --severity HIGH,CRITICAL --exit-code 1`. | `.github/workflows/ci.yml` | G-06 |
| 1.8 | Secretos vía `secrets:` de Compose (`/run/secrets/*`) o SOPS+age; la API lee `*_FILE`. | compose + `env.schema.ts` | G-07 |
| 1.9 | `db:seed` idempotente (`ON CONFLICT DO NOTHING`) y paso en el runbook de alta de entorno. | `scripts/`, `database/seeds/` | G-08 |
| 1.10 | Migración nueva: rol de aplicación sin `UPDATE`/`DELETE` sobre `auditoria_eventos`. | `database/migrations/002_*.sql` | G-09 |
| 1.11 | Runbook de despliegue manual: `git pull` en etiqueta, `docker compose build`, `db:migrate`, `up -d`, verificación de `/health/ready`. | `docs/deployment/` | G-22 |

**Criterio de salida:** restauración probada con RTO medido ≤ 4 h; `nmap` desde fuera muestra solo 443 (y 80 → 301); Redis reinicia sin perder claves; CI construye y escanea imágenes en verde.

## Fase 2 — Rendimiento (caché de 4 niveles y línea base)

**Objetivo:** cumplir RNF-REN con medición, sin añadir servidores.
**Coste:** 0 (Cloudflare plan Free sobre dominio propio de pruebas, o Nginx `proxy_cache`).

| # | Tarea | Brecha |
|---|---|---|
| 2.1 | Interceptor global en la API: `Cache-Control: private, no-store` por defecto; decorador `@PublicCache(ttl)` solo para la lista blanca. | G-10 |
| 2.2 | `headers()` en `next.config.ts`: `immutable` para `/_next/static/*`; `no-store` para `(dashboard)` y `(auth)`. | G-10 |
| 2.3 | Dominio propio de pruebas delegado a Cloudflare Free. *Cache Rules* (máx. 10): cachear estáticos; bypass con cookie de sesión o `Authorization`. La única regla de rate limiting del plan, para el login. *Authenticated Origin Pulls* en el proxy. Límite de subida 100 MB y timeout de origen 125 s (TO-BE §8.3). | G-11 |
| 2.4 | `CacheService` (cache-aside) sobre `RedisService` con prefijos de §4 TO-BE, TTL ≤ 60 s, invalidación tras `COMMIT`; primero catálogos institucionales. | G-12 |
| 2.5 | `ThrottlerStorageRedis` para compartir contadores entre réplicas. | G-13 |
| 2.6 | Escenarios k6 para RNF-REN-01/02/03 y prueba sostenida de 30 min (RNF-REN-09) contra un entorno con 10.000 activos sintéticos; resultados en `docs/infraestructura/`. | G-14 |
| 2.7 | Revisar `EXPLAIN ANALYZE` de los listados y añadir índices faltantes (RNF-MAN-01). | G-14 |

**Criterio de salida:** p95 dentro de umbrales con 100 usuarios virtuales; tasa de aciertos de CDN en estáticos > 90 %; prueba automatizada de que ninguna ruta autenticada devuelve `Cache-Control: public`.

## Fase 3 — Procesamiento (asíncrono, objetos y tiempo real)

| # | Tarea | Disparador | Brecha |
|---|---|---|---|
| 3.1 | BullMQ: colas `notificaciones`, `reportes`, `programadas`; 3 reintentos con espera exponencial; cola de fallidos; servicio `sgl-worker` con la misma imagen. | Primer RF con trabajo diferido (RF-028, RF-044). | G-15 |
| 3.2 | MinIO con buckets privados, cifrado en reposo, URL firmadas ≤ 15 min, validación MIME real y tamaño máximo. | RF-020 (adjuntos). | G-16 |
| 3.3 | Gateway WebSocket en `sgl-api` con adaptador Redis; proxy con `Upgrade` en `/ws`. | Primer RF en tiempo real. | G-17 |
| 3.4 | Patrón *outbox* en PostgreSQL para eventos que deben llegar a la cola sin perderse si Redis cae. | Con 3.1. | G-15 |

**Criterio de salida:** prueba de integración que reinicia el worker con trabajos pendientes y pierde 0 (RNF-FIA-02).

## Fase 4 — Escalabilidad (horizontal en el mismo nodo)

| # | Tarea | Disparador | Brecha |
|---|---|---|---|
| 4.1 | `sgl-api` y `sgl-worker` con 2 réplicas detrás del proxy (balanceo round-robin, health activo). | CPU de la API > 70 % sostenido 15 min o p95 fuera de umbral. | G-18 |
| 4.2 | PgBouncer en modo *transaction*; ajustar `max` del pool por réplica. | > 2 réplicas o conexiones > 70 % de `max_connections`. | G-18 |
| 4.3 | Registro de imágenes (GHCR privado) y CD por etiqueta con aprobación manual y smoke test de `/health/ready`. | Más de 1 despliegue por semana. | G-22 |
| 4.4 | Multi-tenant lógico (`tenant_id`, RLS en PostgreSQL, prefijos `t:{tenantId}` en Redis y MinIO). | Solo si se aprueba la comercialización (doc 06). | G-19 |

**Criterio de salida:** prueba k6 al doble de RNF-REN-09 sin superar umbrales; cero sesiones perdidas al reiniciar una réplica.

## Fase 5 — Observabilidad

| # | Tarea | Brecha |
|---|---|---|
| 5.1 | `prom-client` en API y worker (`/metrics` solo en red interna): latencia HTTP por ruta, errores, profundidad de colas, aciertos de caché. Exporters de PostgreSQL, Redis y nodo. | G-20 |
| 5.2 | Loki + Promtail recogiendo stdout de contenedores (pino JSON ya listo, con `correlation-id`). | G-20 |
| 5.3 | Uptime Kuma **fuera del nodo vigilado** consultando `/health/ready` cada minuto; informe mensual de disponibilidad en horario académico (RNF-FIA-01). | G-20 |
| 5.4 | Alertmanager: `/health/ready` caído > 2 min, p95 > umbral 10 min, disco > 80 %, respaldo no ejecutado en 26 h, cola de fallidos > 0. | G-20 |
| 5.5 | OpenTelemetry (trazas) solo si hay más de un proceso que diagnosticar. | G-20 |

**Criterio de salida:** tablero con los RNF-REN y RNF-FIA; una alerta de prueba llega al canal de la OTIC.

> Nota: las Fases 1–4 ya usan las sondas y logs `CONFIRMADO` del AS-IS. La Fase 5 se puede adelantar en paralelo a la 3 si la UAT de F5 lo necesita, pero nunca antes de cerrar la Fase 1.

## Fase 6 — Alta disponibilidad y recuperación ante desastres

| # | Tarea | Disparador |
|---|---|---|
| 6.1 | Nodo B OTIC con réplica de PostgreSQL en streaming y `pgBackRest` con archivado WAL (PITR, RPO de minutos). | La OTIC confirma un objetivo > 99 % o RPO < 24 h. |
| 6.2 | Redis Sentinel (3 votantes) para colas y sesiones. | Con 6.1. |
| 6.3 | IP flotante (keepalived) o failover en el borde (Cloudflare Load Balancing, de pago) entre nodos A y B. | Con 6.1. |
| 6.4 | Plan DR documentado y simulacro semestral de pérdida total del nodo A. | Con 6.1. |

**Criterio de salida:** failover controlado < 5 min sin pérdida de transacciones confirmadas; simulacro DR dentro del RTO acordado.

---

## Checklist priorizado para ejecutar primero (Fases 1 y 2)

**Fase 1 — hacer en este orden**

- [ ] **P1** Respaldo diario cifrado con copia externa (1.1) y **un** simulacro de restauración (1.2).
- [ ] **P2** Redis con AOF y `maxmemory` (1.3).
- [ ] **P3** Proxy inverso con TLS y retirar puertos públicos de API/web (1.4) + `trust proxy` (1.5).
- [ ] **P4** Contenedores no root y con límites (1.6).
- [ ] **P5** Build y escaneo de imágenes en CI (1.7).
- [ ] **P6** Secretos fuera de `.env` en claro (1.8).
- [ ] **P7** Seeds idempotentes (1.9), privilegios WORM de auditoría (1.10) y runbook de despliegue (1.11).

**Fase 2 — después de cerrar la Fase 1**

- [ ] **P8** `Cache-Control` explícito en API y web con prueba automatizada de privacidad (2.1, 2.2).
- [ ] **P9** Borde/CDN con reglas de bypass por cookie y Authorization (2.3).
- [ ] **P10** Cache-aside en Redis para catálogos (2.4) y throttler en Redis (2.5).
- [ ] **P11** Línea base k6 e índices (2.6, 2.7) para decidir con datos si hace falta la Fase 4.

---

## Decisiones y supuestos provisionales

La propuesta no tiene aprobación de la UNSCH ni acceso a la OTIC. Cada decisión se resolvió con un estándar (detalle en [`INFRA_TO_BE.md`](./INFRA_TO_BE.md) §8) que se valida o adapta cuando la OTIC responda.

| ID | Decisión | Supuesto adoptado | Estado | Se valida con | Afecta |
|---|---|---|---|---|---|
| D-12 | Capacidad real del servidor | 1 nodo, 4 vCPU / 8 GB / 100 GB SSD, Docker Compose | PROVISIONAL | OTIC + prueba k6 (2.6) | Fases 1, 4, 6 |
| DP-02 | Adjuntos y firmas | MinIO (API S3), buckets privados, URL firmadas ≤ 15 min; firmas SVG/PNG como objeto | PROVISIONAL, adaptable | OTIC (almacenamiento disponible) | Fase 3.2 |
| D-INF-01 | Proxy de borde | Cloudflare plan Free sobre **dominio propio de pruebas**; dominio oficial como paso futuro | ADOPTADO para la propuesta | Revisión de límites del plan antes de cada fase | Fases 1, 2.3 |
| D-INF-02 | Destino del respaldo externo | Estándar 3-2-1, cifrado en cliente, inmutable; destino **sin definir** | PROVISIONAL, pendiente | OTIC o presupuesto | Fase 1.1 |

### Pasos futuros al aprobarse el proyecto

1. Presentar a la OTIC el perfil de §8.1 como requisito mínimo, con los resultados de k6.
2. Elegir el dominio oficial y decidir con la OTIC si se delega a Cloudflare o se usa la alternativa sin terceros (TO-BE §6).
3. Elegir el destino externo del respaldo y completar la regla "1 fuera del sitio".
4. Confirmar o reemplazar MinIO por el almacenamiento S3-compatible institucional.

---

## Verificación de esta entrega

`autopilot infra verificar --strict` no existe en el entorno (`AUSENTE`). Se ejecutó una verificación equivalente con las mismas reglas de aceptación:

1. Existen los 4 entregables y `infra-baseline.json` es JSON válido.
2. Cada tabla de inventario de `INFRA_AS_IS.md` usa una de las 4 etiquetas.
3. `INFRA_TO_BE.md` contiene diagrama Mermaid, tabla de alojamiento, jerarquía de 4 niveles y reglas de privacidad de caché.
4. Este roadmap contiene las Fases 1 a 6 en orden.
5. Ningún documento contiene secretos (gitleaks con la configuración del repositorio y búsqueda de patrones de credenciales e IPs privadas).
6. `git status` muestra cambios solo en `docs/infraestructura/`.

El resultado se adjunta en la descripción del PR.
