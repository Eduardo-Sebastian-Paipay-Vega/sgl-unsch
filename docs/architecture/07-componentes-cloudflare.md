# 07 — Componentes de la plataforma (Cloudflare + servicios externos)

| Campo | Valor |
| :--- | :--- |
| Fecha | 2026-12-13 |
| Alcance | Inventario de cada componente de infraestructura: qué hace, dónde está configurado, costo y límites |
| Contexto | ADR-004 (plataforma Cloudflare), **[ADR-006](adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)** (arquitectura multi-modular distribuida) y runbook [`docs/deployment/cloudflare-staging.md`](../deployment/cloudflare-staging.md) |
| Decisión vigente | **Arquitectura objetivo (`ADR-006` / `CHG-0012`):** plataforma 100 % Cloudflare + Neon PostgreSQL RLS en arquitectura multi-modular (`packages/<modulo>-core` + 6 Workers de dominio). `apps/api` (Container/NestJS) permanece como origen transitorio *Strangler Fig* hasta completar las olas `O1–O6` (`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`). D-CF-03 deja abierta la topología de producción. |

> Las cifras de capa gratuita son las publicadas por cada proveedor en diciembre de 2026. Cambian con frecuencia: comprobar en sus páginas de precios antes de decidir.

---

## 1. Componentes desplegados en Cloudflare

Nombres con sufijo `-staging`; el script `scripts/deploy-cloudflare.mjs` los renombra a `-production` al desplegar `main`.

| Componente | Configuración | Función en SGL-UNSCH | Plan gratuito |
| :--- | :--- | :--- | :--- |
| **Web (Next.js con OpenNext)** — `sgl-unsch-web-opennext-*` | `apps/web/wrangler.jsonc` | Sirve el landing, `/login`, el dashboard y las páginas de estado. Se publica en el *Custom Domain* `CF_WEB_HOSTNAME` (`paipay.org`) | Sí. **Límite: 3 MB comprimidos por Worker** (10 MB en Paid). Pendiente medir el bundle en el primer despliegue |
| **Edge Gateway** — `sgl-unsch-edge-gateway-*` | `infra/cloudflare/edge-gateway/wrangler.jsonc` | Puerta de entrada de `/api/v1/*`: autentica, enruta a los Workers de dominio y, para rutas aún no migradas, reenvía a la API NestJS (`ORIGIN_API_SERVICE` o `ORIGIN_API_URL`) | Sí (100 000 peticiones/día para todos los Workers) |
| **Durable Object `SessionDO`** | En el Edge Gateway | Sesiones de usuario, revocación e intentos de login. **Reemplaza a Redis** cuando la API tiene `SESSION_DO_BASE_URL` + `EDGE_INTERNAL_SECRET` | Sí (almacenamiento SQLite; 5 GB totales en Free) |
| **Durable Object `LabRoomDO`** | En el Edge Gateway | Estado consistente por sala de laboratorio (ocupación, reservas concurrentes) | Sí |
| **Workers de dominio** — `identity`, `assets`, `support`, `academic`, `analytics`, `integrity` | `infra/cloudflare/workers/*/wrangler.jsonc` | Lógica de cada módulo (M1–M6) ejecutada en el borde, contra la base por Hyperdrive | Sí |
| **Workflows** — `sgl-unsch-workflows-*` | `infra/cloudflare/workflows/wrangler.jsonc` | Procesos de varios pasos con reintentos: importación por bloques (`CHUNK_IMPORTER`) y expediente de acreditación (`DOSSIER_COLLECTOR`) | Sí |
| **Hyperdrive** | Binding en Gateway, Workers y Workflows (`CF_HYPERDRIVE_ID`) | Mantiene conexiones abiertas a PostgreSQL para que cada petición no abra una nueva; puede cachear lecturas | Sí (100 000 consultas/día) |
| **KV** — `sgl-unsch-config-*` | Binding en Gateway, `identity`, `assets`, `analytics` (`CF_CONFIG_KV_ID`) | Configuración y catálogos de lectura frecuente (consistencia eventual) | Sí |
| **R2** — `sgl-unsch-evidencias-*` | Binding en Gateway y Workflows | Evidencias y archivos (fotos de incidencias, documentos de acreditación), con URLs firmadas (`R2_SIGNING_SECRET`) | Sí (capa gratuita de almacenamiento y operaciones) |
| **Queues** — `sgl-unsch-domain-events-*` | Productor en Gateway e `integrity`; consumidor en Workflows | Eventos de dominio asíncronos (auditoría, notificaciones) | Sí (10 000 operaciones/día) |
| **Analytics Engine** — `sgl_unsch_edge_metrics_*` | Binding en el Gateway | Métricas de uso y latencia del borde | Sí |
| **Turnstile** — widget «SGL-UNSCH paipay.org» | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, `TURNSTILE_HOSTNAMES` | Anti-bots en `/login` (RF-001) | Sí |
| **DNS / zona `paipay.org`** | Panel de Cloudflare | Dominio, certificado TLS y CDN | Sí |
| **API Container** — `sgl-unsch-api-container-*` (`ApiContainer`) | `infra/cloudflare/api-container/wrangler.jsonc` | API NestJS completa (`apps/api`) dentro de Cloudflare. Hoy el controlador Container pasa `DATABASE_URL` al proceso NestJS; para Neon se conectaría directamente por red saliente. El binding Hyperdrive está disponible a Workers, no directamente dentro del proceso Container con el cableado actual | Requiere **Workers Paid (US$5/mes)** y coste de Containers según uso/cuota; no se activa en el plan Free |

> **CHG-0008 (PROPOSED):** `sgl-unsch-notifications-worker-staging` (cola de correos, cron diario, Email Service) y `sgl-unsch-evidence-pdf-worker-staging` (Browser Rendering). No desplegados todavía.

## 2. Servicios fuera de Cloudflare

| Servicio | Función | Costo | Estado |
| :--- | :--- | :--- | :--- |
| **Neon (PostgreSQL)** | Base de datos del entorno alternativo CHG-0006. NestJS conecta directamente con `DATABASE_URL`; Cloudflare Workers conservan su Hyperdrive independiente para staging | Plan y límites por confirmar en el panel | **Pendiente**: confirmar proyecto `sgl-unsch-prod`, región São Paulo (`aws-sa-east-1`), aplicar migraciones y configurar `DATABASE_URL` en Render |
| **Render (API NestJS)** | Servicio web externo del entorno alternativo CHG-0006. El Gateway Cloudflare reenvía rutas no atendidas por Workers a `ORIGIN_API_URL`; NestJS accede a SessionDO por el hostname público del Gateway | Free para pruebas; plan básico verificado: US$7/mes, 0.5 CPU / 512 MB. Free duerme tras 15 min sin tráfico entrante y despierta en ~1 min; no recomendado como API de producción interactiva | **Pendiente**: crear servicio desde el repo, definir comando de build/start y variables seguras |
| **PlanetScale Postgres** | **Retirado** (10-dic-2026): sustituido por Neon en staging y producción | — | El Hyperdrive `sgl-unsch-db-production` aún apunta a PlanetScale; reemplazar `CF_HYPERDRIVE_ID` y `APP_DATABASE_URL` por los de Neon y no borrar recursos sin autorización |
| ~~Upstash Redis~~ | Sesiones y caché de la API | Free (256 MB, 500 000 comandos/mes) | **A retirar**: las sesiones pasan a `SessionDO`; la caché es opcional |

## 3. Redis: por qué se puede retirar en el entorno alternativo CHG-0006

La API usaba Redis para tres cosas (`apps/api/src`):

1. **Sesiones e intentos de login** (`infrastructure/session/session-store.service.ts`): ya tiene un modo `durable-object` que se activa con `SESSION_DO_BASE_URL` + `EDGE_INTERNAL_SECRET`. El guard de sesión usa ese almacén cuando existe.
2. **Caché de analítica y categorías de activos** (`analytics.service.ts`, `assets.service.ts`): es opcional; sin Redis se consulta la base.
3. **Sonda de salud** (`modules/health/health.service.ts`): con sesiones en Durable Objects, `redis: not_configured` ya no marca la API como degradada.

Cambios del 2026-12-10: `env.schema.ts` deja de exigir `REDIS_URL` en producción cuando las sesiones van a Durable Objects; `deploy-cloudflare.mjs` solo exige `APP_REDIS_URL` si no hay `APP_SESSION_DO_BASE_URL` (variable del environment de GitHub); `ApiContainer` la pasa a NestJS solo cuando existe. Pruebas API: `test/unit/env.schema.spec.ts` y `test/unit/health.service.spec.ts`. El despliegue canónico en Cloudflare sigue las decisiones ADR-004/D-CF-01; no se declara Redis retirado para staging hasta que D-CF-01 se cierre.

### PostgreSQL para Workers vs. API Container

Hyperdrive acepta Neon PostgreSQL oficialmente y puede conectarlo a los Workers de dominio y Workflows. D1 usa SQLite y no es intercambiable con el esquema actual (PostgreSQL, RLS forzado, extensiones y funciones). NestJS en el API Container, sin embargo, ejecuta `pg` dentro de Linux: `ApiContainer` no recibe un binding Hyperdrive en el código/configuración actual y requiere `DATABASE_URL`. La vía compatible es conexión directa saliente a Neon o PlanetScale. Cloudflare documenta que Containers accede a bindings mediante `interceptOutboundHttp` y un WorkerEntrypoint HTTP; ese proxy no convierte automáticamente Hyperdrive en un socket PostgreSQL para el driver `pg`. Por tanto, usar Neon con los Workers vía Hyperdrive y NestJS Container vía conexión directa es técnicamente posible, pero implica dos rutas/pools a la misma base. La compatibilidad de funciones/extensiones y el tamaño del pool del rol de Neon deben validarse antes de decidir.

### Topología del entorno alternativo

```text
Navegador → Cloudflare Web/Gateway → Render (NestJS) → Neon PostgreSQL
                                  └→ SessionDO (Durable Object del Gateway)
```

`ORIGIN_API_URL` debe ser la URL pública HTTPS del servicio Render, sin secretos en URL. Render necesita `SESSION_DO_BASE_URL` apuntando a un hostname HTTPS público separado del Gateway (por ejemplo `https://api.paipay.org`) y el mismo `EDGE_INTERNAL_SECRET` configurado como secreto en ambos servicios. El script añade ese Custom Domain desde `CF_API_HOSTNAME`. El dominio web no sirve para este propósito: OpenNext no reenvía `/internal/session-do/*` al Gateway. Las credenciales de Neon se cargan como `DATABASE_URL` únicamente en el panel de Render y en el entorno protegido usado por migraciones. No usar enlaces de conexión en chat, archivos versionados ni logs. El Gateway reenvía la ruta `/internal/session-do/*` preservando cabeceras, por lo que ese endpoint se autentica con `X-Edge-Secret`.

## 4. Costo mensual por escenario

| Escenario | Cloudflare | Base de datos | Redis | API | Total |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Staging Cloudflare (ADR-004) | Workers Paid US$5/mes más uso adicional; Containers no está en Free | Neon (rama de staging) + Hyperdrive | D-CF-01 abierto | Containers con cuota incluida inicial y cobro por uso adicional según recursos | Pendiente |
| Entorno alternativo temporal (CHG-0006) | Workers/Gateway Cloudflare | Neon según plan elegido | — con SessionDO | Render Free para pruebas; desde US$7/mes para no dormir | Pendiente |
| Producción (`paipay.org`) | Cloudflare (ADR-004) | Neon (endpoint directo) + Hyperdrive | Redis configurado (D-CF-01) | Containers | No estimado |

## 5. Recomendación para un futuro módulo de matrículas

No existe ningún RF de matrículas en las 89 fichas; antes de construir se debe especificar con `make-rf`. Si se trata de inscripción a prácticas o turnos de laboratorio, las piezas de Cloudflare recomendadas son:

| Necesidad | Componente | Motivo |
| :--- | :--- | :--- |
| Evitar sobreventa del último cupo | **Durable Objects** (uno por sección o turno, como `LabRoomDO`) | Procesan una petición a la vez por objeto: consistencia fuerte sin bloqueos en la base |
| Trámite de varios pasos (validar requisitos → reservar → confirmar → liberar si vence) | **Workflows** | Reanuda el proceso donde falló y permite esperas largas |
| Confirmaciones y correos | **Queues** | Trabajo en segundo plano sin hacer esperar al alumno |
| Picos de tráfico y bots | **Turnstile** + reglas de *rate limiting* | Protección en el borde |
| Datos de lectura masiva (catálogo de cursos, horarios) | **KV** + caché del CDN | Lectura en milisegundos desde el nodo más cercano |
| Cupos en tiempo real | **Durable Objects con WebSockets** | Notifica al instante a todos los conectados |

## 6. Pendientes

1. **CHG-0006 (temporal):** confirmar creación del proyecto Neon `sgl-unsch-prod` en São Paulo y elegir “Just Postgres for now”; no compartir su connection string en chat.
2. Provisionar rol de app con privilegios mínimos compatibles con RLS; aplicar y verificar migraciones antes de usar datos reales.
3. Crear el servicio Render para `apps/api`, definir `DATABASE_URL`, `JWT_SECRET`, `SESSION_DO_BASE_URL`, `EDGE_INTERNAL_SECRET`, `NODE_ENV`, `PORT` y las demás integraciones realmente usadas; secretos únicamente en el dashboard.
4. Configurar `ORIGIN_API_URL` del Gateway con el hostname Render y probar login, logout, revocación y bloqueo de cuenta usando SessionDO.
5. Mantener staging y su workflow Cloudflare aislados; cerrar D-CF-01 y D-CF-03 mediante decisión explícita antes de convertir esta topología en permanente.
6. Medir el bundle web. No retirar PlanetScale, Upstash ni recursos Cloudflare de otros entornos por esta ficha.
