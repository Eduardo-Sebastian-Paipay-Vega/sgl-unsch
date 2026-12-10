# 00. Documentación Relacional — SCR-049: Estado del Sistema: Sin Conexión de Red (Offline Fallback)

> Fuente única de trazabilidad de la pantalla `/offline` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-049` |
| **Nombre funcional** | Estado del Sistema: Sin Conexión de Red (Offline Fallback) |
| **Ruta URL** | `/offline` (`apps/web/src/app/(system)/offline/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF-DISP` / Resiliencia de Red) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-OFFLINE`) |
| **Actores / Roles RBAC** | `publico` |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Detectar pérdida de conectividad de red del navegador (`window.navigator.onLine`, eventos `online`/`offline` y `system-state-bus.ts`), informar al usuario sin bloquear con errores crípticos y permitir comprobar la reconexión contra `/api/health`.
1. El usuario pierde conexión o navega a `/offline`.
2. `OfflineIndicator` (`fullScreen`, `forceVisible`) renderiza `SystemStateLayout` con ilustración `offline` y badge `Sin conexión`.
3. Al presionar **Reintentar conexión**, ejecuta `GET /api/health` (`cache: 'no-store'`) mostrando estado `loading` (`Comprobando…`) y emite el estado en `system-state-bus`.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica.
- **Endpoint de comprobación:** `GET /api/health` (sonda local Next.js / API).
- **Comportamiento:** No depende de RFC 9457 externo porque opera precisamente cuando no hay conectividad.

## 4. Límites Out-of-Scope
- No implementar sincronización offline completa en esta pantalla (el modo offline-first de inventario pertenece a `FE_MOB` en Release 2).
