# 00. Documentación Relacional — SCR-006: Directorio y Catálogo de Laboratorios y Salas Especializadas

> Fuente única de trazabilidad de la pantalla `/laboratorios` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-006` |
| **Nombre funcional** | Directorio y Catálogo de Laboratorios y Salas Especializadas |
| **Ruta URL** | `/laboratorios` |
| **Archivo Frontend** | `apps/web/src/app/(dashboard)/laboratorios/page.tsx` (`STUB`) |
| **Módulo** | `M1 identity` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-005` |
| **Casos de Uso (CU)** | `CU-ORG-05` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (filtrado por `ambitos_usuario`) |
| **Estado / Etapa Datos** | `SPEC` (`STUB` en ruta frontend) · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Proveer un directorio operativo de las salas de cómputo, laboratorios especializados y depósitos autorizados bajo el ámbito territorial del usuario, mostrando aforo, custodio principal vigente y accesos directos a su inventario, estaciones y mapa 2D.
1. Usuario autenticado accede a `/laboratorios`; el backend filtra automáticamente según su ámbito (`ADMIN`: global; `RESPONSABLE_FACULTAD`: facultades asignadas; `RESPONSABLE_LAB` y `TECNICO`: laboratorios asignados en `ambitos_usuario`).
2. Filtra por `facultad_id`, `tipo_ambiente` (`TODOS` | `LABORATORIO` | `DEPOSITO`) o busca por código/nombre.
3. Conmuta entre vista Grilla de tarjetas y vista Tabla según necesidad operativa.
4. Selecciona una sala para consultar su resumen (capacidad, puestos operativos, custodio principal) en un panel lateral.
5. Navega directamente a `/laboratorios/[id]/mapa` (`RF-058`, M4), `/laboratorios/[id]/estaciones` (`RF-056`/`RF-053`, M2) o `/activos?laboratorioId=[id]` (`RF-016`, M2).

## 3. Relaciones con Base de Datos y Endpoints
- **Tablas BD reales relacionadas (`001_initial_schema.sql`, `002_identidad_integridad.sql`):**
  - `laboratorios` (`id`, `escuela_id`, `codigo_sala`, `nombre_lab`, `pabellon`, `piso`, `capacidad_puestos`, `tipo_ambiente` IN `'LABORATORIO'|'DEPOSITO'`, `es_multidisciplinario`, `esta_activo`, `version`).
  - `escuelas` (`id`, `facultad_id`, `codigo_oficial`, `nombre`).
  - `facultades` (`id`, `codigo_oficial`, `nombre`).
  - `puestos_trabajo` (`id`, `laboratorio_id`, `condicion`) — cálculo de estaciones operativas vs capacidad.
  - `laboratorio_responsables` + `usuarios` (`es_principal = true`, `fecha_fin IS NULL`) — identificación del custodio principal vigente.
  - `ambitos_usuario` (`usuario_id`, `facultad_id`, `laboratorio_id`) — restricción territorial por rol.
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/laboratorios` (`PLANNED`, `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `RF-005`, `CU-ORG-05`).
  - *Previsto en `m1-identity.md` (pendiente de alta en `routes-map.json`):* `GET /api/v1/laboratorios/{id}/summary`.

## 4. Límites Out-of-Scope
- No realizar aquí creación, edición estructural ni designación de custodios (corresponde exclusivamente a `ADMIN` en `SCR-004` `/organizacion`).
- No mostrar salas fuera del ámbito territorial asignado al usuario en `ambitos_usuario` (`RN-SEG-06`, `RN-SEG-07`).
- No duplicar la edición del mapa 2D ni el CRUD de estaciones dentro de `/laboratorios`.
