# Regla de Navegación y Secuencia de Lectura Obligatoria

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Aplicable a:** desarrolladores, evaluadores y agentes de IA  
**Propósito:** evitar la desorientación documental y el desvío de alcance (*scope creep*).

> La secuencia canónica vigente está en `AGENTS.md` §0. Este archivo es un índice de compatibilidad y debe mantenerse alineado con esa ruta.

---

## 1. Directiva de navegación secuencial

Siga `AGENTS.md` §0: mapa/límites (`PLAN_MAESTRO.md` §VI); requisitos (89 fichas, `modelos-estado.md`, `conciliacion-conflictos.md`); arquitectura y plan; SDD/reglas; código. No use listas antiguas de módulos escolares ni matrices RF obsoletas. La matriz vigente es `docs/requirements/matriz-rf-arquitectura.md` v2.0 y se regenera con `node scripts/requirements/check-matriz.mjs`.

> [!IMPORTANT]
> Ningún desarrollador ni agente modifica código ni crea documentos sin haber consultado estas fases en orden.

```mermaid
graph TD
    F0["Fase 0: Reglas y fronteras<br>(AGENTS.md + PLAN_MAESTRO.md §VI)"] --> F1["Fase 1: Requisitos<br>(89 fichas RF + modelos de estado + conflictos)"]
    F1 --> F2["Fase 2: Arquitectura y plan<br>(docs/architecture + ADR + plan de implementación)"]
    F2 --> F3["Fase 3: Diseño de detalle<br>(reglas SDD + SDD del módulo)"]
    F3 --> F4["Fase 4: Código<br>(apps/web, apps/api, packages/contracts, database)"]
```

---

## 2. Ruta detallada

### Fase 0 — Reglas y límites del alcance
1. 📄 [`AGENTS.md`](../../AGENTS.md): contexto, módulos M1–M6, GitFlow (`dev` / `main`) y directivas de código.
2. 📄 [`docs/plan/PLAN_MAESTRO.md`](../../docs/plan/PLAN_MAESTRO.md) §VI: roles, estados canónicos, contratos de comunicación y la tabla **Out-of-Scope** (VI.4). El encabezado lista además las preguntas abiertas (PM-01 a PM-06).

### Fase 1 — Requisitos (qué hace el sistema)
3. 📄 [`docs/fase de rfh/fichas_rf/`](../../docs/fase%20de%20rfh/fichas_rf/): las **89 fichas RF v2.0** (`RF-001` a `RF-089`). Son la fuente canónica de nombre, prioridad (Esencial / Deseable / Opcional), módulo y caso de uso (`CU-…`).
4. 📄 [`docs/requirements/modelos-estado.md`](../../docs/requirements/modelos-estado.md): estados del activo (tres ejes), de la incidencia y del traslado. **Prevalece sobre cualquier ficha que lo contradiga.**
5. 📄 [`docs/requirements/conciliacion-conflictos.md`](../../docs/requirements/conciliacion-conflictos.md) y [`renumeracion-reglas.md`](../../docs/requirements/renumeracion-reglas.md): conflictos abiertos, preguntas P-01 a P-09 e identificadores `RN-*` renumerados.

> [!CAUTION]
> **No usar** [`docs/requirements/matriz-rf-arquitectura.md`](../../docs/requirements/matriz-rf-arquitectura.md) v1.0: desde RF-003 sus nombres no coinciden con las fichas.

### Fase 2 — Arquitectura y plan (cómo está construido)
6. 📄 [`docs/architecture/`](../../docs/architecture/) (`00` a `07`) y ADRs ([`ADR-001`](../../docs/architecture/adr/ADR-001-stack-visual-primereact-tailwind.md), [`ADR-004`](../../docs/architecture/adr/ADR-004-plataforma-cloudflare.md), **[`ADR-006`](../../docs/architecture/adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)**): **arquitectura multi-modular distribuida** (`packages/<modulo>-core` + Workers de dominio `infra/cloudflare/workers/<modulo>` + Cloudflare + Neon PostgreSQL RLS + `SessionDO`), Next.js 15 + PrimeReact 10.9.9, con `apps/api` (NestJS) únicamente como origen transitorio *Strangler Fig*.
7. 📄 [`docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md`](../../docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md), [`PLAN_CIERRE_F1_REQUISITOS.md`](../../docs/plan/PLAN_CIERRE_F1_REQUISITOS.md) y el plan activo de migración multi-modular [`docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](../../docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md).

### Fase 3 — Diseño de detalle (IEEE 1016)
8. 📄 [`.agents/rules/sdd_rules.md`](sdd_rules.md) y la skill [`sdd-authoring`](../skills/sdd-authoring/SKILL.md).
9. 📄 El SDD del módulo (M1–M6) cuando exista. Si no existe, se redacta antes de implementar lógica de negocio.

### Fase 4 — Código
10. 📄 Ubicar el código en su módulo respetando las fronteras multi-modulares (`ADR-006`):
    * Núcleos portables de dominio: `packages/core-kernel/` y `packages/<modulo>-core/` (**sin imports cruzados entre dominios** ni dependencias NestJS/Node).
    * Workers de dominio y Edge: `infra/cloudflare/workers/<modulo>/` (`identity`, `assets`, `support`, `analytics`, `integrity`, `academic`) e `infra/cloudflare/edge-gateway/`.
    * Frontend: `apps/web/src/modules/<modulo>/` (`identity`, `assets`, `support`, `academic`, `analytics`; `landing` para el sitio público). Las páginas de `apps/web/src/app/` solo orquestan rutas; lo compartido va en `apps/web/src/shared/`.
    * Backend transitorio (*Strangler Fig*): `apps/api/src/modules/<modulo>/`; transversal en `apps/api/src/common/`.
    * Contratos tipados: `packages/contracts/src/` y `docs/api/openapi.v1.json`. Base de datos: `database/migrations/` y `database/seeds/`.
11. 📄 Identidad visual: [`docs/design/IDENTIDAD_VISUAL.md`](../../docs/design/IDENTIDAD_VISUAL.md), implementada en `apps/web/tailwind.config.ts`, `apps/web/src/app/globals.css` y el tema `apps/web/src/shared/prime/theme/unsch-lara.css`. Su sección de escala CNEB no aplica a SGL.
12. 🛠️ Verificación desde la raíz del monorepo:
    * `pnpm lint` (ESLint 9 + fronteras multi-modulares), `pnpm typecheck`, `pnpm check:requirements`, `pnpm check:parity`, `pnpm test`, `pnpm test:cloudflare`, `pnpm test:piloto` y `pnpm build` sin errores.
    * En UI con PrimeReact: auditor de [`primereact-guardian`](../skills/primereact-guardian/SKILL.md) sobre `apps/web`.

---

## 3. Checklist rápido de prevención de extravío

Antes de dar por concluida una tarea:
- [ ] ¿El requisito que toqué está entre `RF-001` y `RF-089`, y usé el nombre de su **ficha**?
- [ ] ¿Verifiqué que no está en la tabla Out-of-Scope de `PLAN_MAESTRO.md` §VI.4?
- [ ] ¿Usé solo los roles y estados de `PLAN_MAESTRO.md` §VI y `modelos-estado.md`, sin inventar nuevos?
- [ ] ¿El código quedó en `apps/web/src/modules/<modulo>/`, `apps/api/src/modules/<modulo>/` o `packages/contracts/`?
- [ ] ¿Usé los tokens de `globals.css` / Tailwind / tema PrimeReact y no colores ad hoc?
- [ ] ¿Ejecuté `pnpm build` y `pnpm typecheck` sin errores?
