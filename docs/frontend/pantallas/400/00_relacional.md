# 00. Documentación Relacional — SCR-038: Estado del Sistema: Solicitud Inválida (Bad Request)

> Fuente única de trazabilidad de la pantalla `/400` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-038` |
| **Nombre funcional** | Estado del Sistema: Solicitud Inválida (Bad Request) |
| **Ruta URL** | `/400` (`apps/web/src/app/(system)/400/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF` / `PM-03` RFC 9457; sin `RF` funcional específico) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-400`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Presentar de forma amigable un error HTTP 400 (parámetros o payload rechazados por `ValidationPipe` en NestJS) sin exponer detalles técnicos internos, permitiendo regresar o ir al inicio.
1. El cliente o `apiFetch` redirige a `/400` ante una respuesta HTTP `400 Bad Request`.
2. `ErrorScreen` (`code={400}`) renderiza la ilustración SVG tokenizada (`400`), badge `Error 400 · Solicitud inválida`, título y descripción no técnica.
3. El usuario presiona **Revisar y volver** (`router.back()`) o **Ir al inicio** (`/`).

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (pantalla de estado autocontenida sin consultas a PostgreSQL).
- **Comportamiento RFC 9457 & `traceId` (`routes-map.json` `ERROR-ENVELOPE`):**
  - El backend responde con `application/problem+json` (`type`, `title`, `status: 400`, `detail`, `instance`, `code`, conservando `statusCode`, `message`, `path` y `correlationId`).
  - Por diseño de seguridad en `ErrorScreen.tsx` (`traceId={code >= 500 ? traceId : undefined}`), en errores `400` **no** se muestra bloque de `traceId` ni stack traces.
  - Soporta `?returnUrl=` sanitizado (solo rutas internas que inician con `/` y no con `//`).

## 4. Límites Out-of-Scope
- No exponer stack traces, mensajes crudos de DTO/SQL ni cabeceras internas de servidor.
- No realizar llamadas a APIs externas para renderizar esta pantalla (debe ser 100% autocontenida).
