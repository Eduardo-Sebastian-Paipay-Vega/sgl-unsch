# Directivas de Proyecto para OpenAI Codex & Copilot (CODEX.md)

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Gestión de activos TI, instrumental, soporte, seguridad de laboratorio y continuidad académica · IS-488 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

Este archivo define las instrucciones operativas y de integración para **OpenAI Codex CLI (`codex`)**, **GitHub Copilot** y agentes basados en modelos OpenAI/Codex. Trabaja en sincronía estricta con [`AGENTS.md`](AGENTS.md).

> [!WARNING]
> Este repositorio **no** es el Sistema de Gestión Escolar «Guamán Poma de Ayala». No existen `frontend/`, `backend/`, squads ni RF de matrícula, notas o libretas.

---

## 1. Gobernanza, Arquitectura Multi-Modular y Módulos

Las políticas de negocio, los módulos M1–M6, la **arquitectura multi-modular distribuida (`ADR-006` / `CHG-0012`)**, GitFlow (`dev` → `main`) y las directivas de código están en [`AGENTS.md`](AGENTS.md). Roles (6, cerrados), estados canónicos, contratos y límites de alcance (Out-of-Scope) están en [`docs/plan/PLAN_MAESTRO.md`](docs/plan/PLAN_MAESTRO.md) §VI. Los requisitos canónicos son las 89 fichas de [`docs/fase de rfh/fichas_rf/`](docs/fase%20de%20rfh/fichas_rf/) (`RF-001` a `RF-089`). El único pendiente estructural de backend es la migración por olas hacia Workers de dominio en [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md).

> [!IMPORTANT]
> **Secuencia de Lectura Obligatoria:** Todo agente o subproceso de Codex debe consultar primero [`AGENTS.md`](AGENTS.md) §0 y [`.agents/rules/orden_lectura_obligatorio.md`](.agents/rules/orden_lectura_obligatorio.md) antes de proponer cambios o redactar código.

---

## 2. Invocación de Skills en OpenAI Codex CLI

Codex CLI soporta el estándar abierto **Agent Skills** (`SKILL.md`) ubicado en [`.agents/skills/`](.agents/skills/). En Codex, puedes invocar habilidades directamente usando el prefijo `$` o mediante selección automática de modelo:

```text
> $make-rf RF-042
> $primereact-guardian Corrige la tabla de inventario de activos
> $project-audit-status
> $sdd-authoring Diseña el módulo M3 de incidencias
> $plan-mode Analiza la conexión de la API a PostgreSQL
> $code-review
```

### Catálogo Completo de 25 Skills Disponibles para Codex

| Invocación Codex (`$`) | Skill | Ruta de Instrucciones | Propósito |
| :--- | :--- | :--- | :--- |
| `$make-rf` | `make-rf` | [`.agents/skills/make-rf/SKILL.md`](.agents/skills/make-rf/SKILL.md) | Redacción y linter de fichas de Requisitos Funcionales v2.0 (ISO 29148). |
| `$project-audit-status` | `project-audit-status` | [`.agents/skills/project-audit-status/SKILL.md`](.agents/skills/project-audit-status/SKILL.md) | Auditoría de avance (0-1000) y mantenimiento seguro de `PROJECT-HEALTH` en README. |
| `$primereact-guardian` | `primereact-guardian` | [`.agents/skills/primereact-guardian/SKILL.md`](.agents/skills/primereact-guardian/SKILL.md) | Protocolo estricto G0-G6 para UI en PrimeReact 10.9.9 (Lara Light Blue modificado). |
| `$sdd-authoring` | `sdd-authoring` | [`.agents/skills/sdd-authoring/SKILL.md`](.agents/skills/sdd-authoring/SKILL.md) | Redacción de Software Design Documents bajo norma IEEE 1016. |
| `$guia-lectura-proyecto` | `guia-lectura-proyecto` | [`.agents/skills/guia-lectura-proyecto/SKILL.md`](.agents/skills/guia-lectura-proyecto/SKILL.md) | Ruta canónica de 5 fases para lectura del proyecto sin extravío. |
| `$primeng` | `primeng` | [`.agents/skills/primeng/SKILL.md`](.agents/skills/primeng/SKILL.md) | Referencia de patrones de interacción y componentes (adaptados a React). |
| `$security-ciberseguridad-appsec` | `security-ciberseguridad-appsec` | [`.agents/skills/security-ciberseguridad-appsec/SKILL.md`](.agents/skills/security-ciberseguridad-appsec/SKILL.md) | OWASP Top 10, HttpOnly JWT cookies, RBAC estricto, sanitización XSS y SQLi. |
| `$director-de-arte` | `director-de-arte` | [`.agents/skills/director-de-arte/SKILL.md`](.agents/skills/director-de-arte/SKILL.md) | Directivas de UI/UX senior, layouts asimétricos Bento Box, microinteracciones. |
| `$vercel-react-best-practices` | `vercel-react-best-practices` | [`.agents/skills/vercel-react-best-practices/SKILL.md`](.agents/skills/vercel-react-best-practices/SKILL.md) | 58 reglas de optimización de rendimiento para Next.js y React 19. |
| `$frontend-design` | `frontend-design` | [`.agents/skills/frontend-design/SKILL.md`](.agents/skills/frontend-design/SKILL.md) | Diseño de interfaces de alta calidad, evitando estética genérica de IA. |
| `$emil-design-eng` | `emil-design-eng` | [`.agents/skills/emil-design-eng/SKILL.md`](.agents/skills/emil-design-eng/SKILL.md) | Detalles invisibles, pulido visual y artesanía de interfaces por Emil Kowalski. |
| `$web-animation-design` | `web-animation-design` | [`.agents/skills/web-animation-design/SKILL.md`](.agents/skills/web-animation-design/SKILL.md) | Animaciones con física natural, resortes y transiciones fluidas. |
| `$framer-motion` | `framer-motion` | [`.agents/skills/framer-motion/SKILL.md`](.agents/skills/framer-motion/SKILL.md) | Animaciones asimétricas y microinteracciones fluidas con Framer Motion. |
| `$shadcn-ui` | `shadcn-ui` | [`.agents/skills/shadcn-ui/SKILL.md`](.agents/skills/shadcn-ui/SKILL.md) | Componentes con código fuente en el proyecto (no paquetes cerrados), CVA y utilidades cn. |
| `$radix-ui` | `radix-ui` | [`.agents/skills/radix-ui/SKILL.md`](.agents/skills/radix-ui/SKILL.md) | Primitivas headless accesibles WAI-ARIA para navegación completa por teclado. |
| `$next-themes` | `next-themes` | [`.agents/skills/next-themes/SKILL.md`](.agents/skills/next-themes/SKILL.md) | Gestión de temas claro/oscuro sin parpadeo (FOUC) en Next.js. |
| `$baseline-ui` | `baseline-ui` | [`.agents/skills/baseline-ui/SKILL.md`](.agents/skills/baseline-ui/SKILL.md) | Detección de anti-patrones de layout y accesibilidad en Tailwind CSS. |
| `$plan-mode` | `plan-mode` | [`.agents/skills/plan-mode/SKILL.md`](.agents/skills/plan-mode/SKILL.md) | Modo planificación holística antes de implementar tareas no triviales. |
| `$code-review` | `code-review` | [`.agents/skills/code-review/SKILL.md`](.agents/skills/code-review/SKILL.md) | Revisión estructurada de pull requests y diffs. |
| `$agent-browser` | `agent-browser` | [`.agents/skills/agent-browser/SKILL.md`](.agents/skills/agent-browser/SKILL.md) | Automatización e inspección de navegador web. |
| `$ai-sdk` | `ai-sdk` | [`.agents/skills/ai-sdk/SKILL.md`](.agents/skills/ai-sdk/SKILL.md) | Integración con Vercel AI SDK, streaming y tool calling. |
| `$chat-sdk` | `chat-sdk` | [`.agents/skills/chat-sdk/SKILL.md`](.agents/skills/chat-sdk/SKILL.md) | Bots y adaptadores multi-plataforma de chat. |
| `$workflow` | `workflow` | [`.agents/skills/workflow/SKILL.md`](.agents/skills/workflow/SKILL.md) | Flujos de trabajo duraderos y orquestación con Workflow DevKit. |
| `$deploy-open-harness` | `deploy-open-harness` | [`.agents/skills/deploy-open-harness/SKILL.md`](.agents/skills/deploy-open-harness/SKILL.md) | Despliegue y configuración en Vercel. |
| `$remove-demo-limits` | `remove-demo-limits` | [`.agents/skills/remove-demo-limits/SKILL.md`](.agents/skills/remove-demo-limits/SKILL.md) | Remoción de límites y cuotas de demostración. |

---

## 3. Comandos de Validación Estándar para Codex

Codex debe verificar sus cambios antes de reportar una tarea como completada:

```bash
# Monorepo pnpm, desde la raíz (contracts -> api -> web + infra/cloudflare)
pnpm lint
pnpm typecheck
pnpm check:requirements
pnpm check:parity
pnpm test
pnpm test:cloudflare
pnpm test:piloto
pnpm build

# Un solo paquete
pnpm --filter @sgl-unsch/web build
pnpm --filter @sgl-unsch/api build

# Linter de Requisitos Funcionales
python -I .agents/skills/make-rf/scripts/lint_rf.py "docs/fase de rfh/fichas_rf/RF-NNN.md"

# Auditor PrimeReact
python -I .agents/skills/primereact-guardian/scripts/audit_primereact.py apps/web

# Auditoría de Madurez y Salud (0-1000)
python -I .agents/skills/project-audit-status/scripts/project_health.py --input evidence.json --readme README.md --report docs/project-health/ESTADO_PROYECTO.md
```
