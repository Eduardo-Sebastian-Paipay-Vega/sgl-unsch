# RFC técnico — Cierre de M0 (*spike* `M0-05`, `M0-06..09`) y Fase M1 (fundaciones + *tracer bullet* `integrity`/`health`)

| Campo | Valor |
| :-- | :-- |
| **ID** | `SGL-UNSCH-RFC-M0M1-001` |
| **Estado** | **APROBADO el 2026-12-13 con las recomendaciones por defecto (D1(a), D2(a), D3(a) pendiente de credenciales, D4(a), D5 sí) · IMPLEMENTADO en `P04` (ver §14 «Desviaciones»)** |
| **Fecha** | 2026-12-13 |
| **Rama** | `dev` (árbol con cambios sin commit de `CHG-0012` y `.claude/launch.json`, preservados intactos) |
| **Marco** | [`ADR-006`](../adr/ADR-006-arquitectura-multi-modular-workers-dominio.md) · [`CHG-0012`](../../../.change-management/changes/CHG-0012.md) · [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md) §10 (`M0`, `M1`) · Anexos [A](ANEXO_A_MATRIZ_PARIDAD_RUTAS.md), [B](ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md), [C](ANEXO_C_ESTRATEGIA_DE_PRUEBAS_Y_PARIDAD.md), [D](ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md) |
| **Riesgo / alcance** | `HIGH` · `SYSTEM` · compatibilidad hacia atrás `REQUIRED` · cambios destructivos `FORBIDDEN` · despliegue `FORBIDDEN` |
| **Fases cubiertas** | `P00` (contexto) · `P01` (auditoría) · `P02` (impacto) · `P03` (este diseño). `P04`/`P06`/`P07` **no** se ejecutan hasta recibir aprobación expresa. |

> [!IMPORTANT]
> Este documento es el único entregable de esta iteración. Todo lo marcado «medido» procede de comandos ejecutados hoy sobre el repositorio; lo marcado «hipótesis» **no** se ha comprobado y es precisamente lo que el *spike* debe resolver.

---

## 0. Resumen ejecutivo y decisiones que necesito de ti

El encargo es viable, pero la auditoría `P01` encontró **cinco hechos que cambian el diseño respecto al texto del encargo**. Los resumo aquí porque dos de ellos exigen una decisión tuya antes de `P04`:

| # | Hallazgo (medido) | Consecuencia |
| :-- | :-- | :-- |
| H-A | **Hoy el Gateway ya envía a Workers 32 endpoints por prefijo** (incluidos `/health/ready`, `/api/v1/health` y `/api/v1/auditoria*` → `integrity`). Un `ROUTE_OWNERSHIP` con *default* `nest` **movería esas rutas de vuelta a NestJS en cuanto se despliegue**. | Hay que elegir la política de arranque (decisión **D1**, §6.4). |
| H-B | `POST /api/v1/telemetria/lecturas` **no es código muerto**: es una ruta de escritura viva (INSERT en `telemetria_lecturas`) a la que el Gateway enruta hoy todo `/api/v1/telemetria/*`; solo la usa en el repositorio `tests/load/rnf-baseline.k6.js`, pero los agentes IoT externos no son visibles desde el repo. | No se puede eliminar sin auditoría de consumidores (`M0-08`) (decisión **D2**, §7). |
| H-C | `scripts/cloud/paridad-rutas.mjs` ya declara **5** rutas solo-Worker (`LEGACY_ONLY_WORKER_ROUTES`), no 4: añade el alias `POST /api/v1/open-lab/reservas` de `academic` (responde `404 NOT_IMPLEMENTED_HERE`). | El plan dice «4»; el código dice 5. Resuelvo las 5; la quinta es de `academic` (fuera del *tracer*, pero dentro de `M1-07`). |
| H-D | El Worker `integrity` **ya diverge del contrato de NestJS**: `GET /api/v1/auditoria` devuelve filas en `snake_case` sin `total`/`totalPages`; `/health/ready` expone `services.sessionStore` en lugar de `services.redis`; `handleWorkerError` devuelve `err.message` en errores 500 (NestJS lo oculta); `problemJson` usa `type: https://sgl-unsch.edu.pe/errors/<code>` mientras NestJS usa `about:blank`. | La paridad 1:1 de error y de salud **no existe hoy** y se construye en `M1` (§5.3). |
| H-E | **No hay Neon/Hyperdrive utilizables sin credenciales nuevas**: el `.env` solo apunta a PostgreSQL local (`localhost:5432`, puerto abierto); `hono` **no está instalado**; `wrangler`, `workerd`, `miniflare`, `vitest`, `kysely`, `zod`, `pg` sí lo están; no hay `k6` ni Docker. | `S-1` y `S-7` solo se pueden medir **a medias** en local; la medición real exige una rama Neon + Hyperdrive (decisión **D3**). |

**Decisiones solicitadas (responde con el número y la opción):**

| ID | Pregunta | Mi recomendación |
| :-- | :-- | :-- |
| **D1** | Política de arranque del KV `ROUTE_OWNERSHIP`: **(a)** *seed* explícito que fija en `worker` las 32 rutas que hoy ya van a Workers (el tráfico **no cambia** al desplegar) y *default* `nest` solo para lo demás; **(b)** *default* `nest` absoluto (las 32 vuelven a NestJS al desplegar; más seguro funcionalmente, **cambia el tráfico actual**). | **(a)** — respeta «ningún commit mueve tráfico» (ADR-006 §2.3) y deja la reversión a `nest` como un cambio de KV de un minuto. |
| **D2** | `POST /telemetria/lecturas` (escritura IoT): **(a)** conservarla como alias documentado y deprecado hasta que `M0-08` confirme que ningún agente la usa, y migrar `k6` a `/telemetria/ingesta`; **(b)** eliminarla ya. | **(a)**. |
| **D3** | Entorno de medición para `S-1` y `S-7`: **(a)** tú me proporcionas una rama Neon de pruebas + un Hyperdrive de pruebas (solo para el *spike*); **(b)** el *spike* se ejecuta solo contra PostgreSQL local y esas dos preguntas quedan **abiertas** con la fidelidad limitada declarada en §3. | **(a)**; con **(b)** `M0` no puede cerrarse al 100 %. |
| **D4** | Registro SIGCS: **(a)** abrir `CHG-0013` (`ARCHITECTURE`, `C3`) para `M0-05`/`M1`; **(b)** ampliar `CHG-0012`. | **(a)**: `CHG-0012` declara expresamente que **no** inicia extracción de endpoints. |
| **D5** | Las rutas de escritura en modo `canary`: el encargo pide degradar siempre a `nest` ante un fallo del Worker. Para `POST/PUT/PATCH/DELETE` eso puede **duplicar efectos** si el Worker ya escribió. ¿Acepto restringir el fallback automático a métodos seguros (`GET/HEAD`) y a fallos *previos* al despacho para el resto? | **Sí**. No afecta al *tracer bullet* (todo `GET`). |

---

## 1. `P00` — Verificación de contexto (ejecutada)

| Comprobación | Resultado |
| :-- | :-- |
| Rama / commit | `dev` · `605147f` (`docs(arquitectura): plan de migración multi-modular…`). `main` no se toca. |
| Árbol de trabajo | 28 archivos modificados (los de `CHG-0012` y `.claude/launch.json`) + directorios sin seguimiento de skills del *toolkit*. **Nada se revierte ni se descarta.** |
| `pnpm check:parity` | ✅ `169/169` NestJS ↔ Anexo A ↔ OpenAPI. Distribución: Worker=13, Worker(simplificado)=19, EdgeGateway(R2)=2, SoloNestJS=135. Paridad verificada: 0/169. |
| `change-registry.mjs validate --strict` | ✅ 12 cambios, **0 errores, 0 avisos**. |
| Regla de gobernanza | `orden_lectura_obligatorio.md`, `sdd_rules.md`, `ADR-006`, `CHG-0012`, plan §10, `eslint.config.mjs` y `boundaries.json` leídos. |

No se ejecutaron `lint`, `typecheck`, `test` ni `build` en `P00` (el encargo solo exige paridad y registro). Su línea base se captura al inicio de `P04.0` (§9) para poder separar warnings preexistentes de errores nuevos.

---

## 2. `P01` — Hallazgos de la auditoría

### 2.1 Inventario de endpoints `M5 integrity` + `health` (NestJS = fuente de verdad)

| # | Método y ruta | Roles / acceso | Hoy lo sirve | Contrato de respuesta (NestJS) |
| :-- | :-- | :-- | :-- | :-- |
| 1 | `GET /health/live` | Público (`@Public`, `@SkipTransform`) | **Gateway** (respuesta propia) y `integrity-worker` | `LivenessResult {status:'ok', timestamp, uptimeSeconds}` sin sobre |
| 2 | `GET /health/ready` | Público | `integrity-worker` | `HealthCheckResult {status, timestamp, uptimeSeconds, version, services:{database, redis}}`; `503` si `status≠ok` |
| 3 | `GET /api/v1/health` | Público | `integrity-worker` | Igual que `ready` (mismo `readiness()`), `200` siempre |
| 4 | `GET /api/v1/health/metrics` | Público + cabecera `X-Metrics-Token`; `404` si falta o no coincide (comparación en tiempo constante) | Solo NestJS | `OperationalMetricsSnapshot` (usa estadísticas del *pool* de NestJS) |
| 5 | `GET /api/v1/integrity/audit-logs` | `ADMIN` | **Solo NestJS** (el Worker sirve otra ruta, `/auditoria`) | `ApiResponse<PaginatedResult<AuditLogEntryDto>>`; filtros `usuarioId, entidad, accion, correlationId, fechaDesde, fechaHasta, page, pageSize` |
| 6 | `GET /api/v1/integrity/audit-logs/:id` | `ADMIN`; `:id` UUID (`ParseUUIDPipe`) | Solo NestJS | `ApiResponse<AuditLogDetailDto>`; `404 AUDIT_LOG_NOT_FOUND` |

Total: **6 endpoints** (4 `health` + 2 `integrity`). Los casos de uso de `integrity` que **no** son HTTP (`AuditWriterService`, `IdempotencyService`, `OutboxDispatcherService`) quedan **fuera** del *tracer* (dependen de Redis o del Gateway); solo se extrae la consulta de auditoría. `GET /api/v1/auditoria/consistencia*` pertenece a `analytics` (Anexo A), no a `integrity`.

### 2.2 Formato de error y cabeceras de NestJS (lo que el Worker debe igualar)

Medido en `apps/api/src/common/filters/http-exception.filter.ts` y `common/http/correlation-id.ts`:

| Aspecto | NestJS | Worker hoy (`shared/http-kernel.ts`) | Brecha |
| :-- | :-- | :-- | :-- |
| `Content-Type` de error | `application/problem+json` (sin `charset`) | `application/problem+json; charset=utf-8` | menor; se alinea al de NestJS |
| `type` | `about:blank`, o el que fije la excepción | `https://sgl-unsch.edu.pe/errors/<code>` | **diverge** |
| `title` | `http.STATUS_CODES[status]` | tabla propia de 9 códigos; `Error` para el resto | **diverge** (p. ej. `429`, `413`, `415`) |
| `detail` en `5xx` | siempre `Error interno del servidor` | `err.message` real del Worker | **fuga de información** |
| Campos | `type,title,status,detail,instance,code?,errors?,errores?,totalFilas?,statusCode,message,path,timestamp,correlationId?` | sin `errors`/`errores`/`totalFilas`; `message` siempre cadena | **diverge** |
| Validación (`400`) | `errors:[…]`, `detail:'La petición contiene datos inválidos'`, `message:[…]` | no existe | **falta** |
| `X-Correlation-Id` | se acepta `X-Correlation-Id`/`X-Request-Id` **solo si** `^[A-Za-z0-9._:-]+$` y ≤ 128; si no, UUID nuevo; siempre se devuelve | acepta cualquier valor, **no valida**, y solo lo devuelve en errores | **diverge** (inyección de cabecera/log) |
| Sobre de éxito | `{success:true,data,timestamp}` salvo `@SkipTransform` (salud) | `okJson` igual, pero con otros datos | contenido diverge |
| Códigos de autorización | `401`/`403` desde guards con `code` de negocio | `AUTH_SESSION_REQUIRED`, `AUTH_SESSION_EXPIRED`, `CSRF_TOKEN_INVALID`, `OPERATION_NOT_ALLOWED_FOR_ROLE`, `OUT_OF_SCOPE` | **a contrastar** con `session-auth.guard`/`dynamic-rbac.guard`/`csrf.guard` en la prueba diferencial (no los he reproducido todos) |

### 2.3 Mecanismo RLS (NestJS vs Worker) — base de `S-4`

| | NestJS (`database.service.ts`) | Worker (`hyperdrive-db.ts`) |
| :-- | :-- | :-- |
| Variables | `app.tenant_id`, `app.allowed_tenant_ids`, `app.tenant_scope_mode`, `app.tenant_bypass` | `app.tenant_id` siempre; `app.allowed_tenant_ids` y `app.tenant_scope_mode` **solo si** se pasan opciones; **nunca** `app.tenant_bypass` |
| Alcance | **Doble camino**: `TenantAwareDriver` fija las GUC con `set_config(…, **false**)` (sesión) al prestar conexión y las resetea al devolverla; y `transaction()` las fija con `…, **true**` (local) | Siempre `…, **true**` dentro de `BEGIN` |
| Requisito de red | Endpoint **directo** de Neon (nunca `-pooler`) porque el camino de sesión es incompatible con *pooling* en modo transacción | Hyperdrive (*pooling* en modo transacción) |
| Pool | el de `pg` de NestJS | un `Pool` `pg` **nuevo por petición**, `max:5` |

Consecuencia de diseño: `DbPort` debe ofrecer **solo** el camino transaccional (`true`), y debe fijar **las cuatro** GUC para ser equivalente a NestJS (hoy el Worker omite `tenant_bypass` y el alcance jerárquico, lo que cambiaría resultados con RLS jerárquico). El camino de sesión de NestJS **no se porta**.

### 2.4 Estado del código a reutilizar

* `packages/` solo contiene `contracts/`. **No existen** `core-kernel` ni ningún `*-core`; `eslint.config.mjs` ya declara sus reglas de frontera (activas, probadas en `CHG-0012`).
* `infra/cloudflare/shared/` tiene `http-kernel.ts`, `hyperdrive-db.ts`, `kv-catalog-cache.ts`, `observability.ts`, `subdomain.ts`. **No** existen `domain-worker.ts`, `db-hyperdrive.ts` (nombre que cita el plan), `route-ownership.ts` ni `diff-normalizer.ts`.
* `scripts/cloud/` solo tiene `paridad-rutas.mjs`; **no** existen `entorno-paridad.mjs` ni `ruta-modo.mjs` (citados por `M0-06` y `M1-05`).
* Las pruebas de Cloudflare son `node scripts/test-cloudflare-*.mjs`, que transpilan TS con `ts.transpileModule` y **mockean cada import** (`loadTsModule`); **no** ejecutan `workerd`. Es útil para unitarias, pero **no** sirve como evidencia de *spike* (no prueba el *runtime*). Para el *spike* hay que usar `wrangler dev`/`miniflare` (instalados) y/o `vitest`.
* Gateway (`edge-gateway/src/index.ts`, 440 líneas): `resolveDomainService()` por prefijo con parches puntuales; *fallback* por `404` + `X-Strangler-Unhandled: 1` y `request.clone()` previo (riesgo de memoria con cuerpos grandes, G-05). `integrity` está enlazado por *service binding* `INTEGRITY_SVC` y como DO `SESSION_DO` con `script_name` del Gateway.
* `wrangler.jsonc` de `integrity`: nombre `…-staging`, Hyperdrive `REPLACE_WITH_HYPERDRIVE_ID` (no es un ID real), cron cada minuto para el *outbox*.
* `kv_namespaces` del Gateway: solo `CONFIG_KV` (id real de *staging*). **No existe** el *namespace* `ROUTE_OWNERSHIP`; crearlo es un cambio en la cuenta Cloudflare (ver §8, plan de despliegue **fuera de alcance**).

### 2.5 Las rutas solo-Worker (lista exacta, medida en `scripts/cloud/paridad-rutas.mjs`)

| # | Worker | Ruta | Qué hace hoy | Propuesta |
| :-- | :-- | :-- | :-- | :-- |
| 1 | `assets` | `POST /api/v1/telemetria/lecturas` | Ingesta IoT **real** (SHA-256 del token, INSERT en `telemetria_lecturas`) con contrato distinto de `POST /telemetria/ingesta`. Consumidor visible: `tests/load/rnf-baseline.k6.js:51`. | **D2(a)**: alias deprecado + migrar `k6` a `/ingesta`; retirar tras `M0-08`. No se re-implementa. |
| 2 | `analytics` | `GET /api/v1/analytics/dashboard` | KPI mínimos (`totalActivos`, `incidenciasAbiertas`) en KV. Sin consumidor encontrado (el frontend usa `/dashboard/resumen`). | Eliminar el manejador y su entrada de excepción; `/dashboard/resumen` entra en `O3` (no en este encargo). |
| 3 | `integrity` | `GET /api/v1/auditoria` | Listado de auditoría con forma propia. Sin consumidor API (las coincidencias de `/auditoria` en `apps/web` son rutas de pantalla, no del API). | Sustituir por `GET /api/v1/integrity/audit-logs` (+`/:id`) con el contrato de NestJS (tracer) y eliminar la ruta. |
| 4 | `integrity` | `POST /internal/outbox/dispatch` | Despacho interno del *outbox* con `X-Edge-Secret`. Sin equivalente HTTP en NestJS; además corre por `scheduled()`. | Declararla **interna** (no pública, no OpenAPI): se saca de `LEGACY_ONLY_WORKER_ROUTES` a una lista explícita `INTERNAL_ROUTES` en el script, con la prueba de que exige `X-Edge-Secret`. |
| 5 | `academic` | `POST /api/v1/open-lab/reservas` | Alias que responde `404 NOT_IMPLEMENTED_HERE`. | Eliminar el alias (el Gateway ya cae a NestJS por el `404`+cabecera). |

Condición de aceptación `M1-07`: `LEGACY_ONLY_WORKER_ROUTES` vacío y `ANEXO_A` §A.4 reducido a «Interna: 1 (outbox)».

---

## 3. `P02` — Matriz de impacto y riesgos

| Componente | Riesgo | Causa raíz | Mitigación en el diseño | Criterio de verificación |
| :-- | :-- | :-- | :-- | :-- |
| `DbPort` / RLS | **Fuga de contexto de tenant entre peticiones** reutilizando conexión *pooled* | `set_config(…,false)` o fuera de transacción deja la GUC en la sesión; Hyperdrive en modo transacción reasigna conexiones | `DbPort` **no expone** `query` fuera de `withTransaction`; la primera sentencia tras `BEGIN` es siempre `set_config(…,true)` de las 4 GUC; tipo `TransactionContext` opaco que solo el adaptador puede construir | Prueba A/B de 100 transacciones intercaladas de dos tenants sobre **una sola conexión** (`max:1`): 0 filas cruzadas; prueba negativa que demuestra la fuga con `false` (control) |
| `DbPort` / RLS | GUC incompletas (el Worker omite `tenant_bypass` y alcance) | divergencia `hyperdrive-db.ts` vs `database.service.ts` | Las 4 GUC siempre, con valores por defecto idénticos a NestJS (`scopeMode='TENANT'`, `bypass='0'`) | Misma suite de contrato contra ambos adaptadores (`M1-02`) |
| Hyperdrive | `SELECT … FOR UPDATE` / bloqueos largos y *pinning* | modo transacción: una conexión queda fija mientras dura la transacción | `S-5`: 50 reservas simultáneas al mismo puesto; transacciones cortas; tiempo máximo de transacción en `DbPort` | 50 intentos ⇒ exactamente 1 éxito, 49 conflictos, sin *deadlock* ni transacciones colgadas |
| Hyperdrive | Latencia peor que Container→Neon | salto adicional + *cold start* | `S-7`/`M0-07`; presupuesto `D-MIG-06`; `placement: smart` ya configurado | p50/p95 Worker→Hyperdrive→Neon ≤ línea base NestJS + tolerancia fijada por el líder |
| `scrypt` (`S-2`) | CPU por verificación excede el límite del plan | `scrypt` es CPU-intensivo; el Worker tiene límite de CPU por petición | Medir con parámetros reales (`N` por defecto de `node:crypto`, `KEY_LENGTH=64`); alternativa `pbkdf2$` con *rehash* transparente (Anexo B-B) | ms de CPU por verificación; veredicto viable / viable con cambio / no viable |
| Bundle (`S-3`) | Hono + Zod + Kysely + `pg` superan el límite de tamaño | tamaño de dependencias | Medir bundle comprimido/descomprimido y *cold start* con un módulo representativo; la comparación con el límite se hace contra la **documentación vigente** el día del *spike*, no contra cifras de memoria | tamaño y *cold start* medidos; margen documentado |
| `sharp` (`S-6`) | No existe en Workers | binario nativo | Evaluar Cloudflare Images / *Image Transformations* o dejar el *landing media* en Container (CHG-0010) | prototipo de redimensionado o decisión escrita; **no bloquea** M1 |
| Streams/cabeceras (`S-7*`) | Diferencias de `Headers`, *streaming*, serialización de errores en `workerd` | API Web vs Node | Harness en `miniflare`: cabeceras múltiples, `Set-Cookie`, cuerpo en *stream*, errores no capturados | respuestas byte a byte equivalentes a la referencia NestJS |
| Gateway | Cambiar propiedad de rutas altera el tráfico real | H-A (prefijos vivos) | D1(a) *seed* + *default* `nest` + prueba «ninguna ruta cambia de destino al desplegar» (`M1-05`) comparando destino por ruta antes/después sobre las 169 | tabla de destinos idéntica; 0 diferencias |
| Gateway | KV caído o dato corrupto | dependencia nueva en la ruta crítica | `try/catch` total ⇒ `nest`; validación estricta del JSON (modo desconocido ⇒ `nest`); caché en memoria del *isolate* de 5 s | prueba de inyección de fallos de KV: 100 % de peticiones a `nest` |
| `shadow` | La réplica degrada o muta datos | doble ejecución | Solo `GET/HEAD` y rutas marcadas `idempotent`; `ctx.waitUntil`, *timeout* ≤ 2 000 ms, `try/catch` total, la respuesta de NestJS se devuelve **antes** de leer la del Worker (se clona el flujo con `tee`, no `clone()` del cuerpo completo en memoria) | latencia de la respuesta primaria con `shadow` ≈ sin `shadow` (diferencia dentro del ruido medido); 0 efectos de escritura |
| `canary` | Duplicar efectos en escrituras al hacer *fallback* | el Worker pudo escribir antes de fallar | **D5**: *fallback* solo `GET/HEAD`; para escrituras, solo si el fallo es anterior al despacho (binding no disponible) | prueba con Worker que escribe y luego lanza ⇒ no se reintenta en `nest` |
| Consumidores | Romper `apps/web`, IoT (`X-Telemetry-Token`), `RF-077`, integraciones | cambios de forma en `health`/auditoría | `ROUTE_OWNERSHIP` solo se cambia a `worker` tras paridad; `apps/web` **no se toca**; `M0-08` inventaría consumidores | 0 cambios en `apps/web`; adaptador `integrity-audit.adapter` sigue verde |
| Seguridad | Fuga de mensajes internos en `5xx`; `X-Correlation-Id` sin validar | `handleWorkerError` | `createDomainWorker()` reutiliza la **misma** lógica de saneamiento que NestJS | prueba de error con excepción interna: `detail` genérico |
| Gobernanza | Deriva del contrato / CI roto | rutas solo-Worker, núcleo nuevo | `check:parity` en cada etapa; `INTERNAL_ROUTES` explícito; `CHG-0013` | `169/169`, registro `0/0` |
| Dependencias | `hono` no instalado; `pnpm install` modifica `pnpm-lock.yaml` | nueva dependencia | Solo tras aprobación; versión fijada; instalar únicamente en el paquete que la necesita | lockfile con diff acotado a Hono (+ `@hono/zod-openapi` si `S-3` lo aprueba) |

---

## 4. Diseño del *spike* `M0-05` (`S-1`…`S-7`) y de `M0-06`…`M0-09`

### 4.1 Principios del *harness*

1. **Ubicación:** `infra/cloudflare/spikes/m0/` (código descartable, **excluido de `build`** y del CI de producción; entra en `lint`/`typecheck` para no degradar la calidad). Un `wrangler.spike.jsonc` propio; nunca reutiliza los `wrangler.jsonc` de producción/*staging*.
2. **Ejecución:** `wrangler dev` (usa `workerd`) o `miniflare` con **`--local`**. Hyperdrive en local se prueba con `localConnectionString` hacia PostgreSQL local. **No hay `wrangler deploy` ni `--remote`** (`DEPLOYMENT_POLICY=FORBIDDEN`).
3. **Datos:** semilla determinista y **100 % sintética** (migraciones `database/migrations/001–009` aplicadas a una BD **nueva** `sgl_spike`, no a `sgl_unsch`). No se leen ni escriben datos reales. No se imprimen cadenas de conexión.
4. **Evidencia:** cada `S-n` produce `docs/architecture/cloud-evolution/evidencias/M0-05/S-n.md` con comando exacto, versión de `wrangler`/`workerd`/Node/PostgreSQL, número de muestras, percentiles, dato crudo (CSV/JSON) y veredicto (`viable` / `viable con cambio` / `no viable`). El resumen alimenta Anexo B §B-00.
5. **Fidelidad declarada:** toda medición local lleva la etiqueta `fidelidad: local` (PostgreSQL sin red, sin Hyperdrive real, `workerd` en Windows). **No se comparan** números locales con el presupuesto productivo; sirven para correctitud y para la forma de la curva.
6. **Parada:** si cualquier `S-n` da `no viable`, se detiene la ejecución y se reporta antes de seguir (regla del encargo).

### 4.2 Protocolo por pregunta

| ID | Experimento | Aceptación (mínima) | Fidelidad local | Qué falta para fidelidad real |
| :-- | :-- | :-- | :-- | :-- |
| **S-1** | Worker con Kysely `PostgresDialect` + `pg` + binding Hyperdrive + `nodejs_compat`; ejecuta `SELECT` de `auditoria_eventos` con el repositorio real de `integrity` (no un `SELECT 1`) y compara el JSON con el de NestJS sobre la misma semilla | JSON idéntico campo a campo; latencia p50/p95 sobre ≥ 200 peticiones; sin «Worker's code had hung» en 200 peticiones consecutivas (el defecto que motivó el *pool* por petición) | alta para **correctitud**; la latencia no es representativa | **D3**: Hyperdrive + Neon reales |
| **S-2** | `scrypt` de `node:crypto` en `workerd`: disponibilidad, ms de CPU por `verifyPassword` (`KEY_LENGTH=64`, sal de 16 B), 1/10/50 verificaciones concurrentes, comportamiento al exceder el límite de CPU; alternativa PBKDF2/WebCrypto | disponibilidad sí/no; CPU p95 medido con `performance.now()` + registro de `wrangler`; veredicto vs límite del plan vigente | media (CPU local ≠ CPU de la plataforma) | verificación de CPU real exige despliegue (fuera de alcance); se documenta como **hipótesis acotada** |
| **S-3** | `wrangler deploy --dry-run --outdir` de un Worker con Hono + Zod + Kysely + `pg` + el módulo `integrity` completo; opcionalmente `@hono/zod-openapi` y una variante sin él | tamaño bruto y comprimido (`gzip`) frente al límite **leído de la documentación vigente el día de la prueba** (se cita la URL y la fecha); *cold start* local con 20 arranques en frío | **alta** (es una medida estática) | ninguna para el tamaño; *cold start* real solo en plataforma |
| **S-4** | Aislamiento RLS: 100 transacciones intercaladas de 2 tenants sobre **la misma conexión** (`max:1`) y luego con `max:5`; control negativo con `set_config(…,false)` | 0 filas cruzadas con `true`; el control negativo **sí** muestra la fuga (valida que la prueba detecta el defecto) | alta si la BD aplica RLS real (`FORCE ROW LEVEL SECURITY` de `006_multi_tenant_rls.sql`) | modo transacción de Hyperdrive (reasignación de conexión) |
| **S-5** | 50 reservas simultáneas al mismo `puesto` con `SELECT … FOR UPDATE` en transacción, con y sin Hyperdrive local | exactamente 1 éxito; 0 *deadlocks*; tiempo de espera acotado | media | comportamiento de *pinning* real de Hyperdrive |
| **S-6** | Prototipo de redimensionado del *landing* con Cloudflare Images / *Image Transformations* y análisis de `landing-media.service.ts` | decisión escrita sobre `CHG-0010`; si requiere el servicio remoto: **no se ejecuta sin D3** | baja | cuenta Cloudflare con Images habilitado |
| **S-7** | (a) latencia Worker→Hyperdrive→Neon frente a Container→Neon (consulta de lectura simple, agregación y escritura corta); (b) **fidelidad HTTP**: propagación de cabeceras (múltiples `Set-Cookie`, `ETag`/`If-Match`), *Web Streams* (cuerpo en flujo), serialización de errores y `Response.json` | (a) p50/p95 por tipo de consulta; (b) respuestas equivalentes a la referencia NestJS | (a) **no** representativa; (b) **alta** | (a) **D3** |

> Nota sobre la numeración: el plan define `S-7` como latencia Hyperdrive (§10) y el encargo agrega verificación de cabeceras/*streams*/errores. Los uno en `S-7(a)`/`S-7(b)`.

### 4.3 `M0-06`…`M0-09` — ajuste frente a la definición del plan

El encargo agrupa `M0-06..09` como «línea base e inventario». En el plan (§10) significan otra cosa; propongo cubrir **ambas** lecturas sin contradecir al plan:

| ID plan | Definición del plan | Entregable propuesto | Alcance honesto |
| :-- | :-- | :-- | :-- |
| `M0-06` | Entorno de paridad: BD `paridad` con semilla determinista + NestJS y Worker contra la misma semilla | `scripts/cloud/entorno-paridad.mjs` + `docs/deployment/entorno-paridad.md`. Variante **local**: BD `sgl_paridad` creada y sembrada por el script; NestJS (`pnpm dev:api`) y `wrangler dev` apuntando a ella. La rama Neon queda como **D3**. | Local completo; Neon, solo con D3 |
| `M0-07` | Línea base de NestJS: p50/p95/p99, errores, *cold start*, coste | `docs/deployment/linea-base-nestjs.md` + salida cruda. Sin `k6` instalado: opciones (i) pedirte instalar `k6`, (ii) un cargador equivalente en Node (`autocannon`-like con `fetch`) para `health` y `audit-logs`. **Coste** (Containers/Neon) **no es medible desde el repositorio**: se deja como dato que debe aportar el líder. | Latencia local: sí. Coste: no medible aquí |
| `M0-08` | Auditoría de consumidores endpoint → cliente | columna «Consumidor» en Anexo A + `docs/architecture/cloud-evolution/evidencias/M0-08-consumidores.md`; búsqueda estática en `apps/web` (adapters), `tests/`, `scripts/`, `infra/` y docs de IoT/`RF-077`. **Los clientes externos (agentes IoT desplegados) no son visibles desde el repo**: se marcan «sin confirmar», no «sin consumidor». `routes-map.json` solo se revisa a mano (no `extraer --merge`). | Estático; consumidores externos requieren confirmación humana |
| `M0-09` | Dataset de roles × operación (6 roles + anónimo) | `tests/parity/roles-x-operacion.json` generado desde `docs/requirements/matriz-rol-operacion.md` (`check:requirements` ya valida esa matriz) y usado en las pruebas diferenciales | Completo |

---

## 5. Diseño de `M1`

### 5.1 `packages/core-kernel` (`@sgl-unsch/core-kernel`)

Solo TypeScript puro; dependencias: `@sgl-unsch/contracts` (tipos) y nada más. Sujeto a las reglas ESLint de frontera ya activas.

```text
packages/core-kernel/
├── package.json            # name @sgl-unsch/core-kernel, type module, exports, sin dependencias de ejecución
├── tsconfig.json           # extiende el estricto del monorepo
├── src/
│   ├── index.ts
│   ├── context.ts          # RequestContext, Actor, TenantScope
│   ├── errors.ts           # DomainError y subclases + mapeo a ProblemDetails
│   ├── problem.ts          # toProblemDetails() (paridad con NestJS), sanitize5xx
│   ├── correlation.ts      # resolveCorrelationId() con la MISMA regex/longitud que NestJS
│   ├── pagination.ts       # parsePagination() equivalente a apps/api/common/http/pagination.ts
│   ├── ports.ts            # DbPort, TransactionContext, Clock, IdGenerator
│   └── testing/            # FakeDbPort, FakeClock para pruebas de núcleos (exportado aparte)
└── test/                   # vitest
```

**Contratos principales (firmas; no son código final):**

```ts
export type AuthMode = 'session' | 'machine' | 'edge-internal' | 'anonymous';

export interface RequestContext {
  readonly correlationId: string;
  readonly tenantId: string;
  readonly userId: string | null;
  readonly role: UserRole | null;            // rol efectivo (los 6 cerrados)
  readonly roles: readonly UserRole[];
  readonly labIds: readonly string[];
  readonly facultadIds: readonly string[];
  readonly allowedTenantIds: readonly string[];
  readonly scopeMode: 'TENANT' | 'HIERARCHY' | 'GLOBAL';
  readonly bypass: boolean;
  readonly authMode: AuthMode;
}

declare const txBrand: unique symbol;
export interface TransactionContext { readonly [txBrand]: true }   // opaco

export interface DbPort {
  withTransaction<T>(ctx: RequestContext, fn: (tx: TransactionContext) => Promise<T>,
                     opts?: { readOnly?: boolean; timeoutMs?: number }): Promise<T>;
}
```

* **Invariante (AR-07):** no existe `DbPort.query` público. Cada repositorio recibe un `tx` y el adaptador (`KyselyDbPort`) lo traduce a un `Transaction<Database>`. La primera sentencia tras `BEGIN` es siempre `SELECT set_config('app.tenant_id',$1,true), set_config('app.allowed_tenant_ids',$2,true), set_config('app.tenant_scope_mode',$3,true), set_config('app.tenant_bypass',$4,true)`; el UUID de tenant se valida antes de abrir la conexión (igual que `InvalidTenantError` hoy).
* **Dos adaptadores, una suite:** `infra/cloudflare/shared/db-hyperdrive.ts` (Hyperdrive + `pg` por petición, el actual `hyperdrive-db.ts` evoluciona aquí y `hyperdrive-db.ts` queda como *re-export* durante la transición) y `apps/api/src/infrastructure/database/` (adaptador fino sobre el `DatabaseService` ya existente; **no se modifican controladores ni servicios**, solo se añade un adaptador de lectura para que NestJS pueda consumir los núcleos en olas futuras — **fuera de este encargo**, ver §10). La suite de contrato `runDbPortContract(factory)` vive en `core-kernel/test` y se ejecuta contra ambos.
* **Errores:** `DomainError{status, code, message, details?}` con `NotFoundError(404)`, `ConflictError(409)`, `ForbiddenError(403)`, `ValidationError(400, errors[])`, `PreconditionFailedError(412)`, más `UnauthorizedError(401)` y `UnprocessableError(422)` por cobertura de AR-03. `toProblemDetails()` reproduce **exactamente** el algoritmo de `http-exception.filter.ts`: `title` desde la tabla estándar HTTP, `5xx` sin mensaje interno, `message` como `errors` si hay validación, `errores`/`totalFilas` solo en `422`.
* **Cobertura:** objetivo ≥ 70 % (criterio `M1-01`); pruebas de propiedades para `toProblemDetails`.

### 5.2 `createDomainWorker()` (`infra/cloudflare/shared/domain-worker.ts`)

```ts
createDomainWorker<Env>({
  name: 'integrity',
  routes: (app: Hono<{Bindings: Env; Variables: Vars}>) => { … },
  auth: { sessionDo: (env) => env.SESSION_DO },
  db:   (env) => new HyperdriveDbPort(env),
  hooks: { scheduled?: … },
}): ExportedHandler<Env>
```

Middleware, en este orden:

1. **Correlación y trazabilidad:** `resolveCorrelationId` (regla de NestJS) → siempre `X-Correlation-Id`, `X-Served-By: worker`, `X-Route-Mode` (valor recibido del Gateway en `X-Route-Mode` si existe; si no `worker`).
2. **Cabeceras de seguridad** equivalentes a `helmet` (conjunto exacto medido de NestJS en la prueba de contrato, `M1-04`; no se asume).
3. **Autenticación:** `authorizeRequest` actual (SessionDO + CSRF) encapsulado en `ctx.get('actor')`; produce `RequestContext`.
4. **Autorización por rol:** declarativa por ruta con el catálogo cerrado de 6 roles; `403 OPERATION_NOT_ALLOWED_FOR_ROLE` / `OUT_OF_SCOPE` con los códigos que la prueba diferencial confirme.
5. **Validación Zod** con esquemas de `@sgl-unsch/contracts` (si no existen para auditoría, se **añaden** allí sin tocar los contratos HTTP ya publicados).
6. **`onError` global** → `toProblemDetails()`; `notFound` → `404` con `X-Strangler-Unhandled: 1` (mantiene el *fallback* actual del Gateway).
7. **Límite de cuerpo** y *timeout* de petición.

**Paridad NestJS (M1-04):** prueba de contrato `tests/parity/error-format.test.mjs` que recorre una muestra de errores `400/401/403/404/409/412/422/500` en NestJS (instancia Nest real con el filtro, vía `supertest`/`app.inject`) y en el Worker (`miniflare`) y compara cuerpo (ignorando `timestamp`), código y cabeceras.

### 5.3 Dependencia nueva: Hono

`hono` no está instalado. Propuesta mínima y reversible:

| Paquete | Dónde | Por qué | Condición |
| :-- | :-- | :-- | :-- |
| `hono` (versión fijada) | `infra/cloudflare` (nuevo `package.json` de workspace **o** raíz como `devDependency`; ver §8) | Router/middleware de `createDomainWorker` | Aprobación del gate |
| `@hono/zod-openapi` | idem | OpenAPI desde Zod (D-MIG-03) | **Solo si `S-3` demuestra margen**; si no, `createDomainWorker` usa `zod` + Hono puro y el OpenAPI se sigue comparando contra el *snapshot* |
| `vitest` | ya instalado (3.2.7) | pruebas de `core-kernel` y del Worker | — |
| `@cloudflare/vitest-pool-workers` | **no** se añade en esta iteración | pruebas en `workerd` real | alternativa: `miniflare` ya instalado y `wrangler dev` |

### 5.4 Enrutador de propiedad `ROUTE_OWNERSHIP` + `shadow`

**Archivos:** `infra/cloudflare/edge-gateway/src/route-ownership.ts` (lógica pura, testeable sin `workerd`) y `shadow.ts`; `infra/cloudflare/shared/diff-normalizer.ts`; `scripts/cloud/ruta-modo.mjs` (CLI de cambio de modo; **solo imprime el comando `wrangler kv key put` y valida el JSON**, no lo ejecuta).

**Modelo de datos (KV, clave `"<METHOD> <patrón>"`):**

```json
{ "owner": "integrity", "mode": "nest|shadow|canary|worker",
  "canaryPercent": 10, "since": "2026-12-13T00:00:00Z", "chg": "CHG-0013",
  "idempotent": true, "evidence": "docs/…" }
```

**Algoritmo de decisión (antes de leer el cuerpo):**

1. Normalizar `(method, pathname)`; resolver el patrón por coincidencia más específica (tabla compilada a partir de `docs/api/openapi.v1.json`; las rutas no listadas ⇒ `nest`).
2. Leer la entrada de KV con caché en memoria del *isolate* de 5 s y *timeout* de 150 ms. **Cualquier** fallo (KV ausente, JSON inválido, `mode` desconocido, `owner` sin binding) ⇒ `{owner:'nest', mode:'nest', reason}`; el motivo se cuenta en una métrica.
3. Por modo:
   * `nest` → `ORIGIN_API_SERVICE` con `X-Served-By: nest`, `X-Route-Mode: nest`.
   * `worker` → Worker; si responde `404`+`X-Strangler-Unhandled` (ruta aún no migrada dentro del Worker) sigue cayendo a `nest` (comportamiento actual, se conserva).
   * `canary` → asignación **estable** por `hash(sid || ip‖ua)` módulo 100 `< canaryPercent` (misma persona, mismo destino); fallback según **D5**.
   * `shadow` (solo `GET/HEAD` con `idempotent:true`) → se responde con `nest` y, con `ctx.waitUntil`, se invoca al Worker con *timeout* 2 000 ms; el resultado se normaliza y compara; `paridad_diff_total{ruta,tipo}` y `paridad_shadow_error_total` se emiten a Analytics Engine. La respuesta del Worker **nunca** llega al usuario.
4. **`X-Served-By`:** `worker | nest | canary` (en `canary`, el valor del destino realmente usado se anota además en `X-Route-Mode: canary:<destino>`).
5. **Observabilidad del *fallback*:** `fallback_total{ruta,motivo}`; el *circuit breaker* por ruta y por *isolate* abre tras 5 fallos en 30 s y fuerza `nest` durante 60 s. **Limitación declarada:** el estado vive en memoria del *isolate* (no es global); un *breaker* global exigiría un DO o KV con escritura frecuente, que descarto por latencia y coste (hipótesis a revisar tras `M1`).

**Normalizador `shadow` (determinista, `diff-normalizer.ts`):**

* Elimina/enmascara campos volátiles por **lista explícita** (no heurística): `timestamp`, `correlationId`, `fechaGeneracion`, `uptimeSeconds`, `X-Correlation-Id`, `Date`, `X-Served-By`, `X-Route-Mode`, `X-Cache-Source`.
* Orden de claves canónico (recursivo).
* Arrays: orden preservado **salvo** que la ruta declare `unordered:true` (cuando el SQL carece de `ORDER BY`); en ese caso se ordena por una clave estable declarada (`id`).
* Números/fechas: ISO-8601 normalizado a UTC; tolerancia numérica opcional por ruta.
* Salida: `{equal:boolean, diffs:[{path, nest, worker}]}` con `diffs` truncado a 20 y **sin valores sensibles** (solo rutas JSON y hash SHA-256 de los valores, nunca el contenido).

**Reglas de seguridad de `shadow`:** nunca replica cuerpos; nunca replica rutas que no estén en `idempotent:true`; la cabecera `Cookie`/`Authorization` se reenvía **solo** a Workers propios por *service binding* (nunca a URLs externas).

### 5.5 `packages/integrity-core` y Worker `integrity` (*tracer bullet*)

```text
packages/integrity-core/
├── package.json  tsconfig.json
└── src/
    ├── domain/audit-log.ts              # tipos, normalización de filtros, validación de rango de fechas
    ├── application/query-audit-logs.ts  # caso de uso puro → PaginatedResult<AuditLogEntryDto>
    ├── application/get-audit-log.ts     # → AuditLogDetailDto | NotFoundError('AUDIT_LOG_NOT_FOUND')
    ├── application/readiness.ts         # evalúa DependencyStatus de database (y redis='not_configured')
    ├── infrastructure/kysely-audit.repository.ts   # sobre DbPort/TransactionContext
    └── index.ts
```

**Rutas del Worker `integrity` tras `M1`:**

| Ruta | Implementación | Roles | Observación |
| :-- | :-- | :-- | :-- |
| `GET /health/live` | `LivenessResult` idéntico (`status,timestamp,uptimeSeconds`) | público | El Gateway hoy responde su **propia** variante (`runtime:'cloudflare-worker'`, sin `uptimeSeconds`). Propuesta: el Gateway deja de responder `/health/live` y lo delega según su modo, o conserva la sonda de borde con **otra** ruta; **decisión menor D6** (§12). |
| `GET /health/ready` | `HealthCheckResult` con `services:{database, redis}`; `503` si no `ok` | público | Ver nota de contrato abajo. |
| `GET /api/v1/health` | igual que `ready`, siempre `200` | público | |
| `GET /api/v1/integrity/audit-logs` | `queryAuditLogs` → sobre `{success,data,timestamp}` con `PaginatedResult` | `ADMIN` | filtros y `parsePagination` de NestJS |
| `GET /api/v1/integrity/audit-logs/:id` | `getAuditLog` | `ADMIN` | `UUID` validado; `404 AUDIT_LOG_NOT_FOUND` |
| `GET /api/v1/health/metrics` | **permanece en NestJS** (`not-migrated`) | — | depende de `pool.poolStats()` de NestJS y de `METRICS_TOKEN`; el Worker devuelve `404` + `X-Strangler-Unhandled` |
| `POST /internal/outbox/dispatch` + `scheduled()` | sin cambios funcionales; sale de `LEGACY_ONLY_WORKER_ROUTES` a `INTERNAL_ROUTES` | `X-Edge-Secret` | el despacho usa `FOR UPDATE … SKIP LOCKED` (`S-5` lo cubre) |
| `GET /api/v1/auditoria` | **se elimina** | — | sustituida por `/integrity/audit-logs` |

**Nota de contrato de salud (decisión técnica, no requiere tuya):** `HealthCheckResult.services` es `{database, redis}`. El Worker no usa Redis (D-MIG-04), así que reportará `redis:'not_configured'`, que es **exactamente** lo que reporta NestJS con sesiones en DO. `sessionStore` **no** se expone en el cuerpo (se mantiene en la lógica de `status` y como métrica) para no alterar el contrato congelado. Verificación: comparación estructural contra `HealthCheckResult` y el *snapshot* OpenAPI (que no define el esquema de respuesta; el contrato real es el tipo de `@sgl-unsch/contracts`).

**Casos de uso y repositorio:** `queryAuditLogs` reutiliza **el mismo SQL y la misma forma de conteo** del `KyselyIntegrityRepository` actual (filtros, `fecha_evento >=/<=`, `ORDER BY fecha_evento DESC`); se **extrae a `integrity-core`** y NestJS **no** se modifica en esta iteración (el consumo por NestJS del núcleo es futuro, §10). Para evitar dos fuentes de verdad durante la transición, la prueba diferencial `integrity` ejecuta ambas implementaciones sobre la misma semilla.

### 5.6 `scripts/cloud/paridad-rutas.mjs`

Cambios mínimos: reemplazar `LEGACY_ONLY_WORKER_ROUTES` por `INTERNAL_ROUTES` (solo `POST /internal/outbox/dispatch`) y, tras eliminar los otros 4 manejadores, endurecer la verificación: **cualquier** ruta solo-Worker fuera de `INTERNAL_ROUTES` es error. `pnpm check:parity` debe seguir en `169/169`.

---

## 6. Archivos a crear y a modificar (lista cerrada)

### 6.1 Crear

| Zona | Archivos |
| :-- | :-- |
| `packages/core-kernel/` | `package.json`, `tsconfig.json`, `src/{index,context,errors,problem,correlation,pagination,ports}.ts`, `src/testing/*`, `test/*.test.ts` (errores, problem, correlación, paginación, **contrato de `DbPort`**) |
| `packages/integrity-core/` | `package.json`, `tsconfig.json`, `src/{domain,application,infrastructure}/…`, `test/*.test.ts` |
| `infra/cloudflare/shared/` | `domain-worker.ts`, `db-hyperdrive.ts`, `diff-normalizer.ts` |
| `infra/cloudflare/edge-gateway/src/` | `route-ownership.ts`, `shadow.ts` |
| `infra/cloudflare/spikes/m0/` | `S-1…S-7/` (Worker + script + `wrangler.spike.jsonc`), `README.md` |
| `scripts/cloud/` | `ruta-modo.mjs`, `entorno-paridad.mjs`, `medir-linea-base.mjs` |
| `tests/parity/` | `roles-x-operacion.json`, `error-format.test.mjs`, `integrity-diff.test.mjs`, `route-ownership.test.mjs`, `shadow.test.mjs` |
| `docs/` | `architecture/cloud-evolution/evidencias/M0-05/S-1..S-7.md`, `evidencias/M0-08-consumidores.md`, `deployment/entorno-paridad.md`, `deployment/linea-base-nestjs.md` |
| `.change-management/changes/` | `CHG-0013.md` (si **D4(a)**) |

### 6.2 Modificar (tras leer cada archivo completo)

| Archivo | Cambio |
| :-- | :-- |
| `infra/cloudflare/workers/integrity/src/index.ts` | Reescribir sobre `createDomainWorker` + `integrity-core`; eliminar `/api/v1/auditoria`; mantener `/internal/outbox/dispatch` y `scheduled()` |
| `infra/cloudflare/workers/assets/src/index.ts` | Marcar `/telemetria/lecturas` como deprecado (D2) |
| `infra/cloudflare/workers/analytics/src/index.ts` | Eliminar `/analytics/dashboard` |
| `infra/cloudflare/workers/academic/src/index.ts` | Eliminar el alias `open-lab/reservas` |
| `infra/cloudflare/edge-gateway/src/index.ts` | Integrar `route-ownership`/`shadow` **detrás de la política D1**; sin cambiar el comportamiento observable de las rutas no listadas |
| `infra/cloudflare/edge-gateway/wrangler.jsonc` | Añadir binding `ROUTE_OWNERSHIP` (id **placeholder**, igual que `REPLACE_WITH_HYPERDRIVE_ID`; crear el *namespace* real es un paso humano posterior) |
| `infra/cloudflare/shared/hyperdrive-db.ts` | Pasa a *re-export* de `db-hyperdrive.ts` + las 4 GUC |
| `infra/cloudflare/tsconfig.json`, `package.json`, `pnpm-lock.yaml` | rutas y dependencia `hono` (tras aprobación) |
| `eslint.config.mjs` | Solo si hace falta cubrir `infra/cloudflare/spikes` y `core-kernel/src/testing`; **no** se relajan las reglas de frontera |
| `docs/backend/boundaries.json` | Añadir `packages/core-kernel` como paquete compartido permitido y marcar `integrity/health` como `tracer`; sin cambiar `forbidCrossCorePackageImports` |
| `scripts/cloud/paridad-rutas.mjs` | §5.6 |
| `docs/architecture/cloud-evolution/ANEXO_A_MATRIZ_PARIDAD_RUTAS.md` | §A.4 reducido; estado de los 6 endpoints del *tracer* |
| `docs/architecture/cloud-evolution/ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md` | veredictos `S-1…S-7` (§B-00) |
| `docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md` | estado `M0`/`M1` y casillas |
| `docs/CHANGELOG_INTERNO.md`, `.change-management/registry/changes.json` | vía `change-registry.mjs` (nunca a mano) |
| `tests/load/rnf-baseline.k6.js` | migrar `/telemetria/lecturas` → `/telemetria/ingesta` (D2) |

### 6.3 **No** se tocan

`apps/api/**` (ningún controlador, servicio ni esquema), `apps/web/**`, `docs/api/openapi.v1.json`, `database/migrations/**`, `.claude/launch.json`, ni ningún archivo de los 28 modificados por `CHG-0012` salvo los listados en §6.2 (en cuyo caso se lee el archivo completo y se edita con cambios acotados, sin sobrescribir).

---

## 7. Estrategia de pruebas (mapa a los criterios de aceptación del encargo)

| Criterio | Prueba | Dónde / cómo |
| :-- | :-- | :-- |
| M0-05 | 7 informes `S-n` con dato crudo y versión de herramientas | `docs/…/evidencias/M0-05/` |
| M0-06..09 | `linea-base-nestjs.md`, `M0-08-consumidores.md`, `roles-x-operacion.json` | idem |
| M1-Core | unitarias de errores/problem/correlación/paginación; **contrato de `DbPort`** (aislamiento A/B, 100 transacciones, `max:1`, control negativo) | `vitest` en `packages/core-kernel` |
| M1-Routing 1 | sin entrada en KV ⇒ `nest`, `X-Served-By: nest` | `tests/parity/route-ownership.test.mjs` con KV simulado |
| M1-Routing 2 | `shadow`: respuesta primaria de `nest` sin esperar al Worker (el Worker simulado tarda 1 800 ms y la respuesta primaria no); comparación asíncrona vía `waitUntil`; el Worker nunca llega al usuario; diffs normalizados | `shadow.test.mjs` |
| M1-Routing 3 | `canary` con Worker que lanza ⇒ fallback transparente, sin `500`, `fallback_total` incrementa; escritura que ya escribió ⇒ **no** se reintenta (D5) | idem |
| Fallos de KV | KV caído/JSON inválido/modo desconocido ⇒ `nest` | idem |
| Ningún destino cambia al desplegar | tabla de destino por ruta (169) antes/después | `route-ownership.test.mjs` |
| Tracer bullet | diferencial NestJS↔Worker de los 6 endpoints sobre la misma semilla, **por rol** (`roles-x-operacion.json`: 6 roles + anónimo) y estructura contra `HealthCheckResult`/`AuditLogEntryDto`/`ProblemDetails` | `integrity-diff.test.mjs` |
| Seguridad | `5xx` sin mensaje interno; `X-Correlation-Id` inválido reemplazado; token de métricas inexistente ⇒ `404`; `X-Edge-Secret` requerido en `/internal/outbox/dispatch` | idem |
| No regresión | batería del §8 del encargo (`check:parity` `169/169`, `change-registry --strict` `0/0`, `check:requirements`, `lint` (reportando por separado los 3 *warnings* preexistentes), `typecheck`, `test:cloudflare`, `test:piloto`, Jest API, Vitest web `--maxWorkers=2`, `build`) | P06 |

**Limitaciones que dejaré escritas en el informe final si no se levantan:** (i) sin D3, `S-1(latencia)`, `S-5(pinning)` y `S-7(a)` no son representativas; (ii) la CPU de `scrypt` local no equivale a la de la plataforma; (iii) los consumidores externos de IoT no son verificables desde el repositorio; (iv) el coste mensual no es medible desde el repositorio.

---

## 8. Plan de ejecución de `P04` (post-aprobación) y rollback

**Orden de trabajo (cada paso termina con `check:parity` y, si toca código, `typecheck`):**

| Paso | Contenido | Parada si… |
| :-- | :-- | :-- |
| `P04.0` | Línea base: `pnpm lint`, `typecheck`, `test:cloudflare`, `test:piloto` (y Jest/Vitest/build al final) para registrar los 3 *warnings* preexistentes. Crear rama de trabajo **local** `m1/tracer-integrity` desde `dev` (opcional; ver nota). | la línea base ya falla (se reporta, no se arregla) |
| `P04.1` | `S-3` (estático) → `S-2` → `S-4` → `S-5` → `S-1` → `S-7(b)` → `S-6` (decisión). `M0-06`…`M0-09`. | cualquier `S-n` `no viable` |
| `P04.2a` | `core-kernel` + pruebas + contrato `DbPort` | cobertura < 70 % o fuga A/B |
| `P04.2b` | `createDomainWorker`, `db-hyperdrive`, paridad de errores | diferencias de formato no resueltas |
| `P04.2c` | `route-ownership` + `shadow` + normalizador + `ruta-modo.mjs` + binding con *placeholder* | alguna ruta cambia de destino |
| `P04.2d` | `integrity-core` + Worker `integrity` + resolución de las 5 rutas + `paridad-rutas.mjs` | `check:parity` ≠ `169/169` |
| `P04.3` | Documentación, `CHG-0013` (por script `change-registry`), `boundaries.json`, Anexos A/B | `validate --strict` ≠ `0/0` |

> **Nota Git:** la política `COMMIT_POLICY=MANUAL` prohíbe `git commit/push`. No crearé ramas ni *stash*; trabajaré sobre `dev` en el árbol existente sin tocar los archivos ajenos. Si prefieres una rama aparte, dímelo (crear una rama es un cambio de estado de Git que no hago sin tu OK).

**Rollback:**

| Capa | Reversión |
| :-- | :-- |
| Código | Los cambios son **aditivos** (paquetes y archivos nuevos) más ediciones acotadas listadas en §6.2. Reversión = eliminar los archivos nuevos y revertir las ediciones; ningún dato ni esquema se toca. Como no habrá *commit*, el árbol puede restaurarse comparando con `git diff` (no uso `reset`/`clean`). |
| Tráfico | **Nada se despliega**. En producción futura, con D1(a) el *seed* reproduce el enrutamiento actual; `FORCE_NEST` y el cambio de modo en KV revierten en ≤ 1 min (Anexo D §D-5.1). |
| Base de datos | Sin migraciones. La BD `sgl_spike`/`sgl_paridad` es local y descartable; **no se borran bases existentes**. |
| Gobernanza | `CHG-0013` se registra como `APPROVED` solo con tu autorización; si se revierte el código, se marca `REVERTED` con el script. |

**Fuera de alcance de este encargo (para evitar *scope creep*):** `wrangler deploy`, creación de *namespaces* KV/Hyperdrive/colas reales, cambios en `apps/api`, adaptador NestJS del `DbPort`, consumo de `integrity-core` desde NestJS, olas `O1–O6`, `M8`.

---

## 9. Definición de «hecho» de esta iteración (`P07`)

1. 7 informes `S-n` con veredicto y dato crudo; `M0-06…09` entregados o declarados con su limitación.
2. `core-kernel`, `createDomainWorker`, `ROUTE_OWNERSHIP`, `shadow` e `integrity-core` con pruebas verdes y suite de contrato `DbPort` aprobada en ambos adaptadores (o, para NestJS, en el que se acuerde).
3. Las 6 rutas del *tracer* con paridad estructural 1:1 demostrada por prueba diferencial; las 5 rutas solo-Worker resueltas; `LEGACY_ONLY_WORKER_ROUTES` vacío.
4. `ROUTE_OWNERSHIP` con *default* `nest` y la política D1 aplicada; ninguna ruta cambia de destino al desplegar.
5. `check:parity 169/169`, `change-registry --strict 0/0`, y el resto de la batería en verde, con los *warnings* preexistentes separados.
6. Árbol de trabajo listo para **tu** revisión y *commit* manual.

---

## 10. Riesgos residuales ya identificados

* **R-A:** `S-2`/`S-3`/`S-7` pueden dar `no viable` (p. ej. bundle o CPU de `scrypt`); el plan lo prevé (Container para login, PBKDF2 con *rehash*), pero cambiaría el alcance de `O6`.
* **R-B:** divergencia futura entre `integrity-core` y `KyselyIntegrityRepository` hasta que NestJS consuma el núcleo; se mitiga con la prueba diferencial en CI.
* **R-C:** el *breaker* por *isolate* no es global.
* **R-D:** los 3 *warnings* de `lint` preexistentes y el `launch.json` sin commit pueden confundirse con regresiones; se reportan separados.
* **R-E:** el entorno de Windows ya mostró *timeouts* de Vitest por contención de CPU en `apps/web`; se ejecuta con `--maxWorkers=2`.

## 11. Preparación para `O1`

`O1` (59 endpoints, 76 pts) queda desbloqueada cuando: `S-1…S-7` cerrados sin `no viable`, `M0-07` publicado, `ROUTE_OWNERSHIP` operativo con `shadow` probado, y `integrity`/`health` migrados en modo `worker` en *staging* por una ventana de observación acordada (**ese paso de despliegue queda fuera de este encargo**).

## 12. Decisiones menores abiertas

| ID | Tema | Propuesta por defecto |
| :-- | :-- | :-- |
| **D6** | `/health/live`: sonda propia del Gateway (variante distinta) vs respuesta del Worker | El Gateway conserva una sonda de borde y `/health/live` se enruta como cualquier otra ruta de `health` (mismo `LivenessResult`) |
| **D7** | Dónde vive `hono` (workspace `infra/cloudflare` vs `devDependency` de raíz) | Nuevo `package.json` en `infra/cloudflare` solo si no rompe `pnpm -r`; si no, raíz |
| **D8** | `M0-07` sin `k6` | Pedirte instalar `k6`; si no, cargador propio en Node, con la limitación declarada |

---

## 13. Gate de Autorización

**Estado: DETENIDO.** No se ha creado ningún paquete, no se han instalado dependencias y no se ha modificado código. Para continuar con `P04` necesito, como mínimo:

1. Tu **aprobación expresa** de este RFC.
2. Respuesta a **D1–D5** (y, si quieres otra opción, a D6–D8).
3. Confirmación de que `pnpm install` puede modificar `pnpm-lock.yaml` para añadir `hono`.
4. Si eliges **D3(a)**: una rama Neon de pruebas y un Hyperdrive de pruebas (nunca producción), proporcionados por ti por un canal seguro; yo **no** leeré ni escribiré credenciales en documentos ni commits.

---

## 14. Desviaciones respecto de este RFC (registradas tras `P04`)

| # | Desviación | Motivo | Efecto |
| :-- | :-- | :-- | :-- |
| 1 | **No se añadió `ROUTE_OWNERSHIP` a `edge-gateway/wrangler.jsonc`** (el RFC proponía un *placeholder*). | Un ID inventado bloquearía el despliegue del Gateway (`scripts/deploy-cloudflare.mjs` sustituye placeholders). | La tabla funciona **solo** con `ROUTE_OWNERSHIP_ENABLED=1` **y** el *binding* `ROUTE_OWNERSHIP` creado por el operador (Anexo D). Sin ello, el Gateway usa el enrutamiento heredado por prefijo (0 cambio de tráfico). |
| 2 | **`hyperdrive-db.ts` no se reescribió**; `db-hyperdrive.ts` es nuevo. | No alterar el comportamiento RLS de los otros 6 Workers (que no fijan `tenant_bypass`) dentro de `M1`. | Convergencia de los demás Workers hacia `DbPort` queda para sus olas. |
| 3 | **`tests/load/rnf-baseline.k6.js` no se migró** a `/telemetria/ingesta`. | Cambiaría la carga medida y el contrato del *payload* sin confirmación. | Pendiente de decisión (documentado en `M0-08`). |
| 4 | **Alcance del `D3(a)`:** no se recibieron una rama Neon ni un Hyperdrive de prueba. | Sin credenciales. | `S-7(a)`, el modo transacción real de Hyperdrive y el *cold start* quedan **pendientes de plataforma**. |
| 5 | **`M0-06` como esquema `sgl_spike`**, no BD `sgl_paridad`. | El rol local carece de `CREATEDB`/`CREATEROLE`. | Variante local documentada en `docs/deployment/entorno-paridad.md`. |
| 6 | **Se añadió `deriveTenantScope()`** a `core-kernel`. | El diferencial contra NestJS real reveló que el Worker usaba `TENANT` donde NestJS deriva `GLOBAL`. | Paridad del alcance RLS; no estaba en el RFC. |
| 7 | **Cuerpo de errores de validación**: `ValidationError` y `NotFoundError` por defecto **no** emiten `code` (igual que NestJS). | Prueba contra el filtro real de NestJS. | Sin `code` genérico inventado. |
| 8 | **Fecha inválida en filtros de auditoría ⇒ `400`** (NestJS la dejaba llegar a PostgreSQL como `500`). | Mejora deliberada y acotada. | Única divergencia intencionada de comportamiento; documentada en `CHG-0013`. |
| 9 | **Cabeceras `Vary`, `Access-Control-*`, `ETag`, `X-RateLimit-*`** de NestJS **no** se replican en `createDomainWorker`. | No estaban en el alcance del RFC y dependen de CORS/limitación del Gateway. | Brecha abierta registrada en `CHG-0013` y en el informe del *spike*. |
