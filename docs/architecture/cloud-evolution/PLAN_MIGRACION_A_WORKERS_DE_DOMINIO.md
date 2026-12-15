# Plan de Implementación: Migración del Monolito NestJS a Workers de Dominio (`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`)

**Identificador:** SGL-UNSCH-PLN-MIG-001
**Versión:** 1.1.0
**Fecha:** 2026-12-13
**Estado:** **ACTIVO — Fase M0 en cierre (`ADR-006` ACEPTADO, `CHG-0012` APPROVED).** Gobernanza, snapshot `docs/api/openapi.v1.json`, verificador `pnpm check:parity` y reglas ESLint de fronteras multi-modulares implementados; queda como **único pendiente técnico** completar el *spike* de runtime (`M0-05`) y ejecutar las olas de migración (`M1` → `O1–O6` → `M8`).
**Línea base técnica medida:** rama `dev` @ `3f141af` (2026-12-13)
**Autor:** agente (redacta) · **Aprobador:** líder de proyecto y arquitectura
**Documentos hijos:**

| Anexo | Contenido |
| :-- | :-- |
| [Anexo A](ANEXO_A_MATRIZ_PARIDAD_RUTAS.md) | Matriz de paridad de los 169 endpoints, con complejidad, ola y hallazgos del Gateway |
| [Anexo B](ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md) | Dependencias de NestJS/Node que no portan a Workers y su reemplazo |
| [Anexo C](ANEXO_C_ESTRATEGIA_DE_PRUEBAS_Y_PARIDAD.md) | Estrategia de pruebas, paridad diferencial y evidencias |
| [Anexo D](ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md) | Runbook de corte por ruta, reversión, incidentes y retiro |
| [Plan de Ejecución](PLAN_EJECUCION_MIGRACION_WORKERS.md) | `SGL-UNSCH-PLN-MIG-002`: secuencia ejecutable E0–E9, 133 rutas pendientes por ola y cambios de frontend |

> [!NOTE]
> **Relación con documentos existentes.** Este plan **no reemplaza** la visión de [`ADR_CLOUD_EVOLUTION.md`](ADR_CLOUD_EVOLUTION.md), [`TARGET_ARCHITECTURE.md`](TARGET_ARCHITECTURE.md) ni [`ADR-004`](../adr/ADR-004-plataforma-cloudflare.md): **ejecuta y corrige** la Fase 3 de [`MIGRATION_ROADMAP.md`](MIGRATION_ROADMAP.md) y las tareas IMP-14 a IMP-17 de [`PLAN_IMPLEMENTACION_CLOUD_SERVERLESS.md`](PLAN_IMPLEMENTACION_CLOUD_SERVERLESS.md), que figuran como «Hecho (código + tests)» pero, medidas contra el código, solo cubren una fracción de la superficie de NestJS (ver §2).

> [!WARNING]
> **Fase del proyecto.** `AGENTS.md` mantiene F1 (cierre de requisitos, Gate G1) como fase actual. Este plan es trabajo de infraestructura que **no altera** requisitos, roles (6, cerrados), estados (`modelos-estado.md`) ni contratos (`packages/contracts`). Cualquier ola que requiera cambiar uno de ellos se detiene y se escala al líder.

---

## 1. Resumen ejecutivo

**Pregunta que responde este plan:** ¿qué falta para que el sistema sea de verdad *multi-módulo distribuido* (un Worker por dominio, sin el monolito NestJS ni Redis)?

**Respuesta corta.** El sistema es hoy un **híbrido con patrón Strangler Fig**: un Gateway reparte `/api/v1/*` a ocho Workers y, cuando un Worker no maneja una ruta, cae al monolito NestJS corriendo en Cloudflare Containers. El mecanismo es correcto y seguro. **Lo que no está hecho es el contenido de los Workers:**

| Medición (ver [Anexo A](ANEXO_A_MATRIZ_PARIDAD_RUTAS.md)) | Valor |
| :-- | --: |
| Endpoints HTTP en NestJS | **169** |
| Con manejador homónimo en un Worker de dominio | **32** (18,9 %) |
| …con consulta SQL directa simplificada (sin paridad de repositorio) | 19 (14 `SELECT * … LIMIT 100` + 2 `SELECT * … LIMIT 20/50` + 3 catálogos globales) |
| Servidos directamente en Edge Gateway desde R2 | **2** (1,2 %, lectura pública de `landing-media`) |
| Solo en NestJS (sin manejador en Cloudflare) | **135** (79,9 %) |
| Paridad **verificada** con una prueba Worker↔NestJS | **0** |
| Backlog ponderado (S=1, M=2, L=4, XL=8) | **540 puntos** totales (**474** en las 135 rutas solo-NestJS + **66** para converger y verificar las 34 existentes) |

**Estrategia propuesta (tres decisiones que sostienen todo el plan):**

1. **No reescribir: extraer en arquitectura multi-modular estricta.** Los Workers actuales reimplementan lógica con SQL a mano, lo que genera *deriva* (rutas distintas a las de NestJS, consultas sin alcance por laboratorio). En su lugar, se extrae una **capa de dominio portable** (`domain/` + repositorios Kysely) a paquetes compartidos e independientes por módulo (`packages/<modulo>-core`, sin imports cruzados entre dominios) que consumen **a la vez** el controlador NestJS y el router del Worker. La paridad pasa a ser consecuencia de compartir código, no de copiarlo (§5, D-MIG-02).
2. **Propiedad de rutas en datos, no en código.** Una tabla `método + patrón → {nest | shadow | canary | worker}` en KV permite mover una ruta, probarla con tráfico real y **revertirla en segundos sin redeploy** (§6.3).
3. **Migrar por olas con compuertas, cada una con un estado final válido.** Seis olas (O1–O6) ordenadas por riesgo. Tras cada ola el sistema es operable; el plan puede **detenerse en un híbrido estable** sin pérdida (§8 y §13).

**Magnitud y honestidad sobre el plazo.** Son **474 puntos** en rutas solo-NestJS (**540 puntos** incluyendo converger y verificar las 34 rutas ya presentes en Cloudflare), más las fases de fundación y retiro. El plazo depende de la velocidad del equipo, que el repositorio no registra. El §17 da escenarios ilustrativos: con 25 puntos por sprint de dos semanas, solo las olas serían ≈ 19–22 sprints. Por eso el plan incluye **compuertas de decisión** (§13) que controlan el riesgo y permiten evaluar un híbrido estable si el esfuerzo real lo exige.

**Qué se pide aprobar ahora:** (a) registrar el CHG de este plan, (b) formalizar en ADR-006 la directriz definida para D-MIG-01 (Opción A: arquitectura multi-modular distribuida por olas) junto con D-MIG-02 a D-MIG-04 (§5), y (c) autorizar la Fase M0 (gobernanza, línea base y *spike* técnico), que no cambia tráfico ni producción.

---

## 2. Línea base verificada (qué hay realmente en el repositorio)

Medición del 2026-12-13 sobre `dev`. «Evidencia» es un archivo que el lector puede abrir.

| ID | Hallazgo | Evidencia |
| :-- | :-- | :-- |
| H-01 | El Gateway implementa Strangler Fig: si un Worker responde `404` con `X-Strangler-Unhandled: 1`, reenvía al origen NestJS (`ORIGIN_API_SERVICE`). **Funciona como diseño.** | [`edge-gateway/src/index.ts`](../../../infra/cloudflare/edge-gateway/src/index.ts) (bloque «4b. Strangler Fig»); [`workers/identity/src/index.ts`](../../../infra/cloudflare/workers/identity/src/index.ts) |
| H-02 | Hay 8 Workers: `identity`, `assets`, `support`, `analytics`, `academic`, `integrity`, `notifications`, `evidence-pdf`. Los seis primeros son de dominio; tienen entre 101 y 352 líneas cada uno. | `infra/cloudflare/workers/*/src` |
| H-03 | NestJS tiene 28 archivos de controlador (30 clases `@Controller`), 169 manejadores de método y ≈ 15 200 líneas no-test (módulos ≈ 12 100; `common` + `infrastructure` + `config` ≈ 2 700). | [Anexo A](ANEXO_A_MATRIZ_PARIDAD_RUTAS.md) |
| H-04 | **Cobertura de ruta ≈ 19 % en Workers (20,1 % con Edge).** Solo 32 de 169 endpoints tienen manejador homónimo en un Worker de dominio (`18,9 %`), más 2 rutas públicas de `landing-media` servidas directo en `edge-gateway` desde R2 (`1,2 %`). | Anexo A §A.1 |
| H-05 | **19 de esos 32 usan consulta SQL directa simplificada:** 16 listados `SELECT * … LIMIT` (14 con `LIMIT 100` y 2 con `LIMIT 20/50`) con control solo por rol —sin filtros, sin paginación, sin mapeo a DTO y **sin alcance por facultad/laboratorio**— más 3 consultas directas de catálogos globales sin `LIMIT` (y `GET /api/v1/laboratorios` en `identity` tampoco aplica alcance). No equivalen a los repositorios de NestJS. | `workers/assets/src/index.ts` (`tableMap`), `workers/support`, `workers/academic`, `workers/analytics` |
| H-06 | **Deriva de contrato:** 4 rutas existen solo en un Worker (`POST /telemetria/lecturas` frente a `POST /telemetria/ingesta` de NestJS; `GET /analytics/dashboard` frente a `GET /dashboard/resumen`, que es la que usa el frontend; `GET /auditoria` frente a `GET /integrity/audit-logs`; y la ruta interna `POST /internal/outbox/dispatch`). | Anexo A §A.4; [`analytics.adapter.ts`](../../../apps/web/src/modules/analytics/adapters/analytics.adapter.ts) |
| H-07 | Tres rutas están **explícitamente delegadas** a NestJS con `NOT_IMPLEMENTED_HERE` (`POST /auth/jit`, `POST /incidencias`, reserva Open Lab). | `workers/identity`, `workers/support`, `workers/academic` |
| H-08 | El Gateway enruta por **prefijo** (con parches puntuales al inicio en `resolveDomainService()`), no por módulo propietario: varias rutas del módulo A viajan primero al Worker del módulo B (p. ej. G-02 y G-03) y recién después caen a NestJS. Además clona la petición antes de decidir, lo que duplica memoria con cuerpos grandes (G-05). | Anexo A §A.5 (G-01…G-05) |
| H-09 | La capa de NestJS ya está **separada en `domain/` (TypeScript puro) → `infrastructure/kysely-*.repository.ts` → `presentation/`**. Los repositorios dependen de Kysely, y ADR-003 fija Kysely + SQL. Es la costura natural para extraer. | [`modules/assets/`](../../../apps/api/src/modules/assets), ADR-003 |
| H-10 | La sesión ya soporta dos backends: `SessionDO` (Cloudflare) o Redis, según `SESSION_DO_BASE_URL`. La decisión D-CF-01 (sustituto de Redis) sigue abierta. | [`session-store.service.ts`](../../../apps/api/src/infrastructure/session/session-store.service.ts), ADR-004 §4 |
| H-11 | `ioredis` se usa además en `session-auth.guard`, `auth.service`, `idempotency.service`, `assets.service`, `analytics.service` y `health.service`. Retirar Redis exige sustituir cada uso, no solo la sesión. | `grep ioredis\|RedisService apps/api/src` |
| H-12 | `sharp` (procesado de imágenes del landing, 542 líneas en `landing-media.service.ts`) **no corre en Workers**. | Anexo B §B-06; CHG-0010 (PROPOSED) |
| H-13 | La API usa `TenantAwareDriver` con `set_config(..., false)` (alcance de **sesión**) y por eso exige endpoint directo de Neon; los Workers usan `set_config(..., true)` (alcance de **transacción**) vía Hyperdrive. Son dos modelos de aislamiento distintos que deben dar el mismo resultado. | [`database.service.ts`](../../../apps/api/src/infrastructure/database/database.service.ts); [`hyperdrive-db.ts`](../../../infra/cloudflare/shared/hyperdrive-db.ts); ADR-004 §2 |
| H-14 | Las pruebas de Workers son *scripts* de Node (`scripts/test-cloudflare-phase{2,3,4}.mjs`), no una suite que compare el comportamiento con NestJS. NestJS tiene ≈ 1 169 pruebas Jest (medición del 2026-12-10). No identifiqué ninguna prueba que ejecute la misma petición contra Worker y NestJS y compare. | `scripts/test-cloudflare-*.mjs`; `apps/api/test/` |
| H-15 | `scripts/verify-cutover-readiness.mjs` verifica **existencia de archivos**, no paridad ni estabilidad. Un «verde» ahí no autoriza el retiro de NestJS. | [`verify-cutover-readiness.mjs`](../../../scripts/verify-cutover-readiness.mjs) |
| H-16 | Política Git: todo lo que entra a `dev` se promueve a `main` y, si `DESPLIEGUE_HABILITADO=true`, despliega producción. Un cambio de enrutamiento mal protegido llegaría a producción por el camino normal. | `AGENTS.md` §4; `.github/workflows/ci.yml` |

**Conclusión de la línea base.** El andamiaje (Gateway, SessionDO, Outbox, Queues, R2, Hyperdrive, Workflows) está construido y es reutilizable. Lo pendiente es **≈ 80 % de la superficie HTTP (135 de 169 rutas sin manejador en Cloudflare, y 100 % sin paridad verificada)** y la **sustitución de dependencias Node**. «Hecho» en IMP-14 a IMP-17 debe leerse como «esqueleto con rutas representativas».

---

## 3. Objetivo, alcance y estado final

### 3.1 Objetivo

Que cada dominio M1–M6 se ejecute como un Worker independiente sobre una capa de dominio compartida y verificada, de modo que el monolito NestJS y Redis puedan **retirarse con evidencia**, sin cambiar contratos, roles, estados ni requisitos.

### 3.2 Estado final (definición de «terminado»)

1. Los 169 endpoints (o los que la auditoría M0-08 declare vigentes) responden desde Workers de dominio, cada uno cumpliendo la **Definición de Migrado** (§9).
2. `ORIGIN_API_SERVICE` ya no recibe tráfico de negocio durante **14 días consecutivos** (§13).
3. El Container de NestJS y Redis están apagados y sus recursos eliminados; `docker-compose.cloud-cutover.yml` es el modo de reversión documentado.
4. `packages/` contiene el dominio compartido; `apps/api` queda **eliminado** o reducido a un *adaptador de desarrollo local* explícitamente declarado (decisión D-MIG-05).
5. ADR-002 queda marcado como **reemplazado** por un ADR nuevo, y `DOCUMENTACION_ARQUITECTURA_Y_RF.md` refleja la topología final.

### 3.3 Dentro del alcance

Backend (módulos M1–M6 y la transversal M5), Gateway, sesiones, idempotencia, caché, archivos, observabilidad, CI/CD, documentación y pruebas de paridad.

### 3.4 Fuera del alcance (no se hace en este plan)

| Excluido | Razón |
| :-- | :-- |
| Cambiar requisitos, roles, estados, contratos o el esquema relacional | Reglas inquebrantables (`AGENTS.md` §1, `PLAN_MAESTRO.md` §VI). Solo se admiten migraciones aditivas necesarias para la migración (§6.5). |
| Reescribir el frontend | Es un carril aparte (§12). |
| Multi-tenant comercial / multi-universidad | Documento [`06-preparacion-comercial-multi-universidad.md`](../06-preparacion-comercial-multi-universidad.md). |
| Nuevas funcionalidades de producto (asistente IA, etc.) | Siguen sus propios planes (`docs/plan/`). |
| Migrar la base de datos a otro motor | ADR-003/ADR-004: PostgreSQL (Neon) + Kysely + SQL. |
| Aprobar costos recurrentes de Cloudflare | Decisión del líder (ADR-004 §3). |

---

## 4. Principios rectores

| # | Principio | Consecuencia práctica |
| :-: | :-- | :-- |
| P1 | **Un endpoint no está migrado hasta probar paridad.** | «Tiene manejador» no es «migrado». Se usa la Definición de Migrado (§9). |
| P2 | **Una sola fuente de lógica de negocio.** | Dominio y repositorios en paquetes compartidos; Nest y Worker son adaptadores finos (§6.1). |
| P3 | **Reversible en segundos.** | Toda ruta tiene modo `nest` como valor por defecto y retorno inmediato por KV (§6.3). |
| P4 | **El *default* es seguro.** | Por la política `dev → main` automática (H-16), un *merge* nunca mueve tráfico: el modo lo cambia una acción operativa registrada, no un commit. |
| P5 | **Contratos congelados.** | Cualquier diferencia de respuesta frente a NestJS es un defecto del Worker, salvo CHG explícito. |
| P6 | **Sin big-bang.** | Una ola a la vez; cada ola deja el sistema operable. |
| P7 | **Aislamiento multi-tenant es no negociable.** | Cada endpoint migrado pasa pruebas de aislamiento entre dos tenants (Anexo C §C-4). El rol de BD nunca es superusuario ni `BYPASSRLS`. |
| P8 | **Migraciones SQL *expand/contract*.** | Mientras convivan dos backends sobre la misma base, cada migración debe ser compatible con ambos (§6.5). |
| P9 | **Medir antes y después.** | Latencia, errores, coste y tasa de *fallback* por ruta, contra la línea base de NestJS (M0-07). |
| P10 | **Evidencia registrada.** | Cada compuerta se cierra con evidencia enlazada en el CHG; sin evidencia no se avanza. |
| P11 | **Fronteras multi-modulares estrictas.** | Cada dominio M1–M6 vive en su propio paquete `packages/<modulo>-core` y su propio Worker independiente, **sin imports cruzados entre paquetes `*-core` de distintos módulos**; la integración entre dominios ocurre solo vía `packages/contracts` o eventos asíncronos (Outbox + Queues). |

---

## 5. Decisiones arquitectónicas (a cerrar en M0)

Cada decisión indica opciones, recomendación y consecuencia. Se registran como ADR y CHG en M0-01/M0-02.

### D-MIG-01 — Estado final: arquitectura multi-modular distribuida (retiro total vs. híbrido estable)

| Opción | Descripción | Ventajas | Desventajas |
| :-- | :-- | :-- | :-- |
| **A. Retiro total (Multi-modular)** | Todo a Workers independientes por dominio (M1–M6); se apaga el Container y Redis. | Un solo runtime multi-modular; sin cold start de Container; coste operativo mínimo a escala; coherente con ADR_CLOUD_EVOLUTION. | Mayor esfuerzo (474 puntos solo-NestJS / 540 totales); exige resolver `sharp`, scrypt y archivos pesados en Workers. |
| **B. Híbrido estable** | Workers para O1–O4 (lecturas y escrituras frecuentes); el Container conserva O5–O6 (binarios, credenciales). | Más de la mitad del backlog por puntos (314 de 540) con menor riesgo; evita las olas más difíciles. | Dos runtimes para siempre; Container sigue facturando. |
| **C. Mantener como está** | Congelar Workers actuales; NestJS sigue siendo el sistema. | Esfuerzo cero. | Los 32 manejadores de Worker son deuda sin valor (deriva de contrato); no se alcanza la arquitectura objetivo. |

**Directriz definida (2026-12-13):** **Opción A seleccionada como arquitectura objetivo — arquitectura multi-modular distribuida por dominios** (un paquete `packages/<modulo>-core` desacoplado + un Worker por dominio M1–M6 hasta retirar el monolito), ejecutada por olas O1–O6 y conservando las compuertas CD-1 y CD-2 (§13) como control operativo de riesgo/esfuerzo. C queda descartada.
**Quién formaliza:** líder en ADR-006 (M0-02). **Cuándo:** en M0-02 (con confirmación operativa en CD-1/CD-2).

### D-MIG-02 — Cómo evitar la deriva entre NestJS y Workers

| Opción | Descripción | Veredicto |
| :-- | :-- | :-- |
| 1. Reimplementar en cada Worker (estado actual) | SQL a mano por Worker. | **Rechazada.** Es la causa de H-05 y H-06; la paridad depende de disciplina. |
| 2. **Núcleo de dominio portable compartido** | `domain/` + repositorios Kysely se mueven a `packages/<modulo>-core`; Nest y Worker son adaptadores. | **Recomendada.** Paridad por construcción; permite *dual-run* y comparación diferencial. |
| 3. Ejecutar NestJS dentro de Workers | Adaptador Node-compat sobre Express. | **No evaluada.** ADR-004 §1 establece que NestJS es un servidor Node de larga duración que no se ejecuta tal cual como Worker. |

**Costo de la opción 2:** refactor previo de cada módulo (desacoplar de `@Injectable`/`DatabaseService`). **Mitigación:** se aplica módulo por módulo, *justo antes* de su ola, empezando por un módulo pequeño como *tracer bullet* (M1-10).
**Hipótesis a validar en el spike (M0-05):** Kysely con `PostgresDialect` sobre `pg` funciona en Workers vía Hyperdrive con `nodejs_compat`. El patrón `hyperdrive-db.ts` ya usa un pool `pg`-compatible, pero el repositorio Kysely completo no se ha probado en Workers.

### D-MIG-03 — Router de los Workers

| Opción | Veredicto |
| :-- | :-- |
| *If-chains* con regex (actual) | **Rechazada.** No escala a 169 rutas; sin tipado de ruta; sin OpenAPI. |
| **Hono + `@hono/zod-openapi`** (u otro router tipado equivalente) | **Recomendada** y coherente con `TARGET_ARCHITECTURE.md` §3. Genera OpenAPI desde Zod, lo que permite el *diff* de contrato contra NestJS. |
| itty-router | Alternativa aceptable; menor ecosistema OpenAPI. |

Se valida tamaño del *bundle* y soporte de `nodejs_compat` en el spike (M0-05).

### D-MIG-04 — Sustituto de Redis (cierra D-CF-01)

| Uso actual de Redis | Sustituto propuesto |
| :-- | :-- |
| Sesiones y bloqueo por intentos | `SessionDO` (ya implementado; modo `durable-object` existente) |
| Idempotencia de operaciones | Tabla `idempotencia_operaciones` en PostgreSQL (ya referenciada por el diseño de consumidores) o DO por clave |
| Caché de lectura / contadores | Workers KV (TTL ≤ 60 s, `RNF-REN-10`) |
| Rate limit / throttler | Reglas WAF + binding de Rate Limiting ([`waf-rate-limiting.json`](../../../infra/cloudflare/security/waf-rate-limiting.json)) |
| `health.service` (ping) | Se elimina; la salud del Worker no depende de Redis |

**Prohibido** (ya establecido): KV para sesiones o reservas de puestos (RF-054).

### D-MIG-05 — Destino de `apps/api`

| Opción | Cuándo |
| :-- | :-- |
| Eliminar al cierre de M8 | Si D-MIG-01 = A |
| Conservar como adaptador de desarrollo local de los paquetes compartidos | Si se quiere seguir usando Swagger/Jest/Redis-WSL en local |

Se difiere hasta M8, pero M1 diseña los paquetes de forma que ambas salidas sean posibles.

### D-MIG-06 — Presupuesto de rendimiento y coste por ruta

Un Worker migrado **no puede empeorar** la ruta. Criterio por defecto: p95 y tasa de error no peores que la línea base de NestJS (M0-07) más una tolerancia que el líder fija aquí. Los umbrales absolutos ya documentados se respetan (por ejemplo, catálogos p95 ≤ 50 ms, `RNF-REN-04`; propagación WebSocket p95 ≤ 1 s, `RNF-REN-07`).

### D-MIG-07 — Frontend: OpenNext frente a vinext

Ver §12. Recomendación: **mantener OpenNext** hasta cerrar M8; evaluar vinext como proyecto independiente.

### D-MIG-08 — Retiro de rutas sin consumidor

La auditoría de consumidores (M0-08) puede mostrar endpoints que ningún cliente usa. Opciones: migrar igual, o marcarlos *deprecated* y no migrarlos. Recomendación: **no migrar** endpoints sin consumidor ni requisito vigente; documentar la decisión por ruta en el Anexo A.

---

## 6. Arquitectura de transición

### 6.1 Núcleo de dominio portable

```mermaid
flowchart TB
  subgraph PKG["packages/ (TypeScript puro, sin Nest ni APIs de Node específicas)"]
    CK["core-kernel: errores, problem+json, paginación, If-Match, Actor, Clock, Ids"]
    DM["&lt;modulo&gt;-core: domain/ (políticas, máquinas de estado) + application/ (casos de uso) + infrastructure/ (repositorios Kysely)"]
    CT["contracts: DTOs, enums, Zod"]
    PORT["Puertos: DbPort, StoragePort, EventPort, ClockPort, SessionPort"]
  end

  subgraph NEST["apps/api (adaptador NestJS — transitorio)"]
    NC["Controladores + guards + filtros"]
  end

  subgraph WRK["infra/cloudflare/workers/&lt;modulo&gt; (adaptador Worker)"]
    WR["Router Hono + middleware (auth, RBAC, CSRF, errores)"]
  end

  NC --> DM
  WR --> DM
  DM --> CK
  DM --> CT
  DM --> PORT
  PORT -.implementa.-> HD["Hyperdrive + Neon"]
  PORT -.implementa.-> R2["R2 / Queues / KV / DO"]
  PORT -.implementa.-> NPG["pg directo (Nest en Container)"]
```

**Reglas del paquete de dominio:**

1. Cero imports de `@nestjs/*`, `ioredis`, `sharp`, `node:fs`, `node:net`. Sin `Buffer` salvo vía utilidades portables; sin decoradores.
2. **Aislamiento multi-modular:** prohibido importar desde otro `packages/<otro-modulo>-core`; la frontera modular se fuerza con `eslint` (`no-restricted-imports` / fronteras de workspace) en CI.
3. Los repositorios reciben una instancia `Kysely<Database>` (o un `DbPort` que la entrega), no `DatabaseService`.
4. Los casos de uso reciben un `Actor` ya resuelto (usuario, rol, alcance de facultad/laboratorio, `tenantId`), no leen cabeceras.
5. Los puertos tienen **pruebas de contrato** que se ejecutan contra cada implementación (Hyperdrive y `pg` directo) para garantizar el mismo aislamiento RLS (H-13).
6. Cada paquete se publica solo dentro del monorepo pnpm (`workspace:*`); no se versiona externamente.

**Estructura objetivo (por módulo):**

```text
packages/assets-core/
├── src/
│   ├── domain/            # asset-state-machine.ts, import-row-validation.ts (hoy en apps/api/src/modules/assets/domain)
│   ├── application/       # casos de uso: ListAssets, TransitionAssetState, RequestTransfer, ...
│   ├── infrastructure/    # kysely-assets.repository.ts (sin @Injectable)
│   ├── ports.ts           # DbPort, StoragePort, EventPort
│   └── index.ts
└── test/                  # pruebas de dominio y de contrato de puertos
```

Los *shims* de NestJS (`@Injectable` envolviendo el caso de uso) y de Hono (ruta + Zod) viven fuera del paquete.

### 6.2 Estructura de un Worker de dominio

```text
infra/cloudflare/workers/<modulo>/
├── src/
│   ├── index.ts            # export default { fetch } — crea la app con createDomainWorker()
│   ├── routes/             # una unidad por recurso (activos.ts, traslados.ts, ...)
│   └── bindings.ts         # tipado del Env
├── wrangler.jsonc
└── test/                   # pruebas con Miniflare / vitest-pool-workers
infra/cloudflare/shared/
├── domain-worker.ts        # factory: auth (SessionDO) + RBAC + CSRF + correlación + errores + OpenAPI
├── db-hyperdrive.ts        # DbPort sobre Hyperdrive (set_config local por transacción)
└── ...
```

`createDomainWorker()` centraliza lo que hoy se repite en cada `index.ts` (`authorizeRequest`, `handleWorkerError`, `problemJson`) y garantiza **el mismo formato de error y cabeceras que NestJS** (M1-04).

### 6.3 Propiedad de rutas y modos de corte

El Gateway deja de decidir por prefijo y consulta una **tabla de propiedad** versionada:

```text
KV  ROUTE_OWNERSHIP   (clave: "<METHOD> <patrón>", valor JSON)
{
  "owner": "assets",                // Worker destino cuando mode != nest
  "mode":  "nest|shadow|canary|worker",
  "canaryPercent": 10,              // solo en canary
  "since": "2026-12-20T15:00:00Z",
  "chg":   "CHG-00NN",
  "evidence": "docs/.../evidencias/O1-GET-activos.md"
}
```

```mermaid
stateDiagram-v2
  [*] --> nest
  nest --> shadow: Worker listo (solo GET/idempotentes)
  shadow --> nest: diff > umbral
  shadow --> canary: 0 diffs en N peticiones
  nest --> canary: escrituras (sin shadow), tras pruebas diferenciales
  canary --> nest: error/latencia fuera de umbral (reversión inmediata)
  canary --> worker: ventana de observación OK
  worker --> canary: regresión
  worker --> nest: incidente SEV1
  worker --> [*]: 14 días estables + retiro del manejador Nest
```

| Modo | Quién atiende al usuario | Qué más ocurre |
| :-- | :-- | :-- |
| `nest` (valor por defecto) | Container NestJS | Nada |
| `shadow` | Container NestJS | El Gateway reenvía **copia** de la petición al Worker de forma asíncrona (cola) y compara respuestas normalizadas. **Solo GET/HEAD idempotentes.** Las escrituras nunca se replican (doble escritura). |
| `canary` | Worker (N % de las peticiones, hash estable por sesión) o NestJS | Métricas separadas por ruta y por modo |
| `worker` | Worker | NestJS queda como *fallback* temporal (`X-Strangler-Unhandled`) |

**Reglas del Gateway:**

1. Decide el destino **antes de leer el cuerpo** (corrige H-08/G-05): sin `request.clone()` previo para cuerpos grandes.
2. Si `ROUTE_OWNERSHIP` no responde (fallo de KV), el modo por defecto es `nest`.
3. Cada petición lleva `X-Served-By: nest|worker:<modulo>` y `X-Route-Mode` para correlación.
4. Cambiar de modo es una **operación**, no un commit (P4); se ejecuta con el procedimiento del [Anexo D](ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md) y se registra.

### 6.4 Identidad y sesión

- **Estado actual:** NestJS crea la sesión en `login`; los Workers solo **validan** contra `SessionDO` (`authorizeRequest`).
- **Objetivo:** `SessionDO` es el único almacén. La creación (`login`, `jit`), revocación (`logout`) y recuperación de contraseña migran en **O6** (la más crítica; ver [Anexo B](ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md) §B-03/B-04).
- **Compatibilidad durante la convivencia:** la cookie `HttpOnly`, el token CSRF y el registro de sesión (`StoredSessionRecord`) **no cambian de formato**; un usuario puede ser atendido alternadamente por Nest y Worker sin re-login.
- **Contraseñas:** hash actual `scrypt$<sal>$<hash>`. Si el spike (S-2) demuestra que scrypt es inviable en Workers, se admite un segundo formato versionado (`pbkdf2$…`) con *rehash* transparente en el siguiente login correcto; no se fuerza reinicio de contraseñas.

### 6.5 Datos, RLS y migraciones

| Aspecto | Regla |
| :-- | :-- |
| Rol de conexión | `sgl_app`, sin superusuario y sin `BYPASSRLS` (ADR-004). Verificado en cada compuerta (Anexo C §C-4). |
| Acceso desde Workers | Hyperdrive; **todo** acceso dentro de transacción con `set_config('app.tenant_id', …, true)` (alcance de transacción), porque Hyperdrive agrupa conexiones y el estado de sesión no es fiable entre transacciones. |
| Acceso desde NestJS | Sin cambios (endpoint directo de Neon, sin `-pooler`). |
| Equivalencia | Prueba obligatoria: mismo escenario multi-tenant produce el mismo resultado por ambos caminos (H-13). |
| Migraciones | Solo **aditivas** durante la convivencia (columnas nulas/con *default*, tablas nuevas, índices). Eliminar o renombrar exige *expand → migrar lecturas/escrituras → contract* en tres despliegues, con ambos backends compatibles en cada paso. |
| Entornos de prueba | Ramas de Neon por ola (`paridad-O1`, …) con semilla determinista; datos **solo sintéticos** (ADR-004). |
| Bloqueos y concurrencia | Reservas de puestos (RF-054) y kardex requieren `SELECT … FOR UPDATE`/aislamiento adecuado dentro de una transacción; el spike S-5 valida que Hyperdrive lo soporta. |

### 6.6 Eventos y mensajería

Se conserva el **Transactional Outbox** (`eventos_dominio` + `outbox_despacho`) y las Queues existentes. El Worker que escribe un cambio de dominio inserta en el Outbox **en la misma transacción** (invariante ya vigente en NestJS). Los consumidores siguen siendo idempotentes (`idempotencia_operaciones`) con `msg.ack()` individual.

### 6.7 Archivos y binarios

- Evidencias, MSDS, dossiers, importaciones: **R2** con acceso por binding desde el Worker; se eliminan los saltos HTTP intermedios cuando el dueño del dato es el propio Worker.
- Importación por lote (RF-041) y dossier (RF-087): **Cloudflare Workflows** (ya existen `bulk-asset-import.workflow.ts` y `accreditation-dossier.workflow.ts`); el Worker de dominio solo encola y consulta estado.
- Imágenes del landing: ver B-06; requiere decisión sobre CHG-0010.
- Exportaciones (RF-035): *Web Streams* en bloques (ya implementado en `analytics` para un recurso; ampliar y verificar contra los recursos de NestJS).

### 6.8 Observabilidad

Reutiliza [`observability.ts`](../../../infra/cloudflare/shared/observability.ts) y Analytics Engine. Métricas mínimas **por ruta y por modo**: conteo, p50/p95/p99, 4xx/5xx, tasa de *fallback* a NestJS, `paridad_diff_total` (modo `shadow`), y *cold start* del Container. Alertas del Anexo D §D-6.

---

## 7. Estructura de trabajo (WBS) por fases

Convenciones: **Estado** inicial `⏸ Pendiente`. **DoD** = criterio de aceptación verificable. «Dueño» es un **rol**, no una persona, porque la asignación de módulos a integrantes sigue pendiente (`AGENTS.md` §1).

```mermaid
flowchart LR
  M0["M0 Gobernanza, línea base y spike"]
  M1["M1 Fundaciones compartidas"]
  O1["O1 Lecturas y público"]
  O2["O2 Escrituras simples"]
  D1{{"Compuerta de decisión CD-1"}}
  O3["O3 Flujos de estado"]
  O4["O4 Académico y analítica"]
  D2{{"Compuerta de decisión CD-2"}}
  O5["O5 Binarios y archivos"]
  O6["O6 Credenciales y sesión"]
  M7["M7 Frontend (carril paralelo)"]
  M8["M8 Retiro de NestJS y Redis"]

  M0 --> M1 --> O1 --> O2 --> D1 --> O3 --> O4 --> D2 --> O5 --> O6 --> M8
  M1 -.-> M7
  M7 -.-> M8
```

### Fase M0 — Gobernanza, línea base y *spike* técnico

**Objetivo:** decidir con evidencia antes de tocar tráfico. No cambia producción.

| ID | Tarea | Entregable / archivos | DoD | Dueño |
| :-- | :-- | :-- | :-- | :-- |
| M0-01 | Registrar el CHG (`ARCHITECTURE`, `C4`) de este plan y redactar **ADR-006** (estilo final) | `.change-management/changes/CHG-0012.md`, `docs/architecture/adr/ADR-006-arquitectura-multi-modular-workers-dominio.md` | ✅ Hecho (2026-12-13): `CHG-0012` `APPROVED` y `ADR-006` `ACEPTADO` | Líder |
| M0-02 | Cerrar D-MIG-01…D-MIG-08 | Sección §2.2 de `ADR-006` | ✅ Cerradas `D-MIG-01..04`, `07`, `08`; `D-MIG-05/06` parametrizadas a `M0-07`/`M8` | Líder |
| M0-03 | Convertir la medición del Anexo A en `scripts/cloud/paridad-rutas.mjs` y añadir el job en CI | `scripts/cloud/paridad-rutas.mjs`, `package.json` (`check:parity`), `.github/workflows/ci.yml` | ✅ Hecho (2026-12-13): 169/169 1:1 en verde y bloqueante ante deriva | Backend |
| M0-04 | Congelar el contrato: exportar OpenAPI de NestJS a un snapshot versionado y verificar cambios incompatibles en CI | `docs/api/openapi.v1.json`, `scripts/cloud/paridad-rutas.mjs --openapi`, `.github/workflows/ci.yml` | ✅ Hecho (2026-12-13): snapshot congelado (146 paths / 169 ops) | Backend |
| M0-05 | ***Spike* técnico** (timebox: 1 sprint). Preguntas S-1…S-7 (abajo). Resultado: veredicto por dependencia en el Anexo B | Informe en Anexo B §B-00; ramas descartables | Cada pregunta con veredicto *viable / viable con cambio / no viable* y evidencia (medición o log) | Backend + Infra |
| M0-06 | Entorno de paridad: rama Neon `paridad`, semilla determinista, Nest local o en staging **y** Worker (`wrangler dev` o staging) apuntando a la misma semilla | Script `scripts/cloud/entorno-paridad.mjs`, documento en `docs/deployment/` | Misma petición ejecutable contra ambos; datos 100 % sintéticos | Infra |
| M0-07 | Línea base de rendimiento y coste de NestJS (p50/p95/p99, errores, cold start de Container, coste mensual de Containers y Neon) con los k6 existentes | `tests/load/` + informe | Informe fechado y reproducible | Infra |
| M0-08 | Auditoría de consumidores: endpoint → cliente (adapters del frontend, agentes IoT, integraciones). Marcar rutas sin consumidor | Columna «Consumidor» en Anexo A; `routes-map.json` revisado **a mano** | Cada ruta con consumidor o marca `sin-consumidor` | Backend + Frontend |
| M0-09 | Definir la tabla de roles × operación a probar a partir de `matriz-rol-operacion.md` | Dataset de pruebas de autorización | Cubre los 6 roles + anónimo | QA |

> [!CAUTION]
> `routes-map.json` está normalizado a mano con el prefijo `/api/v1`. **No** regenerarlo con `extraer --merge`: reintroduce rutas crudas. Revisar a mano (M0-08).

**Preguntas del *spike* (M0-05):**

| ID | Pregunta | Cómo se mide |
| :-- | :-- | :-- |
| S-1 | ¿Un repositorio Kysely real (p. ej. `kysely-assets.repository.ts`) funciona en un Worker con `PostgresDialect` + Hyperdrive + `nodejs_compat`? | Un Worker de prueba ejecuta `ListAssets` contra la rama Neon y devuelve el mismo JSON que NestJS |
| S-2 | ¿`scrypt` de `node:crypto` está disponible en Workers y cuánto CPU consume por hash? Si no, ¿PBKDF2 con WebCrypto es aceptable? | Medición de ms de CPU por verificación y comportamiento ante el límite de CPU |
| S-3 | ¿Hono + Zod-OpenAPI cabe en el límite de tamaño de script con un módulo completo (p. ej. `assets` con 57 rutas)? | Tamaño comprimido del *bundle* frente al límite vigente en la documentación de Cloudflare |
| S-4 | ¿`SET LOCAL`/`set_config(...,true)` por transacción es suficiente y seguro bajo el *pooling* de Hyperdrive? | Prueba de aislamiento A/B con 100 transacciones intercaladas de dos tenants |
| S-5 | ¿`SELECT … FOR UPDATE` y bloqueos de fila en transacciones largas funcionan a través de Hyperdrive (reservas de puestos)? | Prueba de concurrencia con 50 reservas simultáneas al mismo puesto |
| S-6 | ¿Qué sustituye a `sharp` para el landing (Cloudflare Images / Image Transformations) y qué cambia en `landing-media.service.ts`? | Prototipo de redimensionado + decisión sobre CHG-0010 |
| S-7 | ¿Qué latencia añade Worker→Hyperdrive→Neon frente a Container→Neon directo, por tipo de consulta? | Mediciones p50/p95 con la misma consulta desde ambos caminos |

**Compuerta CM-0:** CHG aprobado, decisiones D-MIG-01…08 cerradas, spike con veredictos, línea base publicada.

---

> [!NOTE]
> **Estado de ejecución de `M0`/`M1` (2026-12-13, `CHG-0013`, [`TECHNICAL_RFC.md`](TECHNICAL_RFC.md)):** `M0-05` ejecutado en `workerd` local ([informe](evidencias/M0-05/INFORME_SPIKE_M0-05.md): `S-1`/`S-3`/`S-4`/`S-5` viables, `S-2` viable con reservas, `S-6` sin ejecutar, `S-7(a)` pendiente de Neon + Hyperdrive reales); `M0-06` en variante local (esquema aislado); `M0-07` línea base **local** ([`linea-base-nestjs.md`](../../deployment/linea-base-nestjs.md); sin coste ni *cold start*); `M0-08` estático con consumidores externos «sin confirmar» ([evidencia](evidencias/M0-08-consumidores.md)); `M0-09` dataset generado. `M1-01…M1-07` implementados y probados (`core-kernel`, `DbPort`, `createDomainWorker`, `ROUTE_OWNERSHIP` + `shadow`, *tracer bullet* `integrity`/`health`, rutas solo-Worker); `M1-08` (paneles) y la parte de plataforma de `M1-09` quedan **pendientes**. Ningún cambio mueve tráfico: la tabla de propiedad está **inactiva por defecto** (`ROUTE_OWNERSHIP_ENABLED`).

### Fase M1 — Fundaciones compartidas

**Objetivo:** construir el carril por el que pasarán las 135 rutas solo-NestJS (y la convergencia de las 34 existentes), y probarlo con un módulo pequeño de punta a punta.

| ID | Tarea | Entregable / archivos | DoD | Dueño |
| :-- | :-- | :-- | :-- | :-- |
| M1-01 | Crear `packages/core-kernel` y reglas ESLint de fronteras multi-modulares: errores de dominio, mapeo a *problem+json*, paginación, `If-Match`/versionado, tipos `Actor`/`TenantContext`, reloj e ids inyectables | `packages/core-kernel/`, `eslint.config.mjs` (reglas activas 2026-12-13) | Regla ESLint anti-cruces activa ✅; falta crear `packages/core-kernel/` con cobertura ≥ 70 % | Backend |
| M1-02 | Definir `DbPort` y dos implementaciones: Hyperdrive (Workers) y `pg` directo (Nest). Suite de **contrato de puertos** común | `packages/core-kernel/src/ports.ts`, `infra/cloudflare/shared/db-hyperdrive.ts`, `apps/api/src/infrastructure/database/` | La misma suite de RLS pasa en ambas implementaciones (H-13) | Backend + Infra |
| M1-03 | `createDomainWorker()` con Hono: autenticación (SessionDO), RBAC desde la matriz de roles, CSRF, correlación, límite de cuerpo, errores | `infra/cloudflare/shared/domain-worker.ts` | Un Worker de ejemplo responde igual que NestJS en 401/403/404/422 | Backend |
| M1-04 | **Paridad de formato de error y cabeceras** frente a los filtros/interceptores de NestJS (`apps/api/src/common/`) | Pruebas de contrato de error | Mismo cuerpo, código y cabeceras de seguridad en una muestra de errores | Backend |
| M1-05 | Tabla de propiedad de rutas (`ROUTE_OWNERSHIP` en KV) y lógica de modos en el Gateway; decide **antes** de leer el cuerpo; *default* `nest` | `edge-gateway/src/route-ownership.ts`, `scripts/cloud/ruta-modo.mjs` | Cambiar un modo no requiere *deploy*; fallo de KV ⇒ `nest`; prueba de que ninguna ruta cambia de destino al desplegar | Infra |
| M1-06 | Mecanismo `shadow`: réplica asíncrona (cola) de GET idempotentes, normalizador de respuestas, métrica `paridad_diff_total` | `edge-gateway/`, `infra/cloudflare/shared/diff-normalizer.ts` | Diferencias visibles en Analytics Engine; el usuario nunca recibe la respuesta del Worker en `shadow` | Infra |
| M1-07 | Resolver las 4 rutas solo-Worker (alinear al contrato de NestJS o eliminar) | `workers/assets`, `workers/analytics`, `workers/integrity` | Anexo A §A.4 vacío | Backend |
| M1-08 | Observabilidad por ruta y modo + alertas base (Anexo D §D-6) | Paneles y reglas | Se visualiza p95, 5xx y *fallback* por ruta | Infra |
| M1-09 | CI: `typecheck` de paquetes nuevos, `test:cloudflare`, contrato OpenAPI, `wrangler deploy --dry-run` por Worker, `paridad-rutas` | `.github/workflows/ci.yml` | Todo en verde en `dev`; el *default* `nest` garantiza que un *merge* no mueve tráfico (P4) | Infra |
| M1-10 | ***Tracer bullet*:** migrar de punta a punta `integrity` (`GET /integrity/audit-logs`, `/:id`) y `health` (`GET /api/v1/health/metrics`) con núcleo compartido, `shadow` y `canary` | `packages/integrity-core`, `workers/integrity` | **Primer endpoint que cumple la Definición de Migrado completa (§9)**; se documenta cada fricción hallada | Backend + QA |

**Compuerta CM-1:** el *tracer bullet* en modo `worker` sin regresión durante 7 días; reversión por KV ensayada con éxito; plantilla de módulo publicada.

---

### Fases O1–O6 — Olas de migración

Cada ola sigue el **mismo ciclo** por módulo y ruta (detalle en [Anexo D](ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md)):

1. Extraer el dominio del módulo a `packages/<modulo>-core` (si no se hizo).
2. Implementar el endpoint en el Worker sobre el núcleo.
3. Pruebas de contrato, diferenciales, de autorización y de aislamiento (Anexo C).
4. `shadow` (GET) → `canary` 1 % → 10 % → 50 % → 100 % (`worker`).
5. Registrar evidencia y cerrar la Definición de Migrado.

Los endpoints de cada ola, con su complejidad y notas, están enumerados en el [Anexo A](ANEXO_A_MATRIZ_PARIDAD_RUTAS.md).

#### Ola O1 — Lecturas, catálogos, públicos y salud (59 endpoints · 76 puntos)

**Por qué primero:** sin estado ni efectos secundarios, admiten `shadow` completo y validan toda la tubería con riesgo mínimo.

| ID | Tarea | DoD |
| :-- | :-- | :-- |
| O1-01 | `GET /public/activos/qr/:token`, `/public/estadisticas`, `/public/laboratorios` (anónimos; protegidos por WAF/rate limit del borde) | `shadow` sin diferencias; el DTO público no filtra campos internos (RF-047, RN-ACT-32..34) |
| O1-02 | Catálogos (`/catalogos/*`, `/configuracion/tipos-laboratorio`) con caché KV (TTL ≤ 60 s) | p95 ≤ 50 ms (`RNF-REN-04`); invalidación al escribir |
| O1-03 | Listados y detalles de solo lectura de assets, support, academic y analytics (los GET `S`/`M` del Anexo A) **reemplazando los `SELECT *` genéricos por los repositorios compartidos** | Mismos filtros, paginación y **alcance por facultad/laboratorio** que NestJS; cierra H-05 |
| O1-04 | `/auth/me`, `/auth/tenant`, `/health/*` | `/health/ready` no depende de Redis |
| O1-05 | `/dashboard/resumen` con KV (RF-033) | Mismos KPIs que NestJS; la ruta `/analytics/dashboard` desaparece |

**Compuerta CO-1:** 0 diferencias en `shadow` en ≥ N peticiones por ruta (N fijado en D-MIG-06); p95 y 5xx no peores que la línea base; pruebas de autorización y de aislamiento en verde.

#### Ola O2 — Escrituras simples de identidad y activos (24 endpoints · 48 puntos)

| ID | Tarea | DoD |
| :-- | :-- | :-- |
| O2-01 | Identidad: facultades, escuelas, laboratorios, responsables, usuarios (CRUD) | Reglas RN-SEG-24 (6 roles) y alcance intactos; auditoría inmutable escrita |
| O2-02 | Activos: alta/edición, ubicación, componentes, garantías, estaciones, licencias, topología, tipos de laboratorio | Validación Zod equivalente a `class-validator` (pruebas negativas, Anexo C §C-3); Outbox en la misma transacción |

Las escrituras **no** admiten `shadow`. Se prueban con el método diferencial de dos ramas Neon (Anexo C §C-2) y se promueven por `canary`.

**Compuerta CO-2 + CD-1 (decisión):** con datos reales de O1–O2 (latencia, coste, esfuerzo real por punto) el líder confirma continuar a O3 (opción A) o fijar el híbrido B (§13).

#### Ola O3 — Flujos con máquina de estados (34 endpoints · 122 puntos)

Traslados, bajas, préstamos, kits, inventario, patrimonio/MEF, kardex, incidencias (`REGISTRADA → … → CERRADA | CANCELADA`), mantenimiento, SST y metrología.

| ID | Tarea | DoD |
| :-- | :-- | :-- |
| O3-01 | Mover las máquinas de estado a `packages/*-core/domain` (ya hay `asset-state-machine.ts`; `policies.ts` en el Worker de `support` debe converger con la de NestJS) | **Una sola** implementación; pruebas de tabla de transiciones contra `modelos-estado.md` |
| O3-02 | `If-Match`/versionado optimista idéntico (`409`/`412`) | Pruebas de concurrencia |
| O3-03 | Outbox transaccional en cada transición | 0 eventos perdidos tras caída simulada |
| O3-04 | Eliminar las delegaciones `NOT_IMPLEMENTED_HERE` de `POST /incidencias` | Registro autenticado de incidencias en Worker |

#### Ola O4 — Académico y analítica (19 endpoints · 68 puntos)

Reservas y puestos (RF-054), sesiones, contingencias, Open Lab, calidad/acreditación, riesgos, TCO, anomalías.

| ID | Tarea | DoD |
| :-- | :-- | :-- |
| O4-01 | Reservas con bloqueo de concurrencia ACID en PostgreSQL (KV **prohibido**) | 50 reservas simultáneas al mismo puesto ⇒ exactamente 1 éxito |
| O4-02 | Cómputo analítico dentro de los límites de CPU/memoria; si no cabe, delegar a Workflow | Respuesta en el presupuesto de D-MIG-06 |
| O4-03 | Open Lab sobre `LabRoomDO` cuando aplique tiempo real (`RNF-REN-07`) | p95 de propagación ≤ 1 s |

**Compuerta CO-4 + CD-2 (decisión):** con O1–O4, el 58 % del backlog por *puntos* pasa a Workers (314 de 540; O5 y O6 suman los 226 restantes). Aquí se decide: continuar a O5/O6 (A) o **cerrar en híbrido B** (§13).

#### Ola O5 — Binarios, archivos, Workflows y streaming (25 endpoints · 180 puntos)

Importación por lote (RF-041), evidencias (R2), landing media (`sharp`), exportaciones (RF-035), reportes, dossier (RF-087), papeletas, paquete offline (RF-044), pasaporte digital, QR.

| ID | Tarea | DoD |
| :-- | :-- | :-- |
| O5-01 | Importación: `prevalidar` y `confirmar` por Workflow; sin leer el CSV completo en memoria | 1 000+ activos sin superar 128 MB; los 10 errores esperados de `activos_defectuosos.esperado.json` |
| O5-02 | Evidencias: subida/descarga por binding R2, validación MIME y tamaño (`RNF-SEG-04`), URLs firmadas | Bucket sin acceso público; aislamiento por `tenant_id` |
| O5-03 | Landing media: sustituir `sharp` según S-6 | Mismos *slots* y manifiesto `version: 2`; sin degradación visible |
| O5-04 | Exportaciones/reportes por *Web Streams*; 10 000 filas | Sin superar 128 MB |
| O5-05 | Paquete offline y sincronización por lote con resolución de conflictos idempotente | Sin duplicados al reintentar |

#### Ola O6 — Credenciales y sesión (8 endpoints · 46 puntos)

`/auth/login`, `/auth/logout`, `/auth/jit`, `/auth/recuperar-contrasena`, `/auth/restablecer-contrasena`, sincronización académica (RF-077) e ingesta IoT (`X-Telemetry-Token`).

| ID | Tarea | DoD |
| :-- | :-- | :-- |
| O6-01 | Login/logout sobre `SessionDO`, bloqueo por intentos (5 intentos / 15 min), caducidad por inactividad (30 min) y absoluta (60 min), según `session-store.service.ts` | Mismos tiempos; revocación < 1 s |
| O6-02 | Hash de contraseñas según veredicto S-2 con *rehash* transparente | Ningún usuario pierde acceso |
| O6-03 | Recuperación de contraseña: Turnstile + cola `notifications` | Correo real verificado (Fase D del plan de cierre) |
| O6-04 | JIT `@unsch.edu.pe` | Rechazo de dominios ajenos; sin elevar roles (`P-03 (b)`) |
| O6-05 | Ingesta IoT con token de máquina | Rate limit; sin fuga entre tenants |

**Es la ola de mayor riesgo de seguridad.** Exige revisión por pares y la skill `security-ciberseguridad-appsec`. Si D-MIG-01 = B, O6 se queda en el Container.

---

### Fase M7 — Frontend (carril paralelo)

Ver §12.

### Fase M8 — Retiro de NestJS y Redis

| ID | Tarea | DoD |
| :-- | :-- | :-- |
| M8-01 | Congelar NestJS (solo parches de seguridad) | Rama/etiqueta `nest-final` |
| M8-02 | 14 días con `ORIGIN_API_SERVICE` sin tráfico de negocio | Métrica `fallback_total{ruta}` = 0 sostenido |
| M8-03 | Reescribir `verify-cutover-readiness.mjs` para exigir **evidencia** (paridad, estabilidad), no existencia de archivos (H-15) | El script falla si falta evidencia |
| M8-04 | Apagar el Container y Redis; eliminar recursos (`ORIGIN_API_*`, `API_CONTAINER`, Redis) | Reversión documentada y ensayada **antes** de apagar |
| M8-05 | Retirar `apps/api` o dejarlo como adaptador local (D-MIG-05); limpiar CI/Dockerfiles | `pnpm build` y `pnpm test` en verde |
| M8-06 | ADR-006 `ACEPTADO`; ADR-002 `REEMPLAZADO`; actualizar documentación (§18) | Revisión del líder |
| M8-07 | Retrospectiva y registro de lecciones | Documento fechado |

---

## 8. Olas: resumen de volumen y orden

| Ola | Endpoints | Peso | Riesgo | Modos permitidos | Depende de |
| :-: | --: | --: | :-: | :-- | :-- |
| O1 | 59 | 76 | Bajo | `shadow` → `canary` → `worker` | CM-1 |
| O2 | 24 | 48 | Medio | `canary` → `worker` | CO-1 |
| O3 | 34 | 122 | Alto | `canary` → `worker` | CO-2/CD-1 |
| O4 | 19 | 68 | Alto | `canary` → `worker` | CO-3 |
| O5 | 25 | 180 | Muy alto | `canary` → `worker` | CO-4/CD-2 |
| O6 | 8 | 46 | Crítico | `canary` (1 %→100 % lento) | CO-5 |
| **Total** | **169** | **540** | | | |

(Detalle por ruta y su ola en el [Anexo A](ANEXO_A_MATRIZ_PARIDAD_RUTAS.md); los pesos incluyen las rutas con manejador parcial de Worker, que deben rehacerse sobre el núcleo.)

---

## 9. Definición de Migrado (DoD por endpoint)

Un endpoint se marca **Migrado** en el Anexo A solo si cumple **todo** lo siguiente:

| # | Criterio | Evidencia |
| :-: | :-- | :-- |
| 1 | Usa el núcleo de dominio compartido (no SQL propio en el Worker) | Revisión de código |
| 2 | Su contrato (ruta, método, esquema de petición/respuesta, códigos de error) coincide con el snapshot OpenAPI | Job de contrato en verde |
| 3 | Pasa la prueba **diferencial** Worker↔NestJS sobre la misma semilla (respuesta normalizada y, en escrituras, estado final de la BD) | Informe del Anexo C §C-2 |
| 4 | Pasa la **matriz de autorización** (6 roles + anónimo; permitido/prohibido según `matriz-rol-operacion.md`) | Informe C-3 |
| 5 | Pasa el **aislamiento multi-tenant** (tenant A no ve ni modifica datos de tenant B) y el alcance por facultad/laboratorio | Informe C-4 |
| 6 | Las escrituras insertan en el Outbox en la misma transacción y son idempotentes | Prueba C-6 |
| 7 | En GET: `shadow` con 0 diferencias en N peticiones; en escrituras: `canary` completo sin regresión | Panel de métricas |
| 8 | p95 y tasa de error no peores que la línea base (D-MIG-06) | Comparativa k6/panel |
| 9 | Observabilidad: correlación de extremo a extremo y métrica por ruta | Panel |
| 10 | Reversión por KV ensayada en staging | Registro del Anexo D |
| 11 | Documentación actualizada (`routes-map.json` a mano, matriz de roles, runbook) | Diff de documentos |
| 12 | Evidencia enlazada en el CHG de la ola | Enlace |

Una ola cierra cuando **todos** sus endpoints (salvo los marcados `sin-consumidor`) están Migrados y se cumple su compuerta.

---

## 10. Estrategia de pruebas (resumen)

Detalle completo en el [Anexo C](ANEXO_C_ESTRATEGIA_DE_PRUEBAS_Y_PARIDAD.md).

| Capa | Qué demuestra | Cuándo |
| :-- | :-- | :-- |
| C-1 Contrato OpenAPI | La forma de petición/respuesta no cambió | Cada PR |
| C-2 Diferencial Worker↔NestJS | Mismo comportamiento y mismo estado final de BD | Cada endpoint y cada PR de su módulo |
| C-3 Autorización por rol | Los 6 roles y el anónimo reciben lo mismo que en NestJS | Cada endpoint |
| C-4 Aislamiento multi-tenant/RLS | Sin fuga entre tenants ni entre laboratorios fuera de alcance | Cada endpoint + cada cambio de `DbPort` |
| C-5 *Shadow* en vivo | Equivalencia con tráfico real (solo GET) | Antes de `canary` |
| C-6 Outbox e idempotencia | 0 eventos perdidos; reintentos seguros | Escrituras |
| C-7 Carga y caos | Rendimiento y degradación elegante | Cada ola |
| C-8 E2E de flujos críticos | Los flujos de usuario siguen funcionando con cada modo | Cada cambio de modo |

---

## 11. Corte y reversión (resumen)

Detalle y comandos en el [Anexo D](ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md).

- **Reversión de tráfico:** cambiar el modo de la ruta a `nest` en KV. No requiere *deploy*; efecto en segundos. Objetivo de ensayo: ≤ 1 minuto.
- **Reversión de código:** `wrangler rollback`/versión anterior del Worker; el *default* `nest` protege mientras tanto.
- **Reversión de datos:** al compartir una única base y ser las migraciones aditivas, no hay divergencia de datos entre backends; la reversión de tráfico basta. Una migración destructiva queda **prohibida** durante la convivencia (P8).
- **Criterios de aborto automático/manual:** 5xx por encima de umbral, p95 fuera de presupuesto, `paridad_diff_total` > 0 en `shadow`, cualquier indicio de fuga entre tenants (SEV1 ⇒ todas las rutas a `nest`).

---

## 12. Frontend (carril paralelo M7)

| Tema | Estado | Plan |
| :-- | :-- | :-- |
| Despliegue actual | Next.js 15 + OpenNext en Worker `sgl-unsch-web-worker` (CHG-0004) | **Mantener** hasta cerrar M8 |
| vinext | Propuesto en `MIGRATION_ROADMAP.md` Fase 4; `scripts/check-vinext-compat.mjs` verifica imports incompatibles | No es requisito de esta migración. Evaluar como proyecto independiente tras M8 (D-MIG-07). Mezclar ambas migraciones multiplica el riesgo |
| Acoplamiento al backend | Adapters en `apps/web/src/modules/*/adapters` y `shared/api` | M7-01: centralizar `API_BASE` y eliminar rutas escritas a mano que no estén en el contrato; M7-02: pruebas E2E por modo de ruta; M7-03: verificar que no se dependa de cabeceras específicas de NestJS |
| Carga | `tests/load/` (k6) | Repetir con el frontend real contra el Gateway en cada ola |

---

## 13. Compuertas de decisión y criterios de detención

La migración se diseña para **poder detenerse** en un estado válido.

| Compuerta | Momento | Pregunta | Si «no continuar» |
| :-- | :-- | :-- | :-- |
| **CD-1** | Tras O2 | ¿El esfuerzo real por punto y los datos de latencia/coste justifican continuar? | Quedarse en **híbrido B′**: O1–O2 en Workers; resto en Container |
| **CD-2** | Tras O4 | ¿Compensa migrar binarios y credenciales (O5–O6), las partes más difíciles? | **Híbrido B**: O1–O4 en Workers (58 % del backlog por puntos, 314 de 540); Container solo para archivos pesados y credenciales |
| **CD-3** | Tras O6 | ¿Cumple el criterio de 14 días estables para apagar NestJS? | Mantener Container en reserva y repetir la ventana |

**Criterios de detención (cualquiera dispara revisión inmediata):**

1. Dos olas seguidas con más de 50 % de sobreesfuerzo respecto a los puntos estimados.
2. Una regresión de aislamiento multi-tenant en producción (SEV1).
3. p95 del Worker peor que el de NestJS en más de la tolerancia de D-MIG-06 tras dos intentos de optimización.
4. Costes de Cloudflare+Neon por encima del presupuesto aprobado por el líder.

**Qué significa quedarse en B:** el Gateway ya soporta convivencia indefinida; los documentos se actualizan para declarar el estilo como *«monolito modular + Workers de dominio por extracción progresiva»* —exactamente lo que ya dice ADR-002/ADR-004— con la tabla de propiedad como fuente de verdad de qué corre dónde.

---

## 14. Gestión de riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación | Disparador |
| :-- | :-- | :-: | :-: | :-- | :-- |
| R-01 | **Fuga entre tenants/laboratorios** por diferencia entre `set_config` de sesión (Nest) y de transacción (Worker) o por listados `SELECT *` sin alcance | Media | Crítico | Pruebas C-4 obligatorias; `DbPort` único con suite de contrato; eliminar `SELECT *` genéricos en O1-03; rol sin `BYPASSRLS` | Cualquier fallo C-4 |
| R-02 | **Deriva de contrato** entre Worker y NestJS | Alta (ya ocurre, H-06) | Alto | Núcleo compartido (D-MIG-02); diff OpenAPI en CI; M1-07 | `paridad-rutas` falla |
| R-03 | **Subestimar el esfuerzo** (474 puntos solo-NestJS / 540 totales) | Alta | Alto | Compuertas CD-1/CD-2; medir esfuerzo real por punto en O1; híbrido B como respaldo operativo | Sobreesfuerzo > 50 % |
| R-04 | `scrypt`/CPU inviable en Workers | Media | Alto | Spike S-2; formato de hash versionado con *rehash* transparente; o login en Container (B) | S-2 negativo |
| R-05 | `sharp` no disponible en Workers | Alta | Medio | S-6; Cloudflare Images (CHG-0010) o dejar el landing media en Container | CHG-0010 rechazado |
| R-06 | Límite de memoria/CPU (128 MB) en importaciones, exportaciones y analítica | Media | Alto | Workflows y *streams*; no leer archivos completos; pruebas de volumen en Anexo C §C-7 | OOM en prueba |
| R-07 | Un *merge* a `dev` mueve tráfico a producción (promoción automática `dev→main`) | Media | Crítico | Modo por defecto `nest` en KV; el cambio de modo es operativo y no vive en el repo (P4); prueba de que un *deploy* no altera el enrutamiento | Cambio de ruta tras *merge* |
| R-08 | **Doble escritura** al replicar escrituras en `shadow` | Baja si se respeta | Crítico | `shadow` prohibido para métodos no idempotentes; validado en el Gateway y por prueba | Petición mutante replicada |
| R-09 | Migraciones SQL incompatibles con uno de los dos backends | Media | Alto | Política *expand/contract* (P8); revisión de cada migración contra ambos; job que ejecuta la suite de ambos tras migrar | Fallo tras migración |
| R-10 | *Cold start* y latencia de Hyperdrive peores que Container→Neon | Media | Medio | S-7; M0-07; KV para catálogos; presupuesto D-MIG-06 | p95 fuera de presupuesto |
| R-11 | Doble mantenimiento mientras convivan Nest y Worker | Alta | Medio | Núcleo compartido reduce la duplicación al adaptador; congelar cambios funcionales en Nest durante la ola de su módulo (solo seguridad) | Cambios simultáneos |
| R-12 | **Sesiones rotas** durante la convivencia (formato o cookie distinto) | Baja | Alto | Mismo `StoredSessionRecord`, cookie y CSRF; prueba de alternancia Nest↔Worker sin re-login | Re-login inesperado |
| R-13 | Pérdida/duplicado de eventos (Outbox + Queues *at-least-once*) | Media | Alto | Outbox transaccional; consumidores idempotentes; prueba de caída (C-6) | Evento duplicado |
| R-14 | Coste recurrente de Containers + Workers + Neon fuera de presupuesto | Media | Medio | M0-07 mide; CD-1/CD-2; apagado del Container en M8 | Factura > presupuesto |
| R-15 | El equipo carece de velocidad documentada; plazos imposibles de comprometer | Alta | Medio | Medir en O1; replantear en CD-1; no prometer fechas antes | — |
| R-16 | Datos institucionales fuera de servidores UNSCH (Ley 29733) | Media | Alto | Ya señalado en ADR-004 §3 y B-8 del plan de cierre; en staging solo datos sintéticos | Decisión de OTIC |
| R-17 | Pruebas de Workers poco representativas (scripts Node) | Alta | Medio | Migrar a Vitest con pool de Workers o Miniflare; suite diferencial (Anexo C) | Defecto no detectado |

---

## 15. Gobernanza, ramas y revisión

| Tema | Regla |
| :-- | :-- |
| Registro de cambios | Cada **ola** tiene su CHG (`ARCHITECTURE`, `C4`) enlazado a este plan; este documento es el padre. Skill `change-governance`. |
| ADR | **ADR-006** (estilo final y decisiones D-MIG) y, si procede, un ADR por decisión técnica relevante (D-MIG-02, D-MIG-04). |
| Ramas | Se integra en `dev` (`AGENTS.md` §4). Ramas temporales `temp/*` solo para aislar el *spike* y se eliminan al terminar. Nadie hace *push* directo a `main`. |
| Seguridad del *default* | Ningún PR puede modificar `ROUTE_OWNERSHIP` de producción; el cambio de modo es una operación registrada (Anexo D §D-2). |
| Revisión | Todo PR de un Worker o de un paquete `*-core` requiere revisión por otro integrante; O6 exige además la revisión `security-ciberseguridad-appsec`. |
| Calidad por PR | `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` (cobertura API ≥ 70 %), `pnpm test:cloudflare`, `pnpm check:requirements`, contrato OpenAPI y `paridad-rutas`. |
| Datos | Solo sintéticos fuera de producción; sin secretos en el repositorio (`.dev.vars`/secretos de Cloudflare). |
| Documentos fuente | No se edita a mano `matriz-rf-arquitectura.md`; `routes-map.json` se mantiene a mano (M0-08). |
| Restricción de dependencias | Prohibido añadir dependencias Node-only a los paquetes `*-core` (regla ESLint propuesta en M1-01). |

**Roles (RACI por rol, no por persona):**

| Actividad | Líder | Backend | Infra | Frontend | QA |
| :-- | :-: | :-: | :-: | :-: | :-: |
| Aprobar CHG/ADR y compuertas | **A/R** | C | C | I | C |
| Núcleo de dominio y Workers | A | **R** | C | I | C |
| Gateway, KV, observabilidad, CI | A | C | **R** | I | C |
| Pruebas de paridad y aislamiento | A | R | C | I | **R** |
| Cambio de modo de una ruta | **A** | C | **R** | I | C |
| Carril de frontend | A | C | I | **R** | C |

*(R = responsable, A = aprobador, C = consultado, I = informado.)*

---

## 16. Métricas y tablero

| Métrica | Fórmula | Meta |
| :-- | :-- | :-- |
| Cobertura de ruta | rutas con manejador Worker ÷ 169 | 100 % (o las vigentes tras D-MIG-08) |
| **Paridad verificada** | rutas que cumplen la Definición de Migrado ÷ 169 | 100 % — **línea base: 0 %** |
| Tasa de *fallback* | peticiones que caen a NestJS ÷ total | 0 sostenido 14 días |
| Diferencias en `shadow` | `paridad_diff_total` | 0 |
| Latencia | p50/p95/p99 por ruta y modo | No peor que línea base (D-MIG-06) |
| Errores | 5xx por ruta y modo | No peor que línea base |
| Aislamiento | casos C-4 fallidos | 0 |
| Esfuerzo | puntos completados por sprint | Medido en O1 |
| Coste | USD/mes (Workers, Containers, Neon, R2) | Dentro del presupuesto del líder |
| Deuda | rutas solo-Worker, `SELECT *` genéricos, `NOT_IMPLEMENTED_HERE` | 0 |

---

## 17. Cronograma relativo y escenarios

El repositorio **no registra la velocidad del equipo**; por eso se expresan **secuencia, dependencias y escenarios ilustrativos**, no fechas comprometidas. La velocidad real se mide en O1 y se replantea en CD-1.

**Escenarios ilustrativos** (solo las olas O1–O6; M0, M1 y M8 aparte; rango **474–540 puntos** según cuánto se rehaga de las 34 rutas existentes en Cloudflare; sprint de 2 semanas):

| Velocidad supuesta (puntos/sprint) | Sprints de olas | Equivalente aproximado |
| --: | --: | :-- |
| 15 | ≈ 32–36 | ≈ 64–72 semanas |
| 25 | ≈ 19–22 | ≈ 38–44 semanas |
| 40 | ≈ 12–14 | ≈ 24–28 semanas |

**Carga fija añadida:** M0 (≈ 1–2 sprints, incluye el *spike*), M1 (≈ 2–3 sprints, incluye *tracer bullet*), M8 (≈ 1–2 sprints + 14 días de ventana estable). Estas cifras son una **estimación de orden de magnitud**, no un compromiso; sirven para decidir D-MIG-01.

**Camino crítico:** M0 → M1 → O1 → O2 → CD-1 → O3 → O4 → CD-2 → O5 → O6 → M8. Paralelizable: M7 (frontend), documentación y la preparación del dominio compartido del módulo siguiente mientras se cierra la ola vigente.

---

## 18. Documentación que se produce o se corrige

| Documento | Acción | Momento |
| :-- | :-- | :-- |
| `PLAN_IMPLEMENTACION_CLOUD_SERVERLESS.md` (IMP-14…17) | Anotar que «Hecho» significa esqueleto parcial y enlazar a este plan | **Ahora** (hecho junto con este documento) |
| `MIGRATION_ROADMAP.md` Fase 3 | Reemplazar el criterio vago por la Definición de Migrado (§9) | M0 |
| ADR-006 (nuevo) | Estilo final y decisiones D-MIG | M0 |
| ADR-002 | Marcar como reemplazado o vigente según D-MIG-01 | M8 (o CD-2) |
| `docs/architecture/04-backend.md`, `01-mapa-modular.md`, `02-dependencias.md`, `DOCUMENTACION_ARQUITECTURA_Y_RF.md`, `SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md` | Alinear a la topología real | Cierre de cada ola + M8 |
| `docs/deployment/cloudflare-staging.md` | Añadir ruta de entorno de paridad y comandos de modo | M0/M1 |
| `docs/api/openapi.v1.json` (nuevo) | Snapshot de contrato | M0-04 |
| `routes-map.json`, `matriz-rol-operacion.md` | Mantener a mano; reflejar propietario por ruta | Cada ola |
| `docs/CHANGELOG_INTERNO.md` y CHG | Evidencia por ola | Cada ola |
| Evidencias por endpoint | `docs/architecture/cloud-evolution/evidencias/<ola>/…` (plantilla en Anexo D §D-8) | Cada endpoint |

---

## 19. Preguntas abiertas para el líder

| ID | Pregunta | Necesaria para |
| :-- | :-- | :-- |
| Q-01 | ~~¿Destino final A (retiro total), B (híbrido) o C? (D-MIG-01)~~ **Definida (2026-12-13): Opción A — arquitectura multi-modular distribuida por olas** (pendiente formalizar en ADR-006 en M0-02) | M0-02 |
| Q-02 | ¿Cuál es el presupuesto mensual máximo de Cloudflare + Neon? | R-14, criterio de detención 4 |
| Q-03 | ¿Cuántas personas y qué velocidad (puntos o historias por sprint) tiene el equipo hasta IS-488 2026-II? | §17, CD-1 |
| Q-04 | ¿Se aprueba CHG-0010 (Cloudflare Images) o el landing media se queda en Container? | R-05, O5-03 |
| Q-05 | ¿Cuál es la tolerancia de rendimiento frente a NestJS (D-MIG-06)? | DoD criterio 8 |
| Q-06 | ¿Se retira `apps/api` o se conserva como adaptador local (D-MIG-05)? | M8-05 |
| Q-07 | ¿Quién es el responsable de cada módulo? (la asignación sigue pendiente en `AGENTS.md`) | RACI, calendario de olas |
| Q-08 | ¿Hay endpoints de NestJS sin consumidor que se puedan retirar (D-MIG-08)? | Reducción del backlog |
| Q-09 | ¿OTIC exige que los datos permanezcan en servidores UNSCH en producción (D-CF-03, Ley 29733)? | Viabilidad de A y B |

---

## 20. Referencias

- [`ADR-002`](../adr/ADR-002-estilo-arquitectonico.md), [`ADR-003`](../adr/ADR-003-persistencia-kysely-sql.md), [`ADR-004`](../adr/ADR-004-plataforma-cloudflare.md), [`ADR-005`](../adr/ADR-005-cicd-cloudflare-por-rama.md)
- [`ADR_CLOUD_EVOLUTION.md`](ADR_CLOUD_EVOLUTION.md), [`TARGET_ARCHITECTURE.md`](TARGET_ARCHITECTURE.md), [`MIGRATION_ROADMAP.md`](MIGRATION_ROADMAP.md), [`SCALABILITY_PLAN.md`](SCALABILITY_PLAN.md), [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md), [`DATA_ARCHITECTURE.md`](DATA_ARCHITECTURE.md), [`REALTIME_ARCHITECTURE.md`](REALTIME_ARCHITECTURE.md), [`CLOUDFLARE_COMPATIBILITY.md`](CLOUDFLARE_COMPATIBILITY.md)
- [`PLAN_IMPLEMENTACION_CLOUD_SERVERLESS.md`](PLAN_IMPLEMENTACION_CLOUD_SERVERLESS.md), [`../../plan/PLAN_CIERRE_PENDIENTES.md`](../../plan/PLAN_CIERRE_PENDIENTES.md)
- [`../../requirements/modelos-estado.md`](../../requirements/modelos-estado.md), [`../../requirements/matriz-rol-operacion.md`](../../requirements/matriz-rol-operacion.md)
- Código: [`edge-gateway`](../../../infra/cloudflare/edge-gateway/src/index.ts), [`workers/`](../../../infra/cloudflare/workers), [`shared/`](../../../infra/cloudflare/shared), [`apps/api/src/modules/`](../../../apps/api/src/modules), [`verify-cutover-readiness.mjs`](../../../scripts/verify-cutover-readiness.mjs)

---

## Historial del documento

| Versión | Fecha | Cambio | Autor |
| :-- | :-- | :-- | :-- |
| 1.0.0 | 2026-12-13 | Versión inicial: medición de línea base, decisiones, fases M0–M8, olas O1–O6, DoD, riesgos, gobernanza | agente |
