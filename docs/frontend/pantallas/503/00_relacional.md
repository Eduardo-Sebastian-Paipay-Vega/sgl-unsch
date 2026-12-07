# 00. Documentación Relacional — SCR-046: Estado del Sistema: Servicio No Disponible (Service Unavailable)

> Fuente única de trazabilidad de la pantalla `/503` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-046` |
| **Nombre funcional** | Estado del Sistema: Servicio No Disponible (Service Unavailable) |
| **Ruta URL** | `/503` *(rewrite en `apps/web/next.config.ts` hacia `/mantenimiento`)* |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-DISP` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-503`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Informar que el servicio se encuentra temporalmente fuera de línea por mantenimiento o sobrecarga (`HTTP 503`), redirigiendo vía rewrite en `next.config.ts` a `/mantenimiento` y mostrando la ventana estimada de retorno (`estimatedReturn`) si está disponible.
1. El sistema o Nginx redirige a `/503` (rewrite hacia `/mantenimiento`).
2. `ErrorScreen` (`code={503}`) muestra ilustración `503`, badge `Error 503 · Mantenimiento`, ventana estimada de retorno y `traceId` si aplica.
3. El usuario presiona **Comprobar disponibilidad** o **Ir al inicio**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Responde a `application/problem+json` con `status: 503` y cabecera `Retry-After`.
  - Muestra `traceId` en `<details>` (`code >= 500`) y caja informativa `estimatedReturn`.

## 4. Límites Out-of-Scope
- No exponer topología interna de servidores ni detalles de base de datos.
