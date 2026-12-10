# IMPACT ANALYSIS — Diagnóstico y Análisis de Impacto (`P02`)

- **Fecha:** `2026-11-30`
- **Referencias:** [`AUDIT_REPORT.md`](AUDIT_REPORT.md) · [`00_INDICE_RUTAS_BACKEND_RF_CU.md`](00_INDICE_RUTAS_BACKEND_RF_CU.md) · [`routes-map.json`](../arquitectura/routes-map.json)

---

## 1. Matriz Obligatoria de Impacto (`PEF §6 P02`)

| Problema | Causa raíz | Componentes afectados | Dependencias | Riesgo de regresión | Impacto funcional | Compatibilidad de contratos | Prioridad |
|---|---|---|---|---|---|---|---|
| `BACKEND-SKELETON-DRIFT`: 21 endpoints en inglés con `NotImplementedException` | Esqueleto inicial F2 creado antes de F3 (SDDs + migraciones `001..005`) | `apps/api/src/modules/{identity,assets,support,analytics,integrity,academic}` | `packages/contracts`, `database.types.ts`, `routes-map.json` | Medio (tests e2e actuales esperan arranque y `health`) | **Crítico:** ninguna pantalla de `apps/web` puede operar con datos reales | Rompe rutas inglesas previas si no se aplica política `replacedBy` (`PD-02`) | **P0 (Crítica)** |
| Drift en `packages/contracts` (`IncidentStatus`, `AssetTechnicalCondition`, `WorkstationCondition`, `AuthTokenResponseDto`, `PublicAssetSummaryDto`) | Contratos escritos en F2 antes de `modelos-estado.md` y `001..005` | `packages/contracts/src/{identity,assets,support,academic}`, `apps/web` | `apps/web` compilación TS | **Alto:** `apps/web` importa estos enums | Bloquea validación DTO real contra `CHECK` de PostgreSQL | Requiere sincronización controlada con `apps/web` (`PD-03`) | **P0 (Crítica)** |
| Ausencia de `SessionAuthGuard`, `CsrfGuard`, `MachineTokenGuard` y `DynamicRbacGuard` fail-open | `RF-001` y `RF-002` diferidos a F4 | `apps/api/src/common/guards/`, `app.module.ts`, `identity` | Redis 7 (`sess:{sid}`), `ambitos_usuario` | Medio (`app.e2e-spec.ts` y `dynamic-rbac.guard.spec.ts`) | **Crítico:** rutas internas quedan abiertas sin sesión ni filtro de ámbito | Exige que `apps/web` envíe cookie `sgl_sid` y `X-CSRF-Token` | **P0 (Crítica)** |
| `ADAPTER-API-DRIFT`: 18 adaptadores FE en memoria (`?simular=`) y rutas mixtas inglés/español | Construcción Frontend-First previa a los SDDs y al catálogo unificado | `apps/web/src/modules/*/adapters/*.ts`, `shared/api/client.ts` | `apiFetch`, `routes-map.json` | Bajo en build API; Medio al conectar FE | Impide integración E2E real hasta alinear adaptadores a rutas canónicas | Requiere alinear ~30 llamadas inglesas/no registradas (`PD-03`) | **P1 (Alta)** |
| `ADAPTER-RULE-VIOLATION`: 3 rutas prohibidas presentes en adaptadores FE | Adaptadores FE propusieron reparación automática (`RF-052`), reporte anónimo (`P-02`) y comando remoto (sin RF) | `integrity-audit.adapter.ts`, `qr-public.adapter.ts`, `workstations-telemetry.adapter.ts` | Reglas `RF-052`, `P-02/RF-059`, `PLAN_MAESTRO` | Bajo | **Bloqueante:** su implementación violaría requisitos aprobados | Quedan **excluidas** del backend; el FE debe retirarlas (`PD-03`) | **P0 (Crítica)** |
| `database.types.ts` solo tipa `schema_migrations` (`1 / 37` tablas) | `ADR-003` pospuso el tipado Kysely hasta F4 | `apps/api/src/infrastructure/database/database.types.ts` | `database/migrations/001..005` | Bajo | Impide escribir repositorios Kysely tipados | Aditivo, 100% compatible | **P0 (Crítica)** |
| Frontera MVP (`47` RFs / `37` tablas `001..005`) vs R2/R3 (`42` RFs / `33` tablas `POR DEFINIR`) | F3 solo generó DDL para el MVP (`001..005`) | `database/migrations/`, `boundaries.json`, módulos `M1`–`M6` | Decisión `PD-01` | Bajo si se ejecuta por oleadas | Los `42` RFs R2/R3 no pueden persistir en BD hasta crear migraciones `006+` | Compatible por incrementos | **P1 (Alta)** |
| `LATENT-PARAM-SHADOWING` en NestJS | Rutas estáticas (`/importar`, `/traslados`, `/programacion`, `/abrir`) comparten prefijo con `:id` | Controladores de `assets`, `support`, `academic` | Orden de métodos en NestJS + `ParseUUIDPipe` | Medio (404/400 falsos si se ordenan mal) | Rutas estáticas quedarían interceptadas por `:id` | Sin impacto externo si se declaran primero | **P1 (Alta)** |
| Redis sin `--appendonly yes` y `retryStrategy: () => null` | Configuración inicial de F2 | `infra/docker/docker-compose.yml`, `redis.service.ts` | `RNF-FIA-04` | Bajo | Pérdida de revocaciones `sess:{sid}` tras reinicio | Aditivo (`PD-05`) | **P1 (Alta)** |

---

## 2. Impacto sobre los 18 Adaptadores de `apps/web/src/modules/*/adapters/`

| Adaptador (`apps/web/src/modules/`) | Clasificación Dominante | Estado frente a `routes-map.json` y Reglas |
|---|---|---|
| `academic/adapters/academic.adapter.ts` | `LANG-DRIFT` + `OK` | 5 rutas inglesas (`/academic/*`) tienen reemplazo en `/academico/*`; `open-lab/availability` y `research-log` mapean a `/estudiantes/open-lab/disponibilidad` y `/investigacion/corridas-experimentales`. |
| `analytics/adapters/analytics.adapter.ts` | `LANG-DRIFT` + `OK` | 4 rutas inglesas (`/analytics/*`) reemplazadas por `/dashboard/resumen`, `/analitica/tco/{id}`, `/calidad/acreditacion/dossier`. |
| `analytics/adapters/iot-map.adapter.ts` | `LANG-DRIFT` + `OK` | `/analytics/iot/*` mapea a `/iot/telemetria-ambiental/lecturas/{labId}` y `/alertas` (R2). |
| `assets/adapters/assets.adapter.ts` | `LANG-DRIFT` + `OK` | `/assets/export`, `/assets/import/template`, `/assets/:id/history`, `/identity/organization/laboratories` mapean a `/exportacion/activos`, `/activos/importar/plantilla`, `/activos/{id}/historial`, `/laboratorios`. |
| `assets/adapters/assets-ops.adapter.ts` | `LANG-DRIFT` + `OK` | `/assets/transfers` → `/activos/traslados/solicitar`; `/activos/traslados` y `/bajas` → `/traslados` y `/bajas`; `/assets/reconciliation/*` → `/patrimonio/conciliaciones`. |
| `assets/adapters/contracts-licenses.adapter.ts` | `LANG-DRIFT` + `OK` | `/assets/contracts` y `/assets/licenses` → `/garantias` y `/software/licencias` (R2). |
| `assets/adapters/mobile-inventory.adapter.ts` | `LANG-DRIFT` + `OK` | `/assets/offline-pack/:labId` y `sync-batch` → `/inventario/paquete-offline/{labId}` y `/inventario/sincronizar-lote-offline` (R2). |
| `assets/adapters/ops-session.adapter.ts` | `LANG-DRIFT` | `GET /api/v1/auth/profile/:id` → `GET /api/v1/auth/me` o `/api/v1/usuarios/{id}`. |
| `assets/adapters/qr-public.adapter.ts` | **`PROHIBITED-RULE`** + `LANG-DRIFT` | `/public/assets/:code` → `GET /api/v1/public/activos/qr/{token}`; **`POST /api/v1/public/incidents/report` EXCLUIDA (`P-02`)**. |
| `assets/adapters/supplies-kardex.adapter.ts` | `LANG-DRIFT` + `OK` | `/assets/supplies` y `hazardous-waste` → `/materiales/insumos` y `/gestion-ambiental/residuos`; `/laboratorios/muestras/custodia` → `/muestras/custodia`. |
| `assets/adapters/workstations-telemetry.adapter.ts` | **`PROHIBITED-RULE`** + `LANG-DRIFT` | `/assets/workstations/*` → `/laboratorios/{id}/estaciones` y `/estaciones/{id}/telemetria`; **`POST /api/v1/assets/workstations/:id/command` EXCLUIDA (sin RF)**. |
| `identity/adapters/identity.adapter.ts` | `OK` + 2 sin ficha | 15/17 rutas alineadas; `/laboratorios/{id}/summary` y `/usuarios/{id}/reset-password` sin respaldo en fichas RF. |
| `integrity/adapters/integrity-audit.adapter.ts` | **`PROHIBITED-RULE`** + `OK` | **`POST /api/v1/analytics/consistency/repair` EXCLUIDA (`RF-052`)**; `verify-hash` opcional R2. |
| `landing/adapters/public-portal.adapter.ts` | `LANG-DRIFT` + `OK` | `/public/stats` y `/public/labs-summary` mapean a `GET /api/v1/public/estadisticas` y `/api/v1/public/laboratorios`. |
| `support/adapters/support-incidents.adapter.ts` | `LANG-DRIFT` + `OK` | `/incidents` y `/incidents/:id` → `/incidencias` y `/incidencias/{id}`. |
| `support/adapters/support-maintenance.adapter.ts` | `OK` | 9/9 rutas alineadas con `routes-map.json`. |
| `support/adapters/support-sst-loans.adapter.ts` | `OK` | 4/4 rutas alineadas con `routes-map.json`. |
| *(adapters compartidos)* `adapter-core.ts` | `STUB` | Reemplazar por `apiFetch` (`apps/web/src/shared/api/client.ts`) al conectar FE en fase posterior. |

---

## 3. Impacto por Módulo (`M1`–`M6`: 47 MVP vs 42 R2/R3)

| Módulo | RFs MVP (`001..005` listas) | RFs R2/R3 (`33` tablas `POR DEFINIR`) | Total RFs / CUs |
|---|---:|---:|---:|
| **M1 (`identity`)** | `7` (`RF-001..006`, `RF-051`) | `1` (`RF-077` R2) | **8** |
| **M2 (`assets`)** | `17` (`RF-007..017`, `041`, `047`, `056`, `060`, `069`, `078`) | `14` (`11` R2 + `3` R3) | **31** |
| **M3 (`support`)** | `14` (`RF-018..019`, `021..026`, `030`, `050`, `059`, `080`, `082`, `084`) | `10` (`9` R2 + `1` R3) | **24** |
| **M4 (`analytics`)** | `4` (`RF-031`, `033`, `058`, `087`) | `10` (`8` R2 + `2` R3) | **14** |
| **M5 (`integrity` + `health`)** | `2` (`RF-037`, `RF-040`) | `2` (`RF-038`, `RF-039` transversales usados desde MVP) | **4** |
| **M6 (`academic`)** | `3` (`RF-054`, `055`, `079`) | `5` (`4` R2 + `1` R3) | **8** |
| **Total** | **47 Esenciales** | **42 (35 R2 + 7 R3)** | **89 / 89** |
