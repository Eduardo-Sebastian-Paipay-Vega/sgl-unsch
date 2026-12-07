# 00. Documentación Relacional — SCR-026: Visualizador Interactivo 2D de Mapas de Laboratorio

> Fuente única de trazabilidad de la pantalla `/laboratorios/[id]/mapa` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-026` |
| **Nombre funcional** | Visualizador Interactivo 2D de Mapas de Laboratorio |
| **Ruta URL** | `/laboratorios/[id]/mapa` |
| **Módulo** | `M4 analytics` |
| **Grupo / Superficie** | `internal` |
| **Release** | `MVP` |
| **Requisitos Funcionales (RF)** | `RF-058` |
| **Casos de Uso (CU)** | `CU-ANL-58` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | Consulta: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` · Edición de layout (`PUT /layout`): `ADMIN`, `RESPONSABLE_LAB` |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Plano interactivo en 2D de la distribución física de puestos de trabajo, mesas, racks, equipos de cómputo y salidas de emergencia de un laboratorio, permitiendo identificar visualmente el estado operativo de cada puesto y acceder a la ficha del activo o abrir una incidencia.
1. Usuario accede a `/laboratorios/[id]/mapa` desde `/laboratorios` o `/inicio`.
2. Visualiza el plano 2D en SVG/Canvas con las coordenadas (`coordenada_x_2d`, `coordenada_y_2d`) de cada puesto de trabajo.
3. Los puestos se colorean semánticamente según su condición y el estado de los activos asignados (operativo, con incidencia activa/`EN_FALLA`, `EN_MANTENIMIENTO`, `INHABILITADO`/vacío).
4. Al hacer clic o tap en un puesto, se despliega un panel flotante con el resumen del bien (`codigo_institucional`, `marca`, `modelo`, `condicion_tecnica`) y acciones hacia `/activos/[id]` o registro de incidencia.
5. Si el usuario tiene rol `ADMIN` o `RESPONSABLE_LAB`, puede activar el modo edición para reubicar coordenadas y guardar con control de concurrencia (`version`).

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `003`, `005`):**
  - `laboratorios` (`id`, `codigo_sala`, `nombre_lab`, `pabellon`, `piso`, `capacidad_puestos`, `tipo_ambiente`, `tipo_laboratorio`, `version`)
  - `puestos_trabajo` (`id`, `laboratorio_id`, `codigo_puesto`, `coordenada_x_2d`, `coordenada_y_2d`, `condicion` IN `('HABILITADO', 'INHABILITADO')`, `etiqueta`, `version`, `actualizado_en`)
  - `activos` (`id`, `codigo_institucional`, `categoria`, `marca`, `modelo`, `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`, `laboratorio_id`, `puesto_id`)
  - `tickets_incidencia` (`id`, `codigo_ticket`, `activo_id`, `laboratorio_id`, `estado`, `prioridad`)
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/laboratorios/{id}/layout` (`RF-058`, `PLANNED`, lectura de puestos, coordenadas y estado de activos).
  - `PUT /api/v1/laboratorios/{id}/layout` (`RF-058`, `PLANNED`, actualización de coordenadas 2D del layout; restringido a `ADMIN` y `RESPONSABLE_LAB`).

## 4. Límites Out-of-Scope
- No implementar modelado 3D ni importación de planos AutoCAD `.dwg` en el MVP.
- No gestionar aquí la asistencia de estudiantes por puesto (eso corresponde a `/practicas` en `M6 academic`).
- No permitir edición de layout a `TECNICO` ni `RESPONSABLE_FACULTAD`.
