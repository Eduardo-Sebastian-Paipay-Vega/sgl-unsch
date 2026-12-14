# Directivas de Proyecto para Claude Code (`CLAUDE.md`)

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Gestión de activos TI, instrumental, soporte, seguridad de laboratorio y continuidad académica · IS-488 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

Este archivo sincroniza a **Claude Code** con [`AGENTS.md`](AGENTS.md) y [`GEMINI.md`](GEMINI.md).

> [!WARNING]
> Este repositorio **no** es el Sistema de Gestión Escolar «Guamán Poma de Ayala». No existen `frontend/`, `backend/`, squads ni RF de matrícula, notas o libretas.

---

## 1. Arquitectura Oficial Vigente (`ADR-006` / `CHG-0012`)

- **Estilo:** **Arquitectura multi-modular distribuida por dominios** (`M1 identity`, `M2 assets`, `M3 support`, `M4 analytics`, `M5 integrity` + `health`, `M6 academic`) sobre **Cloudflare + Neon PostgreSQL RLS** ([`ADR-004`](docs/architecture/adr/ADR-004-plataforma-cloudflare.md), [`ADR-006`](docs/architecture/adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)).
- **Núcleos portables (`packages/<modulo>-core/`, `packages/core-kernel/`):** lógica de dominio y repositorios Kysely sobre puertos, **sin imports cruzados entre módulos `*-core`** ni dependencias Node-only/NestJS (forzado por ESLint en [`eslint.config.mjs`](eslint.config.mjs)).
- **Runtime objetivo:** `infra/cloudflare/edge-gateway/` + 6 Workers de dominio en `infra/cloudflare/workers/<modulo>/` + Workflows/Queues/R2/`SessionDO`/`LabRoomDO` + frontend Next.js 15 OpenNext (`apps/web`).
- **Origen transitorio:** `apps/api` (NestJS 10) opera únicamente como respaldo *Strangler Fig* hasta completar las olas `O1–O6` y su retiro en `M8` ([`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)). Prohibido añadir lógica nueva acoplada a NestJS o Redis fuera de núcleos portables.
- **Invariantes funcionales:** 89 fichas RF (`docs/fase de rfh/fichas_rf/`), 6 roles cerrados (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`) y estados de [`docs/requirements/modelos-estado.md`](docs/requirements/modelos-estado.md).

---

## 2. Skills y Comandos de Verificación

Las 25 skills del proyecto están en `.claude/skills/` (espejo en `.agents/skills/`). Antes de cerrar cualquier cambio, verificar desde la raíz:

```bash
pnpm lint
pnpm typecheck
pnpm check:requirements
pnpm check:parity
pnpm test
pnpm test:cloudflare
pnpm test:piloto
pnpm build
node .claude/skills/change-governance/scripts/change-registry.mjs validate --strict
```
