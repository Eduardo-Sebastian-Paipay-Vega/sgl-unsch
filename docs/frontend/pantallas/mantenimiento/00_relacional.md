# 00. Documentación Relacional — SCR-047: Estado del Sistema: Mantenimiento Programado del Sistema

> Fuente única de trazabilidad de la pantalla `/mantenimiento` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-047` |
| **Nombre funcional** | Estado del Sistema: Mantenimiento Programado del Sistema |
| **Ruta URL** | `/mantenimiento` (`apps/web/src/app/(system)/mantenimiento/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-DISP` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-MANT`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Mostrar la ventana de mantenimiento institucional programado (y destino del rewrite `/503 → /mantenimiento` en `next.config.ts`) con hora estimada de retorno (`estimatedReturn`) y comprobación de disponibilidad.
1. El usuario es dirigido a `/mantenimiento` (directo o vía rewrite `/503`).
2. `ErrorScreen` (`code={503}`) muestra ilustración `503`, badge `Error 503 · Mantenimiento` y la ventana estimada de retorno.
3. El usuario presiona **Comprobar disponibilidad** o **Ir al inicio**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Soporta `estimatedReturn`, `traceId` (`code >= 500`) y `application/problem+json` con `status: 503`.

## 4. Límites Out-of-Scope
- No realizar polling agresivo automático al backend durante mantenimiento.
