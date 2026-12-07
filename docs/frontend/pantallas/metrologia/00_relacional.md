# 00. Documentación Relacional — SCR-022: Protocolos de Calibración y Metrología ISO/IEC 17025

> Fuente única de trazabilidad de la pantalla `/metrologia` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-022` |
| **Nombre funcional** | Protocolos de Calibración y Metrología ISO/IEC 17025 |
| **Ruta URL** | `/metrologia` (`apps/web/src/app/(dashboard)/metrologia/page.tsx`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `R2` |
| **Requisitos Funcionales (RF)** | `RF-061` (Registro y control de calibraciones de instrumentos), `RF-075` (Gestión de certificados metrológicos ISO/IEC 17025) |
| **Casos de Uso (CU)** | `CU-MNT-61`, `CU-MNT-75` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_LAB`, `TECNICO` *(Nota `routes-map.json`: el actor «Responsable de Metrología» de fichas antiguas no es canónico y se mapea a estos roles)* |
| **Estado / Etapa Datos** | `PLANNED` · `FRONTEND_FIRST_STUB` |

### Matriz RBAC por Operación (`routes-map.json` / P-03)
| Rol Canónico | Consultar Estado Metrológico | Registrar Calibración (`RF-061`) | Registrar Certificado (`RF-075`) |
| :--- | :---: | :---: | :---: |
| `ADMIN` | Sí | Sí | Sí |
| `RESPONSABLE_LAB` | Sí | Sí | Sí |
| `TECNICO` | Sí | Sí | Sí |
| `RESPONSABLE_FACULTAD` | Fuera de alcance en pantalla | No | No |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Control metrológico de instrumentos de laboratorio (balanzas analíticas, espectrofotómetros, termómetros patrón) bajo trazabilidad ISO/IEC 17025 y evidencia para acreditación ICACIT: seguimiento de vigencia de calibración, registro de eventos de calibración e historial de certificados emitidos por entidades acreditadas (ej. INACAL).
1. El usuario accede a `/metrologia` y visualiza KPIs de vigencia (`Vigente`, `Próximo a vencer (≤30/60d)`, `Vencido`).
2. Filtra la tabla de instrumentos por laboratorio, estado de vigencia o búsqueda por `codigo_patrimonial_unsch` / modelo.
3. Selecciona un instrumento para registrar una calibración (`POST /api/v1/instrumentos/{id}/calibraciones`, `RF-061`) o adjuntar el certificado metrológico oficial en PDF (`POST /api/v1/metrologia/certificados`, `RF-075`).
4. Consulta y descarga certificados históricos para auditorías ICACIT / SUNEDU.

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL:**
  - Tablas MVP existentes (`001_initial_schema.sql`): `activos` (`id`, `codigo_patrimonial_unsch`, `categoria`, `marca`, `modelo`, `numero_serie`, `condicion_tecnica`, `laboratorio_id`), `laboratorios`, `usuarios`, `auditoria_eventos`.
  - Tablas específicas R2 (`calibraciones_instrumentos`, `certificados_metrologicos`): **pendientes de migración SQL en Release 2 (`006+`)**; en MVP/R2 inicial la pantalla opera contra contratos tipados (`FRONTEND_FIRST_STUB`).
- **Endpoints API (`routes-map.json`):**
  - `POST /api/v1/instrumentos/{id}/calibraciones` (`PLANNED` · `RF-061`, R2 · `ADMIN, RESPONSABLE_LAB, TECNICO`)
  - `POST /api/v1/metrologia/certificados` (`PLANNED` · `RF-075`, R2 · `ADMIN, RESPONSABLE_LAB, TECNICO`)

## 4. Límites Out-of-Scope
- No crear un rol «Responsable de Metrología» fuera del catálogo cerrado de 4 roles (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`).
- No mezclar mantenimiento preventivo general (`SCR-019`) con certificados metrológicos ISO/IEC 17025.
