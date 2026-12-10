# 00. Documentación Relacional — SCR-001: Portal Público / Landing Page Institucional

> Fuente única de trazabilidad de la pantalla `/` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-001` |
| **Nombre funcional** | Portal Público / Landing Page Institucional |
| **Ruta URL** | `/` |
| **Archivo Frontend** | `apps/web/src/app/page.tsx` (`modules/landing`) |
| **Módulo** | `portal-publico` |
| **Grupo / Superficie** | `public` |
| **Requisitos Funcionales (RF)** | Sin RF asignado (`[]` en `routes-map.json`; superficie pública institucional) |
| **Casos de Uso (CU)** | Sin CU asignado (`[]` en `routes-map.json`; navegación a `/login` y `/qr/[codigo]`) |
| **Actores / Roles RBAC** | `publico` (acceso anónimo sin sesión ni JWT) |
| **Estado / Etapa Datos** | `IMPLEMENTED` (landing estática) · `FRONTEND_FIRST_STUB` (directorio/estadísticas públicas) |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Presentar la infraestructura tecnológica y de laboratorios de la UNSCH, difundir los servicios de cómputo y especializados, y proveer acceso directo al sistema interno (`/login`) y a la consulta pública de fichas QR (`/qr/[codigo]`).
1. Usuario anónimo (docente, estudiante, visitante o auditor externo) ingresa a `/`.
2. Visualiza la barra superior institucional con escudo UNSCH y accesos directos ("Ingresar a la Plataforma", "Consultar QR").
3. Explora el Hero Section y el Bento Grid con indicadores agregados de capacidad, facultades y laboratorios activos.
4. Filtra el directorio público de laboratorios por facultad (`facultad_filtro`) o busca por nombre/código de sala (`termino_busqueda`).
5. Navega hacia `/login` para autenticación institucional (`SCR-003`) o hacia `/qr/[codigo]` para consulta de un bien patrimonial.

## 3. Relaciones con Base de Datos y Endpoints
- **Tablas BD reales relacionadas (`001_initial_schema.sql`, `002_identidad_integridad.sql`):**
  - `facultades` (`id`, `codigo_oficial`, `nombre`, `esta_activa`) — solo lectura agregada de facultades activas.
  - `escuelas` (`id`, `facultad_id`, `codigo_oficial`, `nombre`, `esta_activa`) — agrupación académica pública.
  - `laboratorios` (`id`, `escuela_id`, `codigo_sala`, `nombre_lab`, `pabellon`, `piso`, `capacidad_puestos`, `tipo_ambiente`, `es_multidisciplinario`, `esta_activo`) — directorio público de salas (`esta_activo = true`).
  - `puestos_trabajo` (`id`, `laboratorio_id`, `condicion`) — conteo agregado de puestos disponibles (sin datos de red ni inventario sensible).
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `routes-map.json` no declara endpoints propios para `/` (ruta `IMPLEMENTED` sobre `modules/landing`).
  - Endpoint público relacionado para consulta QR saliente: `GET /api/v1/public/activos/qr/{token}` (`PLANNED`, `auth: public`, `RF-047`, `CU-ACT-47`).
  - Endpoints previstos en `docs/frontend/modulos/portal-publico.md` (pendientes de alta en `routes-map.json`): `GET /api/v1/public/labs-summary`, `GET /api/v1/public/stats`.

## 4. Límites Out-of-Scope
- Prohibido exponer direcciones IP, MAC, números de serie, costos patrimoniales, nombres de custodios o datos personales (`Ley N.º 29733`, `RN-ACT-32..34`).
- Prohibido crear cuentas de docentes o estudiantes ni formularios de registro público (catálogo cerrado de 4 roles en `PLAN_MAESTRO.md` §VI).
- No incorporar funcionalidades ni flujos transaccionales de inventario o mesa de ayuda dentro de `/`.
