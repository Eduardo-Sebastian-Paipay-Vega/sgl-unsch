# Línea base de rendimiento de NestJS (`M0-07`) — medición local

**Fecha:** 2026-12-13 · **Script:** [`scripts/cloud/medir-linea-base.mjs`](../../scripts/cloud/medir-linea-base.mjs) · **Datos crudos:** [`linea-base-nestjs.json`](../architecture/cloud-evolution/evidencias/M0-05/raw/linea-base-nestjs.json), [`linea-base-nestjs-auth.json`](../architecture/cloud-evolution/evidencias/M0-05/raw/linea-base-nestjs-auth.json)

> [!WARNING]
> **Esta es una línea base LOCAL, no productiva.** Cliente y servidor comparten equipo (Windows 11, 12 CPU, Node v26.12.1); la API corre en modo desarrollo (`pnpm dev:api`) con PostgreSQL 18.4 y Redis locales; sin red, sin Container, sin Neon. **No** cumple por sí sola el criterio de `M0-07` («informe fechado y reproducible» sí; «p50/p95/p99 y coste de producción» **no**). Faltan: medición contra *staging*, *cold start* de Container y **coste mensual de Containers y Neon** (no observables desde el repositorio; lo debe aportar el líder). `k6` no está instalado; el script es una alternativa provisional sin dependencias.

Parámetros: 300 peticiones por escenario con concurrencia 10 tras 20 de calentamiento (80 con concurrencia 4 para el escenario autenticado, por el límite de 120 peticiones/60 s por IP de `ThrottlerGuard`).

| Escenario | Peticiones | Errores | rps | p50 ms | p95 ms | p99 ms | máx ms |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| `GET /health/live` | 300 | 0 | 891 | 10,2 | 16,4 | 22,9 | 24,1 |
| `GET /health/ready` (PostgreSQL + Redis) | 300 | 0 | 350 | 20,5 | 31,5 | **302,5** | 326,1 |
| `GET /api/v1/health` | 300 | 0 | 580 | 17,1 | 22,3 | 23,9 | 24,1 |
| `GET /api/v1/integrity/audit-logs` anónimo (401) | 300 | 300 (esperados) | 981 | 9,7 | 15,5 | 16,8 | 17,0 |
| `GET /api/v1/integrity/audit-logs?pageSize=20` ADMIN | 80 | 0 | 199 | 16,0 | 22,2 | 202,4 | 202,4 |

Lectura: el *outlier* de `/health/ready` (p99 302 ms) es el primer ciclo del *ping* de Redis/PostgreSQL; no se extrapola. La línea base de **proceso** (memoria/CPU de `apps/api`) **no se midió**: requiere `METRICS_TOKEN` en `/api/v1/health/metrics` o inspección de proceso, ambas fuera de lo ejecutado.

Reproducir: `BASE_URL=http://127.0.0.1:3001 ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/cloud/medir-linea-base.mjs --n 300 --c 10 --out salida.json` (usar credenciales sintéticas de la semilla local `pnpm db:seed`).
