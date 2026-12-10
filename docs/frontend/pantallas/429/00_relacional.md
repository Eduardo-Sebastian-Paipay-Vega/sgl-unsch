# 00. Documentación Relacional — SCR-042: Estado del Sistema: Demasiadas Solicitudes (Rate Limit Exceeded)

> Fuente única de trazabilidad de la pantalla `/429` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-042` |
| **Nombre funcional** | Estado del Sistema: Demasiadas Solicitudes (Rate Limit Exceeded) |
| **Ruta URL** | `/429` (`apps/web/src/app/(system)/429/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-SEG` Rate Limiting / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-429`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Informar al usuario que ha superado el límite temporal de solicitudes (ej. ficha pública QR `60 consultas/min` o protección anti-abuso) mostrando una cuenta regresiva en segundos basada en `Retry-After` / `?retryAfter=`.
1. El backend o Nginx responde HTTP `429 Too Many Requests` con cabecera `Retry-After` expuesta por CORS.
2. `ErrorScreen` (`code={429}`) inicializa `remainingSeconds` (por defecto `30s` si no se envía `retryAfter`).
3. El botón primario muestra `Reintentar en {N}s` en estado `disabled` mientras dura la cuenta regresiva.
4. Al llegar a `0`, se habilita **Reintentar ahora**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** Redis 7 (contadores de rate limit; sin consulta directa desde frontend).
- **Comportamiento RFC 9457 & `traceId`:**
  - Responde a `application/problem+json` con `status: 429` y cabecera `Retry-After`.
  - No expone `traceId` en UI (`code < 500`).

## 4. Límites Out-of-Scope
- No permitir saltarse el enfriamiento (`cooldown`) en cliente enviando reintentos automáticos en bucle.
