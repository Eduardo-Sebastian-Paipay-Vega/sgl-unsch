# 00. Documentación Relacional — SCR-007: Inventario General de Activos TI e Instrumental

> Fuente única de trazabilidad de la pantalla `/activos` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-007` |
| **Nombre funcional** | Inventario General de Activos TI e Instrumental |
| **Ruta URL** | `/activos` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Requisitos Funcionales (RF)** | `RF-016`, `RF-017` |
| **Casos de Uso (CU)** | `CU-ACT-16`, `CU-ACT-17` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (ámbito territorial aplicado en backend según `usuario_roles`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Bandeja central de consulta, búsqueda multicriterio y auditoría de los activos de laboratorio de la universidad con soporte para los 3 ejes independientes de estado (`condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`), paginación de servidor y exportación.
1. Usuario autenticado ingresa a `/activos` y visualiza el inventario acotado a su ámbito RBAC (`ADMIN` global, `RESPONSABLE_FACULTAD` por facultad, `RESPONSABLE_LAB`/`TECNICO` por laboratorio).
2. Utiliza la barra de búsqueda (`codigo_institucional`, `codigo_patrimonial_sbn`, `marca`, `modelo`, `numero_serie`) y filtros jerárquicos (`laboratorio_id`, `categoria`, `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`).
3. Visualiza la tabla en modo **Vista Fija** con tags de los 3 ejes de estado y alineación numérica (`tabular-nums`).
4. Accede a `/activos/[id]` (resaltando la fila abierta al volver), `/activos/[id]/editar` (solo `ADMIN` y `RESPONSABLE_LAB`), o dispara `+ Nuevo Activo` (`/activos/nuevo`) / `Importar` (`/activos/importar`).

## 3. Relaciones con Base de Datos (PostgreSQL 16 — `001` y `003`) y Endpoints
- **Tablas BD relacionadas:**
  - `activos`: columnas `id`, `codigo_institucional`, `codigo_patrimonial_sbn`, `categoria`, `marca`, `modelo`, `numero_serie`, `condicion_tecnica` (`OPERATIVO | EN_FALLA | EN_MANTENIMIENTO`), `disponibilidad` (`DISPONIBLE | PRESTADO | EN_TRASLADO`), `situacion_patrimonial` (`ACTIVO | BAJA_EN_TRAMITE | DE_BAJA`), `laboratorio_id`, `puesto_id`, `responsable_custodio_id`, `actualizado_en`. Índices: `idx_activos_busqueda_codigo`, `idx_activos_busqueda_marca_modelo`, `idx_activos_filtros`, `idx_activos_specs` (GIN).
  - `categorias_activo`: catálogo de las 12 categorías oficiales (`codigo`, `nombre`).
  - `laboratorios`: filtro y etiqueta de sala (`id`, `codigo_sala`, `nombre_lab`, `escuela_id`).
  - `puestos_trabajo`: referencia opcional de estación (`id`, `codigo_puesto`).
- **Endpoints API previstos:**
  - `GET /api/v1/activos` — Roles: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`. Query params: `q`, `laboratorio_id`, `categoria`, `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`, `page`, `limit`, `sort`. Códigos HTTP: `200 OK`, `401 Unauthorized`, `403 Forbidden`.
  - `GET /api/v1/catalogos/categorias` — Caché Redis 60s (`RF-011`).
  - `GET /api/v1/assets/export` — Exportación filtrada según ámbito RBAC (`CSV`/`XLSX`).

## 4. Límites Out-of-Scope
- No realizar edición inline directa en celdas de la tabla sin pasar por `/activos/[id]/editar` con `If-Match`.
- No permitir eliminación física de registros patrimoniales (las bajas siguen el flujo `BAJA_EN_TRAMITE → DE_BAJA` en `/activos/movimientos`).
- No incorporar funcionalidades ni campos fuera de `RF-016` y `RF-017`.
