# Blueprint Técnico Backend — M5: Seguridad, Integridad y Observabilidad (`integrity` + `health`)

- **Módulos NestJS:** `integrity` (`apps/api/src/modules/integrity`) y `health` (`apps/api/src/modules/health`)
- **Fecha:** `2026-11-30`
- **RFs cubiertos (4):** **2 MVP** (`RF-037`, `RF-040`), **2 R2 transversales** (`RF-038`, `RF-039`)
- **Casos de uso (4):** `CU-SEG-37`, `CU-SEG-38`, `CU-SEG-39`, `CU-SEG-40`
- **Contratos enlazados:** [`routes-map.json`](../../arquitectura/routes-map.json) · [`SDD-M1-M5`](../../architecture/sdd/SDD-M1-M5-identity-integrity.md) · [`boundaries.json`](../boundaries.json)

---

## 1. Frontera del Módulo
- **Responsabilidad única:** Garantizar la inmutabilidad de la pista de auditoría (`auditoria_eventos` WORM), separar el historial de negocio (`eventos_dominio`), proveer la infraestructura transversal de idempotencia (`Idempotency-Key`, `RF-038`), concurrencia optimista (`If-Match` / `version`, `RF-039`) y exponer las sondas de salud del servicio (`RF-040`).
- **Tablas propias (`CONFIRMADO` en `001_initial_schema.sql` + `002_identidad_integridad.sql`):** `auditoria_eventos`, `eventos_dominio`, `idempotencia_operaciones`, `schema_migrations`.
- **Tablas propias (`POR DEFINIR R2/R3`):** Ninguna.
- **Interfaz pública exportada:** `IntegrityService`, `AuditWriterPort`, `IdempotencyPort`, `HealthService`.
- **Dependencias permitidas:** `DatabaseService`, `RedisService` (sin dependencias hacia módulos de negocio M1–M4/M6).
- **Fuera de alcance (Out-of-Scope):** Interceptores HTTP que escriban auditoría fuera de transacción (`AuditLogInterceptor` fue eliminado por `C-17`), o endpoints de borrado/edición sobre `auditoria_eventos`.

---

## 2. Matriz RF → CU → Funcionalidad → Rutas Backend

| RF | CU | Funcionalidad | Método y Ruta Canónica / Mecanismo | Roles RBAC | Cabeceras Clave | Release |
|---|---|---|---|---|---|---|
| `RF-037` | `CU-SEG-37` | Visor de pistas de auditoría inmutables | `GET /api/v1/integrity/audit-logs`, `GET /api/v1/integrity/audit-logs/{id}` | `ADMIN` | Cookie `sgl_sid` | **MVP** (`STUB` en listado) |
| `RF-038` | `CU-SEG-38` | Garantía de idempotencia en operaciones sensibles | `IdempotencyPort` (`idempotencia_operaciones` PG 24h + Redis `idempotency:*`) | Transversal | `Idempotency-Key` | **R2** (uso en MVP para `RF-041/042/043`) |
| `RF-039` | `CU-SEG-39` | Control de concurrencia optimista en entidades mutables | Columna `version` + `WHERE id = $1 AND version = $2` | Transversal | `If-Match` / `ETag` | **R2** (aplicado desde MVP en mutaciones) |
| `RF-040` | `CU-SEG-40` | Sondas de salud liveness / readiness / resumen | `GET /health/live`, `GET /health/ready`, `GET /api/v1/health` | `publico` | — | **MVP** (`IMPLEMENTED`) |

---

## 3. Mapa de Capas Objetivo (`apps/api/src/modules/integrity/` y `health/`)

| Capa | Ruta de Archivo | Responsabilidad |
|---|---|---|
| `presentation/` | `integrity.controller.ts`, `health.controller.ts` | `GET /integrity/audit-logs`, `GET /integrity/audit-logs/{id}`, `GET /health/{live,ready}`, `GET /api/v1/health` |
| `application/` | `query-audit-logs.use-case.ts`, `audit-writer.service.ts`, `idempotency.service.ts`, `health.service.ts` | Escritura transaccional en `auditoria_eventos` (`trx`), deduplicación por `hash_peticion` y ping real PG/Redis |
| `domain/` | `optimistic-lock.policy.ts`, `audit-event.types.ts` | Validación de `If-Match` y cálculo de hash canónico de petición |
| `infrastructure/` | `kysely-audit.repository.ts`, `kysely-idempotency.repository.ts`, `redis-idempotency.store.ts` | Inserts WORM y consulta paginada sin PII en logs |

---

## 4. Transacciones, Idempotencia, Concurrencia e Invariantes
- **Inmutabilidad WORM (`RN-SEG-25`):** `auditoria_eventos` bloquea `UPDATE` y `DELETE` mediante el trigger `fn_bloquear_mutacion()`. Toda escritura ocurre dentro del `db.transaction().execute(...)` del caso de uso llamante (`INV-ACT-07`).
- **Idempotencia (`ADR-002` §3.4):** Si `Idempotency-Key` ya existe con el mismo `hash_peticion`, devuelve la respuesta cacheada; si el payload difiere, responde `409 Conflict` / `422`.
- **Readiness (`C-18`):** `/health/ready` responde `200 OK` solo si PostgreSQL **y** Redis responden; de lo contrario retorna `503 Service Unavailable`.

---

## 5. Matriz de Errores (RFC 9457) y Privacidad
- `403 FORBIDDEN`: cualquier rol distinto de `ADMIN` al consultar `/api/v1/integrity/audit-logs*`.
- `409` / `412 PRECONDITION_FAILED`: conflicto de `If-Match` o reutilización de `Idempotency-Key` con distinto payload.
- `503 SERVICE_UNAVAILABLE`: falla de PostgreSQL o Redis en `/health/ready`.
- **Privacidad:** Nunca registrar contraseñas, cookies, tokens QR ni query strings (`?q=`) en `auditoria_eventos.detalles` ni en logs `pino`.

---

## 6. Brechas Actuales y Estrategia de Pruebas
- **Brechas:** `health.controller.ts` ya está `IMPLEMENTED` con pruebas reales (`infrastructure.spec.ts` y `health.controller.spec.ts`). `integrity.controller.ts` tiene `GET /api/v1/integrity/audit-logs` como `STUB` y falta `GET /api/v1/integrity/audit-logs/{id}`. `integrity-audit.adapter.ts` incluye `POST /api/v1/integrity/audit-logs/verify-hash` (opcional para verificación en F4 si se integra cadena de hashes).
- **Pruebas objetivo:** `audit-worm.spec.ts` (verificar rechazo de `UPDATE`/`DELETE` en PG), `idempotency.spec.ts`, `optimistic-lock.spec.ts`, `health.controller.spec.ts`.
