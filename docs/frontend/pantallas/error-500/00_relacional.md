# 00. Documentación Relacional — SCR-044: Estado del Sistema: Error Interno del Servidor (Ruta Canónica /error/500)

> Fuente única de trazabilidad de la pantalla `/error/500` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-044` |
| **Nombre funcional** | Estado del Sistema: Error Interno del Servidor (Ruta Canónica /error/500) |
| **Ruta URL** | `/error/500` (`apps/web/src/app/(system)/error/500/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-OBS` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-ERROR-500`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Ruta canónica de destino para captura global de excepciones de servidor (`global-error.tsx` / `error.tsx` y rewrite desde `/500`) con `traceId` copiable para soporte OTIC.
1. Una excepción no controlada o respuesta HTTP `500` redirige a `/error/500?traceId=<uuid>`.
2. `ErrorScreen` (`code={500}`) renderiza ilustración `500`, mensaje amigable y el panel colapsable de `traceId`.
3. El usuario copia el `traceId` o presiona **Reintentar** / **Volver al inicio**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Lee `traceId` de query/cabecera (`X-Correlation-Id`) correspondiente al `correlationId` de `application/problem+json`.
  - Renderiza `traceId` en `<details>` (`code >= 500`).

## 4. Límites Out-of-Scope
- No mostrar stack traces, rutas de archivos del servidor ni mensajes de excepción crudos.
