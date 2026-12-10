# Blueprint Técnico Backend — M1: Identidad, Seguridad y Estructura Organizacional (`identity`)

- **Módulo NestJS:** `identity` (`apps/api/src/modules/identity`)
- **Fecha:** `2026-11-30`
- **RFs cubiertos (8):** `RF-001`, `RF-002`, `RF-003`, `RF-004`, `RF-005`, `RF-006`, `RF-051` (**MVP**); `RF-077` (**R2**)
- **Casos de uso (8):** `CU-AUT-01`, `CU-AUT-02`, `CU-ORG-03`, `CU-ORG-04`, `CU-ORG-05`, `CU-ORG-06`, `CU-SEG-51`, `CU-INT-77`
- **Contratos enlazados:** [`routes-map.json`](../../arquitectura/routes-map.json) · [`SDD-M1-M5`](../../architecture/sdd/SDD-M1-M5-identity-integrity.md) · [`boundaries.json`](../boundaries.json)

---

## 1. Frontera del Módulo
- **Responsabilidad única:** Autenticación institucional por cookie `HttpOnly`, control de acceso por rol y ámbito (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`), ciclo de vida de usuarios, jerarquía física/académica (facultades, escuelas, laboratorios/depósitos), custodia formal de responsables y sincronización académica externa (R2).
- **Tablas propias (`CONFIRMADO` en `001_initial_schema.sql` + `002_identidad_integridad.sql`):** `facultades`, `escuelas`, `laboratorios`, `usuarios`, `roles`, `usuario_roles`, `ambitos_usuario`, `laboratorio_responsables`.
- **Tablas propias (`POR DEFINIR R2`):** `integracion_ingesta_academica`.
- **Interfaz pública exportada:** `IdentityService`, `AuthSessionService`, `OrganizationQueryPort`.
- **Dependencias permitidas:** `integrity` (`AuditWriterPort` para escritura transaccional en `auditoria_eventos` y `eventos_dominio`), `RedisService` (`sess:{sid}`), `DatabaseService`.
- **Fuera de alcance (Out-of-Scope):** Cuentas para docentes o estudiantes (`P-03`), recuperación de contraseña sin flujo institucional aprobado, gestión de activos (`assets`) o puestos 2D (`academic`/`analytics`).

---

## 2. Matriz RF → CU → Funcionalidad → Rutas Backend

| RF | CU | Funcionalidad | Método y Ruta Canónica | Roles RBAC | Cabeceras Clave | Release | Estado Actual |
|---|---|---|---|---|---|---|---|
| `RF-001` | `CU-AUT-01` | Inicio de sesión institucional | `POST /api/v1/auth/login` | `publico` | — | **MVP** | `STUB` (`identity.controller.ts`) |
| `RF-001` | `CU-AUT-01` | Cierre de sesión y revocación Redis | `POST /api/v1/auth/logout` | `publico` (sesión activa) | `X-CSRF-Token` | **MVP** | `PLANNED` |
| `RF-001`, `RF-002` | `CU-AUT-01`, `CU-AUT-02` | Perfil de sesión activa, roles y ámbitos | `GET /api/v1/auth/me` | Los 4 roles | Cookie `sgl_sid` | **MVP** | `PLANNED` |
| `RF-002` | `CU-AUT-02` | Guard RBAC + ámbito territorial | `DynamicRbacGuard` (`common/guards`) | Transversal | — | **MVP** | `STUB` (sin JWT aún) |
| `RF-003` | `CU-ORG-03` | Listar / crear / editar facultades | `GET /api/v1/facultades`, `POST /api/v1/facultades`, `PATCH /api/v1/facultades/{id}` | `ADMIN` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | **MVP** | `PLANNED` |
| `RF-004` | `CU-ORG-04` | Listar / crear / editar escuelas | `GET /api/v1/escuelas`, `POST /api/v1/escuelas`, `PATCH /api/v1/escuelas/{id}` | `ADMIN` | `If-Match`, `X-CSRF-Token` | **MVP** | `PLANNED` |
| `RF-005` | `CU-ORG-05` | Listar / detalle / alta / edición de laboratorios | `GET /api/v1/laboratorios`, `GET /api/v1/laboratorios/{id}`, `POST /api/v1/laboratorios`, `PATCH /api/v1/laboratorios/{id}` | `GET`: 4 roles (ámbito); `POST/PATCH`: `ADMIN` | `If-Match`, `X-CSRF-Token` | **MVP** | `PLANNED` |
| `RF-006` | `CU-ORG-06` | Consultar, designar y desvincular custodios | `GET /api/v1/laboratorios/{id}/responsables`, `POST /api/v1/laboratorios/{id}/responsables`, `DELETE /api/v1/laboratorios/{id}/responsables/{usuarioId}` | `GET`: `ADMIN`, `R.FAC`, `R.LAB`; mutación: `ADMIN` | `X-CSRF-Token` | **MVP** | `PLANNED` |
| `RF-051` | `CU-SEG-51` | CRUD y estado de cuentas de usuario | `GET /api/v1/usuarios`, `GET /api/v1/usuarios/{id}`, `POST /api/v1/usuarios`, `PATCH /api/v1/usuarios/{id}`, `PATCH /api/v1/usuarios/{id}/estado` | `ADMIN` | `If-Match`, `X-CSRF-Token` | **MVP** | `PLANNED` (reemplaza `/auth/profile/:id`) |
| `RF-077` | `CU-INT-77` | Ingesta académica institucional | `POST /api/v1/integracion/academica/sincronizar` | `token-de-maquina` | API Key + `Idempotency-Key` | **R2** | `PLANNED` |

---

## 3. Mapa de Capas Objetivo (`apps/api/src/modules/identity/`)

| Capa | Ruta de Archivo | Responsabilidad |
|---|---|---|
| `presentation/` | `auth.controller.ts`, `organizacion.controller.ts`, `usuarios.controller.ts`, `integracion.controller.ts` | DTOs de `@sgl-unsch/contracts`, `@Roles()`, `@Throttle()` en `/auth/login` (5 intentos / 15 min) |
| `application/` | `login.use-case.ts`, `logout.use-case.ts`, `manage-org.use-case.ts`, `manage-users.use-case.ts`, `identity.service.ts` | Transacciones Kysely + escritura en `auditoria_eventos` (`RF-037`) + revocación en Redis (`RN-SEG-15`) |
| `domain/` | `user-account.policy.ts`, `lab-custodian.policy.ts`, `scope-resolver.ts` | Invariantes `RN-ORG-05` (código sala inmutable), `RN-ORG-07` (no dejar lab con activos sin custodio), `RN-SEG-24` |
| `infrastructure/` | `kysely-identity.repository.ts`, `redis-session.store.ts`, `password-hasher.adapter.ts` | Queries tipadas Kysely con `version` optimista, hash Argon2id/bcrypt y sesiones `sess:{sid}` |

---

## 4. Transacciones, Idempotencia, Concurrencia e Invariantes
- **Operaciones transaccionales:** Creación/edición de facultades, escuelas, laboratorios, designación/desvinculación de custodios, alta y cambio de estado de usuario; todas escriben en `auditoria_eventos` dentro del mismo `db.transaction().execute(...)`.
- **Idempotencia:** `Idempotency-Key` en creación de facultades y sincronización `RF-077` (`UNIQUE` en `codigo_oficial`, `codigo_sala`, `email`).
- **Concurrencia:** `If-Match` / `version` (`WHERE id = $1 AND version = $2`) en `PATCH /facultades/{id}`, `/escuelas/{id}`, `/laboratorios/{id}`, `/usuarios/{id}` y `/usuarios/{id}/estado`.
- **Invariantes clave:** `RN-ORG-05` (`fn_laboratorio_codigo_inmutable()`), `RN-ORG-07` (`422 LAB_REQUIRES_ACTIVE_CUSTODIAN`), `RN-ORG-09` (`DEPOSITO` fuerza `capacidad_puestos = 0`), `RN-SEG-15` (suspender/inactivar usuario revoca `sess:*` en Redis al instante).

---

## 5. Matriz de Errores (RFC 9457) y Privacidad
- `401 UNAUTHORIZED`: credenciales inválidas o cookie `sgl_sid` expirada/revocada.
- `403 FORBIDDEN`: rol fuera de `matriz-rol-operacion.md` o laboratorio fuera de `ambitos_usuario`; registra `ACCESS_DENIED`.
- `409 DUPLICATE_FACULTY_CODE` / `DUPLICATE_EMAIL`: conflicto de unicidad.
- `412 PRECONDITION_FAILED`: desfase de `If-Match` (`RF-039`).
- `422 LAB_REQUIRES_ACTIVE_CUSTODIAN` / `INACTIVE_PARENT_FACULTY`: violación de regla de negocio.
- `429 TOO_MANY_REQUESTS`: bloqueo 15 min tras 5 intentos fallidos (`Retry-After: 900`).
- **Privacidad (Ley N.º 29733):** `password_hash` nunca se serializa; `dni` es opcional (`PM-04`) y solo visible para `ADMIN`; `pino` redacta `Cookie`, `Authorization`, `X-CSRF-Token` y `password`.

---

## 6. Brechas Actuales y Estrategia de Pruebas
- **Brechas:** `identity.controller.ts` solo tiene `POST /auth/login` (stub) y `GET /auth/profile/:id` (stub inglés reemplazado por `GET /api/v1/usuarios/{id}`). `identity.adapter.ts` llama además a `/laboratorios/{id}/summary` y `/usuarios/{id}/reset-password` (no definidos en fichas RF; resolver en F4 si se aprueban o retirar). `DynamicRbacGuard` requiere estrategia JWT/sesión real (`RBAC-OPEN`).
- **Pruebas objetivo:** `auth.e2e-spec.ts` (login, cookie `HttpOnly`, bloqueo 5 intentos, logout Redis), `rbac-scope.spec.ts` (4 roles + ámbito), `organizacion.spec.ts`, `custodios.spec.ts`, `usuarios.spec.ts`.
