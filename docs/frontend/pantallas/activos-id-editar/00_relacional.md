# 00. Documentación Relacional — SCR-010: Edición de Activo con Concurrencia Optimista

> Fuente única de trazabilidad de la pantalla `/activos/[id]/editar` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-010` |
| **Nombre funcional** | Edición de Activo con Concurrencia Optimista |
| **Ruta URL** | `/activos/[id]/editar` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Requisitos Funcionales (RF)** | `RF-009`, `RF-011`, `RF-012`, `RF-013`, `RF-039` |
| **Casos de Uso (CU)** | `CU-ACT-09`, `CU-ACT-11`, `CU-ACT-12`, `CU-ACT-13`, `CU-SEG-39` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_LAB` (catálogo cerrado `matriz-rol-operacion.md`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Modificar los datos descriptivos, técnicos, categorización y ubicación física de un activo existente, protegiendo la integridad patrimonial mediante **concurrencia optimista** (`If-Match: <version>`) y bloqueando la mutación del identificador UUID y del `codigo_institucional` (`RN-ACT-08`).
1. Operador autorizado (`ADMIN` o `RESPONSABLE_LAB`) accede a `/activos/[id]/editar` desde `/activos/[id]` o `/activos`.
2. El sistema precarga los valores actuales de la entidad junto con su `version` actual.
3. Campos inmutables (`id` UUID, `codigo_institucional`, `token_publico_qr`) permanecen en estado **Read-Only** (`disabled` / `readOnly`). Si `situacion_patrimonial === 'DE_BAJA'`, el formulario completo se bloquea (`INV-ACT-01`).
4. El operador modifica campos permitidos (`categoria`, `marca`, `modelo`, `numero_serie`, `especificaciones_tecnicas`, `laboratorio_id`, `puesto_id`, `posicion_fisica`).
5. Al presionar **"Guardar Cambios"**, el cliente envía `PATCH /api/v1/activos/:id` (y `PATCH /api/v1/activos/:id/ubicacion` si cambió ubicación física) con cabecera obligatoria `If-Match: <version>` y `X-CSRF-Token`.
6. Si otro usuario modificó el activo concurrentemente, el servidor responde `412 Precondition Failed` (o `409 Conflict`) y la UI ofrece comparar/recargar la última versión sin descartar los cambios locales del operador.

## 3. Relaciones con Base de Datos (PostgreSQL 16 — `001` y `003`) y Endpoints
- **Tablas BD relacionadas:**
  - `activos`: actualización de `categoria`, `marca`, `modelo`, `numero_serie` (recalcula `serie_normalizada`), `especificaciones_tecnicas` (JSONB), `laboratorio_id`, `puesto_id`, `posicion_fisica`, `version = version + 1`, `actualizado_en`. Protegido por trigger `trg_activos_identidad` que bloquea cambios en `id`, `codigo_institucional` y salida de `DE_BAJA`.
  - `categorias_activo`: catálogo de 12 categorías (`RF-011`).
  - `esquemas_atributos`: validación JSON Schema de `especificaciones_tecnicas` (`RF-012`).
  - `laboratorios` & `puestos_trabajo`: asignación física (`RF-013`).
  - `auditoria_eventos`: registro inmutable del diff estructurado (valores previos/nuevos, actor, IP, `RF-039`).
- **Endpoints API previstos:**
  - `GET /api/v1/activos/:id` (alias `/api/v1/assets/:id`) — Carga inicial incluyendo `version` y ETag.
  - `PATCH /api/v1/activos/:id` — Cabeceras: `If-Match: <version>`, `X-CSRF-Token`. Códigos HTTP: `200 OK`, `400 Bad Request`, `403 Forbidden`, `409 Conflict` / `412 Precondition Failed`, `422 ASSET_DECOMMISSIONED` / `SCHEMA_VALIDATION_FAILED`.
  - `PATCH /api/v1/activos/:id/ubicacion` — Cabeceras: `If-Match: <version>`, `X-CSRF-Token`. Actualización de `laboratorio_id`, `puesto_id`, `posicion_fisica` (`RF-013`).

## 4. Límites Out-of-Scope
- Prohibido editar `id` UUID, `codigo_institucional` (`RN-ACT-08`) o reactivar un activo en `DE_BAJA` (`INV-ACT-01`).
- Los cambios de `condicion_tecnica` o `situacion_patrimonial` se gestionan mediante flujos dedicados (`/activos/[id]?tab=estado` o `/activos/movimientos`), no arbitrariamente aquí.
- No incorporar funcionalidades ni campos fuera de `RF-009, RF-011, RF-012, RF-013, RF-039`.
