# 00. Documentación Relacional — SCR-040: Estado del Sistema: Acceso Restringido por RBAC o Ámbito (Forbidden)

> Fuente única de trazabilidad de la pantalla `/403` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-040` |
| **Nombre funcional** | Estado del Sistema: Acceso Restringido por RBAC o Ámbito (Forbidden) |
| **Ruta URL** | `/403` (`apps/web/src/app/(system)/403/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RF-002` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-403`) |
| **Actores / Roles RBAC** | `publico` *(accesible para cualquier usuario autenticado cuyo rol no tenga permiso sobre el recurso)* |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Informar al usuario autenticado que su rol institucional (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) no tiene autorización para el recurso o ámbito solicitado, **sin cerrar su sesión activa**.
1. Un guard RBAC o el backend devuelve HTTP `403 Forbidden`.
2. `ErrorScreen` (`code={403}`) muestra la ilustración `403`, badge `Error 403 · Acceso restringido` y aclara explícitamente que la sesión sigue activa.
3. El usuario presiona **Volver al inicio** (`/`) o **Volver atrás** / **Solicitar acceso**.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Responde a `application/problem+json` con `status: 403` y `correlationId`.
  - **Regla inquebrantable (`routes-map.json` / `ErrorScreen.tsx`):** `403` **NUNCA** cierra sesión ni elimina cookies JWT.
  - No expone `traceId` en UI (`code < 500`).

## 4. Límites Out-of-Scope
- No invalidar sesión ni redirigir a `/login` en HTTP 403.
- No revelar rutas o roles internos privilegiados en el mensaje.
