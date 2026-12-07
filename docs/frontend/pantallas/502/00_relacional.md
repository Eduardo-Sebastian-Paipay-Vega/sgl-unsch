# 00. Documentación Relacional — SCR-045: Estado del Sistema: Puerta de Enlace Incorrecta (Bad Gateway)

> Fuente única de trazabilidad de la pantalla `/502` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-045` |
| **Nombre funcional** | Estado del Sistema: Puerta de Enlace Incorrecta (Bad Gateway) |
| **Ruta URL** | `/502` (`apps/web/src/app/(system)/502/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-OBS` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-502`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Notificar que el proxy inverso (Nginx) no recibió respuesta válida de la API NestJS (`HTTP 502 Bad Gateway`), ofreciendo reintento inmediato o retorno atrás, además de `traceId` si está disponible.
1. Nginx o el cliente redirige a `/502` ante fallo de enlace con `api:3001`.
2. `ErrorScreen` (`code={502}`) muestra ilustración `502`, badge `Error 502 · Puerta de enlace` y `traceId` si existe.
3. El usuario presiona **Reintentar ahora** o **Volver atrás**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Al ser `code >= 500`, muestra `traceId` en `<details>` si Nginx/API propagó `X-Request-Id` / `correlationId`.

## 4. Límites Out-of-Scope
- No exponer IPs internas, puertos (`3001`) ni logs de Nginx.
