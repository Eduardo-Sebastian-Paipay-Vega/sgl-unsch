# Blueprint Técnico Backend — M2: Inventario y Activos TI (`assets`)

- **Módulo NestJS:** `assets` (`apps/api/src/modules/assets`)
- **Fecha:** `2026-11-30`
- **RFs cubiertos (31):** **17 MVP** (`RF-007`..`RF-017`, `RF-041`, `RF-047`, `RF-056`, `RF-060`, `RF-069`, `RF-078`), **11 R2** (`RF-042`, `RF-043`, `RF-046`, `RF-049`, `RF-057`, `RF-064`, `RF-065`, `RF-066`, `RF-067`, `RF-081`, `RF-086`), **3 R3** (`RF-048`, `RF-053`, `RF-074`)
- **Casos de uso (31):** `CU-ACT-07`..`17`, `CU-ACT-41`..`43`, `CU-ACT-46`..`48`, `CU-INV-49`, `CU-ACT-53`, `CU-ACT-56`, `CU-ACT-57`, `CU-ACT-60`, `CU-ACT-64`, `CU-INV-65`, `CU-ACT-66`, `CU-ACT-67`, `CU-INV-69`, `CU-ACT-74`, `CU-ACT-78`, `CU-ACT-81`, `CU-ACT-86`
- **Contratos enlazados:** [`routes-map.json`](../../arquitectura/routes-map.json) · [`SDD-M2`](../../architecture/sdd/SDD-M2-assets.md) · [`boundaries.json`](../boundaries.json)

---

## 1. Frontera del Módulo
- **Responsabilidad única:** Ciclo de vida patrimonial y técnico de activos TI e instrumental, codificación institucional, QR público sin PII, catálogos taxonómicos, carga masiva prevalidada, telemetría de estaciones, conciliación MEF, kardex PEPS de insumos y operaciones de traslado, baja y préstamos (R2/R3).
- **Tablas propias (`CONFIRMADO` en `001_initial_schema.sql` + `003_activos.sql`):** `activos`, `categorias_activo`, `tipos_laboratorio`, `esquemas_atributos`, `lotes_importacion`, `tokens_ingesta`, `telemetria_lecturas`, `conciliaciones_patrimoniales`, `insumos`, `insumo_lotes`, `kardex_movimientos`.
- **Tablas propias (`POR DEFINIR R2/R3`):** `catalogo_marcas`, `catalogo_modelos`, `traslados`, `traslados_detalle`, `bajas_patrimoniales`, `prestamos_activos`, `jornadas_conteo`, `detalle_conteo_activos`, `activo_componentes`, `activo_garantias`, `software_licencias`, `topologia_dependencias`, `gestion_ambiental_residuos`, `muestras_custodia`.
- **Interfaz pública exportada:** `AssetsService`, `AssetStatePort`, `KardexStockPort`.
- **Dependencias permitidas:** `identity` (`OrganizationQueryPort`), `integrity` (`AuditWriterPort`, `IdempotencyPort`), `DatabaseService`, `RedisService`.
- **Fuera de alcance (Out-of-Scope):** Gestión de incidencias/mantenimientos (`support`), cálculo de TCO/timeline (`analytics`) y ejecución remota de comandos en estaciones.

---

## 2. Matriz RF → CU → Funcionalidad → Rutas Backend

| RF | CU | Funcionalidad | Método y Ruta Canónica | Roles RBAC | Cabeceras Clave | Release |
|---|---|---|---|---|---|---|
| `RF-007`, `RF-008`, `RF-009`, `RF-012`, `RF-015`, `RF-016`, `RF-017` | `CU-ACT-07..09`, `12`, `15..17` | Búsqueda, listado, alta, ficha y edición de activos | `GET /api/v1/activos`, `POST /api/v1/activos`, `GET /api/v1/activos/{id}`, `PATCH /api/v1/activos/{id}` | `GET`: 4 roles; `POST/PATCH`: `ADMIN`, `R.LAB` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | **MVP** |
| `RF-010` | `CU-ACT-10` | Etiqueta y QR del activo | `GET /api/v1/activos/{id}/qr` | 4 roles | Cookie `sgl_sid` | **MVP** |
| `RF-011`, `RF-060` | `CU-ACT-11`, `CU-ACT-60` | Categorías y tipos de laboratorio (JSON Schema) | `GET /api/v1/catalogos/categorias`, `GET/POST /api/v1/configuracion/tipos-laboratorio` | `GET`: 4 roles; `POST`: `ADMIN` | `X-CSRF-Token` | **MVP** |
| `RF-013`, `RF-014` | `CU-ACT-13`, `CU-ACT-14` | Ubicación y transición de estado (3 ejes) | `PATCH /api/v1/activos/{id}/ubicacion`, `PATCH /api/v1/activos/{id}/estado` | `ubicacion`: `ADMIN`, `R.LAB`; `estado`: `ADMIN`, `R.LAB`, `TEC` | `If-Match`, `X-CSRF-Token` | **MVP** |
| `RF-041` | `CU-ACT-41` | Carga masiva CSV/XLSX prevalidada | `GET /api/v1/activos/importar/plantilla`, `POST /api/v1/activos/importar/prevalidar`, `POST /api/v1/activos/importar/confirmar` | `ADMIN`, `R.LAB` | `Idempotency-Key`, `X-CSRF-Token` | **MVP** |
| `RF-047` | `CU-ACT-47` | Ficha pública QR sin PII | `GET /api/v1/public/activos/qr/{token}` | `publico` (60/min IP) | — | **MVP** |
| `RF-056`, `RF-053` | `CU-ACT-56`, `CU-ACT-53` | Estaciones de trabajo y telemetría | `GET/POST /api/v1/laboratorios/{id}/estaciones`, `PATCH /api/v1/estaciones/{id}/componentes`, `GET /api/v1/estaciones/{id}/telemetria`, `POST /api/v1/telemetria/ingesta` | `ingesta`: `token-de-maquina`; resto: `ADMIN`/`R.LAB` | `X-Telemetry-Token` | **MVP** (`RF-053` R3) |
| `RF-069`, `RF-049` | `CU-INV-69`, `CU-INV-49` | Conciliación MEF y conteo físico | `GET /api/v1/patrimonio/conciliaciones`, `POST /api/v1/patrimonio/conciliacion-mef`, `GET/POST /api/v1/inventario/jornadas`, `POST /api/v1/inventario/jornadas/{id}/escanear` | `ADMIN` (`RF-049` incluye `R.LAB`) | `Idempotency-Key`, `X-CSRF-Token` | **MVP** / **R2** |
| `RF-078` | `CU-ACT-78` | Kardex PEPS de insumos y consumibles | `GET /api/v1/materiales/insumos`, `GET /api/v1/materiales/kardex`, `POST /api/v1/materiales/kardex/movimiento` | `GET`: `ADMIN`, `R.FAC`, `R.LAB`; `POST`: `R.LAB` | `Idempotency-Key`, `If-Match` | **MVP** |
| `RF-042`, `RF-043`, `RF-048` | `CU-ACT-42`, `43`, `48` | Traslados, bajas en 3 etapas y préstamos | `GET /traslados`, `POST /activos/traslados/solicitar`, `PATCH /activos/traslados/{id}/{aprobar,recibir,cancelar}`, `GET /traslados/{id}/papeleta`, `GET /bajas`, `POST /activos/{id}/baja/{solicitar,dictamen,autorizar}`, `GET/POST /prestamos`, `PATCH /prestamos/{id}/devolucion` | Según `matriz-rol-operacion.md` | `Idempotency-Key`, `If-Match` | **R2** / **R3** |
| `RF-046`, `RF-057`, `RF-064`, `RF-065`, `RF-066`, `RF-067`, `RF-074`, `RF-081`, `RF-086` | `CU-ACT-46`, `57`, `64`, `CU-INV-65`, `CU-ACT-66`, `67`, `74`, `81`, `86` | Catálogos, componentes, pasaporte, offline, garantías, licencias, topología, RESPEL y muestras | `GET /catalogos/{marcas,modelos}`, `GET/POST /activos/{id}/componentes`, `GET /activos/{id}/pasaporte-digital`, `GET /inventario/paquete-offline/{labId}`, `POST /inventario/sincronizar-lote-offline`, `GET /garantias`, `POST /activos/{id}/garantias`, `GET /software/licencias`, `POST /software/licencias/{id}/asignar`, `GET/POST /topologia/dependencias`, `GET/POST /gestion-ambiental/residuos`, `GET/POST /muestras/custodia` | Según `matriz-rol-operacion.md` | `Idempotency-Key`, `X-CSRF-Token` | **R2** / **R3** |

---

## 3. Mapa de Capas Objetivo (`apps/api/src/modules/assets/`)

| Capa | Ruta de Archivo | Responsabilidad |
|---|---|---|
| `presentation/` | `activos.controller.ts`, `importacion.controller.ts`, `public-qr.controller.ts`, `telemetria.controller.ts`, `kardex.controller.ts`, `movimientos.controller.ts` | Rutas estáticas declaradas antes de `:id` (`ParseUUIDPipe`), `@Roles()`, `@Throttle()` en QR público |
| `application/` | `create-asset.use-case.ts`, `transition-asset-state.use-case.ts`, `bulk-import.use-case.ts`, `kardex-peps.use-case.ts`, `mef-reconciliation.use-case.ts` | Transacciones ACID + `auditoria_eventos` + `eventos_dominio` + validación JSON Schema |
| `domain/` | `asset-state-machine.ts`, `serial-normalizer.ts`, `peps-allocator.ts` | 3 ejes desacoplados (`modelos-estado.md`), `INV-ACT-01..07`, `fn_activo_identidad_inmutable()` |
| `infrastructure/` | `kysely-assets.repository.ts`, `kysely-kardex.repository.ts`, `json-schema-validator.adapter.ts` | Índices GIN/B-Tree, `SELECT ... FOR UPDATE` en `insumo_lotes`, `WHERE id = $1 AND version = $2` |

---

## 4. Transacciones, Idempotencia, Concurrencia e Invariantes
- **Idempotencia durable (`ADR-002` §3.4):** `POST /activos/importar/confirmar`, traslados y bajas persisten `Idempotency-Key` en PostgreSQL (`idempotencia_operaciones`, 24 h); alta individual y kardex usan `Idempotency-Key` + `UNIQUE`.
- **Concurrencia:** `If-Match` (`version`) en `PATCH /activos/{id}`, `/ubicacion`, `/estado`, traslados y devoluciones. En `kardex/movimiento` se bloquean los lotes con `SELECT ... FOR UPDATE` en orden PEPS (`fecha_vencimiento ASC`).
- **Invariantes:** Un activo `DE_BAJA` es terminal (`422 ASSET_DECOMMISSIONED`); un activo `EN_FALLA` no pasa a `OPERATIVO` sin mantenimiento `EXITOSO` (`INV-ACT-03/04`).

---

## 5. Matriz de Errores (RFC 9457) y Privacidad
- `409 DUPLICATE_ASSET_CODE` · `410 GONE` (lote de importación expirado > 15 min) · `412 PRECONDITION_FAILED` · `422 ILLEGAL_STATE_TRANSITION` / `ASSET_DECOMMISSIONED` / `INSUFFICIENT_LOT_BALANCE` · `429 TOO_MANY_REQUESTS` (QR público 60/min IP).
- **Privacidad:** `GET /api/v1/public/activos/qr/{token}` excluye IP, MAC, serie, costos y datos de custodio (`RN-ACT-32..34`). `telemetria_lecturas` excluye usuario OS, historial de navegación y archivos personales (`RN-ACT-40`).

---

## 6. Brechas Actuales y Estrategia de Pruebas
- **Brechas:** `assets.controller.ts` tiene 5 stubs en inglés (`/assets/*`) reemplazados por `/activos/*`. Los adaptadores FE usan rutas inglesas (`/assets/supplies`, `/assets/contracts`, etc.) y `workstations-telemetry.adapter.ts` incluye `POST /api/v1/assets/workstations/:id/command` (**EXCLUIDO** por `ADAPTER-RULE-VIOLATION`).
- **Pruebas objetivo:** `create-asset.spec.ts`, `asset-states.spec.ts`, `bulk-import.spec.ts`, `public-qr.spec.ts`, `kardex-peps.spec.ts`, `mef-reconciliation.spec.ts`.
