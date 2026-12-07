# 00. Documentación Relacional — SCR-050: Estado del Sistema: Catálogo de Demostración de Estados del Sistema

> Fuente única de trazabilidad de la pantalla `/estados-sistema` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-050` |
| **Nombre funcional** | Estado del Sistema: Catálogo de Demostración de Estados del Sistema |
| **Ruta URL** | `/estados-sistema` (`apps/web/src/app/(system)/estados-sistema/page.tsx`) |
| **Módulo** | `sistema-errores` |
| **Grupo / Superficie** | `system` |
| **Requisitos Funcionales (RF)** | Transversal (`RNF` Calidad UI / Auditoría Visual) |
| **Casos de Uso (CU)** | Transversal (`CU-SYS-CATALOGO`) |
| **Actores / Roles RBAC** | `publico` *(nota de `routes-map.json`: restringir a entorno de desarrollo o rol `ADMIN` antes de despliegue a producción)* |
| **Estado / Etapa Datos** | `IMPLEMENTED` · `MVP` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Página de auditoría visual e interactiva interna para verificar todos los estados del sistema (`ErrorScreen` 400–504, `EmptyState`, `SkeletonScreen`, `FullPageLoader`, `OfflineIndicator`, `BackgroundProcessingState`, `SuccessState`, `ForceUpdateGate`) y sus animaciones SVG CSS tokenizadas en `apps/web/src/shared/system-states/`.
1. El desarrollador o evaluador accede a `/estados-sistema`.
2. Selecciona o inspecciona cada estado del sistema mediante pestañas/controles interactivos.
3. Verifica en vivo contraste, modo oscuro, `prefers-reduced-motion`, `traceId` en errores `5xx`, cuenta regresiva `429` y responsividad.

## 3. Contrato RFC 9457, `traceId` y Relaciones con Backend
- **Entidades / Tablas BD relacionadas:** No aplica (catálogo estático/interactivo en cliente).
- **Comportamiento RFC 9457 & `traceId`:**
  - Simula de forma segura `traceId` de ejemplo para los estados `500`, `502`, `503` y `504`, `retryAfterSeconds` para `429` y `estimatedReturn` para `503`.

## 4. Límites Out-of-Scope
- No exponer en producción a usuarios finales sin restricción previa (`ADMIN` o feature flag de desarrollo, según `routes-map.json`).
- No realizar llamadas reales mutantes al backend.
