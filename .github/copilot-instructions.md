# GitHub Copilot & Codex Instructions — SGL-UNSCH

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Gestión de activos TI, instrumental, soporte, seguridad de laboratorio y continuidad académica · IS-488 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

Consulte las directivas maestras en [AGENTS.md](../AGENTS.md) y [CODEX.md](../CODEX.md), y las reglas anti-alucinación (roles, estados, Out-of-Scope) en [PLAN_MAESTRO.md](../docs/plan/PLAN_MAESTRO.md) §VI. Este repositorio **no** es el sistema escolar «Guamán Poma de Ayala».

## 1. Principios de Desarrollo, Arquitectura Multi-Modular (`ADR-006`) y Stack
- **Monorepo pnpm:** `packages/core-kernel`, `packages/<modulo>-core` (núcleos portables multi-modulares), `packages/contracts`, `infra/cloudflare/` (Edge Gateway + Workers de dominio + Workflows), `apps/web`, `apps/api` (origen NestJS transitorio *Strangler Fig*) y `database/`.
- **Frontend (`apps/web`):** Next.js 15 (App Router + OpenNext) + React 19 + TypeScript + PrimeReact 10.9.9 (modo styled, tema `unsch-lara.css`) + Tailwind 3.4.
  - Lógica por módulo en `apps/web/src/modules/<modulo>/`; compartido en `apps/web/src/shared/`.
  - Aplicar el protocolo [`.agents/skills/primereact-guardian/SKILL.md`](../.agents/skills/primereact-guardian/SKILL.md).
- **Backend Multi-Modular (`ADR-006` / `CHG-0012`):** cada dominio `M1–M6` se desacopla en `packages/<modulo>-core/` (TS puro + Kysely sobre `DbPort`, **sin imports cruzados entre dominios** ni dependencias Node/NestJS, forzado en `eslint.config.mjs`) y se despliega como Worker independiente en `infra/cloudflare/workers/<modulo>/` sobre **Neon PostgreSQL RLS** (vía Hyperdrive) y `SessionDO`. `apps/api` (NestJS 10) es solo respaldo transitorio hasta completar las olas `O1–O6` (`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`).
- **Contratos:** DTOs, enums y Zod compartidos solo en `packages/contracts/src/`; contrato HTTP congelado en `docs/api/openapi.v1.json`. **Base de datos:** migraciones SQL en `database/migrations/` (sin ORM).
- **Verificación:** `pnpm lint`, `pnpm typecheck`, `pnpm check:requirements`, `pnpm check:parity`, `pnpm test`, `pnpm test:cloudflare`, `pnpm test:piloto` y `pnpm build` sin errores.
- **GitFlow:** la rama activa de trabajo es `dev`. `main` es espejo de `dev`: el CI la promueve automáticamente tras cada push a `dev` en verde (AGENTS.md §4). Nunca hacer push directo a `main`.

## 2. Los 6 Módulos de Negocio
Requisitos canónicos: 89 fichas en `docs/fase de rfh/fichas_rf/` (`RF-001` a `RF-089`). MVP = 47 RF Esenciales.
1. **M1 Identidad, Seguridad y Estructura Organizacional** (`identity`): sesión, roles y ámbitos, facultades, escuelas, laboratorios, custodios.
2. **M2 Inventario y Activos TI** (`assets`): alta, código patrimonial, QR, ficha técnica, estados, búsqueda, carga masiva, traslados, bajas, conciliación MEF.
3. **M3 Soporte, Mantenimiento, Metrología y SST** (`support`): incidencias, triaje, diagnóstico, mantenimiento correctivo y preventivo, préstamo de instrumental, SST.
4. **M4 Analítica, Reportes y Calidad** (`analytics`): dashboard, historial del activo, mapa 2D, reportes, dossier SUNEDU / ICACIT.
5. **M5 Seguridad, Integridad y Observabilidad** (`integrity`, `health`): auditoría inmutable, idempotencia, concurrencia optimista, sondas de salud.
6. **M6 Gestión Académica de Laboratorios** (`academic`): grupos y puestos, asistencia, despacho de insumos, reservas, Open Lab.

No inventar roles ni estados: solo los de `PLAN_MAESTRO.md` §VI y `docs/requirements/modelos-estado.md`.

## 3. Catálogo de Skills en el Repositorio
El repositorio cuenta con 25 habilidades modulares ubicadas en `.agents/skills/` (y espejo en `.claude/skills/`). Al sugerir o implementar soluciones complejas, consulte:
- `make-rf`: Redacción y verificación de requisitos funcionales v2.0 (ISO 29148).
- `project-audit-status`: Medición de salud de proyecto 0-1000 y actualización de `PROJECT-HEALTH`.
- `primereact-guardian`: Protocolo estricto para componentes PrimeReact.
- `sdd-authoring`: Documentos de diseño de software (IEEE 1016).
- `security-ciberseguridad-appsec`: OWASP Top 10, sanitización, cookies HttpOnly, prevención SQLi/XSS.
- `director-de-arte` & `frontend-design`: Diseño visual de alta fidelidad, microinteracciones y layouts asimétricos Bento Box.
- `guia-lectura-proyecto`: Ruta de lectura obligatoria del repositorio.
