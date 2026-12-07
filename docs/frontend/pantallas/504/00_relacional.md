# 00. Documentación Relacional — SCR-048: Estado del Sistema: Tiempo de Espera Agotado (Gateway Timeout)

> Fuente única de trazabilidad de la pantalla `/504` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-048` |
| **Nombre funcional** | Estado del Sistema: Tiempo de Espera Agotado (Gateway Timeout) |
| **Ruta URL** | `/504` (`apps/web/src/app/(system)/504/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-OBS` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-504`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Notificar que el servidor o base de datos excedió el tiempo máximo de espera (`HTTP 504 Gateway Timeout`), mostrando `traceId` copiable para soporte OTIC y permitiendo reintentar o volver atrás.
1. Nginx o el cliente redirige a `/504` ante un timeout de respuesta.
2. `ErrorScreen` (`code={504}`) muestra ilustración `504`, badge `Error 504 · Tiempo de espera agotado` y panel `traceId`.
3. El usuario presiona **Reintentar ahora** o **Volver atrás**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Al ser `code >= 500`, `SystemStateLayout` renderiza el bloque `<details>` con `traceId` (`correlationId`) copiable al portapapeles.

## 4. Límites Out-of-Scope
- No exponer tiempos de timeout internos de Nginx/PostgreSQL ni consultas lentas.
