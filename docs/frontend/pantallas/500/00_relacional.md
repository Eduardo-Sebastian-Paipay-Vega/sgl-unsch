# 00. Documentación Relacional — SCR-043: Estado del Sistema: Error Interno del Servidor (Internal Server Error)

> Fuente única de trazabilidad de la pantalla `/500` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-043` |
| **Nombre funcional** | Estado del Sistema: Error Interno del Servidor (Internal Server Error) |
| **Ruta URL** | `/500` *(rewrite en `apps/web/next.config.ts` hacia `/error/500`)* |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-OBS` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-500`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Capturar fallos inesperados del servidor (`HTTP 500`) mediante el alias `/500` (redirigido vía `next.config.ts` a `/error/500`), mostrando un mensaje amigable y el `traceId` (`correlationId`) copiable para soporte OTIC sin exponer stack traces.
1. El sistema o Nginx redirige a `/500` (rewrite a `/error/500`).
2. `ErrorScreen` (`code={500}`) muestra ilustración `500`, badge `Error 500 · Error del servidor` y sección colapsable con `traceId`.
3. El usuario copia el `traceId` para reportar a OTIC o presiona **Reintentar** / **Volver al inicio**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Responde a `application/problem+json` con `status: 500` y `correlationId` (`X-Correlation-Id` / `X-Request-Id`).
  - Al ser `code >= 500`, `SystemStateLayout` renderiza el bloque `<details>` con `traceId` en fuente monoespaciada y botón de copia.

## 4. Límites Out-of-Scope
- No mostrar stack traces, consultas SQL ni variables de entorno.
