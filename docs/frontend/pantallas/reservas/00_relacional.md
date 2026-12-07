# 00. Documentación Relacional — SCR-034: Calendario y Reservas Extraordinarias de Laboratorios

> Fuente única de trazabilidad de la pantalla `/reservas` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-034` |
| **Nombre funcional** | Calendario y Reservas Extraordinarias de Laboratorios |
| **Ruta URL** | `/reservas` |
| **Módulo** | `M6 academic` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-062`, `RF-063`, `RF-076` |
| **Casos de Uso (CU)** | `CU-ACA-62`, `CU-ACA-63`, `CU-ACA-76` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_LAB` (catálogo cerrado MVP) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` · Release `R2` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Gestión de solicitudes de uso extraordinario de salas de cómputo y laboratorios (exámenes de admisión, talleres, sustentaciones o contingencias académicas) con validación de aforo y traslapes (`RF-062`), auditoría de preparación previa de la sesión (`RF-063`) y búsqueda de laboratorios alternativos ante contingencias técnicas (`RF-076`).
1. Usuario autorizado (`ADMIN` o `RESPONSABLE_LAB`) consulta el calendario semanal/mensual de disponibilidad por facultad y laboratorio.
2. Registra una nueva solicitud extraordinaria validando capacidad máxima de la sala y ausencia de traslapes horarios (`RF-062`).
3. Ejecuta la auditoría de preparación previa (`readiness`) verificando puestos habilitados y equipamiento operativo antes de la sesión (`RF-063`).
4. Ante una contingencia (falla eléctrica, mantenimiento correctivo o inhabilitación de sala), consulta salas alternativas compatibles en aforo y horario (`RF-076`).
5. El responsable aprueba o rechaza solicitudes pendientes con motivo formal.

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Entidades / Tablas BD relacionadas (`database/migrations/005_academico_analitica.sql` y `001`):**
  - `laboratorios` (aforo máximo, facultad/escuela y estado operativo).
  - `puestos_trabajo` (`condicion` `'HABILITADO' | 'INHABILITADO'` para cálculo de disponibilidad real y `readiness`).
  - `activos` (equipamiento operativo asignado al laboratorio).
  - `sesiones_practica` (sesiones programadas/abiertas para auditoría de preparación `RF-063`).
  - `grupos_practica` (contexto académico de referencia cuando aplica contingencia).
  - *(Nota de esquema: la tabla específica de reservas extraordinarias se definirá en migración de Release 2 conforme a `SDD-M4-M6-analytics-academic.md`).*
- **Endpoints API previstos (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/academico/reservas` / `POST /api/v1/academico/reservas` (`RF-062`, `PLANNED`) — consulta y registro de reservas extraordinarias.
  - `GET /api/v1/academic/readiness/:sessionId` (`RF-063`, `STUB`) y `POST /api/v1/academico/sesiones/{id}/auditar-preparacion` (`RF-063`, `PLANNED`) — auditoría de preparación previa.
  - `POST /api/v1/academico/contingencias/buscar-alternativas` (`RF-076`, `PLANNED`) — búsqueda de salas alternativas ante contingencias.
  - Formato de error estándar: **RFC 9457** (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`, `code`, `correlationId`).

## 4. Límites Out-of-Scope
- No incorporar funcionalidades ni campos fuera de `RF-062`, `RF-063` y `RF-076`.
- No exponer autogestión pública de reservas sin rol institucional `ADMIN` o `RESPONSABLE_LAB`.
