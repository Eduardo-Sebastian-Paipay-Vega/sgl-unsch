# P03 — RFC Técnico: Conexión y Certificación de Rutas Internas (SGL-UNSCH)

**Estado:** PROPUESTO — **pendiente del Gate de autorización P03 → P04** · **Fecha:** 2026-11-30 · **Rama:** `dev`
**Insumos:** [`AUDIT_ROUTES_FUNCTIONALITIES.md`](AUDIT_ROUTES_FUNCTIONALITIES.md) (P01) e [`IMPACT_ANALYSIS_ROUTES.md`](IMPACT_ANALYSIS_ROUTES.md) (P02).

---

## 1. Alcance y objetivos

**Objetivo:** que cada funcionalidad MVP de las 47 rutas use `apps/api` sin datos simulados, que las funcionalidades R2/R3 muestren un estado controlado en lugar de datos falsos, y que cada ruta quede verificada por rol con pruebas automatizadas.

**Punto de partida real (P01):** 0 de 143 métodos de adaptador conectados; sesión y rol simulados; `apiFetch` sin `X-CSRF-Token`; 3 métodos cableados a rutas prohibidas; ~10 de 83 endpoints con test; 0 de 47 pantallas con test.

**Fuera de alcance:** rediseño visual, tablas `006+`, endpoints R2/R3, las 3 rutas prohibidas, migraciones, `commit`/`push`/despliegue.

## 2. Arquitectura actual

```
page.tsx ─► Screen (modules/<m>/screens) ─► <m>Adapter (MOCK: fixtures / Map en memoria / ?simular=)
                                              └─ AdapterError con traceId de cliente
(dashboard)/layout.tsx ─► rol = useState('ADMIN') ─► AppSidebar (selector de rol)
shared/api/client.ts (apiFetch) ── no lo importa ningún módulo
apps/api ─ 83 handlers con SessionAuthGuard + CsrfGuard + DynamicRbacGuard + ETag
```

## 3. Arquitectura propuesta

```
middleware.ts ── sin cookie sgl_sid en ruta interna ─► /login?returnUrl=…
page.tsx ─► Screen (sin cambios) ─► <m>Adapter (misma interfaz pública)
                                      ├─ MVP ─► apiFetch / apiFetchWithMeta ─► apps/api
                                      │          (X-CSRF-Token, X-Correlation-Id, If-Match, Idempotency-Key, signal, timeout)
                                      │          └─ mapeo DTO API ⇄ DTO de pantalla dentro del adaptador
                                      └─ R2/R3 ─► DeferredFeatureError(rf, release) ─► estado “Disponible en Release N”
SessionProvider (GET /auth/me) ─► rol real ─► AppSidebar, obtenerSesion* (leen del provider; se retira ?rol=)
```

Principio rector: **las interfaces públicas de los adaptadores no cambian**, de modo que las pantallas y el Design System quedan intactos. El trabajo se concentra en `adapters/`, `shared/api/` y la sesión.

## 4. Módulos afectados

| Capa | Módulo | Alcance del cambio |
| :-- | :-- | :-- |
| Web transversal | `shared/api`, `shared/providers`, `middleware.ts`, `(dashboard)/layout.tsx`, `AppSidebar` | Cliente HTTP, sesión, guard |
| Web M1 | `identity` | 1 adaptador (login, me, logout, organización, usuarios) |
| Web M2 | `assets` | 8 adaptadores (MVP en 5; R2/R3 en 3) |
| Web M3 | `support` | 3 adaptadores + `support-core` |
| Web M4/M5 | `analytics`, `integrity`, `landing` | 4 adaptadores |
| Web M6 | `academic` | 1 adaptador |
| API | `analytics`, `academic` (presentación) | `@Roles` según decisión PD-R04 |
| Pruebas | `apps/api/test/e2e`, `apps/web/src/**/*.test.ts(x)` | Nuevas suites por ruta y rol |

## 5. Archivos afectados

### 5.1 A modificar

| Archivo | Cambio |
| :-- | :-- |
| `apps/web/src/shared/api/client.ts` | Leer `sgl_csrf` y enviar `X-CSRF-Token` en métodos no seguros; generar y enviar `X-Correlation-Id`; `AbortSignal.timeout` combinable con la señal del llamador (cierra BE-003); nueva `apiFetchWithMeta<T>()` que devuelve `{ data, etag, correlationId }`; aceptar `ifMatch` en opciones |
| `apps/web/src/shared/api/client.test.ts` | Casos de CSRF, correlation id, `If-Match`, timeout |
| `apps/web/src/app/(dashboard)/layout.tsx` | Rol desde `SessionProvider` (sin `useState('ADMIN')`) |
| `apps/web/src/shared/components/sidebar/AppSidebar.tsx` | El selector de rol deja de cambiar el rol (solo en `NODE_ENV=development` si se aprueba PD-R02-B); “Cerrar sesión” llama a `POST /auth/logout` |
| `apps/web/src/modules/assets/adapters/ops-session.adapter.ts`, `support-core.ts`, `analytics.adapter.ts`, `integrity-audit.adapter.ts` | `obtenerSesion*` leen el rol de la sesión real; se retira `?rol=` |
| 17 adaptadores `*.adapter.ts` | Métodos MVP → `apiFetch` + mapeo; métodos R2/R3 → `DeferredFeatureError`; se retiran `?simular=` y `networkDelay` |
| `qr-public.adapter.ts`, `workstations-telemetry.adapter.ts`, `integrity-audit.adapter.ts` | Eliminar `reportarIncidencia`, `enviarComando`, `repairInconsistency` y su referencia a rutas prohibidas |
| Pantallas que muestran los 3 botones prohibidos (`QrPublicScreen`, pantalla de estaciones, `AuditoriaConsistenciaScreen` + `RepairConfirmAndFeedback`) | Retirar el botón/diálogo; en R02, sustituir por enlace “Inicia sesión para reportar” → `/login?returnUrl=/incidencias?activo=<token>` (ajuste de enlace, sin estilos nuevos) |
| `apps/api/src/modules/analytics/presentation/analytics.controller.ts`, `academic/presentation/academico.controller.ts` | `@Roles` según PD-R04 |
| `apps/api/test/e2e/app.e2e-spec.ts` | Actualizar el caso obsoleto “501” |
| `docs/arquitectura/routes-map.json` | `status: STUB → IMPLEMENTED` en las rutas FE conectadas; anotación de `auth/logout` |

### 5.2 A crear

| Archivo | Propósito |
| :-- | :-- |
| `apps/web/src/middleware.ts` | Redirige rutas de `(dashboard)` y `(terminal)` a `/login` sin cookie `sgl_sid` (la autorización real sigue en la API) |
| `apps/web/src/shared/providers/session-provider.tsx` | `GET /auth/me`, expone `{ usuario, roles, ambito }`, maneja 401 |
| `apps/web/src/shared/api/errors.ts` | `toAdapterError()` común: `ApiClientError` → `AdapterError` de cada módulo conservando `status`, `code` y `traceId = correlationId` del servidor; `DeferredFeatureError` |
| `apps/web/src/shared/api/test-utils.ts` | `mockApi()` sobre `vi.stubGlobal('fetch')` (sin dependencias nuevas) |
| `apps/web/src/modules/<m>/adapters/*.adapter.test.ts` | Contrato de cada método MVP: URL, método, cabeceras, mapeo, errores RFC 9457 |
| `apps/web/src/modules/<m>/screens/**/*.test.tsx` | Una suite por ruta: carga, vacío, error RFC 9457, 403 y acciones por rol |
| `apps/api/test/e2e/routes/<modulo>.e2e-spec.ts` (6 archivos) | Endpoints por módulo × 4 roles + sin sesión |
| `apps/api/test/helpers/auth.helper.ts` | `loginAs(rol)` → cookies + CSRF sobre el harness en memoria |
| `docs/backend/ROUTE_VERIFICATION_REPORT.md` | Matriz final (P07) |

### 5.3 Protegidos (no se tocan)

`tailwind.config.ts`, `globals.css`, `unsch-lara.css`, `shared/components/**` (salvo `AppSidebar` según §5.1), `database/migrations/**`, `database/seeds/**`, `infra/docker/**`, `packages/contracts/src/**` (solo lectura salvo que un DTO falte; se reportaría antes), cualquier archivo de `*.fixtures.ts` de R2/R3 (se dejan de importar, no se borran sin aprobación).

## 6. Contratos por ruta y funcionalidad

Convenciones comunes: prefijo `/api/v1`; `credentials: 'include'`; mutaciones con `X-CSRF-Token`; altas con `Idempotency-Key`; ediciones con `If-Match: <ETag>`; errores `application/problem+json` → `AdapterError` con `traceId = correlationId`.

| Ruta | Método de adaptador → contrato |
| :-- | :-- |
| R01 | `consultarDirectorioPublico` → `GET /public/estadisticas` + `GET /public/laboratorios?facultadId=` |
| R02 | `obtenerFicha(token)` → `GET /public/activos/qr/{token}` (sin cookie). `reportarIncidencia` **se elimina** |
| R03 | `autenticar` → `POST /auth/login` {correo, contraseña} → 200 + `Set-Cookie`; 401/403/429 con `Retry-After`. Nuevos: `obtenerPerfil` → `GET /auth/me`; `cerrarSesion` → `POST /auth/logout` |
| R04 | `consultarEstructuraOrganizacional` → `GET /facultades`, `/escuelas`, `/laboratorios` (en paralelo); `guardarFacultad/Escuela/Laboratorio` → `POST` o `PATCH /{recurso}/{id}` + `If-Match`; `designarCustodio` → `POST /laboratorios/{id}/responsables`; `cesarCustodio` → `DELETE /laboratorios/{id}/responsables/{usuarioId}` |
| R05 | `listarUsuariosRbac` → `GET /usuarios`; `guardarUsuarioRbac` → `POST /usuarios` / `PATCH /usuarios/{id}`; `cambiarEstadoCuentaUsuario` → `PATCH /usuarios/{id}/estado`; `resetearCredencialesUsuario` → PD-R05 |
| R06 | `listarDirectorioLaboratorios` → `GET /laboratorios`; `obtenerResumenLaboratorio` → `GET /laboratorios/{id}` (+ `GET /laboratorios/{id}/responsables` si rol ≠ T); catálogos solo si `ADMIN` |
| R07 | `listarActivos` → `GET /activos?q&condicion&disponibilidad&situacion&laboratorioId&page&size`; `listarCategorias` → `GET /catalogos/categorias`; `listarLaboratorios` → `GET /laboratorios`; `exportarActivos` → Deferred(RF-035, R2) |
| R08 | `crearActivo` → `POST /activos` + `Idempotency-Key`; `listarPuestos` → `GET /academico/laboratorios/{id}/puestos`; tipos → `GET /configuracion/tipos-laboratorio` |
| R09 | `obtenerActivo` → `GET /activos/{id}` (guarda `ETag`); `cambiarEstado` → `PATCH /activos/{id}/estado` + `If-Match`; `obtenerHistorial` → `GET /activos/{id}/historial`; `obtenerQr` → `GET /activos/{id}/qr`; `obtenerMantenimientos` → PD-R05; `obtenerDepreciacion` → Deferred(RF-064); `obtenerEsquema` → Deferred(RF-057/RF-074) |
| R10 | `actualizarActivo` → `PATCH /activos/{id}` + `If-Match`; si cambia la ubicación, después `PATCH /activos/{id}/ubicacion` con el nuevo `ETag` |
| R11 | `descargarPlantilla` → `GET /activos/importar/plantilla` (blob); `prevalidarLote` → `POST /activos/importar/prevalidar` (`multipart/form-data`, sin forzar `Content-Type`); `confirmarLote` → `POST /activos/importar/confirmar` + `Idempotency-Key` |
| R12 | `obtenerConciliacion` → `GET /patrimonio/conciliaciones?ejercicio=`; `importarConteo` → `POST /patrimonio/conciliacion-mef`; `listarDiscrepancias` → derivado de la respuesta de conciliación si el DTO lo trae, si no PD-R05; `regularizarDiscrepancia`, `suscribirActa`, `exportarActa` → PD-R05 |
| R15 | `listarInsumos` → `GET /materiales/insumos`; `listarKardex` → `GET /materiales/kardex`; `registrarMovimiento` → `POST /materiales/kardex/movimiento` + `Idempotency-Key`; `listarHojasMsds` → `GET /sst/hojas-seguridad`; residuos/custodia → Deferred(RF-081/RF-086) |
| R16 | `obtenerEstaciones` → `GET /laboratorios/{id}/estaciones`; `obtenerTelemetria` → `GET /estaciones/{id}/telemetria` (sondeo con `signal`; se retira `tickAgents`); `configurarEstacion` → Deferred(RF-053, R3); `enviarComando` **se elimina** |
| R18–R19 | `listar` → `GET /incidencias`; `obtenerDetalle` → `GET /incidencias/{id}`; `registrar` → `POST /incidencias` + `Idempotency-Key`; `asignarTecnico` → `PATCH …/asignacion`; `registrarDiagnostico` → `PATCH …/diagnostico`; `registrarCorrectivo` → `POST /mantenimientos`; `cancelar` y demás transiciones → `PATCH …/estado` {estado, motivo} + `If-Match`; `subirEvidencia`, `registrarConformidad` → Deferred(RF-020/RF-045) |
| R20 | `listarPreventivos` → `GET /mantenimientos/preventivos`; `programarOrden` → `POST /mantenimientos/programacion`; `iniciarOrdenPreventiva` / `ejecutarOrdenPreventiva` → `POST /mantenimientos/preventivos/{id}/iniciar` / `ejecutar` |
| R21 | `listarMsds`, `listarVerificacionesEpp`, `listarDispositivosSst` → `GET /sst/*`; `registrarVerificacionEpp` → `POST /sst/verificaciones-epp`; `registrarInspeccionDispositivo` → `POST /sst/inspecciones-dispositivos` |
| R22 | `listarPrestamosKits` → `GET /prestamos/kits`; `despacharKit` → `POST /prestamos/kits/despacho-checklist`; `registrarDevolucionKit` → `PATCH /prestamos/kits/{id}/devolucion` |
| R26 | `getExecutiveDashboard` → `GET /dashboard/resumen?facultadId&laboratorioId`; `getScopeCatalog` → `GET /laboratorios` (+ `/facultades` solo `ADMIN`) |
| R27 | `getLabLayout` → `GET /laboratorios/{id}/layout`; `saveLabLayout` → `PUT /laboratorios/{id}/layout` + `If-Match` |
| R30 | `getAccreditationSchools` → PD-R06; `getAccreditationStatus` → `GET /calidad/acreditacion/dossiers`; `compileDossier` → `POST /calidad/acreditacion/dossier` (el hash SHA-256 lo devuelve el servidor; `verifyEvidenceHash` queda en cliente) |
| R32 | `listAuditLogs` → `GET /integrity/audit-logs?…`; detalle → `GET /integrity/audit-logs/{id}`; `verifyAuditHashChain` → PD-R05 |
| R33 | `getConsistencyReport`, `runConsistencyDiagnostic` → Deferred(RF-052, R2); `repairInconsistency` **se elimina** |
| R34 | `getPracticasBootstrap` → `GET /laboratorios` + `GET /academico/grupos` + `GET /materiales/insumos`; `getSeatsAndSession` → `GET /academico/laboratorios/{id}/puestos` + `GET /academico/sesiones?laboratorioId`; `assignSeat` → `POST /academico/grupos/{id}/matriculas`; `openSession` / `closeSession` → `POST /academico/sesiones/abrir` / `cerrar` (hash del servidor); `dispatchSupply` → `POST /academico/sesiones/{id}/despacho-insumos`; `markAttendance`, `regenerateQr` → PD-R05 |
| R13, R14, R17, R23–R25, R28, R29, R31, R35–R37 | Todos sus métodos de negocio → `DeferredFeatureError`; los catálogos auxiliares con endpoint existente (`GET /activos`, `GET /laboratorios`) se conectan |
| R38–R47 | Sin cambios (ya enlazadas por `apiFetch`: 401→`/401`, 429→`/429`, 503→`/mantenimiento`) |

## 7. Base de datos

Sin cambios. Se trabaja sobre `001..005` (37 tablas + `seq_ticket_incidencia`). Ninguna funcionalidad R2/R3 se respalda con tablas nuevas ni datos sembrados para “rellenar” pantallas.

## 8. Plan de tareas (P04, tras el Gate)

| Paso | Contenido | Agente | Salida verificable |
| :-- | :-- | :-- | :-- |
| P04-0 | Retirar las 3 llamadas prohibidas y sus botones | `AG-FE-ADAPTERS` | `grep` de las 3 rutas en `apps/web/src` = 0 coincidencias de código |
| P04-1 | `client.ts`: CSRF, correlation id, `If-Match`, timeout; `errors.ts`; `test-utils.ts` | `AG-FE-ADAPTERS` | `client.test.ts` ampliado en verde |
| P04-2 | `SessionProvider`, `middleware.ts`, layout, sidebar (logout real), `obtenerSesion*` | `AG-FE-ADAPTERS` | Tests de sidebar y nuevos de sesión |
| P04-3 | M1 `identity` (R03–R06) | `AG-FE-ADAPTERS` | tests de adaptador M1 |
| P04-4 | M2 `assets` MVP (R07–R12, R15, R16) | `AG-FE-ADAPTERS` | tests de adaptador M2 |
| P04-5 | M3 `support` MVP (R18–R22) | `AG-FE-ADAPTERS` | tests de adaptador M3 |
| P04-6 | M4/M5 + landing (R01, R26, R27, R30, R32) | `AG-FE-ADAPTERS` | tests de adaptador M4/M5 |
| P04-7 | M6 `academic` (R34) | `AG-FE-ADAPTERS` | tests de adaptador M6 |
| P04-8 | R2/R3 → `DeferredFeatureError` + estado controlado en 12 rutas | `AG-FE-ADAPTERS` | 0 imports de `*.fixtures.ts` desde adaptadores |
| P04-9 | Backend: `@Roles` (PD-R04), endpoints aprobados en PD-R05, caso obsoleto de `app.e2e-spec.ts` | `AG-BE-VERIFY` | `build-matriz-roles.mjs`, `check-matriz.mjs` en verde |
| P06 | Suites e2e por módulo × rol; suites Vitest por ruta; validación del monorepo | `AG-QA-E2E` | §12 |
| P07 | `ROUTE_VERIFICATION_REPORT.md` | Orchestrator | §13 |

Orden obligatorio: P04-0 → P04-1 → P04-2; después P04-3…P04-8 pueden ir por módulo; P04-9 en paralelo a P04-3.

## 9. Dependencias

- Sin dependencias NPM nuevas (`vitest`, `@testing-library/*`, `jsdom`, `jest`, `supertest` ya instalados; `fetch` se simula con `vi.stubGlobal`).
- Las pruebas de pantalla no levantan la API; las e2e usan `test/helpers/in-memory-backend.harness.ts`. La integración contra PostgreSQL/Redis reales depende de PD-R08.
- `routes-map.json` está normalizado a mano a `/api/v1`: **no** reejecutar `extraer --merge` (reintroduce rutas crudas); editar el JSON y validar con `routes-cli audit --strict`.

## 10. Riesgos de regresión y mitigación

| Riesgo | Mitigación |
| :-- | :-- |
| Pantallas dependen de campos que la API nombra distinto | Mapeo en el adaptador + test de contrato por método con payload real tomado del DTO de `@sgl-unsch/contracts` |
| El sidebar y los botones cambian al usar el rol real | Mantener `currentRole` como prop; tests existentes de `AppSidebar` ampliados por rol |
| Bucles de redirección 401 ↔ `/login` | `middleware.ts` excluye `(auth)`, `(system)`, `/qr`, `/`, `/_next`, `/api`; `skipAuthRedirect` en `GET /auth/me` |
| Pantallas R2/R3 quedan “vacías” | Estado controlado con RF y release visibles; sin datos inventados |
| Tests de `apps/web` ya inestables (8 timeouts preexistentes) | Se reportan aparte; los nuevos tests usan `testTimeout` explícito y no dependen de animaciones |

## 11. Seguridad (OWASP ASVS)

- V3 Sesión: cookie `HttpOnly` intacta; el frontend nunca lee `sgl_sid`. `sgl_csrf` se lee solo para la cabecera (*double submit*).
- V4 Control de acceso: el rol de la UI es informativo; toda decisión real la toma `DynamicRbacGuard`. Se elimina el cambio de rol desde la UI y desde `?rol=` (escalada solo visual, pero engañosa).
- V5 Validación: sin cambios en la API; los formularios mantienen su validación de cliente.
- V7 Errores: se muestra `correlationId` del servidor, nunca la traza.
- V8 Datos: ruta pública QR sin PII (ya cubierta por test); el reporte anónimo desde QR se retira.
- Las 3 rutas prohibidas se retiran también del frontend y quedan con test de 404.

## 12. Estrategia de verificación (P06)

| Nivel | Qué prueba | IDs |
| :-- | :-- | :-- |
| Contrato de adaptador (Vitest) | Por método MVP: URL, verbo, cabeceras (`X-CSRF-Token`, `If-Match`, `Idempotency-Key`), mapeo de respuesta, `ApiClientError` → `AdapterError` con `correlationId` | `TEST-RUTA-Rnn-FUNC-Fmm-CONTRATO` |
| Pantalla (Vitest + Testing Library) | Por ruta: `loading`, `empty`, `error` RFC 9457, `forbidden` 403 y visibilidad de acciones para los 4 roles | `TEST-RUTA-Rnn-FUNC-Fmm-UI-<ROL>` |
| API e2e (Jest + Supertest, harness en memoria) | Por endpoint: 200/201 para roles autorizados, 403 para los demás, 401 sin sesión, 403 sin CSRF en mutaciones, 412/428 sin `If-Match` donde aplique, RFC 9457 | `TEST-API-<METODO>-<ruta>-<ROL>` |
| Seguridad | Lockout 429 al 5.º intento, CSRF, `If-Match`, 3 rutas prohibidas 404, QR sin PII | `TEST-SEC-nn` |
| Monorepo | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` (copia aislada si hay `next dev` activo), `openapi:export`, `routes-cli audit --strict`, `build-matriz-roles.mjs`, `check-matriz.mjs`, `autopilot backend auditar --dir apps/api --strict` | — |

Tamaño estimado: ~95 funcionalidades MVP × contrato + 37 rutas × 5 roles en UI + 80 endpoints × 5 perfiles en API ≈ **700 casos**.

## 13. Criterios de aceptación

1. 0 imports de `*.fixtures.ts`, `networkDelay` o `?simular=` en métodos MVP; 0 referencias de código a las 3 rutas prohibidas en `apps/web/src`.
2. Las 37 rutas de producto tienen al menos una suite Vitest; las 10 de sistema conservan las suyas.
3. Cada funcionalidad MVP del §6 tiene `PASS`; cada funcionalidad R2/R3 tiene `DEFERRED-R2/R3` con test que verifica el estado controlado.
4. Cada uno de los 80 endpoints `/api/v1` tiene casos autorizado/denegado/sin sesión.
5. Todos los comandos del §12 en verde, separando los 8 timeouts preexistentes si persisten.
6. `ROUTE_VERIFICATION_REPORT.md` emitido con salidas reales.

## 14. Reversión

Sin migraciones ni dependencias nuevas: la reversión es `git restore`/`git revert` de los archivos de §5 (el usuario hace el commit; `COMMIT_POLICY = MANUAL`). Los `*.fixtures.ts` no se borran en P04, de modo que un adaptador puede volver a su stub sin reconstruir datos.

## 15. Decisiones pendientes — **GATE P03 → P04**

| ID | Decisión | Opciones | Recomendación |
| :-- | :-- | :-- | :-- |
| **PD-R01** | Destino de los stubs en funcionalidades MVP | (A) eliminarlos del camino de ejecución (fixtures sin importar) · (B) conservarlos tras `NEXT_PUBLIC_DATA_MODE=stub` para demos | **A** (el encargo exige cero mocks ocultos) |
| **PD-R02** | Selector de rol del sidebar | (A) retirarlo: el rol sale de `/auth/me` · (B) dejarlo solo en `development` como vista previa, sin efecto sobre la API | **A** |
| **PD-R03** | CSRF en producción | (A) servir web y API bajo el mismo host (proxy inverso `/api/v1` → `api:3001`) · (B) que `POST /auth/login` y `GET /auth/me` devuelvan también el token CSRF en el cuerpo | **A** (sin cambios en la API; requiere ajustar el despliegue OTIC más adelante) |
| **PD-R04** | Discrepancias RBAC (5 endpoints) | (A) alinear el código a la matriz: dossiers a A,F,L,T; lecturas académicas a A,L · (B) alinear la matriz al código | **A** para dossiers; **A** para lecturas académicas salvo que P-03 diga lo contrario |
| **PD-R05** | 9 funcionalidades MVP sin endpoint (reset de credenciales, mantenimientos del activo, discrepancias/regularizar/acta de conciliación, verificar cadena WORM, asistencia, regenerar QR de sesión) | (A) ocultarlas o marcarlas `Pendiente de especificación` · (B) diseñar endpoints nuevos sobre `001..005` (requiere SDD y fichas) | **A** en esta entrega; abrir fichas para (B) |
| **PD-R06** | Catálogo de escuelas en `/acreditacion` y `/laboratorios` para F, L, T | (A) derivarlo de `GET /laboratorios` (trae escuela) · (B) abrir `GET /escuelas` a más roles | **A** |
| **PD-R07** | Reporte de falla desde el QR público | (A) enlace a `/login?returnUrl=…` y luego `POST /incidencias/reporte-guiado` · (B) retirar el botón | **A** |
| **PD-R08** | Entorno de integración | (A) solo harness en memoria · (B) además Docker Compose con PostgreSQL/Redis reales (`db:migrate` + seeds) | **A** ahora; **B** cuando haya credenciales locales |

**Estado:** detenido en el Gate. P04 no empieza hasta recibir aprobación explícita de estas decisiones (o “aprobar recomendaciones”).
