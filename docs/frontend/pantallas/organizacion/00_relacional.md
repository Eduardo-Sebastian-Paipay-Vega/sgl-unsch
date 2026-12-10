# 00. Documentación Relacional — SCR-004: Estructura Organizacional (Facultades, Escuelas, Salas y Custodios)

> Fuente única de trazabilidad de la pantalla `/organizacion` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-004` |
| **Nombre funcional** | Estructura Organizacional (Facultades, Escuelas, Salas y Custodios) |
| **Ruta URL** | `/organizacion` (`?tab=facultades\|escuelas\|laboratorios\|custodios`) |
| **Archivo Frontend** | `apps/web/src/app/(dashboard)/organizacion/page.tsx` (`PLANNED`) |
| **Módulo** | `M1 identity` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-003`, `RF-004`, `RF-005`, `RF-006` |
| **Casos de Uso (CU)** | `CU-ORG-03`, `CU-ORG-04`, `CU-ORG-05`, `CU-ORG-06` |
| **Actores / Roles RBAC** | `ADMIN` (exclusivo; otros roles reciben `403 Forbidden` sin cerrar sesión) |
| **Estado / Etapa Datos** | `SPEC` (`PLANNED` en `routes-map.json`) · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Gestionar la jerarquía física y académica de la UNSCH: registrar facultades, escuelas profesionales, salas de laboratorios/depósitos y designar formalmente custodios y responsables con historial vigente.
1. `ADMIN` accede a `/organizacion` y navega entre las 4 pestañas (`?tab=`): **Facultades** (`RF-003`), **Escuelas** (`RF-004`), **Laboratorios** (`RF-005`) y **Custodios** (`RF-006`).
2. Filtra las salas por facultad o escuela profesional adscrita y busca por código o nombre.
3. Hace clic en el botón primario contextual (ej. `"+ Nuevo Laboratorio"`) para abrir el diálogo modal de creación/edición.
4. En **Laboratorios**, selecciona `tipo_ambiente` (`LABORATORIO` o `DEPOSITO`): si es `DEPOSITO`, `capacidad_puestos` se bloquea automáticamente en `0` (`RN-ORG-09`, `ck_laboratorios_capacidad`). En edición, `codigo_sala` es de solo lectura (`RN-ORG-05`, `trg_laboratorios_codigo_inmutable`).
5. En **Custodios**, designa usuario, `documento_designacion`, `fecha_inicio` y marca `es_principal` (único principal vigente por sala, `uq_responsable_principal_vigente`).
6. Toda mutación envía cabecera `If-Match` con `version` para concurrencia optimista y registra auditoría en `auditoria_eventos` y `eventos_dominio`.

## 3. Relaciones con Base de Datos y Endpoints
- **Tablas BD reales relacionadas (`001_initial_schema.sql`, `002_identidad_integridad.sql`):**
  - `facultades` (`id`, `codigo_oficial` mayúsculas `ck_facultades_codigo_mayusculas`, `nombre`, `esta_activa`, `version`, `creado_en`, `actualizado_en`).
  - `escuelas` (`id`, `facultad_id` FK `facultades`, `codigo_oficial` mayúsculas `ck_escuelas_codigo_mayusculas`, `nombre`, `esta_activa`, `version`, `creado_en`, `actualizado_en`).
  - `laboratorios` (`id`, `escuela_id` FK `escuelas`, `codigo_sala` inmutable `trg_laboratorios_codigo_inmutable`, `nombre_lab`, `pabellon`, `piso`, `capacidad_puestos`, `tipo_ambiente` IN `'LABORATORIO'|'DEPOSITO'`, `es_multidisciplinario`, `esta_activo`, `version`, `creado_en`, `actualizado_en`).
  - `laboratorio_responsables` (`id`, `laboratorio_id`, `usuario_id`, `documento_designacion`, `es_principal`, `fecha_inicio`, `fecha_fin`, `creado_en`, índices únicos `uq_responsable_vigente` y `uq_responsable_principal_vigente`).
  - `eventos_dominio` (`entidad = 'LABORATORIO'`) y `auditoria_eventos` (WORM).
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/facultades` (`PLANNED`, `ADMIN`, `RF-003`, `CU-ORG-03`)
  - `POST /api/v1/facultades` (`PLANNED`, `ADMIN`, `RF-003`, `CU-ORG-03`)
  - `GET /api/v1/escuelas` (`PLANNED`, `ADMIN`, `RF-004`, `CU-ORG-04`)
  - `POST /api/v1/escuelas` (`PLANNED`, `ADMIN`, `RF-004`, `CU-ORG-04`)
  - `GET /api/v1/laboratorios` (`PLANNED`, `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `RF-005`, `CU-ORG-05`)
  - `POST /api/v1/laboratorios` (`PLANNED`, `ADMIN`, `RF-005`, `CU-ORG-05`)
  - `POST /api/v1/laboratorios/{id}/responsables` (`PLANNED`, `ADMIN`, `RF-006`, `CU-ORG-06`)
  - `DELETE /api/v1/laboratorios/{id}/responsables/{usuarioId}` (`PLANNED`, `ADMIN`, `RF-006`, `CU-ORG-06`)
  - *Previsto en `m1-identity.md` (pendiente de alta en `routes-map.json`):* `PATCH /api/v1/laboratorios/{id}` (con cabecera `If-Match`).

## 4. Límites Out-of-Scope
- Prohibido permitir acceso de escritura o lectura de `/organizacion` a roles distintos de `ADMIN`.
- No gestionar aquí cuentas de usuario ni contraseñas (corresponde a `SCR-005` `/usuarios`).
- No gestionar puestos de trabajo 2D ni inventario de activos (corresponde a `/laboratorios/[id]/estaciones` y `/activos`).
