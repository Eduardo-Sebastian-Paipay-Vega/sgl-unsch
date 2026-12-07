# 00. Documentación Relacional — SCR-041: Estado del Sistema: Recurso o Ruta No Encontrada (Not Found)

> Fuente única de trazabilidad de la pantalla `/404` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-041` |
| **Nombre funcional** | Estado del Sistema: Recurso o Ruta No Encontrada (Not Found) |
| **Ruta URL** | `/404` *(servida por el boundary `apps/web/src/app/not-found.tsx`; no hay carpeta `/404` en `app/`)* |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-404`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Notificar que la URL o recurso solicitado no existe en el sistema, ofreciendo retorno limpio al inicio o a la página anterior.
1. El usuario accede a una ruta inexistente o un recurso eliminado/no encontrado (HTTP `404`).
2. El boundary `not-found.tsx` renderiza `ErrorScreen` (`code={404}`) con ilustración `404` y badge `Error 404 · No encontrado`.
3. El usuario presiona **Ir al inicio** (`/`) o **Volver atrás** (`router.back()`).

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Responde a `application/problem+json` con `status: 404` o al boundary App Router `not-found.tsx`.
  - No expone `traceId` en UI (`code < 500`).

## 4. Límites Out-of-Scope
- No exponer rutas internas o estructura de directorios del servidor.
