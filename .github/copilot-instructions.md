# GitHub Copilot & Codex Instructions — SGL-UNSCH

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Gestión de activos TI, instrumental, soporte, seguridad de laboratorio y continuidad académica · IS-488 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

Consulte las directivas maestras en [AGENTS.md](../AGENTS.md) y [CODEX.md](../CODEX.md), y las reglas anti-alucinación (roles, estados, Out-of-Scope) en [PLAN_MAESTRO.md](../docs/plan/PLAN_MAESTRO.md) §VI. Este repositorio **no** es el sistema escolar «Guamán Poma de Ayala».

## 1. Principios de Desarrollo y Stack
- **Monorepo pnpm:** `apps/web`, `apps/api`, `packages/contracts`, `database/`.
- **Frontend (`apps/web`):** Next.js 15 (App Router) + React 19 + TypeScript + PrimeReact 10.9.9 (modo styled, tema `unsch-lara.css`) + Tailwind 3.4.
  - Lógica por módulo en `apps/web/src/modules/<modulo>/`; compartido en `apps/web/src/shared/`.
  - Aplicar el protocolo [`.agents/skills/primereact-guardian/SKILL.md`](../.agents/skills/primereact-guardian/SKILL.md).
- **Backend (`apps/api`):** NestJS 10 (monolito modular) + TypeScript; un módulo por dominio en `apps/api/src/modules/<modulo>/`. PostgreSQL 16 y Redis 7 (aún sin conectar).
- **Contratos:** DTOs y enums compartidos solo en `packages/contracts/src/`. **Base de datos:** migraciones SQL en `database/migrations/`.
- **Verificación:** `pnpm build` y `pnpm typecheck` sin errores. `pnpm lint` es un `echo` hasta la tarea F2-03.
- **GitFlow:** la rama activa de trabajo es `dev`. `main` es espejo de `dev`: el CI la promueve automáticamente tras cada push a `dev` en verde (AGENTS.md §4).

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
