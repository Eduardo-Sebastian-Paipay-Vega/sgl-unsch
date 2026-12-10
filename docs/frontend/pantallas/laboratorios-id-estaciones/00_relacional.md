# 00. Documentación Relacional — SCR-016: Estaciones de Trabajo y Telemetría por Computadora

> Fuente única de trazabilidad de la pantalla `/laboratorios/[id]/estaciones` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-016` |
| **Nombre funcional** | Estaciones de Trabajo y Telemetría por Computadora |
| **Ruta URL** | `/laboratorios/[id]/estaciones` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-056` (MVP), `RF-053` (R3) |
| **Casos de Uso (CU)** | `CU-ACT-56`, `CU-ACT-53` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (lectura y monitoreo; configuración de estaciones R3 `RF-053` restringida a `RESPONSABLE_LAB`, `ADMIN`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Monitorear en tiempo real el estado de las computadoras asignadas a cada puesto de trabajo del laboratorio mediante la telemetría reportada por el agente local (`RF-056`, MVP) y gestionar la configuración de estaciones y componentes/periféricos por puesto (`RF-053`, R3).
1. Usuario autorizado accede a `/laboratorios/[id]/estaciones`.
2. Observa las métricas agregadas de la sala (% en línea, apagadas, alertas por disco `<10%` libre o heartbeat vencido) y la cuadrícula de `puestos_trabajo`.
3. Hace clic en una estación para abrir el Drawer lateral con detalle de `telemetria_lecturas`: `bios_serial`, `hardware_specs`, `red_specs`, `sistema_operativo` y antigüedad del último heartbeat.
4. Ejecuta comandos remotos autorizados o, en R3 (`RF-053`), configura los componentes asociados al puesto (`RESPONSABLE_LAB`, `ADMIN`).

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Tablas PostgreSQL verificadas (`database/migrations/`):**
  - `laboratorios` (`001_initial_schema.sql`): `id`, `codigo_sala`, `nombre_lab`, `capacidad_puestos`.
  - `puestos_trabajo` (`001_initial_schema.sql`): `id`, `laboratorio_id`, `codigo_puesto`, `coordenada_x_2d`, `coordenada_y_2d`, `condicion`.
  - `activos` (`001_initial_schema.sql`, `003_activos.sql`): `id`, `codigo_institucional`, `categoria`, `marca`, `modelo`, `condicion_tecnica`, `puesto_id`.
  - `telemetria_lecturas` (`003_activos.sql`): `id`, `activo_id`, `laboratorio_id`, `bios_serial`, `hardware_specs` (JSONB), `red_specs` (JSONB), `sistema_operativo`, `recibido_en`. Cumple `RN-ACT-40` (sin datos personales).
  - `tokens_ingesta` (`003_activos.sql`): `id`, `laboratorio_id`, `hash_token` (`CHAR(64)`), `descripcion`, `revocado_en` (`RN-ACT-38`).
- **Endpoints API (`docs/arquitectura/routes-map.json` + `m2-assets.md`):**
  - `POST /api/v1/telemetria/ingesta` (`RF-056`, `CU-ACT-56`, auth `api-key` `token-de-maquina`, MVP — ingesta desde agente local)
  - `POST /api/v1/laboratorios/{id}/estaciones` (`RF-053`, `CU-ACT-53`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R3)
  - `PATCH /api/v1/estaciones/{id}/componentes` (`RF-053`, `CU-ACT-53`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R3)
  - Previstos `m2-assets.md`: `GET /api/v1/assets/workstations/:labId`, `GET /api/v1/assets/workstations/:id/telemetry`, `POST /api/v1/assets/workstations/:id/command`.

## 4. Límites Out-of-Scope
- No almacenar ni mostrar datos personales de usuarios de sesión del sistema operativo en `telemetria_lecturas` (`RN-ACT-40`).
- No exponer en UI el valor plano de `tokens_ingesta` (solo se persiste `hash_token` SHA-256, `RN-ACT-38`).
- No incorporar control de acceso físico/puertas ni reservas académicas de sesión (corresponden a `M6 academic`).
