# P02 — Diagnóstico y Análisis de Impacto por Ruta y Funcionalidad

**Base:** [`AUDIT_ROUTES_FUNCTIONALITIES.md`](AUDIT_ROUTES_FUNCTIONALITIES.md) (P01) · **Fecha:** 2026-11-30 · **Modo:** solo lectura.

Prioridades: **P0** bloquea cualquier conexión real · **P1** funcionalidad MVP rota o simulada · **P2** MVP con ajuste menor o riesgo acotado · **P3** R2/R3 o deuda.

---

## 1. Brechas transversales (afectan a las 37 rutas de producto)

| Ruta | Funcionalidad | Problema / brecha | Causa raíz | Adaptador / endpoint | Riesgo de regresión | Impacto funcional | Prio |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-: |
| Todas | Toda mutación | `apiFetch` no envía `X-CSRF-Token` | Cliente escrito antes del `CsrfGuard` | `shared/api/client.ts` ↔ `csrf.guard.ts:32` | Bajo (solo añade cabecera) | 100 % de `POST/PATCH/PUT/DELETE` → 403 | **P0** |
| Todas internas | Sesión y rol | Rol simulado (`useState('ADMIN')`, `?rol=`) | Etapa *frontend-first* | `(dashboard)/layout.tsx`, `obtenerSesion*` (4 variantes) | **Alto**: el sidebar, los botones y los filtros por rol dependen de ese valor | Cualquier visitante ve la UI de `ADMIN`; tras conectar, la UI y la API discrepan | **P0** |
| Todas internas | Acceso a la página | Sin `middleware.ts` ni guard de ruta | No implementado | — | Medio (redirecciones nuevas) | Pantallas internas accesibles sin cookie | **P0** |
| Todas | Errores | `AdapterError`/`*AdapterError` con `traceId` generado en cliente y códigos propios | Cada módulo creó su tipo de error | 7 clases de error + `ApiClientError` | Medio: las pantallas hacen `switch` por `code`/`status` | `traceId` mostrado no coincide con el `X-Correlation-Id` del servidor | P1 |
| Todas | Respuestas | Sobre `ApiResponse<T>` + nombres de campo distintos a los DTO de pantalla | Contratos de pantalla definidos antes que `@sgl-unsch/contracts` | 17 adaptadores | **Alto** si se cambian los DTO de pantalla; bajo si se mapea dentro del adaptador | Sin mapeo, las pantallas reciben `undefined` | P1 |
| Todas | Concurrencia | Falta ayuda para `ETag`/`If-Match` | Cliente sin acceso a cabeceras de respuesta (`apiFetch` devuelve solo `json()`) | `client.ts` | Bajo si se añade una variante que devuelva cabeceras | Ediciones de activo, organización, usuarios y layout → 428/412 | **P0** |
| Todas | Red | `fetch` sin tiempo máximo (BE-003) | Preexistente | `client.ts:111` | Bajo | Peticiones colgadas sin estado de error | P2 |
| Producción | Sesión | `sgl_csrf` ilegible si web y API están en hosts distintos | `SameSite=Strict` + cookies por host | `cookies.ts:36-37`, `docker-compose.yml` | Medio (topología de despliegue) | Toda escritura falla en producción | P1 (decisión) |
| `/estados-sistema` | Catálogo de estados | Página interna de diseño expuesta sin sesión | Herramienta de desarrollo dentro del grupo `(system)` | `app/(system)/estados-sistema/page.tsx` | Bajo | Exposición menor (sin datos) | P3 |

## 2. Brechas por ruta (MVP)

| Ruta | Funcionalidad | Problema / brecha | Causa raíz | Adaptador / endpoint | Riesgo de regresión | Impacto funcional | Prio |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-: |
| R01 `/` | F01–F02 estadísticas y directorio | Datos simulados; rutas `/public/stats`, `/public/labs-summary` | Nombres legacy | `publicPortalAdapter` → `GET /public/estadisticas`, `GET /public/laboratorios` | Bajo (landing aislada por `scope.json`) | Portal muestra cifras falsas | P1 |
| R02 `/qr/[codigo]` | F01 ficha | Simulada; ruta `/public/assets/:code` | Legacy | `qrPublicAdapter.obtenerFicha` → `GET /public/activos/qr/{token}` | Bajo | Ficha falsa para quien escanea | P1 |
| R02 | F03 reportar falla | **Ruta prohibida** `POST /public/incidents/report` | Diseño previo a la regla | `qrPublicAdapter.reportarIncidencia` | Medio: cambia el flujo del botón | Reporte anónimo no permitido por negocio | **P0** |
| R03 `/login` | F01–F03 | Login simulado | *frontend-first* | `identityAdapter.autenticar` → `POST /auth/login` | Medio (mensajes 401/403/429) | No se crea sesión real | **P0** |
| R03 | F05–F06 perfil y logout | No existen en FE | Faltan métodos | → `GET /auth/me`, `POST /auth/logout` | Bajo | Sin perfil ni cierre de sesión real | **P0** |
| R04 `/organizacion` | F01–F06 | Simulado | *frontend-first* | `identityAdapter` → 9 endpoints IMPLEMENTED | Bajo | Estructura organizacional no persiste | P1 |
| R05 `/usuarios` | F01–F03 | Simulado | *frontend-first* | → `GET/POST/PATCH /usuarios*` | Bajo | Usuarios no persisten | P1 |
| R05 | F04 restablecer credenciales | Sin endpoint | No especificado en BE | `resetearCredencialesUsuario` | Bajo | Botón sin respaldo | P2 (decisión) |
| R06 `/laboratorios` | F02 resumen | `/laboratorios/{id}/summary` no existe | Legacy | → `GET /laboratorios/{id}` | Bajo | Panel lateral vacío | P1 |
| R06 | F03 catálogos | `/facultades` y `/escuelas` son solo `ADMIN` | Matriz RBAC | → degradar para F/L/T | Medio | 403 para 3 de 4 roles | P1 |
| R07 `/activos` | F01–F03 | Simulado; `/identity/organization/laboratories` | Legacy | `assetsAdapter` → `GET /activos`, `/catalogos/categorias`, `/laboratorios` | Bajo | Inventario falso | P1 |
| R07 | F04 exportar | Endpoint R2 | Alcance | `exportarActivos` | Bajo | Exportación ficticia | P3 |
| R08 `/activos/nuevo` | F01–F03, F05 | Simulado | *frontend-first* | → `POST /activos` (+ `Idempotency-Key`), catálogos | Bajo | Altas no persisten | P1 |
| R09 `/activos/[id]` | F01–F04 | Simulado; historial en `/assets/:id/history` | Legacy | → `GET /activos/{id}`, `PATCH …/estado`, `GET …/historial`, `GET …/qr` | Medio (`ETag` en transiciones) | FSM de 3 ejes no se aplica | P1 |
| R09 | F05 mantenimientos del activo | Sin endpoint | No especificado | `obtenerMantenimientos` | Bajo | Pestaña sin datos | P2 (decisión) |
| R09 | F06–F07 depreciación, componentes | R2/R3 | Alcance | `obtenerDepreciacion`, `obtenerEsquema` | Bajo | Pestañas ficticias | P3 |
| R10 `/activos/[id]/editar` | F02 guardar | Simulado | *frontend-first* | → `PATCH /activos/{id}` + `If-Match` | Medio (412) | Ediciones no persisten | P1 |
| R10 | F03 ubicación | La API separa `PATCH …/ubicacion` | Diseño BE (RF-013) | `actualizarActivo` | Medio: dos llamadas en un guardado | Cambio de ubicación se pierde o da 422 | P1 |
| R11 `/activos/importar` | F01–F03 | Simulado; plantilla en `/assets/import/template` | Legacy | → `/activos/importar/*` | Medio (subida de archivo `multipart`) | Importación ficticia | P1 |
| R12 `/activos/conciliacion` | F01–F02 | Simulado; rutas `/assets/reconciliation/*` | Legacy | → `GET /patrimonio/conciliaciones`, `POST /patrimonio/conciliacion-mef` | Medio | Conciliación ficticia | P1 |
| R12 | F03–F05 discrepancias, regularizar, acta | Sin endpoint | La API MVP solo expone resumen + carga MEF | `listarDiscrepancias`, `regularizarDiscrepancia`, `suscribirActa`, `exportarActa` | Medio | Tres acciones sin respaldo | P2 (decisión) |
| R15 `/insumos` | F01–F05 | Simulado; `/assets/supplies` | Legacy | → `/materiales/*`, `/sst/hojas-seguridad` | Bajo | Kardex falso | P1 |
| R16 `/laboratorios/[id]/estaciones` | F01–F04 | Simulado; `/assets/workstations/*` | Legacy | → `GET /laboratorios/{id}/estaciones`, `GET /estaciones/{id}/telemetria` | Bajo | Telemetría falsa (el simulador `tickAgents` inventa lecturas) | P1 |
| R16 | F06 comando remoto | **Ruta prohibida** | Diseño previo a la regla | `enviarComando` | Medio (botón visible) | Acción no permitida por negocio | **P0** |
| R18 `/incidencias` | F01–F04 | Simulado; `/incidents` | Legacy | → `/incidencias*` | Medio (KPIs se calculaban en cliente) | Mesa de ayuda falsa | P1 |
| R19 `/incidencias/[id]` | F01–F05 | Simulado; `/incidents/:id` | Legacy | → `GET /incidencias/{id}`, 3 `PATCH`, `POST /mantenimientos` | Medio (FSM y permisos por estado) | Flujo completo de incidencias falso | P1 |
| R19 | F06–F07 evidencia, conformidad | R2 | Alcance | `subirEvidencia`, `registrarConformidad` | Bajo | Botones ficticios | P3 |
| R20 `/mantenimientos` | F01–F04 | Simulado | *frontend-first* | → 4 endpoints IMPLEMENTED | Bajo | Preventivos no persisten | P1 |
| R21 `/sst` | F01–F05 | Simulado | *frontend-first* | → 5 endpoints IMPLEMENTED | Bajo | Registros SST falsos | P1 |
| R22 `/prestamos-instrumental` | F01–F03 | Simulado | *frontend-first* | → 3 endpoints IMPLEMENTED | Bajo | Préstamos falsos | P1 |
| R26 `/inicio` | F01–F02 | Simulado; `/analytics/dashboard` | Legacy | → `GET /dashboard/resumen` | Medio (forma del DTO de KPIs) | Panel con cifras falsas | P1 |
| R27 `/laboratorios/[id]/mapa` | F01–F02 | Simulado | *frontend-first* | → `GET/PUT /laboratorios/{id}/layout` | Medio (`If-Match`) | Layout no persiste | P1 |
| R30 `/acreditacion` | F02–F03 | Simulado; `/analytics/icacit-dossier`; **RBAC A,F vs matriz A,F,L,T** | Legacy + discrepancia BE | → `/calidad/acreditacion/*` | Medio | L y T: 403 en pantalla permitida | P1 (decisión) |
| R30 | F01 escuelas | `/escuelas` solo `ADMIN` | Matriz RBAC | `getAccreditationSchools` | Medio | 403 para F, L, T | P1 |
| R32 `/auditoria` | F01–F02 | Simulado | *frontend-first* | → `GET /integrity/audit-logs*` | Bajo | Bitácora WORM falsa | P1 |
| R32 | F03 verificar cadena | Sin endpoint | No especificado en BE | `verifyAuditHashChain` | Bajo | Resultado de verificación inventado | P2 (decisión) |
| R33 `/auditoria/consistencia` | F04 reparar | **Ruta prohibida** | Diseño previo a la regla | `repairInconsistency` | Medio (botón y diálogo) | Acción no permitida por negocio | **P0** |
| R34 `/practicas` | F01–F04, F07–F08 | Simulado; `/academic/*` | Legacy | → `/academico/*` | Medio (hash SHA-256 de cierre viene del servidor) | Sesiones de práctica falsas | P1 |
| R34 | F02 puestos | RBAC del BE más amplio que la matriz | Discrepancia BE | `GET /academico/laboratorios/{id}/puestos`, `GET /academico/grupos`, `GET /academico/sesiones` | Bajo | F/T leen datos que la matriz no les concede | P2 (decisión) |
| R34 | F05–F06 asistencia, regenerar QR | Sin endpoint | No especificado en BE | `markAttendance`, `regenerateQr` | Medio | Acciones sin respaldo | P2 (decisión) |

## 3. Rutas R2/R3 (12 rutas: R13, R14, R17, R23–R25, R28, R29, R31, R33, R35–R37)

| Ruta | Funcionalidad | Problema | Causa | Adaptador | Riesgo | Impacto | Prio |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-: |
| 12 rutas R2/R3 | Todas, salvo las listadas abajo | Pantalla completa operando con datos simulados que parecen reales | Endpoints `PLANNED` (sin tablas `006+`) | 9 adaptadores | Medio: cambiar el estado de la pantalla | Usuario cree que registra datos que se pierden al recargar | P1 (requisito “cero mocks ocultos”) |
| R13, R14, R16, R17 | Catálogos auxiliares (`GET /activos`, `GET /laboratorios`) | Simulados aunque el endpoint existe | *frontend-first* | `assetsOps`, `contractsLicenses`, `mobileInventory` | Bajo | Menor | P3 |

## 4. Brechas backend

| Endpoint | Problema | Causa | Riesgo | Impacto | Prio |
| :-- | :-- | :-- | :-- | :-- | :-: |
| `GET/POST /calidad/acreditacion/dossier(s)` | `@Roles(A,F)` vs matriz `A,F,L,T` | Divergencia código ↔ matriz | Medio | R30 inutilizable para L/T | P1 (decisión) |
| `GET /academico/grupos`, `/sesiones`, `/laboratorios/{id}/puestos` | Más roles que la matriz | Divergencia código ↔ matriz | Bajo | Lectura no autorizada por la matriz | P2 (decisión) |
| `POST /auth/logout` | Mapa dice `publico`; código exige rol | Anotación del mapa | Nulo | Ninguno | P3 |
| 73 de 83 handlers | Sin test e2e | Suite MVP mínima | — | Sin evidencia de funcionamiento por rol | P1 |
| `app.e2e-spec.ts:69` | Caso obsoleto (“501”) | Fase previa | Nulo | Falso positivo permisivo | P3 |

## 5. Mapa de riesgo de regresión

| Zona a tocar en P04 | Archivos | Riesgo | Mitigación |
| :-- | :-- | :-: | :-- |
| Cliente HTTP | `shared/api/client.ts`, `client.test.ts` | Bajo | Cambios aditivos; los 8 casos actuales de `client.test.ts` deben seguir verdes |
| Sesión y guard | `middleware.ts` (nuevo), `(dashboard)/layout.tsx`, `AppSidebar.tsx`, 4 `obtenerSesion*` | **Alto** | Mantener la firma de `AppSidebar` (`currentRole`); el selector de rol pasa a mostrar el rol real; tests del sidebar ya existentes |
| Adaptadores MVP | 13 adaptadores con métodos MVP | Medio | Conservar las interfaces públicas (`AssetsAdapter`, etc.) y mapear dentro del adaptador; las pantallas no cambian |
| Adaptadores R2/R3 | 9 adaptadores | Medio | Estado controlado `Disponible en Release 2` (componente de estado existente), sin fixtures |
| Backend RBAC | 2 controladores | Bajo | Ajuste de `@Roles` + regeneración de matriz (`build-matriz-roles.mjs`) |

## 6. Dependencias entre brechas

1. **P0 infra** (CSRF, `If-Match`, sesión, middleware) → bloquea todas las conexiones.
2. **R03 login/me/logout** → bloquea cualquier prueba por rol en pantalla.
3. **Ruta prohibida R02-F03, R16-F06, R33-F04** → independiente; puede ir primero.
4. **MVP por módulo** (M1 → M2 → M3 → M4/M5 → M6) → M2/M3/M6 usan catálogos de M1.
5. **Decisiones de negocio** (§2 “decisión”) → bloquean solo sus funcionalidades.

## 7. Línea base de verificación (ejecutada en esta auditoría, sin cambios de código)

| Comando | Resultado | Clasificación |
| :-- | :-- | :-- |
| `pnpm typecheck` | **exit 0** | OK |
| `node .claude/skills/routes-architect/scripts/routes-cli.mjs audit --strict` | **exit 0** — 0 errores, 0 avisos | OK |
| `pnpm test` (recursivo) | **exit 1** — `apps/web`: 4 de 7 archivos fallan, **8 de 45 casos** por `Test timed out in 5000ms` (`AppSidebar` ×5, `ErrorScreen` ×1, `PageShell` ×1, `ThemeProvider` ×1); `apps/api`: 7 suites unitarias **PASS**; las e2e no llegaron a completarse porque pnpm abortó al fallar `web` | **PREEXISTENTE** (no hubo cambios de código; los casos tardaron 6–29 s con la máquina cargada: la suite de la API tardó ~6 min) |
| `pnpm --filter @sgl-unsch/api exec jest test/e2e` (aislado) | **exit 0** — 2 suites, **12 de 12** casos PASS | OK |
| `pnpm lint`, `pnpm build`, `openapi:export` | no ejecutados en P01–P03 (`build` choca con un `next dev` concurrente; se ejecutarán en P06) | — |

> Los timeouts de `apps/web` son condición preexistente del entorno o de la configuración de Vitest (5 s por caso). Se registran aquí para no confundirlos con hallazgos nuevos en P06.
