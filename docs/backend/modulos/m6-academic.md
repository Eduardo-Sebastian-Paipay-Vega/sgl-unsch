# Blueprint Técnico Backend — M6: Gestión Académica de Laboratorios (`academic`)

- **Módulo NestJS:** `academic` (`apps/api/src/modules/academic`)
- **Fecha:** `2026-11-30`
- **RFs cubiertos (8):** **3 MVP** (`RF-054`, `RF-055`, `RF-079`), **4 R2** (`RF-062`, `RF-063`, `RF-083`, `RF-085`), **1 R3** (`RF-076`)
- **Casos de uso (8):** `CU-ACA-54`, `CU-ACA-55`, `CU-ACA-62`, `CU-ACA-63`, `CU-ACA-76`, `CU-ACA-79`, `CU-ACA-83`, `CU-ACA-85`
- **Contratos enlazados:** [`routes-map.json`](../../arquitectura/routes-map.json) · [`SDD-M4-M6`](../../architecture/sdd/SDD-M4-M6-analytics-academic.md) · [`boundaries.json`](../boundaries.json)

---

## 1. Frontera del Módulo
- **Responsabilidad única:** Operación académica de laboratorios ejecutada por `ADMIN` y `RESPONSABLE_LAB` (docentes y estudiantes no tienen cuenta en el MVP, `P-03`): puestos de trabajo, matrícula de estudiantes a grupos/puestos, apertura/cierre de sesiones de práctica con asistencia y hash inmutable, despacho de insumos por sesión y funciones R2/R3 (reservas, verificación previa, contingencias, Open Lab diferido por `DP-02`, bitácora de investigación).
- **Tablas propias (`CONFIRMADO` en `001_initial_schema.sql` + `005_academico_analitica.sql`):** `puestos_trabajo`, `grupos_practica`, `matriculas_puesto_grupo`, `sesiones_practica`.
- **Tablas propias (`POR DEFINIR R2/R3`):** `reservas_laboratorio`, `auditorias_preparacion_laboratorio`, `academico_contingencias_reasignaciones`, `academico_open_lab_reservas`, `investigacion_corridas_experimentales`.
- **Interfaz pública exportada:** `AcademicService`, `WorkstationReadinessPort`.
- **Dependencias permitidas:** `identity` (`OrganizationQueryPort`), `assets` (`KardexStockPort` para `RF-079`), `support` (`MaintenanceStatusPort` para disponibilidad en `RF-063`), `integrity` (`AuditWriterPort`), `DatabaseService`.
- **Fuera de alcance (Out-of-Scope):** Autenticación de docentes o estudiantes en el MVP (`P-03`), modificación directa del kardex de `insumo_lotes` sin pasar por `KardexStockPort` (`assets`).

---

## 2. Matriz RF → CU → Funcionalidad → Rutas Backend

| RF | CU | Funcionalidad | Método y Ruta Canónica | Roles RBAC | Cabeceras Clave | Release |
|---|---|---|---|---|---|---|
| `RF-054` | `CU-ACA-54` | Puestos, grupos y matrícula estudiante-puesto | `GET /api/v1/academico/laboratorios/{id}/puestos`, `GET /api/v1/academico/grupos`, `POST /api/v1/academico/grupos/{id}/matriculas` | `ADMIN`, `R.LAB` | `Idempotency-Key`, `X-CSRF-Token` | **MVP** |
| `RF-055` | `CU-ACA-55` | Sesiones de práctica, asistencia y cierre con hash | `GET /api/v1/academico/sesiones`, `POST /api/v1/academico/sesiones/abrir`, `POST /api/v1/academico/sesiones/cerrar` | `ADMIN`, `R.LAB` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | **MVP** |
| `RF-079` | `CU-ACA-79` | Despacho de insumos vinculado a sesión | `POST /api/v1/academico/sesiones/{id}/despacho-insumos` | `ADMIN`, `R.LAB` | `Idempotency-Key`, `X-CSRF-Token` | **MVP** |
| `RF-062` | `CU-ACA-62` | Calendario y reservas de laboratorios | `GET /api/v1/academico/reservas`, `POST /api/v1/academico/reservas` | `GET`: `ADMIN`, `R.FAC`, `R.LAB`; `POST`: `ADMIN`, `R.LAB` | `Idempotency-Key`, `X-CSRF-Token` | **R2** |
| `RF-063` | `CU-ACA-63` | Verificación previa de disponibilidad | `GET /api/v1/academico/sesiones/{id}/preparacion`, `POST /api/v1/academico/sesiones/{id}/auditar-preparacion` | 4 roles (ámbito) | `X-CSRF-Token` | **R2** |
| `RF-083` | `CU-ACA-83` | Turnos libres Open Lab para estudiantes | `GET /api/v1/estudiantes/open-lab/disponibilidad`, `POST /api/v1/estudiantes/open-lab/reservar` | `DIFERIDO:RF-083/DP-02` | — | **R2** |
| `RF-085` | `CU-ACA-85` | Bitácora de investigación en equipos de alta gama | `GET /api/v1/investigacion/corridas-experimentales`, `POST /api/v1/investigacion/corridas-experimentales` | `ADMIN`, `R.LAB` | `Idempotency-Key`, `X-CSRF-Token` | **R2** |
| `RF-076` | `CU-ACA-76` | Planificación de alternativas ante indisponibilidad | `POST /api/v1/academico/contingencias/buscar-alternativas` | `ADMIN`, `R.LAB` | `X-CSRF-Token` | **R3** |

---

## 3. Mapa de Capas Objetivo (`apps/api/src/modules/academic/`)

| Capa | Ruta de Archivo | Responsabilidad |
|---|---|---|
| `presentation/` | `academico.controller.ts`, `reservas.controller.ts`, `investigacion.controller.ts`, `open-lab.controller.ts` | Declarar `/academico/sesiones/abrir` y `/cerrar` antes de `:id`; `@Roles()` |
| `application/` | `assign-seat.use-case.ts`, `open-close-session.use-case.ts`, `dispatch-session-supplies.use-case.ts` | Transacción con `KardexStockPort` (`RF-079`) y cálculo de `hash_bitacora` SHA-256 al cerrar sesión |
| `domain/` | `seat-allocation.policy.ts`, `session-lifecycle.policy.ts` | Reglas de exclusividad puesto/estudiante por grupo e inmutabilidad post-cierre |
| `infrastructure/` | `kysely-academic.repository.ts` | Queries tipadas sobre `puestos_trabajo`, `grupos_practica`, `matriculas_puesto_grupo`, `sesiones_practica` |

---

## 4. Transacciones, Idempotencia, Concurrencia e Invariantes
- **Inmutabilidad post-cierre (`RNF-INT-04`):** `sesiones_practica` bloquea modificaciones una vez cerrada mediante el trigger `fn_sesion_cerrada_inmutable()`.
- **Despacho atómico (`RF-079`):** `POST /api/v1/academico/sesiones/{id}/despacho-insumos` delega en `KardexStockPort` dentro de la misma transacción para descontar lotes PEPS sin saldos negativos.
- **Unicidad de matrícula (`RF-054`):** Un estudiante o un puesto no puede asignarse dos veces al mismo grupo (`409 SEAT_OR_STUDENT_ALREADY_ASSIGNED`).

---

## 5. Matriz de Errores (RFC 9457) y Privacidad
- `409 SEAT_OR_STUDENT_ALREADY_ASSIGNED` · `412 PRECONDITION_FAILED` · `422 SESSION_ALREADY_CLOSED` / `INSUFFICIENT_LOT_BALANCE`.
- **Privacidad:** Códigos y nombres de estudiantes en `matriculas_puesto_grupo` y `sesiones_practica` solo son visibles para usuarios autenticados (`ADMIN`, `RESPONSABLE_LAB`) dentro de su ámbito.

---

## 6. Brechas Actuales y Estrategia de Pruebas
- **Brechas:** `academic.controller.ts` tiene 4 stubs en inglés (`/academic/labs/:labId/seats`, `/seats/assign`, `/attendance`, `/readiness/:sessionId`) reemplazados por rutas canónicas `/api/v1/academico/*`. `RF-083` (`Open Lab`) queda diferido hasta resolver `DP-02`.
- **Pruebas objetivo:** `seat-allocation.spec.ts`, `practice-session.spec.ts`, `session-supplies-dispatch.spec.ts`.
