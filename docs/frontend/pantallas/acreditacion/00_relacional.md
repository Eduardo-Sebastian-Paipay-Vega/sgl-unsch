# 00. Documentación Relacional — SCR-029: Dossier de Acreditación Universitaria ICACIT / SUNEDU

> Fuente única de trazabilidad de la pantalla `/acreditacion` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-029` |
| **Nombre funcional** | Dossier de Acreditación Universitaria ICACIT / SUNEDU |
| **Ruta URL** | `/acreditacion` |
| **Módulo** | `M4 analytics` |
| **Grupo / Superficie** | `internal` |
| **Release** | `MVP` (`RF-087` Dossier SUNEDU/ICACIT) · `R2` (`RF-088` encuestas post-práctica) |
| **Requisitos Funcionales (RF)** | `RF-087`, `RF-088` |
| **Casos de Uso (CU)** | `CU-ANA-87`, `CU-ANA-88` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (filtrado territorial según `ambitos_usuario`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Generador automatizado del dossier documental inmutable de evidencias de infraestructura de laboratorios para licenciamiento institucional **SUNEDU (CBC IV)** y acreditación de programas **ICACIT (Criterio 6)** (`RF-087`), complementado en R2 con consolidación de encuestas de satisfacción post-práctica (`RF-088`).
1. El usuario autenticado ingresa a `/acreditacion`.
2. Selecciona `escuela_id`, `periodo_academico` (ej. `2026-II`) y el estándar objetivo (`estandar`: `SUNEDU | ICACIT | AMBOS`).
3. El sistema audita el cumplimiento de indicadores y muestra el semáforo de evidencias por criterio (inventarios, mantenimiento, MSDS/SST, sesiones de práctica).
4. Revisa y previsualiza las evidencias vinculadas por criterio normativo.
5. Presiona "Compilar Dossier Completo" para generar y persistir un paquete inmutable en `dossiers_acreditacion` con `hash_integridad` SHA-256 y descargarlo en PDF foliado con índice.

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `003`, `004`, `005`):**
  - `dossiers_acreditacion` (`id`, `escuela_id`, `periodo_academico`, `estandar` IN `('SUNEDU', 'ICACIT', 'AMBOS')`, `resumen_indicadores` JSONB, `hash_integridad` CHAR(64), `generado_por_id`, `generado_en`; append-only via `trg_dossiers_append_only`)
  - `escuelas` (`id`, `facultad_id`, `codigo_oficial`, `nombre`)
  - `laboratorios` (`id`, `escuela_id`, `codigo_sala`, `nombre_lab`, `capacidad_puestos`)
  - `activos` (`id`, `laboratorio_id`, `condicion_tecnica`, `situacion_patrimonial`)
  - `sesiones_practica` (`id`, `laboratorio_id`, `estado`, `hash_bitacora`)
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `POST /api/v1/calidad/acreditacion/dossier` (`RF-087`, `PLANNED`, reemplaza al `STUB` `GET /api/v1/analytics/icacit-dossier`).
  - `POST /api/v1/calidad/encuestas-post-practica` (`RF-088`, `PLANNED`, Release 2).
  - *(Nota: `m4-analytics.md` referencia `GET /api/v1/analytics/accreditation/status` para la consulta previa del semáforo de cumplimiento).*

## 4. Límites Out-of-Scope
- No permitir edición ni eliminación de un dossier ya compilado (`dossiers_acreditacion` es estrictamente append-only).
- No incorporar evaluaciones docentes ni calificaciones estudiantiles (solo infraestructura, equipamiento, seguridad y encuestas post-práctica de servicio de laboratorio en R2).
