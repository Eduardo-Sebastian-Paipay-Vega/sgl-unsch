# 00. Documentación Relacional — SCR-014: Garantías, Contratos de Soporte y Licencias de Software

> Fuente única de trazabilidad de la pantalla `/contratos-licencias` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-014` |
| **Nombre funcional** | Garantías, Contratos de Soporte y Licencias de Software |
| **Ruta URL** | `/contratos-licencias` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-066` (R2), `RF-067` (R2) |
| **Casos de Uso (CU)** | `CU-ACT-66`, `CU-ACT-67` |
| **Actores / Roles RBAC** | `ADMIN`, `TECNICO` |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Controlar garantías de fábrica, proveedores y contratos de soporte técnico (`RF-066`) así como el licenciamiento de software académico/científico (`RF-067`), con alertas tempranas de vencimiento (30, 60 y 90 días) y control estricto de asientos asignados vs. adquiridos.
1. `ADMIN` o `TECNICO` accede a `/contratos-licencias` y visualiza el resumen de alertas por vencimiento próximo.
2. Alterna entre las pestañas de **Garantías y Contratos (`RF-066`)** y **Licencias de Software (`RF-067`)**.
3. Registra un nuevo contrato o paquete de licencias indicando proveedor, cantidad de asientos, `fecha_inicio` y `fecha_vencimiento`.
4. Asigna licencias o cobertura de garantía a activos específicos (`activos.id`), validando que no se exceda `cantidad_licencias`.

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Tablas PostgreSQL verificadas (`database/migrations/`):**
  - `activos` (`001_initial_schema.sql`, `003_activos.sql`): `id`, `codigo_institucional`, `categoria`, `marca`, `modelo`, `laboratorio_id`, `situacion_patrimonial`.
  - `laboratorios` (`001_initial_schema.sql`): `id`, `codigo_sala`, `nombre_lab`.
  - `auditoria_eventos` (`001_initial_schema.sql`): registro de altas y asignaciones.
  - *Nota R2 (`RF-066`, `RF-067`):* tablas específicas de `garantias_contratos` y `licencias_software` pendientes de migración R2 posterior a `005`.
- **Endpoints API (`docs/arquitectura/routes-map.json` + `m2-assets.md`):**
  - `POST /api/v1/activos/{id}/garantias` (`RF-066`, `CU-ACT-66`, JWT, `ADMIN`, `TECNICO`, R2)
  - `POST /api/v1/software/licencias/{id}/asignar` (`RF-067`, `CU-ACT-67`, JWT, `ADMIN`, `TECNICO`, R2)
  - Previstos `m2-assets.md`: `GET /api/v1/assets/contracts`, `POST /api/v1/assets/contracts`, `GET /api/v1/assets/licenses`, `POST /api/v1/assets/licenses`.

## 4. Límites Out-of-Scope
- No permitir asignar más asientos de licencia que `cantidad_licencias` adquiridas.
- No gestionar órdenes de compra contables ni facturación financiera (fuera de alcance en `PLAN_MAESTRO.md` §VI.4).
- No incorporar roles fuera de `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
