# 00. Documentación Relacional — SCR-032: Auditoría Automatizada de Consistencia Operacional

> Fuente única de trazabilidad de la pantalla `/auditoria/consistencia` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-032` |
| **Nombre funcional** | Auditoría Automatizada de Consistencia Operacional |
| **Ruta URL** | `/auditoria/consistencia` |
| **Módulo** | `M4 analytics` |
| **Grupo / Superficie** | `internal` |
| **Release** | `R2` |
| **Requisitos Funcionales (RF)** | `RF-052` |
| **Casos de Uso (CU)** | `CU-AUD-52` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN` (acceso exclusivo) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Herramienta de diagnóstico de integridad operacional entre módulos: verifica invariantes de `modelos-estado.md` y reglas de negocio (ej. activos `DE_BAJA` con `disponibilidad <> 'DISPONIBLE'`, activos `OPERATIVO` con tickets activos, custodios o ámbitos inconsistentes) mostrando las discrepancias detectadas por severidad y módulo.
1. `ADMIN` accede a `/auditoria/consistencia` y presiona "Ejecutar Diagnóstico de Reglas".
2. El sistema ejecuta la verificación cruzada y muestra el resumen de salud de datos (porcentaje de coherencia y conteo por severidad).
3. Filtra anomalías por `severidad` (`TODAS | ALTA | MEDIA | BAJA`) y `modulo` (`TODOS | IDENTIDAD | ACTIVOS | SOPORTE | ACADEMICO`).
4. Examina la descripción del conflicto y la sugerencia de regularización (navegando al registro afectado o ejecutando corrección guiada/atómica si se habilita en backend con registro en `M5 integrity`).

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `002`, `003`, `004`, `005`):**
  - `activos` (invariante `ck_activos_baja_sin_movimiento`, tres ejes `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`, `responsable_custodio_id`)
  - `puestos_trabajo` (`laboratorio_id`, `condicion`)
  - `tickets_incidencia` (`activo_id`, `laboratorio_id`, `estado`, `tecnico_asignado_id`)
  - `laboratorios`, `usuario_roles`, `ambitos_usuario` (consistencia de roles vs ámbitos territoriales)
  - `auditoria_eventos` (registro en `M5 integrity` de ejecuciones de diagnóstico y eventuales reparaciones)
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/auditoria/consistencia` (`RF-052`, `PLANNED`, consulta de resultados de consistencia en modo solo lectura).
  - `POST /api/v1/auditoria/consistencia/ejecutar` (`RF-052`, `PLANNED`, dispara una nueva corrida de verificación).
  - *(Nota: `routes-map.json` define esta pantalla como «solo lectura», mientras que `m4-analytics.md` contempla `POST /api/v1/analytics/consistency/repair` para reparación atómica con registro en M5; la acción de reparación queda supeditada a confirmación explícita en backend).*

## 4. Límites Out-of-Scope
- Acceso estrictamente denegado (`403`) a `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB` y `TECNICO`.
- No permitir edición directa de SQL ni mutaciones silenciosas sin transacción atómica y registro en `auditoria_eventos`.
