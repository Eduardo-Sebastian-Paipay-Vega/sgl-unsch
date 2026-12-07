# 00. Documentación Relacional — SCR-009: Ficha Integral del Activo (Pestañas Multidimensionales)

> Fuente única de trazabilidad de la pantalla `/activos/[id]` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-009` |
| **Nombre funcional** | Ficha Integral del Activo (Pestañas Multidimensionales) |
| **Ruta URL** | `/activos/[id]` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Requisitos Funcionales (RF)** | `RF-015`, `RF-014`, `RF-010`, `RF-031`, `RF-064`, `RF-057`, `RF-074` |
| **Casos de Uso (CU)** | `CU-ACT-15`, `CU-ACT-14`, `CU-ACT-10`, `CU-ANL-31`, `CU-ACT-64`, `CU-ACT-57`, `CU-ACT-74` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Vista de 360 grados de un bien patrimonial con pestañas sincronizadas con query string (`?tab=resumen|estado|qr|historial|mantenimiento|economica`), exponiendo los 3 ejes de estado, etiqueta QR imprimible, trazabilidad histórica, mantenimientos y datos económicos/componentes (R2/R3).
1. Usuario autenticado accede a `/activos/[id]` desde `/activos` o mediante escaneo interno.
2. Visualiza el **Banner Superior** con `codigo_institucional`, `id` UUID, ubicación actual, tags de los **3 ejes de estado** (`condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`) y botones de acción según rol (`Editar`, `Cambiar Estado`, `Imprimir QR`).
3. Navega por las pestañas:
   - **Resumen (`RF-015`, `RF-064`, `RF-074`):** datos generales, especificaciones técnicas JSONB, componentes internos/topología (R2/R3) y notas internas restringidas a `ADMIN`/`RESPONSABLE_LAB`.
   - **Estado 3 Ejes (`RF-014`):** panel de transiciones autorizadas respetando invariantes `INV-ACT-01..07` con control `If-Match`.
   - **Etiqueta QR (`RF-010`):** visor de `token_publico_qr` en alta resolución, descarga PNG/SVG e impresión.
   - **Historial y Trazabilidad (`RF-031`):** línea de tiempo inmutable de traslados, custodios y cambios de estado (`auditoria_eventos`).
   - **Mantenimiento y Económica (`RF-057`, `RF-031`):** tickets (`tickets_incidencia`), intervenciones y pasaporte/depreciación lineal (R2/R3).

## 3. Relaciones con Base de Datos (PostgreSQL 16 — `001` y `003`) y Endpoints
- **Tablas BD relacionadas:**
  - `activos`: ficha completa, 3 ejes de estado, `token_publico_qr`, `especificaciones_tecnicas`, `version` (para `If-Match` en `RF-014`).
  - `categorias_activo` & `esquemas_atributos`: metadatos de categoría y esquema técnico vigente al momento del registro.
  - `laboratorios` & `puestos_trabajo`: ubicación física actual.
  - `tickets_incidencia`: historial de incidencias y mantenimientos asociados al `activo_id`.
  - `auditoria_eventos`: línea de tiempo inmutable (`entidad = 'activos'`, `entidad_id = id`).
- **Endpoints API previstos:**
  - `GET /api/v1/activos/:id` (alias `/api/v1/assets/:id`) — `RF-015`. Códigos: `200`, `403`, `404 ASSET_NOT_FOUND`.
  - `PATCH /api/v1/activos/:id/estado` — `RF-014`. Cabeceras: `If-Match`, `X-CSRF-Token`. Códigos: `200`, `409`/`412 Precondition Failed`, `422 ILLEGAL_STATE_TRANSITION` / `ASSET_DECOMMISSIONED`.
  - `GET /api/v1/activos/:id/qr` — `RF-010`. Devuelve payload/imagen de etiqueta QR (`200`, `404`).
  - `GET /api/v1/assets/:id/history` — `RF-031` (historial de eventos y traslados).
  - `GET /api/v1/assets/:id/maintenance` — Historial de tickets e intervenciones.
  - `GET /api/v1/assets/:id/depreciation` — `RF-057` / `RF-064` (pasaporte/depreciación R2/R3).

## 4. Límites Out-of-Scope
- No permitir edición libre de campos descriptivos o ubicación desde esta vista (redirige a `/activos/[id]/editar`).
- No permitir transición directa a `DE_BAJA` ni saltos ilegales de estado (validado en backend `INV-ACT-01..07`).
- Notas internas sensibles ocultas para roles distintos a `ADMIN` y `RESPONSABLE_LAB`.
- No incorporar funcionalidades ni campos fuera de `RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074`.
