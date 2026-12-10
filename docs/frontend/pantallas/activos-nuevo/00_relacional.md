# 00. Documentación Relacional — SCR-008: Alta Individual de Activo TI / Instrumental

> Fuente única de trazabilidad de la pantalla `/activos/nuevo` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-008` |
| **Nombre funcional** | Alta Individual de Activo TI / Instrumental |
| **Ruta URL** | `/activos/nuevo` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Requisitos Funcionales (RF)** | `RF-007`, `RF-008`, `RF-009`, `RF-011`, `RF-012`, `RF-013`, `RF-060`, `RF-046` |
| **Casos de Uso (CU)** | `CU-ACT-07`, `CU-ACT-08`, `CU-ACT-09`, `CU-ACT-11`, `CU-ACT-12`, `CU-ACT-13`, `CU-ACT-60`, `CU-ACT-46` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_LAB` (catálogo cerrado `matriz-rol-operacion.md`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Formulario estructurado en secciones temáticas para el alta individual de un activo patrimonial: asignación de UUID (`RF-008`), código institucional inmutable (`RF-009`), categorización oficial (`RF-011`), especificaciones técnicas dinámicas por tipo de laboratorio (`RF-012`, `RF-060`), ubicación física en sala/puesto (`RF-013`), documentos/garantía (`RF-046`) y generación automática de código QR (`token_publico_qr`).
1. Operador (`ADMIN` o `RESPONSABLE_LAB`) ingresa a `/activos/nuevo`.
2. Completa **Datos Patrimoniales** (`codigo_institucional` `^[A-Z0-9][A-Z0-9-]{2,49}$`, `codigo_patrimonial_sbn` opcional de 12 dígitos, `marca`, `modelo`, `numero_serie` con normalización `S/N` / `N/A`, `fecha_adquisicion`).
3. Selecciona **Categoría** (`categorias_activo`: 12 categorías oficiales; determina `requiere_serie`) y **Ubicación** (`laboratorio_id` y `puesto_id` / `posicion_fisica`).
4. El formulario carga dinámicamente el esquema JSON de **Especificaciones Técnicas** (`esquemas_atributos`) según `tipos_laboratorio` del laboratorio seleccionado (`COMPUTO`, `BIOMEDICO`, `QUIMICA`, `FISICA`, `CIVIL`).
5. Adjunta ficha técnica o fotografía opcional (`RF-046`).
6. Presiona **"Guardar y Registrar Activo"**: envía `POST /api/v1/activos` con cabecera `Idempotency-Key` y `X-CSRF-Token`.
7. Tras `201 Created`, recibe el `id` UUID v4 y `token_publico_qr`, muestra diálogo con etiqueta QR imprimible y permite ir a `/activos/[id]`.

## 3. Relaciones con Base de Datos (PostgreSQL 16 — `001` y `003`) y Endpoints
- **Tablas BD relacionadas:**
  - `activos`: inserción de nuevo registro con `id` (UUID v4), `codigo_institucional` (UNIQUE), `codigo_patrimonial_sbn` (CHAR 12 opcional), `categoria` (FK), `marca`, `modelo`, `numero_serie`, `serie_normalizada` (generada, índice único `(upper(btrim(marca)), serie_normalizada)`), `condicion_tecnica = 'OPERATIVO'`, `disponibilidad = 'DISPONIBLE'`, `situacion_patrimonial = 'ACTIVO'`, `laboratorio_id` (FK), `puesto_id` (FK opcional), `responsable_custodio_id` (FK), `posicion_fisica`, `esquema_atributos_id` (FK), `especificaciones_tecnicas` (JSONB), `token_publico_qr` (UNIQUE), `version = 1`.
  - `categorias_activo`: catálogo de 12 categorías (`codigo`, `nombre`, `requiere_serie`, `periodicidad_dias`).
  - `tipos_laboratorio` & `esquemas_atributos`: definición JSON Schema por `tipo_laboratorio` y `version_esquema` (`RF-060`).
  - `laboratorios` & `puestos_trabajo`: salas permitidas según ámbito RBAC y sus estaciones (`uq_lab_puesto`).
  - `auditoria_eventos`: registro inmutable WORM del alta (`RF-007`).
- **Endpoints API previstos:**
  - `GET /api/v1/catalogos/categorias` — Catálogo de categorías (`RF-011`, caché Redis 60s).
  - `GET /api/v1/identity/organization/laboratories` — Salas permitidas por ámbito RBAC (`RF-013`).
  - `GET /api/v1/configuracion/tipos-laboratorio` — Esquemas de atributos vigentes por tipo de laboratorio (`RF-060`).
  - `POST /api/v1/activos` (alias contractual `POST /api/v1/assets`) — Cabeceras: `Idempotency-Key` (obligatoria), `X-CSRF-Token`, cookie sesión. Códigos HTTP: `201 Created`, `400 Bad Request`, `403 Forbidden`, `409 DUPLICATE_ASSET_CODE` / `DUPLICATE_SERIAL`, `422 INVALID_ASSET_CATEGORY` / `SCHEMA_VALIDATION_FAILED`.
  - `GET /api/v1/activos/:id/qr` — Obtención de etiqueta QR generada tras el alta.

## 4. Límites Out-of-Scope
- No permitir seleccionar estados iniciales distintos a los canónicos (`OPERATIVO`, `DISPONIBLE`, `ACTIVO`).
- No permitir editar el `id` UUID ni crear nuevas categorías o tipos de laboratorio desde este formulario (eso corresponde a configuración `ADMIN`).
- No incorporar funcionalidades ni campos fuera de `RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046`.
