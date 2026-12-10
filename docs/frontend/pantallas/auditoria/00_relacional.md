# 00. Documentación Relacional — SCR-031: Visor de Pistas de Auditoría Inmutables (WORM)

> Fuente única de trazabilidad de la pantalla `/auditoria` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-031` |
| **Nombre funcional** | Visor de Pistas de Auditoría Inmutables (WORM) |
| **Ruta URL** | `/auditoria` |
| **Módulo** | `M5 integrity` |
| **Grupo / Superficie** | `internal` |
| **Release** | `MVP` |
| **Requisitos Funcionales (RF)** | `RF-037` |
| **Casos de Uso (CU)** | `CU-SEG-37` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN` (acceso exclusivo y obligatorio) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Inspección forense de pistas de auditoría inmutables (`Write Once, Read Many`): registro transaccional de todas las operaciones críticas del sistema (altas, modificaciones, eliminaciones, accesos y procesos `SISTEMA:*`) con identificación de actor, dirección IP, `correlation_id` / `traceId` y payload `detalles` JSONB (incluyendo diff antes/después).
1. `ADMIN` accede a `/auditoria` (acceso denegado `403` para cualquier otro rol).
2. Aplica filtros por `entidad`, `accion` (`CREATE | UPDATE | DELETE | LOGIN | LOGOUT`), `usuario_id` / `actor_sistema` y rango de fechas (`fecha_inicio`, `fecha_fin`).
3. Explora los registros en la tabla ordenada cronológicamente de forma descendente (`fecha_evento DESC`).
4. Selecciona una entrada para abrir el visor de diferencias JSON (`detalles`) destacando cambios anteriores y nuevos.
5. Puede verificar la integridad criptográfica (SHA-256) o exportar evidencia para control interno.

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas reales de PostgreSQL (migraciones `001`, `002`):**
  - `auditoria_eventos` (`id`, `usuario_id`, `actor_sistema`, `accion`, `entidad`, `entidad_id`, `detalles` JSONB, `direccion_ip`, `agente_usuario`, `correlation_id`, `fecha_evento`; protegida contra `UPDATE`/`DELETE`/`TRUNCATE` mediante triggers `trg_auditoria_append_only` y `trg_auditoria_sin_truncate`).
  - `usuarios` (`id`, `email`, `nombre_completo`) — resolución legible del actor humano.
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `GET /api/v1/integrity/audit-logs` (`RF-037`, `STUB` en `apps/api/src/modules/integrity/integrity.controller.ts`; acceso restringido a `ADMIN`).
  - *(Nota: `m5-integrity.md` prevé además `GET /api/v1/integrity/audit-logs/:id` y `POST /api/v1/integrity/audit-logs/verify-hash` para detalle y verificación SHA-256).*

## 4. Límites Out-of-Scope
- Prohibido exponer acciones de edición, borrado o depuración de `auditoria_eventos` (`RN-SEG-01`, `RN-SEG-25`).
- Acceso prohibido a `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB` y `TECNICO`.
