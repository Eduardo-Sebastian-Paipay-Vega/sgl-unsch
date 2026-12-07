# SGL-UNSCH — Infraestructura actual (AS-IS)

**Identificador:** SGL-UNSCH-INFRA-ASIS-001
**Versión:** 1.1.0
**Fecha de escaneo:** 7 de diciembre de 2026
**Fuente:** rama `dev`, commit `45bb790` (24-nov-2026). Línea base legible por máquina: [`infra-baseline.json`](./infra-baseline.json).
**Contexto:** propuesta / prueba de concepto; sin aprobación de la UNSCH ni acceso al servidor real de la OTIC. Lo que depende de la OTIC queda como `NO IDENTIFICADO` o `INFERIDO`.
**Documentos relacionados:** [`INFRA_TO_BE.md`](./INFRA_TO_BE.md), [`INFRA_GAP_ROADMAP.md`](./INFRA_GAP_ROADMAP.md), ADR-002, ADR-003, `docs/requirements/catalogo-rnf.md`.

---

## 0. Método y etiquetas

| Etiqueta | Significado |
|---|---|
| `CONFIRMADO` | Existe en el repositorio y se citó el archivo que lo prueba. |
| `INFERIDO` | Se deduce de documentación, comentarios o valores por defecto, pero no hay artefacto ejecutable que lo pruebe. |
| `NO IDENTIFICADO` | Podría existir fuera del repositorio (servidor de la OTIC, panel de un proveedor); no hay evidencia. |
| `AUSENTE` | Se buscó explícitamente y no existe. |

**Herramientas solicitadas que no existen en el entorno (`AUSENTE`):**

- `autopilot pt contexto --json`, `autopilot infra escanear --json`, `autopilot infra iniciar` y `autopilot infra verificar --strict`: el binario `autopilot` no está instalado.
- Skills `/infra-as-is-to-be`, `/repo-playbook` y `/backend-architect`: no figuran en `.claude/skills/` ni en `.agents/skills/`.
- `PROJECT_PLAYBOOK.md` y `BACKEND_ARCHITECTURE.md`: no existen. Se usaron como sustitutos `SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md`, `docs/architecture/04-backend.md`, `05-database.md`, ADR-002 y ADR-003.

**Escaneo equivalente realizado:** `package.json` (raíz, `apps/api`, `apps/web`, `packages/contracts`), `pnpm-workspace.yaml`, `infra/docker/{Dockerfile.api,Dockerfile.web,docker-compose.yml}`, `.dockerignore`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, `.gitleaks.toml`, `.env.example` (solo nombres de variables), `database/`, `scripts/run-migrations.mjs`, `apps/api/src/{config,infrastructure,modules/health,app.setup.ts,app.module.ts}`, `apps/web/next.config.ts`, y búsqueda de `wrangler*`, `*.tf`, Helm/K8s, `nginx*` y `Caddyfile`.

**Rama base:** `main` (`dcb7fbb`, 25-oct-2026) está 382 archivos por detrás de `dev` y su último CI falló. `dev` es la rama activa con CI en verde, así que esta fotografía describe `dev`. `CONFIRMADO`.

---

## 1. Fotografía resumida

```mermaid
flowchart TB
  U[Usuarios UNSCH / público QR] -->|HTTP :3000 / :3001 publicados en 0.0.0.0| H
  subgraph H["Servidor OTIC (INFERIDO) · Docker Compose · red bridge sgl-internal-network"]
    WEB["sgl-web<br/>Next.js 15 standalone · root"]
    API["sgl-api<br/>NestJS 10 / Express · root<br/>throttler en memoria"]
    PG[("sgl-postgres<br/>PostgreSQL 16 · 127.0.0.1:5432<br/>volumen postgres_data")]
    RD[("sgl-redis<br/>Redis 7 · 127.0.0.1:6379<br/>sin AOF")]
    WEB -. "navegador llama a la API<br/>(NEXT_PUBLIC_API_URL)" .-> API
    API -->|pg pool max=10| PG
    API -->|ioredis, solo ping| RD
  end
  P["Proxy inverso + TLS<br/>AUSENTE en repo"]:::aus
  CDN["CDN / WAF / Edge<br/>AUSENTE"]:::aus
  BK["Respaldos<br/>AUSENTE"]:::aus
  OBS["Métricas / alertas<br/>AUSENTE"]:::aus
  classDef aus fill:#fde2e2,stroke:#c0392b,color:#7b1d1d
```

| Aspecto | Estado | Valor |
|---|---|---|
| Estilo | `CONFIRMADO` | Monolito modular NestJS + Next.js + PostgreSQL + Redis (ADR-002, aceptado provisionalmente). |
| Hosting | `INFERIDO` | Un servidor de la OTIC con Docker Engine 26+ y Compose v2 (guía de despliegue, ADR-002 §5). |
| Entorno productivo en funcionamiento | `NO IDENTIFICADO` | No hay evidencia de despliegue real. |
| Madurez funcional | `CONFIRMADO` | Fundación técnica completa; 27 métodos de negocio en M1–M6 lanzan `NotImplementedException`. |
| Carga real actual | `INFERIDO` | Nula: sin autenticación ni lógica de negocio no hay tráfico productivo posible. |

---

## 2. Inventario por capa lógica

### 2.1 Capa 1 — Perimetral / Edge

| Componente | Estado | Evidencia / detalle |
|---|---|---|
| DNS gestionado, CDN, WAF, protección DDoS | `AUSENTE` | Sin configuración en el repositorio. |
| Cloudflare Workers / Pages / `wrangler.*` | `AUSENTE` | La búsqueda de `wrangler*` no devuelve resultados. |
| Dominio público | `INFERIDO` | `laboratorios.unsch.edu.pe`, origen CORS por defecto en `apps/api/src/app.setup.ts`. |
| Certificado `*.unsch.edu.pe` | `INFERIDO` | Solo citado en `docs/deployment/guia-despliegue.md`. |

### 2.2 Capa 2 — Entrada / Gateway

| Componente | Estado | Evidencia / detalle |
|---|---|---|
| Proxy inverso (Nginx / Caddy / Traefik) con TLS 1.3 | `AUSENTE` | La guía lo dibuja, pero no existe archivo de configuración. |
| Exposición de puertos | `CONFIRMADO` | `sgl-web` `3000:3000` y `sgl-api` `3001:3001` en todas las interfaces (`docker-compose.yml`). |
| Rate limiting | `CONFIRMADO` | `@nestjs/throttler`, 120 peticiones / 60 s por IP, **en memoria del proceso** (`app.module.ts`). |
| `trust proxy` de Express | `AUSENTE` | Sin `app.set('trust proxy', …)`: detrás de un proxy, todas las peticiones compartirían la IP del proxy. |
| CORS con lista blanca y `credentials: true` | `CONFIRMADO` | `app.setup.ts`. |
| Prefijo versionado `/api/v1`; sondas fuera del prefijo | `CONFIRMADO` | `app.setup.ts`. |

### 2.3 Capa 3 — Aplicación

| Componente | Estado | Evidencia / detalle |
|---|---|---|
| `sgl-api`: Node 22 alpine, multi-stage, `CMD node apps/api/dist/src/main.js` | `CONFIRMADO` | `Dockerfile.api`. |
| `sgl-web`: Next.js `output: 'standalone'`, `NEXT_PUBLIC_*` como build args | `CONFIRMADO` | `Dockerfile.web`, `next.config.ts`. |
| Usuario no root en imágenes | `AUSENTE` | Ningún Dockerfile declara `USER`. |
| Límites de CPU / memoria | `AUSENTE` | Sin `deploy.resources` ni `mem_limit`. |
| Validación de entorno al arrancar (zod, sin revelar valores) | `CONFIRMADO` | `config/env.schema.ts`; `DATABASE_URL`, `REDIS_URL` y `JWT_SECRET` obligatorias en producción. |
| Apagado ordenado (`enableShutdownHooks`, readiness → `shutting_down`) | `CONFIRMADO` | `app.setup.ts`, `health.service.ts`. |
| Swagger UI solo fuera de producción; OpenAPI como artefacto de CI | `CONFIRMADO` | `main.ts`, `ci.yml`. |
| Autenticación JWT / sesión | `AUSENTE` | `identity.service.ts` sin implementar; nada puebla `request.user`. |
| Sesión por cookie + CSRF | `INFERIDO` | `apiFetch` usa `credentials: 'include'` y CORS admite `X-CSRF-Token`. |
| WebSocket / tiempo real (RNF-REN-07) | `AUSENTE` | `NEXT_PUBLIC_WS_URL` declarado, sin `@nestjs/websockets`. |
| Proceso worker separado | `AUSENTE` | No hay segundo proceso ni dependencia de colas. |
| Compatibilidad con Cloudflare Workers como runtime principal | `INFERIDO` (incompatible) | NestJS/Express, `pg` y `ioredis` sobre TCP, `pino`, proceso de larga vida. |

### 2.4 Capa 4 — Datos, caché, colas y objetos

| Componente | Estado | Evidencia / detalle |
|---|---|---|
| PostgreSQL 16 (`postgres:16-alpine`), 1 instancia, volumen `postgres_data` | `CONFIRMADO` | `docker-compose.yml`; puerto ligado a `127.0.0.1`. |
| Acceso con Kysely + `pg`, pool `max=10`, conexión perezosa | `CONFIRMADO` | `database.service.ts`, ADR-003. |
| Migraciones SQL versionadas con *advisory lock* y modo `--check` | `CONFIRMADO` | `scripts/run-migrations.mjs`; 1 migración (`001_initial_schema.sql`, 11 tablas, índices B-Tree y GIN). |
| Migraciones verificadas en CI contra PG16 (idempotencia) | `CONFIRMADO` | Job `migraciones` de `ci.yml`. |
| Seeds aplicados automáticamente | `AUSENTE` | `01_catalogo_institucional.sql` no lo monta compose ni lo ejecuta `db:migrate`. |
| Tabla de auditoría append-only (WORM) | `CONFIRMADO` (tabla) / `NO IDENTIFICADO` (privilegios) | La tabla existe; no hay `REVOKE UPDATE, DELETE` en la migración. |
| Aislamiento multi-tenant (`tenant_id`, RLS) | `AUSENTE` | Esquema single-tenant; el modelo multi-universidad solo está en `docs/architecture/06-*`. |
| Redis 7 con contraseña, puerto en `127.0.0.1` | `CONFIRMADO` | `docker-compose.yml`. |
| Persistencia AOF en Redis | `AUSENTE` | Sin `--appendonly yes`; **incumple RNF-FIA-04 (Firme)**. |
| `maxmemory` y política de expulsión | `AUSENTE` | Sin parámetros. |
| Uso de Redis por la aplicación | `CONFIRMADO` (mínimo) | Solo `ping()` desde `/health/ready`. |
| Caché de aplicación (cache-aside, TTL) | `AUSENTE` | Exigido por RNF-REN-10 (Firme). |
| Colas (BullMQ) | `AUSENTE` | Exigido por RNF-FIA-02 (Firme). |
| Almacenamiento de objetos (S3 / MinIO / R2) | `AUSENTE` | Exigido por RNF-SEG-04 (Firme); decisión DP-02 abierta. |
| Política `Cache-Control` declarada | `NO IDENTIFICADO` | Se depende de los valores por defecto de Next.js. |

### 2.5 Capa 5 — Observabilidad

| Componente | Estado | Evidencia / detalle |
|---|---|---|
| Logs JSON con pino, `correlation-id`, redacción de credenciales, sin IP ni query string | `CONFIRMADO` | `logging.module.ts`. |
| Sondas `/health/live` (sin dependencias) y `/health/ready` (ping real a PG y Redis) | `CONFIRMADO` | `modules/health`; usadas por el healthcheck de compose. |
| `/api/health` en la web | `CONFIRMADO` | `apps/web/src/app/api/health/route.ts`. |
| Agregación de logs (Loki / ELK) | `AUSENTE` | Logs solo en stdout del contenedor. |
| Métricas (Prometheus / OpenMetrics) | `AUSENTE` | Sin `prom-client`. |
| Trazas distribuidas (OpenTelemetry) | `AUSENTE` | — |
| Monitoreo externo de `/health/ready` y alertas | `AUSENTE` | RNF-FIA-01 exige medición cada minuto. |

### 2.6 Capa 6 — Seguridad y continuidad

| Componente | Estado | Evidencia / detalle |
|---|---|---|
| `helmet` con CSP en la API | `CONFIRMADO` | `app.setup.ts`. |
| Secretos obligatorios en compose (`${VAR:?}`) | `CONFIRMADO` | `docker-compose.yml`. |
| `.env*` excluido de Git y del contexto Docker | `CONFIRMADO` | `.gitignore`, `.dockerignore`. |
| Gestor de secretos (Vault, Docker secrets, SOPS) | `AUSENTE` | Se usa `.env` en el servidor. |
| gitleaks, `pnpm audit --prod --audit-level high`, Dependabot semanal | `CONFIRMADO` | `ci.yml`, `dependabot.yml`. |
| Construcción de imágenes Docker en CI / escaneo de imágenes | `AUSENTE` | El CI compila con pnpm, pero nunca ejecuta `docker build`. |
| Registro de imágenes y CD | `AUSENTE` | — |
| IaC (Terraform, Ansible, Helm) | `AUSENTE` | — |
| Respaldos de PostgreSQL (pg_dump diario 02:00, copia externa) | `AUSENTE` | Documentado en `05-database.md`; no existe script ni `infra/backup/`. **Incumple RNF-FIA-03.** |
| Alta disponibilidad (réplicas, failover) | `AUSENTE` | 1 instancia por servicio. |
| Plan de recuperación ante desastres probado | `AUSENTE` | — |

---

## 3. CI/CD actual

| Job | Estado | Qué hace |
|---|---|---|
| `validate` | `CONFIRMADO` | Línea base de requisitos, ESLint, typecheck, build, Jest (cobertura ≥ 70 %), Vitest y exportación de OpenAPI. |
| `seguridad` | `CONFIRMADO` | `pnpm audit` y gitleaks sobre el historial completo. |
| `migraciones` | `CONFIRMADO` | Aplica migraciones dos veces sobre PG16 y exige 0 pendientes. |
| Último resultado en `dev` | `CONFIRMADO` | `success` (`45bb790`, 24-nov-2026). |
| Último resultado en `main` | `CONFIRMADO` | `failure` (`dcb7fbb`, 25-oct-2026). |
| Build de imágenes, despliegue, smoke test post-despliegue | `AUSENTE` | — |

---

## 4. Requisitos no funcionales con impacto en infraestructura

| RNF | Umbral | Estado del RNF | Cobertura AS-IS |
|---|---|---|---|
| RNF-REN-01 | Escritura p95 ≤ 500 ms | Provisional | `NO IDENTIFICADO` (sin pruebas de carga) |
| RNF-REN-09 | 10.000 activos, 500 labs, 100 usuarios simultáneos | Provisional (D-12) | `NO IDENTIFICADO` |
| RNF-REN-10 | Caché Redis TTL ≤ 60 s con invalidación | Firme | `AUSENTE` |
| RNF-SEG-04 | Adjuntos fuera de raíz web, URL firmadas ≤ 15 min | Firme | `AUSENTE` |
| RNF-SEG-05 | 0 datos personales en vistas públicas | Provisional | `INFERIDO` (existe `PublicAssetSummaryDto`, sin implementación) |
| RNF-FIA-01 | ≥ 99 % en horario académico | Provisional | Sonda `CONFIRMADO`, medición `AUSENTE` |
| RNF-FIA-02 | BullMQ, 3 reintentos, 0 trabajos perdidos | Firme | `AUSENTE` |
| RNF-FIA-03 | RPO ≤ 24 h, RTO ≤ 4 h | Provisional | `AUSENTE` |
| RNF-FIA-04 | Redis con AOF | Firme | `AUSENTE` |

---

## 5. Cuellos de botella

| ID | Cuello de botella | Estado | Impacto |
|---|---|---|---|
| CB-01 | Un solo proceso Node para API, y en el futuro para colas y WebSocket. | `CONFIRMADO` | Un trabajo pesado (reportes, importaciones) bloquea las peticiones HTTP. |
| CB-02 | Pool de PostgreSQL fijo en 10 conexiones por réplica. | `CONFIRMADO` | Suficiente para 100 usuarios con consultas cortas; con N réplicas se multiplica por N sin un pooler. |
| CB-03 | Throttler en memoria. | `CONFIRMADO` | Al escalar horizontalmente, cada réplica cuenta por separado. |
| CB-04 | Sin caché de aplicación ni CDN. | `AUSENTE` | Toda lectura llega a PostgreSQL y todo estático lo sirve Node. |
| CB-05 | Servidor único (supuesto ADR-002 §5). | `INFERIDO` | Techo vertical de 4 vCPU / 8 GB compartido por web, API, PG y Redis. |

## 6. Riesgos

| ID | Severidad | Riesgo | Estado |
|---|---|---|---|
| R-01 | Alta | Sin respaldos automatizados ni restauración probada (RNF-FIA-03). | `CONFIRMADO` |
| R-02 | Alta | Redis sin AOF: sesiones revocadas y bloqueos se pierden al reiniciar (RNF-FIA-04). | `CONFIRMADO` |
| R-03 | Alta | Puertos 3000/3001 en `0.0.0.0`: se puede eludir el proxy y el TLS. | `CONFIRMADO` |
| R-04 | Alta | Proxy inverso y TLS no versionados. | `AUSENTE` |
| R-05 | Media | Sin `trust proxy`: el rate limit agruparía a todos los usuarios tras el proxy. | `CONFIRMADO` |
| R-06 | Media | Contenedores como root y sin límites de recursos. | `CONFIRMADO` |
| R-07 | Media | Las imágenes no se construyen en CI. | `CONFIRMADO` |
| R-08 | Media | Throttler no compartido entre réplicas. | `CONFIRMADO` |
| R-09 | Media | RNF-FIA-01 no es medible: sin métricas, alertas ni sonda externa. | `AUSENTE` |
| R-10 | Media | Punto único de fallo en servidor, PostgreSQL y Redis. | `CONFIRMADO` |
| R-11 | Baja | Seeds institucionales no se aplican al crear un entorno. | `CONFIRMADO` |
| R-12 | Baja | `main` desactualizada respecto a `dev` y con CI fallido. | `CONFIRMADO` |

## 7. Fortalezas que se conservan

- Sondas live/ready separadas y reales; healthcheck de compose encadenado (`service_healthy`). `CONFIRMADO`
- Validación de entorno que falla sin revelar valores; secretos obligatorios en compose. `CONFIRMADO`
- Logs JSON con correlación y redacción de credenciales. `CONFIRMADO`
- Migraciones con lock, modo check y verificación en CI contra el motor real. `CONFIRMADO`
- PostgreSQL y Redis no expuestos fuera del host. `CONFIRMADO`
- CI con seguridad de dependencias y secretos. `CONFIRMADO`
