# P01 — Auditoría de Rutas Internas y Funcionalidades (solo lectura)

**Proyecto:** SGL-UNSCH · **Rama:** `dev` (árbol con cambios locales previos, sin commits) · **Fecha:** 2026-11-30
**Alcance:** las 47 `page.tsx` de `apps/web/src/app/`, los 18 adaptadores de `apps/web/src/modules/*/adapters/*.adapter.ts` (+ `adapter-core.ts`, `support-core.ts`), `apps/web/src/shared/api/client.ts` y los 83 handlers de `apps/api/src/modules/**/presentation/*.controller.ts` (80 bajo `/api/v1` + 3 de `/health`).
**Modo:** P00–P03, solo lectura. No se modificó código.

> Corrección de una premisa del encargo: los adaptadores **no** están en `apps/web/src/adapters/`; viven por módulo en `apps/web/src/modules/<modulo>/adapters/` (arquitectura feature-first de `AGENTS.md` §3).

---

## 0. P00 — Criterios de verificación

| Clave | Valor posible | Significado |
| :--- | :--- | :--- |
| Estado FE | `REAL_API` | El método llama a `apiFetch` contra `apps/api`. |
| | `MOCK_LOCAL` | El método resuelve con fixtures/estado en memoria del navegador (`@frontend-first-stub`). |
| | `PROHIBITED_CALL` | El método está diseñado para una de las 3 rutas prohibidas. |
| Estado BE | `IMPLEMENTED` | Existe el handler en `apps/api` y está en `routes-map.json`. |
| | `MISMATCH` | Existe un endpoint canónico, pero el adaptador documenta otra ruta/forma (legacy en inglés). |
| | `DEFERRED_R2_R3` | El endpoint está `PLANNED` en `routes-map.json` (Release 2/3). |
| | `SIN_ENDPOINT` | La funcionalidad no tiene endpoint ni en el código ni en el mapa. |
| Cobertura | `COVERED` / `PARTIAL` / `MISSING` | Test automatizado que ejerce el endpoint (Jest/Supertest) y la pantalla (Vitest). |

Alcance funcional: MVP = 47 RF Esenciales; R2/R3 = 42 RF diferidos (sin tablas `006+`, sin datos simulados).

---

## 1. Resumen ejecutivo

| Métrica | Valor verificado |
| :--- | :--- |
| Páginas `page.tsx` | **47** (37 de producto + 10 de estados del sistema) |
| Adaptadores `*.adapter.ts` | **18** (17 de dominio + `ops-session`) |
| Métodos de adaptador consumidos por pantallas | **143** (distintos) |
| Métodos `REAL_API` | **0** — ningún archivo de `apps/web/src/modules/` importa `@/shared/api/client` |
| Métodos `PROHIBITED_CALL` | **3** (`qrPublicAdapter.reportarIncidencia`, `workstationsTelemetryAdapter.enviarComando`, `integrityAuditAdapter.repairInconsistency`) |
| Handlers backend | **83** (80 `/api/v1` + 3 `/health`); coinciden 1:1 con `routes-map.json` salvo `GET /health` (no mapeado) |
| Discrepancias RBAC código ↔ `routes-map.json` | **5** endpoints + 1 anotación |
| Endpoints BE con test e2e | **~10 de 83** (todos en `mvp-backend.e2e-spec.ts`, 5 `it`) |
| Pantallas con test Vitest | **0 de 47** (los 7 tests de `apps/web` cubren componentes compartidos y `client.ts`) |

**Conclusión de P01:** el frontend completo funciona en modo *frontend-first* sobre datos simulados y **ninguna ruta interna está conectada a la API**. El backend MVP existe y responde, pero la integración extremo a extremo es del 0 %. La certificación pedida (“100 % de rutas verificadas contra `apps/api`”) **no puede emitirse hoy**; P04 es una conexión completa, no un ajuste.

---

## 2. Hallazgos transversales

| ID | Hallazgo | Evidencia | Severidad |
| :--- | :--- | :--- | :---: |
| **H-01** | Ningún adaptador usa `apiFetch`; todos resuelven con fixtures, `Map` en memoria o generadores. | `grep apiFetch apps/web/src/modules` → solo comentarios; `*.fixtures.ts` importados por 7 adaptadores; `@frontend-first-stub` en las cabeceras. | CRÍTICA |
| **H-02** | No hay sesión real en el frontend. El rol sale de `useState('ADMIN')` en `(dashboard)/layout.tsx` (selector de rol en el sidebar) o del parámetro `?rol=` (`obtenerSesionOps`, `obtenerSesionSupport`, `obtenerSesionAnalytics`, `obtenerSesionIntegridad`). | `apps/web/src/app/(dashboard)/layout.tsx:17`, `modules/assets/adapters/ops-session.adapter.ts:32-38` | CRÍTICA |
| **H-03** | No existe `middleware.ts` ni guard de ruta: cualquier visitante abre cualquier pantalla interna. La autorización real solo existe en la API (que hoy no se llama). | `apps/web/src/middleware.ts` inexistente | ALTA |
| **H-04** | `apiFetch` no envía `X-CSRF-Token`; el `CsrfGuard` de la API exige esa cabecera en toda mutación con cookie `sgl_sid` → **todas las escrituras fallarían con 403** al conectar. | `apps/api/src/common/guards/csrf.guard.ts:32`; `apps/web/src/shared/api/client.ts` sin referencia a CSRF | CRÍTICA (bloqueante P04) |
| **H-05** | `apiFetch` no propaga `X-Correlation-Id` saliente ni ofrece ayuda para `If-Match`/`ETag`; sí lee `x-correlation-id` de la respuesta y acepta `signal` vía `RequestInit`. | `client.ts:91-120` | MEDIA |
| **H-06** | `BE-003` preexistente: `fetch` sin tiempo máximo (timeout/`AbortSignal.timeout`) en `client.ts:111`. | `IMPLEMENTATION_REPORT_P04_P07.md` §4 | BAJA |
| **H-07** | Tres métodos de adaptador modelan rutas prohibidas y están cableados a botones visibles. | §3 de este documento (R02-F03, R16-F06, R33-F04) | ALTA |
| **H-08** | 46 de las 140 rutas que documentan los adaptadores no son canónicas: 3 prohibidas, 37 legacy en inglés o inventadas (`/incidents`, `/assets/...`, `/analytics/...`, `/academic/...`, `/public/stats`) y 6 con forma distinta a la del mapa (`/activos/bajas`, `/activos/traslados`, `/laboratorios/muestras/custodia` GET...). | Columna “Endpoint” de §3 | ALTA |
| **H-09** | `AdapterError.traceId` se genera en cliente (`createTraceId()`), no se toma del `correlationId` RFC 9457 del servidor. | `adapter-core.ts:47` | MEDIA |
| **H-10** | El sobre de respuesta difiere: la API devuelve `ApiResponse<T>` (`{ success, data, timestamp }`, `transform.interceptor.ts`); los DTO de los adaptadores son planos y en parte con nombres distintos (p. ej. `TicketIncidenciaDTO` vs contratos). Requiere mapeo por método. | `packages/contracts/src/common/index.ts:5` | ALTA |
| **H-11** | 5 discrepancias RBAC entre controladores y `routes-map.json` (fuente de `matriz-rol-operacion.md`). | §4 | ALTA |
| **H-12** | `/acreditacion` usa `/escuelas` para el catálogo de escuelas, que es `ADMIN`-only → `RESPONSABLE_FACULTAD/LAB/TECNICO` recibirían 403 en una pantalla permitida a los 4 roles. | `analyticsAdapter.getAccreditationSchools`; `organizacion.controller.ts` | MEDIA |
| **H-13** | Cookies `SameSite=Strict` emitidas por `localhost:3001`: en desarrollo `document.cookie` de `localhost:3000` puede leer `sgl_csrf` (las cookies no se aíslan por puerto). En producción, si web y API no comparten host (proxy inverso), el frontend **no podrá leer** `sgl_csrf`. | `apps/api/src/common/http/cookies.ts:36-37` | ALTA (despliegue) |
| **H-14** | `app.e2e-spec.ts` conserva el caso “servicios no implementados responden 501”, ya desactualizado (acepta 401/403/404/501). | `apps/api/test/e2e/app.e2e-spec.ts:69` | BAJA |

---

## 3. Inventario ruta por ruta

Formato: **Rnn** · ruta · archivo · módulo · RF/CU · roles (`routes-map.json`). Las funcionalidades se numeran `Rnn-Fmm`.
Abreviaturas de roles: `A` = ADMIN, `F` = RESPONSABLE_FACULTAD, `L` = RESPONSABLE_LAB, `T` = TECNICO, `P` = público.
Cobertura FE: **MISSING en todas las filas** (ninguna pantalla tiene test). La columna “Test BE” indica la cobertura Jest/Supertest del endpoint.

### 3.1 Público y autenticación

**R01** · `/` · `app/page.tsx` · Portal público · — · P — *Landing*

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Estadísticas del portal | `publicPortalAdapter.consultarDirectorioPublico` | MOCK_LOCAL | `GET /api/v1/public/estadisticas` (adaptador documenta `/public/stats`) | MISMATCH | COVERED |
| F02 | Directorio de laboratorios + filtro facultad | mismo método | MOCK_LOCAL | `GET /api/v1/public/laboratorios` (adaptador: `/public/labs-summary`) | MISMATCH | MISSING |

**R02** · `/qr/[codigo]` · `app/qr/[codigo]/page.tsx` · M2 · RF-047, RF-059 · P

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Ficha pública sin PII | `qrPublicAdapter.obtenerFicha` | MOCK_LOCAL | `GET /api/v1/public/activos/qr/{token}` | IMPLEMENTED | COVERED |
| F02 | Límite de 60 req/min (simulado en cliente) | interno del adaptador | MOCK_LOCAL | Throttler de la API | IMPLEMENTED | MISSING |
| F03 | Reportar falla desde el QR | `qrPublicAdapter.reportarIncidencia` | **PROHIBITED_CALL** | `POST /public/incidents/report` (prohibida). Alternativa canónica: `POST /api/v1/incidencias/reporte-guiado` (RF-059, requiere sesión L/T) | — | COVERED (404) |

**R03** · `/login` · `app/(auth)/login/page.tsx` · M1 · RF-001 · P

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Iniciar sesión (cookies `sgl_sid` + `sgl_csrf`) | `identityAdapter.autenticar` | MOCK_LOCAL | `POST /api/v1/auth/login` | IMPLEMENTED | COVERED |
| F02 | Bloqueo al 5.º intento (`429`) | `autenticar` (`simulateStatus`) | MOCK_LOCAL | idem | IMPLEMENTED | COVERED |
| F03 | Cuenta suspendida (`403`) | `autenticar` | MOCK_LOCAL | idem | IMPLEMENTED | MISSING |
| F04 | Redirección a `returnUrl` | pantalla | — | — | — | — |
| F05 | Perfil de sesión tras login | *(no existe en FE)* | MISSING | `GET /api/v1/auth/me` | IMPLEMENTED | COVERED |
| F06 | Cerrar sesión (botón del sidebar) | *(sin adaptador)* | MISSING | `POST /api/v1/auth/logout` | IMPLEMENTED | COVERED |

### 3.2 M1 — Identidad y organización

**R04** · `/organizacion` · M1 · RF-003..006 · A

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Árbol facultad → escuela → laboratorio | `identityAdapter.consultarEstructuraOrganizacional` | MOCK_LOCAL | `GET /facultades`, `GET /escuelas`, `GET /laboratorios` | IMPLEMENTED | MISSING |
| F02 | Crear/editar facultad | `guardarFacultad` | MOCK_LOCAL | `POST /facultades`, `PATCH /facultades/{id}` (`If-Match`) | IMPLEMENTED | MISSING |
| F03 | Crear/editar escuela | `guardarEscuela` | MOCK_LOCAL | `POST /escuelas`, `PATCH /escuelas/{id}` | IMPLEMENTED | MISSING |
| F04 | Crear/editar laboratorio | `guardarLaboratorio` | MOCK_LOCAL | `POST /laboratorios`, `PATCH /laboratorios/{id}` | IMPLEMENTED | MISSING |
| F05 | Designar custodio | `designarCustodio` | MOCK_LOCAL | `POST /laboratorios/{id}/responsables` | IMPLEMENTED | MISSING |
| F06 | Cesar custodio | `cesarCustodio` | MOCK_LOCAL | `DELETE /laboratorios/{id}/responsables/{usuarioId}` | IMPLEMENTED | MISSING |

**R05** · `/usuarios` · M1 · RF-051, RF-002 · A

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Listar usuarios con filtros | `listarUsuariosRbac` | MOCK_LOCAL | `GET /usuarios` | IMPLEMENTED | MISSING |
| F02 | Crear/editar usuario y ámbito | `guardarUsuarioRbac` | MOCK_LOCAL | `POST /usuarios`, `PATCH /usuarios/{id}` | IMPLEMENTED | PARTIAL (403 por rol) |
| F03 | Activar/suspender cuenta | `cambiarEstadoCuentaUsuario` | MOCK_LOCAL | `PATCH /usuarios/{id}/estado` | IMPLEMENTED | MISSING |
| F04 | Restablecer credenciales | `resetearCredencialesUsuario` | MOCK_LOCAL | `POST /usuarios/{id}/reset-password` (documentado en FE) | **SIN_ENDPOINT** | — |

**R06** · `/laboratorios` · M1 · RF-005 · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Directorio de laboratorios (filtro por ámbito) | `listarDirectorioLaboratorios` | MOCK_LOCAL | `GET /laboratorios` | IMPLEMENTED | MISSING |
| F02 | Resumen del laboratorio (panel lateral) | `obtenerResumenLaboratorio` | MOCK_LOCAL | `GET /laboratorios/{id}/summary` (FE) | **MISMATCH** → `GET /laboratorios/{id}` | MISSING |
| F03 | Catálogos para el formulario | `consultarEstructuraOrganizacional` | MOCK_LOCAL | `GET /facultades`, `GET /escuelas` (**solo A**) | IMPLEMENTED | MISSING |
| F04 | Editar laboratorio (solo A) | `guardarLaboratorio` | MOCK_LOCAL | `PATCH /laboratorios/{id}` | IMPLEMENTED | MISSING |
| F05 | Enlaces a `/estaciones` y `/mapa` | navegación | — | — | — | — |

> R06-F03: para F, L y T la API responde 403 en `/facultades` y `/escuelas`; la pantalla debe degradar a solo lectura sin esos catálogos.

### 3.3 M2 — Inventario y activos TI

**R07** · `/activos` · RF-016, RF-017 · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Listado paginado, búsqueda y filtros por 3 ejes | `assetsAdapter.listarActivos` | MOCK_LOCAL | `GET /activos` | IMPLEMENTED | PARTIAL (solo 401) |
| F02 | Catálogo de categorías | `listarCategorias` | MOCK_LOCAL | `GET /catalogos/categorias` | IMPLEMENTED | MISSING |
| F03 | Catálogo de laboratorios | `listarLaboratorios` | MOCK_LOCAL | `GET /laboratorios` (FE documenta `/identity/organization/laboratories`) | MISMATCH | MISSING |
| F04 | Exportar CSV/XLSX | `exportarActivos` | MOCK_LOCAL | `GET /exportacion/{recurso}` (RF-035) | DEFERRED_R2_R3 | — |
| F05 | Acciones por rol (crear/importar visibles) | `obtenerSesion` | MOCK_LOCAL | `GET /auth/me` | IMPLEMENTED | COVERED |

**R08** · `/activos/nuevo` · RF-007..013, RF-046, RF-060 · L, A

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Alta de activo (`Idempotency-Key`) | `crearActivo` | MOCK_LOCAL | `POST /activos` | IMPLEMENTED | MISSING |
| F02 | Catálogos (categoría, laboratorio, tipo de laboratorio) | `useAssetCatalogs` → `listarCategorias`, `listarLaboratorios`, `listarPuestos` | MOCK_LOCAL | `GET /catalogos/categorias`, `GET /laboratorios`, `GET /configuracion/tipos-laboratorio` | IMPLEMENTED | MISSING |
| F03 | Puestos del laboratorio | `listarPuestos` | MOCK_LOCAL | `GET /academico/laboratorios/{id}/puestos` | IMPLEMENTED | MISSING |
| F04 | Marcas/modelos (RF-046) | — | — | `GET /catalogos/marcas`, `/modelos` | DEFERRED_R2_R3 | — |
| F05 | Duplicado de código/serie (`409`) | `crearActivo` | MOCK_LOCAL | idem F01 | IMPLEMENTED | MISSING |

**R09** · `/activos/[id]` · RF-015, RF-014, RF-010, RF-031 (+ RF-064, RF-057 R2; RF-074 R3) · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Ficha técnica (con `ETag`) | `obtenerActivo` | MOCK_LOCAL | `GET /activos/{id}` | IMPLEMENTED | MISSING |
| F02 | Transición de estado (3 ejes, `If-Match`) | `cambiarEstado` | MOCK_LOCAL | `PATCH /activos/{id}/estado` | IMPLEMENTED | MISSING |
| F03 | Línea de tiempo | `obtenerHistorial` | MOCK_LOCAL | `GET /activos/{id}/historial` (FE: `/assets/:id/history`) | MISMATCH | MISSING |
| F04 | Etiqueta QR | `obtenerQr` | MOCK_LOCAL | `GET /activos/{id}/qr` | IMPLEMENTED | MISSING |
| F05 | Mantenimientos del activo | `obtenerMantenimientos` | MOCK_LOCAL | — | **SIN_ENDPOINT** | — |
| F06 | Depreciación | `obtenerDepreciacion` | MOCK_LOCAL | `GET /activos/{id}/pasaporte-digital` (RF-064) | DEFERRED_R2_R3 | — |
| F07 | Componentes / esquema | `obtenerEsquema` | MOCK_LOCAL | `GET /activos/{id}/componentes` (RF-057), topología (RF-074) | DEFERRED_R2_R3 | — |

**R10** · `/activos/[id]/editar` · RF-009, RF-011..013, RF-039 · L, A

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Cargar ficha (`ETag`) | `obtenerActivo` | MOCK_LOCAL | `GET /activos/{id}` | IMPLEMENTED | MISSING |
| F02 | Guardar cambios (`If-Match`, `412`) | `actualizarActivo` | MOCK_LOCAL | `PATCH /activos/{id}` | IMPLEMENTED | MISSING |
| F03 | Cambiar ubicación | `actualizarActivo` (mismo payload) | MOCK_LOCAL | `PATCH /activos/{id}/ubicacion` (endpoint separado) | MISMATCH | MISSING |

**R11** · `/activos/importar` · RF-041 · L, A

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Descargar plantilla | `descargarPlantilla` | MOCK_LOCAL | `GET /activos/importar/plantilla` (FE: `/assets/import/template`) | MISMATCH | MISSING |
| F02 | Prevalidar lote (progreso, `413/422`) | `prevalidarLote` | MOCK_LOCAL | `POST /activos/importar/prevalidar` | IMPLEMENTED | MISSING |
| F03 | Confirmar lote (`410` lote vencido) | `confirmarLote` | MOCK_LOCAL | `POST /activos/importar/confirmar` | IMPLEMENTED | MISSING |

**R12** · `/activos/conciliacion` · RF-069, RF-049 · A

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Resumen de conciliación del ejercicio | `assetsOpsAdapter.obtenerConciliacion` | MOCK_LOCAL | `GET /patrimonio/conciliaciones` (FE: `/assets/reconciliation/summary`) | MISMATCH | MISSING |
| F02 | Importar conteo / padrón MEF | `importarConteo` | MOCK_LOCAL | `POST /patrimonio/conciliacion-mef` | IMPLEMENTED | MISSING |
| F03 | Listar discrepancias | `listarDiscrepancias` | MOCK_LOCAL | `/assets/reconciliation/discrepancies` | **SIN_ENDPOINT** (posible sub-recurso de F01) | — |
| F04 | Regularizar discrepancia | `regularizarDiscrepancia` | MOCK_LOCAL | — | **SIN_ENDPOINT** | — |
| F05 | Suscribir y exportar acta | `suscribirActa`, `exportarActa` | MOCK_LOCAL | `/assets/reconciliation/generate-report` | **SIN_ENDPOINT** | — |
| F06 | Jornadas de inventario (RF-049) | — | — | `/inventario/jornadas` | DEFERRED_R2_R3 | — |

**R13** · `/activos/movimientos` · RF-042, RF-043, RF-048 · L, A · **R2**

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE |
| :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Traslados: solicitar, aprobar, recibir, cancelar, papeleta | `registrarMovimiento`, `aprobarTraslado`, `recibirTraslado`, `cancelarTraslado`, `descargarPapeleta`, `listarTraslados` | MOCK_LOCAL | `/activos/traslados/*`, `/traslados` | DEFERRED_R2_R3 |
| F02 | Bajas: solicitar, dictamen, autorizar | `emitirDictamen`, `autorizarBaja`, `listarBajas` | MOCK_LOCAL | `/activos/{id}/baja/*`, `/bajas` | DEFERRED_R2_R3 |
| F03 | Préstamos de activos (R3) | `listarPrestamos`, `registrarDevolucion` | MOCK_LOCAL | `/prestamos` | DEFERRED_R2_R3 |
| F04 | Buscar activos elegibles / laboratorios | `buscarActivosElegibles`, `listarLaboratorios` | MOCK_LOCAL | `GET /activos`, `GET /laboratorios` | IMPLEMENTED |

**R14** · `/contratos-licencias` · RF-066, RF-067 · A, T · **R2** — `listar`, `crear`, `actualizar`, `asignarActivos`, `obtenerResumen`, `listarActivosElegibles` → `MOCK_LOCAL`; endpoints `/garantias`, `/software/licencias*` `DEFERRED_R2_R3` (solo `listarActivosElegibles` tiene `GET /activos` IMPLEMENTED).

**R15** · `/insumos` · RF-078 (MVP), RF-081, RF-086 (R2) · L

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Catálogo de insumos y lotes | `suppliesKardexAdapter.listarInsumos` | MOCK_LOCAL | `GET /materiales/insumos` (FE: `/assets/supplies`) | MISMATCH | MISSING |
| F02 | Kardex | `listarKardex` | MOCK_LOCAL | `GET /materiales/kardex` | IMPLEMENTED | MISSING |
| F03 | Movimiento de Kardex (entrada/salida) | `registrarMovimiento` | MOCK_LOCAL | `POST /materiales/kardex/movimiento` | IMPLEMENTED | MISSING |
| F04 | Hojas MSDS | `listarHojasMsds` | MOCK_LOCAL | `GET /sst/hojas-seguridad` | IMPLEMENTED | MISSING |
| F05 | Laboratorios del ámbito | `listarLaboratorios` | MOCK_LOCAL | `GET /laboratorios` | IMPLEMENTED | MISSING |
| F06 | Residuos peligrosos (RF-081) | `listarResiduos`, `registrarResiduo` | MOCK_LOCAL | `/gestion-ambiental/residuos*` | DEFERRED_R2_R3 | — |
| F07 | Custodia de muestras (RF-086) | `listarCustodias`, `registrarCustodia` | MOCK_LOCAL | `/muestras/custodia`, `/laboratorios/muestras/custodia` | DEFERRED_R2_R3 | — |

**R16** · `/laboratorios/[id]/estaciones` · RF-056, RF-053 · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Estaciones del laboratorio | `workstationsTelemetryAdapter.obtenerEstaciones` | MOCK_LOCAL | `GET /laboratorios/{id}/estaciones` (FE: `/assets/workstations/:labId`) | MISMATCH | MISSING |
| F02 | Telemetría de una estación | `obtenerTelemetria` | MOCK_LOCAL | `GET /estaciones/{id}/telemetria` (FE: `/assets/workstations/:id/telemetry`) | MISMATCH | MISSING |
| F03 | Selector de laboratorio | `listarLaboratorios` | MOCK_LOCAL | `GET /laboratorios` | IMPLEMENTED | MISSING |
| F04 | Activos de cómputo | `listarActivosComputo` | MOCK_LOCAL | `GET /activos?categoria=…` | IMPLEMENTED | MISSING |
| F05 | Configurar estación / componentes (RF-053) | `configurarEstacion` | MOCK_LOCAL | `POST /laboratorios/{id}/estaciones`, `PATCH /estaciones/{id}/componentes` | DEFERRED_R2_R3 | — |
| F06 | Enviar comando remoto | `enviarComando` | **PROHIBITED_CALL** | `POST /assets/workstations/:id/command` | — | COVERED (404) |

**R17** · `/inventario-movil` · RF-065 · T, L · **R2** — `descargarPaqueteOffline`, `sincronizarLote` → `/inventario/paquete-offline/{labId}`, `/inventario/sincronizar-lote-offline` `DEFERRED_R2_R3`; `listarLaboratorios` → `GET /laboratorios` IMPLEMENTED. Usa IndexedDB local (`offline-db.ts`).

### 3.4 M3 — Soporte, mantenimiento y SST

**R18** · `/incidencias` · RF-018, RF-019, RF-021, RF-022, RF-030 · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Bandeja con filtros y KPIs | `supportIncidentsAdapter.listar` | MOCK_LOCAL | `GET /incidencias` (FE: `/incidents`) | MISMATCH | MISSING |
| F02 | Registrar incidencia (triaje C-21) | `registrar` | MOCK_LOCAL | `POST /incidencias` | IMPLEMENTED | MISSING |
| F03 | Asignar técnico | `asignarTecnico` | MOCK_LOCAL | `PATCH /incidencias/{id}/asignacion` | IMPLEMENTED | MISSING |
| F04 | Cancelar | `cancelar` | MOCK_LOCAL | `PATCH /incidencias/{id}/estado` (`CANCELADA`) | IMPLEMENTED | MISSING |
| F05 | Acciones permitidas por estado/rol | `getAllowedIncidentActions` | local (lógica pura) | — | — | — |

**R19** · `/incidencias/[id]` · RF-023, RF-024, RF-025 (MVP), RF-020, RF-045 (R2), RF-029 (R3) · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Detalle 360 + línea de tiempo | `obtenerDetalle` | MOCK_LOCAL | `GET /incidencias/{id}` (FE: `/incidents/:id`) | MISMATCH | MISSING |
| F02 | Asignar técnico | `asignarTecnico` | MOCK_LOCAL | `PATCH /incidencias/{id}/asignacion` | IMPLEMENTED | MISSING |
| F03 | Registrar diagnóstico (solo T) | `registrarDiagnostico` | MOCK_LOCAL | `PATCH /incidencias/{id}/diagnostico` | IMPLEMENTED | MISSING |
| F04 | Registrar correctivo (solo T) | `registrarCorrectivo` | MOCK_LOCAL | `POST /mantenimientos` | IMPLEMENTED | MISSING |
| F05 | Transiciones FSM (`EN_ATENCION`, `RESUELTA`, `CERRADA`, `CANCELADA`) | `cancelar` + transiciones internas | MOCK_LOCAL | `PATCH /incidencias/{id}/estado` | IMPLEMENTED | MISSING |
| F06 | Subir evidencia (RF-020) | `subirEvidencia` | MOCK_LOCAL | `POST /evidencias` | DEFERRED_R2_R3 | — |
| F07 | Conformidad del usuario (RF-045) | `registrarConformidad` | MOCK_LOCAL | `PATCH /incidencias/{id}/conformidad` | DEFERRED_R2_R3 | — |

**R20** · `/mantenimientos` · RF-026, RF-050, RF-027 (MVP), RF-028 (R2) · L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Plan de preventivos | `listarPreventivos` | MOCK_LOCAL | `GET /mantenimientos/preventivos` | IMPLEMENTED | MISSING |
| F02 | Programar orden (solo L) | `programarOrden` | MOCK_LOCAL | `POST /mantenimientos/programacion` | IMPLEMENTED | MISSING |
| F03 | Iniciar orden (A, T) | `iniciarOrdenPreventiva` | MOCK_LOCAL | `POST /mantenimientos/preventivos/{id}/iniciar` | IMPLEMENTED | MISSING |
| F04 | Ejecutar checklist (A, T) | `ejecutarOrdenPreventiva` | MOCK_LOCAL | `POST /mantenimientos/preventivos/{id}/ejecutar` | IMPLEMENTED | MISSING |
| F05 | Alertas de vencimiento (RF-028) | (dentro de `listarPreventivos`) | MOCK_LOCAL | `GET /mantenimientos/alertas` | DEFERRED_R2_R3 | — |

**R21** · `/sst` · RF-080, RF-082 · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Hojas MSDS (pictogramas SGA) | `supportSstLoansAdapter.listarMsds` | MOCK_LOCAL | `GET /sst/hojas-seguridad` | IMPLEMENTED | MISSING |
| F02 | Verificaciones EPP | `listarVerificacionesEpp` | MOCK_LOCAL | `GET /sst/verificaciones-epp` | IMPLEMENTED | MISSING |
| F03 | Registrar verificación EPP (A, L, T) | `registrarVerificacionEpp` | MOCK_LOCAL | `POST /sst/verificaciones-epp` | IMPLEMENTED | MISSING |
| F04 | Dispositivos de emergencia | `listarDispositivosSst` | MOCK_LOCAL | `GET /sst/dispositivos-emergencia` | IMPLEMENTED | MISSING |
| F05 | Registrar inspección (A, L, T) | `registrarInspeccionDispositivo` | MOCK_LOCAL | `POST /sst/inspecciones-dispositivos` | IMPLEMENTED | MISSING |

**R22** · `/prestamos-instrumental` · RF-084 · T, L

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Préstamos de kits | `listarPrestamosKits` | MOCK_LOCAL | `GET /prestamos/kits` | IMPLEMENTED | MISSING |
| F02 | Despachar kit con checklist | `despacharKit` | MOCK_LOCAL | `POST /prestamos/kits/despacho-checklist` | IMPLEMENTED | MISSING |
| F03 | Registrar devolución | `registrarDevolucionKit` | MOCK_LOCAL | `PATCH /prestamos/kits/{id}/devolucion` | IMPLEMENTED | MISSING |

**R23** `/metrologia` (RF-061, RF-075) · **R24** `/almacen-repuestos` (RF-068) · **R25** `/base-conocimientos` (RF-073) — **R2**. Métodos `listarInstrumentosMetrologia`, `registrarCalibracion`, `registrarCertificadoMetrologico`, `listarRepuestos`, `despacharRepuesto`, `registrarEntradaStock`, `listarArticulos`, `publicarArticulo`, `marcarArticuloUtil` → `MOCK_LOCAL`; todos sus endpoints `DEFERRED_R2_R3` (`registrarEntradaStock` y `marcarArticuloUtil` ni siquiera figuran en el mapa: `SIN_ENDPOINT`).

### 3.5 M4 — Analítica y calidad

**R26** · `/inicio` · RF-033, RF-036 · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | KPIs, tendencias, incidencias recientes, alertas | `analyticsAdapter.getExecutiveDashboard` | MOCK_LOCAL | `GET /dashboard/resumen` (FE: `/analytics/dashboard`) | MISMATCH | MISSING |
| F02 | Selector de ámbito (facultad/laboratorio) | `getScopeCatalog` | MOCK_LOCAL | `GET /laboratorios` (+ `/facultades` solo A) | IMPLEMENTED | MISSING |

**R27** · `/laboratorios/[id]/mapa` · RF-058 · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Layout 2D | `iotMapAdapter.getLabLayout` | MOCK_LOCAL | `GET /laboratorios/{id}/layout` | IMPLEMENTED | PARTIAL (ámbito) |
| F02 | Guardar layout (A, L; `If-Match`) | `saveLabLayout` | MOCK_LOCAL | `PUT /laboratorios/{id}/layout` | IMPLEMENTED | MISSING |

**R28** `/reportes` (RF-034, RF-035) · **R29** `/analitica` (RF-070, RF-071, RF-032, RF-072) · **R31** `/monitoreo-ambiental` (RF-089) — **R2/R3**. `getReportTemplates`, `previewReport`, `exportReport`, `getTcoOverview`, `evaluateRiskImpact`, `analyzeTelemetryAnomalies`, `getMonitoredLabs`, `getEnvironmentalReadings` → `MOCK_LOCAL`; endpoints `/reportes/{tipo}`, `/exportacion/{recurso}`, `/analitica/*`, `/telemetria/analizar-anomalias`, `/iot/telemetria-ambiental/*` → `DEFERRED_R2_R3`. Solo `getScopeCatalog` tiene endpoint IMPLEMENTED.

**R30** · `/acreditacion` · RF-087 (MVP), RF-088 (R2) · A, F, L, T

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Escuelas acreditables | `getAccreditationSchools` | MOCK_LOCAL | `GET /escuelas` (**solo A**, ver H-12) | IMPLEMENTED | MISSING |
| F02 | Estado y dossiers previos | `getAccreditationStatus` | MOCK_LOCAL | `GET /calidad/acreditacion/dossiers` (FE: `/analytics/icacit-dossier`) | MISMATCH + **RBAC** (H-11) | MISSING |
| F03 | Compilar dossier con hash SHA-256 | `compileDossier` | MOCK_LOCAL | `POST /calidad/acreditacion/dossier` | IMPLEMENTED + **RBAC** | MISSING |
| F04 | Verificar hash de evidencia | `verifyEvidenceHash` | local (`computeSha256Hex`) | — | — (cálculo en cliente, válido) | — |
| F05 | Encuestas post-práctica (RF-088) | — | — | `POST /calidad/encuestas-post-practica` | DEFERRED_R2_R3 | — |

### 3.6 M5 — Integridad

**R32** · `/auditoria` · RF-037 · A

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Bitácora WORM con filtros | `integrityAuditAdapter.listAuditLogs` | MOCK_LOCAL | `GET /integrity/audit-logs` | IMPLEMENTED | MISSING |
| F02 | Detalle de evento | (dentro de la pantalla) | MOCK_LOCAL | `GET /integrity/audit-logs/{id}` | IMPLEMENTED | MISSING |
| F03 | Verificar cadena de hash | `verifyAuditHashChain` | MOCK_LOCAL | `POST /integrity/audit-logs/verify-hash` (FE) | **SIN_ENDPOINT** | — |

**R33** · `/auditoria/consistencia` · RF-052 · A · **R2**

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE |
| :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Reporte de consistencia | `getConsistencyReport` | MOCK_LOCAL | `GET /auditoria/consistencia` | DEFERRED_R2_R3 |
| F02 | Ejecutar diagnóstico | `runConsistencyDiagnostic` | MOCK_LOCAL | `POST /auditoria/consistencia/ejecutar` | DEFERRED_R2_R3 |
| F03 | Verificar cadena WORM | `verifyAuditHashChain` | MOCK_LOCAL | — | SIN_ENDPOINT |
| F04 | **Reparar inconsistencia** | `repairInconsistency` | **PROHIBITED_CALL** | `POST /analytics/consistency/repair` | — (COVERED 404) |

### 3.7 M6 — Gestión académica

**R34** · `/practicas` · RF-054, RF-055, RF-079 · A, L

| # | Funcionalidad | Adaptador.método | FE | Endpoint BE | BE | Test BE |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| F01 | Carga inicial (laboratorios, grupos, insumos) | `academicAdapter.getPracticasBootstrap` | MOCK_LOCAL | `GET /laboratorios`, `GET /academico/grupos`, `GET /materiales/insumos` | IMPLEMENTED (compuesto) | MISSING |
| F02 | Puestos y sesión activa | `getSeatsAndSession` | MOCK_LOCAL | `GET /academico/laboratorios/{id}/puestos` + `GET /academico/sesiones` (FE: `/academic/labs/:labId/seats`) | MISMATCH + **RBAC** | MISSING |
| F03 | Asignar estudiante a puesto (RF-054/057) | `assignSeat` | MOCK_LOCAL | `POST /academico/grupos/{id}/matriculas` (FE: `/academic/seats/assign`) | MISMATCH | MISSING |
| F04 | Abrir sesión | `openSession` | MOCK_LOCAL | `POST /academico/sesiones/abrir` | IMPLEMENTED | MISSING |
| F05 | Marcar asistencia | `markAttendance` | MOCK_LOCAL | `POST /academic/attendance` (FE) | **SIN_ENDPOINT** | — |
| F06 | Regenerar QR de sesión | `regenerateQr` | MOCK_LOCAL | — | **SIN_ENDPOINT** | — |
| F07 | Despachar insumos (Kardex) | `dispatchSupply` | MOCK_LOCAL | `POST /academico/sesiones/{id}/despacho-insumos` | IMPLEMENTED | MISSING |
| F08 | Cerrar sesión con hash SHA-256 (RF-055) | `closeSession` | MOCK_LOCAL | `POST /academico/sesiones/cerrar` | IMPLEMENTED | MISSING |

**R35** `/reservas` (RF-062, RF-063, RF-076) · **R36** `/open-lab` (RF-083, sin roles asignados: `DIFERIDO:RF-083/DP-02`) · **R37** `/bitacora-investigacion` (RF-085) — **R2/R3**. `getReservas`, `createReserva`, `updateReservaEstado`, `getReadinessAudit`, `runReadinessAudit`, `searchContingencyAlternatives`, `getOpenLabAvailability`, `reserveOpenLabTurn`, `getResearchLog`, `registerResearchRun` → `MOCK_LOCAL`; endpoints `DEFERRED_R2_R3` (`updateReservaEstado`: `SIN_ENDPOINT`).

### 3.8 Estados del sistema (sin datos de negocio)

| Rnn | Ruta | Funcionalidad | Fuente | Estado |
| :-- | :-- | :-- | :-- | :-- |
| R38 | `/400` | Pantalla de error con `traceId` | `ErrorScreen` | OK (test de componente) |
| R39 | `/401` | Sesión expirada + `returnUrl` (destino de `apiFetch` 401) | `ErrorScreen` | OK |
| R40 | `/403` | Acceso denegado sin cerrar sesión | `ErrorScreen` | OK |
| R41 | `/429` | Cuenta atrás `retryAfter` (destino de `apiFetch` 429) | `ErrorScreen` | OK |
| R42 | `/502` | Puerta de enlace | `ErrorScreen` | OK |
| R43 | `/504` | Tiempo agotado | `ErrorScreen` | OK |
| R44 | `/error/500` | Error interno | `ErrorScreen` | OK |
| R45 | `/estados-sistema` | Catálogo visual de estados (interno de diseño) | página propia | OK — **expuesta sin sesión** |
| R46 | `/mantenimiento` | Destino de `apiFetch` 503 con `eta` | `ErrorScreen` | OK |
| R47 | `/offline` | Indicador sin red | `OfflineIndicator` | OK |

> Rutas `/404`, `/500` y `/503` figuran en `routes-map.json` pero no son `page.tsx` (las sirven `not-found`/`error` de Next): no cuentan en las 47.

---

## 4. Backend frente a la matriz rol × operación

Comparación automática de los decoradores `@Roles` de los 83 handlers contra `routes-map.json` (de donde se genera `matriz-rol-operacion.md`):

| Endpoint | Código (`@Roles`) | Matriz | Efecto |
| :-- | :-- | :-- | :-- |
| `GET /academico/grupos` | A, **F**, L | A, L | Sobre-permisivo para F |
| `GET /academico/sesiones` | A, **F**, L | A, L | Sobre-permisivo para F |
| `GET /academico/laboratorios/{id}/puestos` | A, **F**, L, **T** | A, L | Sobre-permisivo (también lo usa R08-F03 para L/A) |
| `GET /calidad/acreditacion/dossiers` | A, F | A, F, **L, T** | L y T reciben 403 en R30 |
| `POST /calidad/acreditacion/dossier` | A, F | A, F, **L, T** | L y T reciben 403 en R30 |
| `POST /auth/logout` | 4 roles | `publico` | Solo anotación del mapa |

Los 77 handlers restantes coinciden exactamente. Ninguno carece de `@Roles` salvo los `@Public()` (`auth/login`, `public/*`, `health/*`) y `@MachineAuth` (`telemetria/ingesta`).

---

## 5. Cobertura de pruebas actual

| Suite | Casos | Qué cubre |
| :-- | :-: | :-- |
| `apps/api/test/e2e/mvp-backend.e2e-spec.ts` | 5 | health; `GET /activos` 401; login + `/auth/me` + logout + CSRF + `POST /usuarios` 403 por rol + layout fuera de ámbito + lockout 429; QR público y `/public/estadisticas` sin PII; 3 rutas prohibidas 404 |
| `apps/api/test/e2e/app.e2e-spec.ts` | 7 | health, RFC 9457, correlation id, helmet; 1 caso obsoleto (H-14) |
| `apps/api/test/unit/*.spec.ts` | 42 | guard RBAC, políticas de dominio, env, problem-details, infraestructura |
| `apps/web` (Vitest) | 7 archivos | `client.ts`, `ErrorScreen`, sidebar, `PageShell`, `status-badge`, tema, consistencia visual |

Endpoints sin ningún caso: **~73 de 83**. Pantallas sin ningún caso: **47 de 47**.

---

## 6. Línea base de verificación

Ver §7 de [`IMPACT_ANALYSIS_ROUTES.md`](IMPACT_ANALYSIS_ROUTES.md) (salidas de `pnpm typecheck`, `pnpm test` y `routes-cli audit --strict` ejecutadas durante esta auditoría).
