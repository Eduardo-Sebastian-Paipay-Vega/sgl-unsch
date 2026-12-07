# 00. Documentación Relacional — SCR-039: Estado del Sistema: Sesión Expirada o No Autenticado (Unauthorized)

> Fuente única de trazabilidad de la pantalla `/401` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-039` |
| **Nombre funcional** | Estado del Sistema: Sesión Expirada o No Autenticado (Unauthorized) |
| **Ruta URL** | `/401` (`apps/web/src/app/(system)/401/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RF-001` / `PM-03` RFC 9457) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-401`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Informar que la sesión ha expirado o no existe cookie JWT válida, capturando `?returnUrl=` de forma segura para redirigir al usuario a `/login?returnUrl=...`.
1. El sistema o `apiFetch` redirige a `/401?returnUrl=<ruta_interna>` ante una respuesta HTTP `401 Unauthorized`.
2. `ErrorScreen` (`code={401}`) sanitiza `returnUrl` (`sanitizeReturnUrl`: solo rutas que inician con `/` y no con `//` para prevenir *open redirect*).
3. El usuario presiona **Iniciar sesión** (`/login?returnUrl=...`) o **Ir al inicio** (`/`).

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla de estado autocontenida).
- **Comportamiento RFC 9457 & `traceId`:**
  - Responde a `application/problem+json` con `status: 401` y `correlationId`.
  - No expone `traceId` ni detalles internos en UI (`code < 500`).
  - Previene *open redirect* validando `returnUrl` antes de construir el enlace a `/login`.

## 4. Límites Out-of-Scope
- No permitir redirecciones externas en `returnUrl` (ej. `https://...` o `//...`).
- No exponer tokens ni información de cookies HttpOnly.
