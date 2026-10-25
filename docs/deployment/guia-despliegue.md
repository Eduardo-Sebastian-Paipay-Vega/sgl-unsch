# SGL-UNSCH — Guía de Despliegue e Infraestructura DevOps

**Identificador:** SGL-UNSCH-DEP-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Entorno Objetivo:** Servidores Institucionales de la OTIC — UNSCH (Docker Engine 26+, Docker Compose v2)  

---

## 1. Topología de Infraestructura en Servidores UNSCH

El despliegue de producción se orquesta mediante contenedores Docker conectados a través de una red interna aislada (`sgl-network`), con un proxy inverso (Nginx / Caddy / Traefik) gestionando la terminación TLS con certificados institucionales `*.unsch.edu.pe`:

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
            Red Interna Aislada: sgl-network│
                          ├─────────────────┴───────────────┐
                          ▼                                 ▼
                ┌────────────────┐                ┌────────────────┐
                │  sgl-postgres  │                │   sgl-redis    │
                │(PostgreSQL 16) │                │   (Redis 7)    │
                │ Volumen datos  │                │ Volumen caché  │
                └────────────────┘                └────────────────┘
```

---

## 2. Variables de Entorno Requeridas

Las variables de entorno se configuran mediante archivos `.env` (no versionados en Git):

| Variable | Descripción | Entorno | Valor Ejemplo |
|---|---|---|---|
| `NODE_ENV` | Modo de ejecución del runtime | API / Web | `production` / `development` |
| `PORT` | Puerto HTTP interno del backend API | API | `3001` |
| `DATABASE_URL` | Cadena de conexión PostgreSQL | API | `postgresql://sgl_user:secret@sgl-postgres:5432/sgl_unsch` |
| `REDIS_URL` | Cadena de conexión Redis | API | `redis://:secret@sgl-redis:6379/0` |
| `JWT_SECRET` | Llave secreta para firma de tokens | API | `[32+ caracteres criptográficos seguros]` |
| `JWT_EXPIRATION` | Tiempo de vida de tokens de acceso | API | `15m` |
| `REFRESH_TOKEN_EXPIRATION` | Tiempo de vida de refresh token | API | `7d` |
| `CORS_ORIGIN` | Orígenes web autorizados | API | `https://laboratorios.unsch.edu.pe` |
| `NEXT_PUBLIC_API_URL` | URL pública de la API REST | Web | `https://laboratorios.unsch.edu.pe/api/v1` |
| `NEXT_PUBLIC_WS_URL` | URL pública de WebSocket | Web | `wss://laboratorios.unsch.edu.pe/ws` |

---

## 3. Orquestación con Docker Compose (`infra/docker/docker-compose.yml`)

El archivo `infra/docker/docker-compose.yml` define 4 servicios:

1. **`sgl-postgres`:** Imagen oficial `postgres:16-alpine`, con health check mediante `pg_isready -U sgl_user`, y volumen persistente `postgres_data`.
2. **`sgl-redis`:** Imagen oficial `redis:7-alpine` con autenticación por contraseña y health check con `redis-cli ping`.
3. **`sgl-api`:** Construida con `Dockerfile.api` en modo multi-stage (Node.js 22 LTS). Expone el puerto `3001` y depende de que postgres y redis pasen su health check.
4. **`sgl-web`:** Construida con `Dockerfile.web` en modo multi-stage con output standalone de Next.js 15. Expone el puerto `3000`.

---

## 4. Comandos de Gestión y Operación

* **Iniciar todos los servicios en desarrollo:**
  ```bash
  pnpm dev
  ```
* **Levantar infraestructura Docker local:**
  ```bash
  docker compose -f infra/docker/docker-compose.yml up -d
  ```
* **Ejecutar migraciones en la base de datos:**
  ```bash
  pnpm db:migrate
  ```
* **Verificar estado de salud del sistema:**
  ```bash
  curl -f http://localhost:3001/api/v1/health
  curl -f http://localhost:3000/api/health
  ```
* **Compilación general del monorepo:**
  ```bash
  pnpm build
  ```
* **Ejecutar linters de código:**
  ```bash
  pnpm lint
  ```

---

## 5. Pipeline de Integración Continua (CI)

Se define un flujo de validación automática en `.github/workflows/ci.yml`:
1. **Checkout:** Clonado del repositorio.
2. **Setup Node & PNPM:** Configuración de Node.js v22 y pnpm v11 con caché de dependencias.
3. **Install:** `pnpm install --frozen-lockfile`.
4. **Lint:** `pnpm lint` en todos los paquetes.
5. **Typecheck:** `pnpm typecheck` (verificación estricta de tipos TypeScript).
6. **Build:** `pnpm build` de contracts, API y Web.
7. **Test:** Ejecución de pruebas estructurales y unitarias.
