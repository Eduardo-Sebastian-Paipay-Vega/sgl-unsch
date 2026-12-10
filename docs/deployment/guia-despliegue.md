# SGL-UNSCH — Guía de Despliegue e Infraestructura DevOps

**Identificador:** SGL-UNSCH-DEP-2026-001  
**Versión:** 1.2.0  
**Fecha:** 24 de noviembre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Entorno Objetivo:** Servidores Institucionales de la OTIC — UNSCH (Docker Engine 26+, Docker Compose v2)  
**Decisión de arquitectura:** monolito modular sobre Docker Compose, sin Kubernetes ([ADR-002](../architecture/adr/ADR-002-estilo-arquitectonico.md))

> **Estado y alcance:** esta guía conserva el despliegue institucional en OTIC. Para la primera oleada de staging Cloudflare (manteniendo Next.js y NestJS en el origen), consultar [cloudflare-staging.md](cloudflare-staging.md). No se han validado recursos Cloudflare remotos ni se autoriza producción/DNS mediante este documento.

| Versión | Fecha | Cambios |
|---|---|---|
| 1.0.0 | 25-oct-2026 | Versión inicial. |
| 1.1.0 | 23-nov-2026 | Secretos obligatorios, migraciones reales con `pnpm db:migrate`, red y puertos según el compose vigente, procedimiento de primer despliegue y job de migraciones en CI. |
| 1.2.0 | 24-nov-2026 | F2: validación del entorno con Zod, sondas `/health/live` y `/health/ready` reales y *healthcheck* de la API en Compose, nuevas variables (`LOG_LEVEL`, `THROTTLE_*`, `APP_VERSION`), CI con ESLint, Jest, Vitest, OpenAPI, `pnpm audit` y gitleaks. |

---

## 1. Topología de Infraestructura en Servidores UNSCH

Los cuatro contenedores comparten la red interna `sgl-internal-network`. Un proxy inverso de la OTIC (Nginx, Caddy o Traefik) termina TLS con el certificado `*.unsch.edu.pe` y reenvía a la web y a la API:

```
                       [ Tráfico HTTPS / WSS ]
                                  │
                                  ▼
                ┌───────────────────────────────────┐
                │   Reverse Proxy (Nginx / OTIC)    │
                │     SSL *.unsch.edu.pe / TLS 1.3  │
                └─────────┬───────────────┬─────────┘
                          │               │
               puerto 3000│               │puerto 3001
                          ▼               ▼
                ┌────────────────┐ ┌────────────────┐
                │    sgl-web     │ │    sgl-api     │
                │ (Next.js 15)   │ │ (NestJS Node22)│
                └────────────────┘ └────────┬───────┘
                          │                 │
           Red interna: sgl-internal-network│
                          ├─────────────────┴───────────────┐
                          ▼                                 ▼
                ┌────────────────┐                ┌────────────────┐
                │  sgl-postgres  │                │   sgl-redis    │
                │(PostgreSQL 16) │                │   (Redis 7)    │
                │ 127.0.0.1:5432 │                │ 127.0.0.1:6379 │
                └────────────────┘                └────────────────┘
```

PostgreSQL y Redis solo se publican en `127.0.0.1` del servidor: la API los alcanza por la red interna y nadie fuera del servidor puede conectarse. La web (3000) y la API (3001) deben quedar detrás del proxy; el cortafuegos del servidor no debe abrir esos puertos al exterior.

---

## 2. Variables de Entorno

Se definen en el archivo `.env` de la **raíz del repositorio**, que no se versiona (ver `.gitignore`). La plantilla es [`.env.example`](../../.env.example). Lo usan:
- `docker compose`, a través de los scripts `pnpm docker:*` (`--env-file .env`);
- la API en desarrollo, que lo carga al arrancar sin pisar las variables ya definidas;
- `pnpm db:migrate`.

| Variable | Descripción | Usa | Obligatoria | Ejemplo |
|---|---|---|---|---|
| `NODE_ENV` | Modo de ejecución | API / Web | No | `production` / `development` |
| `PORT` | Puerto HTTP de la API | API | No (3001) | `3001` |
| `API_PREFIX` | Prefijo de rutas de la API, sin barra inicial | API | No (`api/v1`) | `api/v1` |
| `CORS_ORIGIN` | Orígenes web autorizados, separados por comas | API | No | `https://laboratorios.unsch.edu.pe` |
| `POSTGRES_USER`, `POSTGRES_DB` | Usuario y base de PostgreSQL | Compose | No (`sgl_user`, `sgl_unsch`) | |
| `POSTGRES_PASSWORD` | Contraseña de PostgreSQL | Compose | **Sí** | `openssl rand -hex 24` |
| `DATABASE_URL` | Conexión a PostgreSQL (en Docker la arma el compose) | API, `db:migrate` | Sí fuera de Docker | `postgresql://sgl_user:<clave>@localhost:5432/sgl_unsch` |
| `REDIS_PASSWORD` | Contraseña de Redis | Compose | **Sí** | `openssl rand -hex 24` |
| `REDIS_URL` | Conexión a Redis (en Docker la arma el compose) | API | Sí fuera de Docker | `redis://:<clave>@localhost:6379/0` |
| `JWT_SECRET` | Llave de firma de tokens, mínimo 32 caracteres | API | **Sí** en producción | `openssl rand -base64 32` |
| `JWT_EXPIRATION`, `REFRESH_TOKEN_EXPIRATION` | Vida de los tokens | API | No | `15m`, `7d` |
| `LOG_LEVEL` | Nivel de log de pino | API | No (`info` en producción, `debug` en desarrollo) | `info` |
| `THROTTLE_TTL_MS`, `THROTTLE_LIMIT` | Ventana y máximo de peticiones por IP | API | No (`60000`, `120`) | `60000`, `120` |
| `APP_VERSION` | Versión que informan las sondas y OpenAPI | API | No (`1.0.0`) | `1.0.0` |
| `NEXT_PUBLIC_API_URL` | URL pública de la API; se incrusta al **compilar** la web | Web (build) | No | `https://laboratorios.unsch.edu.pe/api/v1` |
| `NEXT_PUBLIC_WS_URL` | URL pública de WebSocket | Web (build) | No | `wss://laboratorios.unsch.edu.pe/ws` |

Reglas:
- **No hay secretos por defecto.** `docker compose` se niega a arrancar si falta `POSTGRES_PASSWORD`, `REDIS_PASSWORD` o `JWT_SECRET`, y la API valida su entorno con Zod al arrancar ([`env.schema.ts`](../../apps/api/src/config/env.schema.ts)): con `NODE_ENV=production` no arranca si falta `DATABASE_URL`, `REDIS_URL` o `JWT_SECRET`, o si este tiene menos de 32 caracteres. El mensaje nombra la variable, nunca su valor.
- En desarrollo esas tres variables son opcionales: la API arranca sin PostgreSQL ni Redis (`pnpm dev`) y `/health/ready` responde 503 con la dependencia marcada `not_configured`.
- Las contraseñas de PostgreSQL y Redis van dentro de URLs: generarlas en hexadecimal (`openssl rand -hex 24`) para evitar `/`, `+`, `=` y `@`.
- Cambiar `NEXT_PUBLIC_*` exige reconstruir la imagen web (`docker compose … build sgl-web`).

---

## 3. Orquestación con Docker Compose ([`infra/docker/docker-compose.yml`](../../infra/docker/docker-compose.yml))

1. **`sgl-postgres`:** `postgres:16-alpine`, volumen `postgres_data` y sonda `pg_isready`. Monta `database/migrations/` en `/docker-entrypoint-initdb.d`, así que una base **nueva** se crea con todas las migraciones.
2. **`sgl-redis`:** `redis:7-alpine` con contraseña (`--requirepass`), volumen `redis_data` y sonda `redis-cli ping`.
3. **`sgl-api`:** `Dockerfile.api` multi-stage sobre Node.js 22. Expone 3001 y espera a que PostgreSQL y Redis estén sanos. Su *healthcheck* consulta `/health/ready`. Redis es dependencia crítica (RF-040, ADR-002).
4. **`sgl-web`:** `Dockerfile.web` multi-stage con salida *standalone* de Next.js 15. Expone 3000 y arranca cuando la API está lista.

Sondas de la API (RF-040 v2.1), fuera del prefijo `/api/v1`:

| Sonda | Responde 200 cuando | Responde 503 cuando |
|---|---|---|
| `GET /health/live` | El proceso atiende | — (si no responde, el proceso está colgado: reiniciar) |
| `GET /health/ready` | PostgreSQL **y** Redis responden | Alguno no responde, no está configurado, o la API se está apagando |

`GET /api/v1/health` devuelve el mismo estado con 200, para el panel de RF-040. No hay Kubernetes: las sondas las usan Compose y el proxy.

> **No verificado en este equipo (F2-08):** el `docker compose up` de punta a punta no se pudo probar porque el equipo de desarrollo no tiene Docker. Lo cubren el CI (migraciones contra PostgreSQL 16 y pruebas de la API) y la primera instalación en el servidor de la OTIC, que debe seguir la sección 4 y dejar las 4 sondas en verde.

---

## 4. Primer Despliegue

1. Copiar la plantilla y rellenar los secretos:
   ```bash
   cp .env.example .env
   openssl rand -hex 24      # POSTGRES_PASSWORD
   openssl rand -hex 24      # REDIS_PASSWORD
   openssl rand -base64 32   # JWT_SECRET
   ```
   Ajustar también `NODE_ENV=production`, `CORS_ORIGIN` y `NEXT_PUBLIC_API_URL` con el dominio real.
2. Levantar los servicios: `pnpm docker:up`. En el primer arranque PostgreSQL aplica todas las migraciones.
3. Comprobar la salud:
   ```bash
   curl -f http://localhost:3001/health/live
   curl -f http://localhost:3001/health/ready
   curl -f http://localhost:3000/api/health
   ```
4. Configurar el proxy inverso hacia los puertos 3000 y 3001 con TLS.

## 5. Operación

| Tarea | Comando |
|---|---|
| Desarrollo local (web y API) | `pnpm dev` |
| Levantar / detener / ver logs | `pnpm docker:up` · `pnpm docker:down` · `pnpm docker:logs` |
| Ver migraciones pendientes | `pnpm db:migrate:check` |
| Aplicar migraciones nuevas | `pnpm db:migrate` |
| Compilar el monorepo | `pnpm build` |
| Verificar la línea base de requisitos | `pnpm check:requirements` |

**Migraciones en un servidor ya en marcha.** El volumen de PostgreSQL ya existe, así que `initdb` no vuelve a correr. Tras actualizar el código, aplicar las nuevas desde el servidor con `pnpm db:migrate`. Usar `DATABASE_URL` apuntando a `127.0.0.1:${POSTGRES_PORT}`. Ver la convención en [`database/README.md`](../../database/README.md).

---

## 6. Integración Continua ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml))

Se ejecuta en cada *push* y *pull request* hacia `dev` y `main`.

**Job `validate`:**
1. Checkout, Node.js 22 y pnpm 11.3.0 con caché del *store*.
2. `pnpm install --frozen-lockfile`.
3. Línea base de requisitos: `pnpm check:requirements` y `lint_rf.py` sobre las 89 fichas.
4. `pnpm lint`: ESLint 9 con una configuración única ([`eslint.config.mjs`](../../eslint.config.mjs)); falla con cualquier error.
5. `pnpm typecheck` y `pnpm build`.
6. Pruebas: Jest en la API con cobertura mínima del 70 % sobre la fundación técnica, y Vitest con Testing Library en la web.
7. Exporta el contrato OpenAPI y lo publica como artefacto `openapi` de la ejecución.

**Job `seguridad`:** `pnpm audit --prod --audit-level high` (las dependencias transitivas vulnerables se fijan con `overrides` en `pnpm-workspace.yaml`) y gitleaks sobre todo el historial, con la lista blanca de [`.gitleaks.toml`](../../.gitleaks.toml).

**Job `migraciones`:** sobre un PostgreSQL 16 vacío, ejecuta `pnpm db:migrate` y lo repite para comprobar que quedan 0 pendientes.
