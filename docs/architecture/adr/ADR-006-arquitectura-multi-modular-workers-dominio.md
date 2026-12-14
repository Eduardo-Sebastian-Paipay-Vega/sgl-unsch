# ADR-006: Arquitectura Multi-Modular Distribuida en Workers de Dominio (Retiro Progresivo de NestJS y Redis)

**Estado:** ACEPTADO el 13-dic-2026 por instrucción explícita del líder del proyecto (`CHG-0012`).  
**Fecha:** 13 de diciembre de 2026  
**Decisores:** Líder de proyecto y arquitectura (aprueba) · Agente (redacta)  
**Reemplaza progresivamente a:** [`ADR-002`](ADR-002-estilo-arquitectonico.md) (monolito modular NestJS + Redis, que pasa a estado transitorio *Strangler Fig* hasta el cierre de la Fase M8).  
**Complementa y mantiene:** [`ADR-001`](ADR-001-stack-visual-primereact-tailwind.md) (PrimeReact + Tailwind), [`ADR-003`](ADR-003-persistencia-kysely-sql.md) (Kysely + SQL explícito), [`ADR-004`](ADR-004-plataforma-cloudflare.md) (Cloudflare + Neon PostgreSQL RLS) y [`ADR-005`](ADR-005-cicd-cloudflare-por-rama.md) (CI/CD por rama).  
**Plan de ejecución:** [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](../cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md) (`SGL-UNSCH-PLN-MIG-001`) y Anexos A–D.

---

## 1. Contexto

El sistema SGL-UNSCH opera actualmente como un **híbrido *Strangler Fig*** sobre Cloudflare (`edge-gateway`) y NestJS (`apps/api`). La auditoría de código del 2026-12-13 ([Anexo A](../cloud-evolution/ANEXO_A_MATRIZ_PARIDAD_RUTAS.md)) demostró que:

1. De los **169 endpoints** HTTP de NestJS, **32** (`18,9 %`) tienen manejador homónimo en un Worker de dominio y **2** (`1,2 %`, lectura pública de `landing-media`) se sirven directo desde R2 en `edge-gateway`. Los **135** restantes (`79,9 %`) viven solo en NestJS.
2. **19** de esos 32 manejadores usan consultas SQL directas simplificadas (16 listados `SELECT * … LIMIT` sin filtros ni alcance por laboratorio y 3 catálogos globales), y **0** cuentan con prueba de paridad diferencial Worker↔NestJS.
3. Los documentos de contexto del repositorio seguían presentando el monolito NestJS + Redis como estilo definitivo o con afirmaciones obsoletas (p. ej. 4 roles en vez de 6).

Por decisión del líder del proyecto (`CHG-0012`), se adopta formalmente una **arquitectura multi-modular distribuida por dominios** como arquitectura única y definitiva del sistema, de modo que **el único pendiente estructural pase a ser la ejecución ordenada de la migración por olas**.

---

## 2. Decisión arquitectónica

### 2.1 Topología multi-modular estricta (M1–M6)

Cada uno de los 6 dominios canónicos del sistema (`M1 identity`, `M2 assets`, `M3 support`, `M4 analytics`, `M5 integrity` —incluyendo `health`—, `M6 academic`) se desacopla en tres capas claras:

1. **Núcleo de dominio portable (`packages/<modulo>-core/`):**
   - Contiene `domain/` (políticas, invariantes y máquinas de estado), `application/` (casos de uso puros que reciben un `Actor` resuelto) e `infrastructure/` (repositorios Kysely sobre `DbPort` y puertos de infraestructura).
   - Se apoya únicamente en `packages/contracts/` (DTOs, enums, esquemas Zod) y `packages/core-kernel/` (errores RFC 9457, paginación, `If-Match`, `Actor`, puertos).
   - **Frontera multi-modular inquebrantable:** prohibido importar entre paquetes `packages/<otro-modulo>-core`, prohibido importar `@nestjs/*`, `ioredis`, `sharp`, `express`, `node:fs`, `node:net` o código de `apps/*`. Esta frontera se exige automáticamente con ESLint en CI.
   - La comunicación inter-módulo se realiza exclusivamente mediante contratos públicos en `packages/contracts` o eventos de dominio vía **Transactional Outbox** (`eventos_dominio` + `outbox_despacho`) + **Cloudflare Queues**.
2. **Adaptador Worker independiente (`infra/cloudflare/workers/<modulo>/`):**
   - Router tipado (`Hono + @hono/zod-openapi`, pendiente de validar tamaño de *bundle* en el *spike* `S-3`) construido sobre `createDomainWorker()`, que centraliza autenticación (`SessionDO`), RBAC de los **6 roles canónicos** (`matriz-rol-operacion.md`), CSRF, correlación y errores RFC 9457.
   - Acceso a PostgreSQL (Neon) vía **Hyperdrive** con aislamiento RLS por transacción (`set_config(..., true)`).
3. **Adaptador NestJS transitorio (`apps/api/src/modules/<modulo>/`):**
   - Actúa únicamente como origen de respaldo (*Strangler Fig*) mientras cada ola `O1–O6` completa su paridad. Queda prohibido añadir lógica nueva acoplada a NestJS o Redis fuera de núcleos portables.

### 2.2 Consolidación de decisiones `D-MIG-01` a `D-MIG-08`

| ID | Decisión cerrada / estado | Detalle |
| :--- | :--- | :--- |
| **D-MIG-01** | **Opción A — Retiro total en arquitectura multi-modular distribuida** | Migrar M1–M6 a Workers independientes por olas `O1–O6` hasta apagar NestJS y Redis en `M8`. Las compuertas `CD-1` (tras `O2`) y `CD-2` (tras `O4`) se conservan como control operativo de riesgo/coste. |
| **D-MIG-02** | **Núcleo de dominio portable compartido (`packages/<modulo>-core`)** | NestJS y Workers comparten la misma lógica y repositorios Kysely; se prohíbe reescribir SQL ad hoc en Workers. |
| **D-MIG-03** | **Router tipado `Hono + @hono/zod-openapi`** | Reemplaza cadenas `if`/regex y genera OpenAPI desde Zod para compararlo contra el snapshot `docs/api/openapi.v1.json` (sujeto a tamaño de *bundle* en `S-3`). |
| **D-MIG-04** | **Sustitución completa de Redis (cierra `D-CF-01`)** | Sesiones y bloqueo de intentos → `SessionDO`; idempotencia → tabla `idempotencia_operaciones` en PostgreSQL (o DO); caché de catálogos → Workers KV (`TTL ≤ 60 s`); *rate limit* → WAF + Rate Limiting en el borde; se elimina ping Redis de `/health/ready`. |
| **D-MIG-05** | **Destino de `apps/api` (diferida a `M8`)** | Al cierre de `M8`, eliminar `apps/api` o conservarlo únicamente como adaptador de desarrollo local sobre `packages/*-core`. |
| **D-MIG-06** | **Presupuesto de rendimiento y coste** | Un Worker migrado no puede empeorar `p95` ni la tasa de error respecto a la línea base de NestJS (`M0-07`) y respeta los RNF vigentes (`p95 ≤ 50 ms` catálogos, `≤ 1 s` WebSocket). |
| **D-MIG-07** | **Frontend en OpenNext hasta cerrar `M8`** | `apps/web` permanece en Next.js 15 + OpenNext (`sgl-unsch-web-worker`); evaluar `vinext` solo tras cerrar `M8`. |
| **D-MIG-08** | **Retiro de rutas sin consumidor** | Las rutas de NestJS sin consumidor ni requisito vigente tras la auditoría `M0-08` se marcan *deprecated* y no se migran. |

### 2.3 Enrutamiento seguro en Edge Gateway

- El `edge-gateway` migra de reglas por prefijo a una tabla de propiedad `ROUTE_OWNERSHIP` en KV (`<METHOD> <patrón> → { owner, mode }`) con modos `nest` (valor por defecto), `shadow` (solo `GET`/`HEAD`), `canary` y `worker`.
- Dado que todo push a `dev` en verde promueve automáticamente a `main` (`AGENTS.md` §4), **ningún commit mueve tráfico**: el cambio de modo es una operación auditada y reversible en segundos sin redeploy.

---

## 3. Consecuencias

* **Positivas:**
  * Elimina la ambigüedad entre documentos antiguos (monolito definitivo) y la evolución real hacia Cloudflare Workers.
  * Garantiza paridad funcional y aislamiento multi-tenant desde el diseño (código único en `packages/*-core`, snapshot `docs/api/openapi.v1.json`, verificador `pnpm check:parity` y reglas ESLint de fronteras).
  * Deja las reglas, contratos y arquitectura listos para que el único pendiente operativo sea ejecutar `M0-05` (*spike*) y migrar por olas (`M1` → `O1–O6` → `M8`).
* **Riesgos y mitigaciones:**
  * *Incompatibilidades Node → Workers* (`scrypt`, `sharp`, Kysely sobre Hyperdrive, límites de CPU/memoria de 128 MB): se validan en el *spike* `M0-05` antes de abrir las olas ([Anexo B](../cloud-evolution/ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md)).
  * *Regresiones o fugas multi-tenant*: mitigadas con pruebas diferenciales, matriz de 7 actores y pruebas de aislamiento `C-4` ([Anexo C](../cloud-evolution/ANEXO_C_ESTRATEGIA_DE_PRUEBAS_Y_PARIDAD.md)) más reversión instantánea por KV ([Anexo D](../cloud-evolution/ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md)).
