# Directivas de Proyecto para Google Antigravity & Gemini (GEMINI.md)

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Gestión de activos TI, instrumental, soporte, seguridad de laboratorio y continuidad académica · IS-488 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

Este archivo define las directivas maestras para **Google Antigravity (Antigravity IDE, Antigravity 2.0 y Antigravity CLI `agy`)** y agentes basados en el ecosistema Gemini. Trabaja en sincronía estricta con [`AGENTS.md`](AGENTS.md).

> [!WARNING]
> Este repositorio **no** es el Sistema de Gestión Escolar «Guamán Poma de Ayala». No existen `frontend/`, `backend/`, squads ni RF de matrícula, notas o libretas.

---

## 1. Reglas Maestras y Gobernanza Unificada

Las políticas de negocio, los módulos M1–M6, la **arquitectura multi-modular distribuida (`ADR-006` / `CHG-0012`)**, GitFlow (`dev` → `main` automático) y las directivas de código están en [`AGENTS.md`](AGENTS.md). Roles (6, cerrados), estados canónicos, contratos y límites de alcance (Out-of-Scope) están en [`docs/plan/PLAN_MAESTRO.md`](docs/plan/PLAN_MAESTRO.md) §VI. Los requisitos canónicos son las 89 fichas de [`docs/fase de rfh/fichas_rf/`](docs/fase%20de%20rfh/fichas_rf/) (`RF-001` a `RF-089`). El plan activo de migración hacia Workers de dominio por olas (`M0` → `M1` → `O1–O6` → `M8`) reside en [`docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md).

> [!IMPORTANT]
> **Secuencia de Lectura Obligatoria:** Todo agente debe consultar primero [`AGENTS.md`](AGENTS.md) §0 y [`.agents/rules/orden_lectura_obligatorio.md`](.agents/rules/orden_lectura_obligatorio.md) antes de proponer cambios o redactar código.

---

## 2. Sistema de Personalizaciones en Antigravity

Antigravity opera bajo descubrimiento jerárquico y divulgación progresiva (*progressive disclosure*):

* **Raíz de personalizaciones del proyecto:** `.agents/`
* **Catálogo de Skills:** `.agents/skills/` y registro explícito en [`.agents/skills.json`](.agents/skills.json).
* **Reglas jerárquicas:** `GEMINI.md`, `AGENTS.md`, y archivos en `.agents/rules/` (`orden_lectura_obligatorio.md`, `sdd_rules.md`).
* **Interoperabilidad:** Coexiste pacíficamente con `.claude/skills/` sin interferencias ni duplicidad destructiva.

---

## 3. Catálogo de Skills Disponibles en Antigravity

A continuación se listan las 25 habilidades modulares configuradas para activación bajo demanda:

### A. Skills Específicas del Proyecto UNSCH

| Comando / Atajo | Skill | Ruta de Instrucciones | Propósito |
| :--- | :--- | :--- | :--- |
| `/make-rf` | `make-rf` | [`.agents/skills/make-rf/SKILL.md`](.agents/skills/make-rf/SKILL.md) | Redacción y linter de fichas de Requisitos Funcionales v2.0 (ISO 29148). |
| `/project-audit-status` | `project-audit-status` | [`.agents/skills/project-audit-status/SKILL.md`](.agents/skills/project-audit-status/SKILL.md) | Auditoría de avance (0-1000) y mantenimiento seguro de `PROJECT-HEALTH` en README. |
| `/primereact-guardian` | `primereact-guardian` | [`.agents/skills/primereact-guardian/SKILL.md`](.agents/skills/primereact-guardian/SKILL.md) | Protocolo estricto G0-G6 para UI en PrimeReact 10.9.9 (Lara Light Blue modificado). |
| `/sdd` | `sdd-authoring` | [`.agents/skills/sdd-authoring/SKILL.md`](.agents/skills/sdd-authoring/SKILL.md) | Redacción de Software Design Documents bajo norma IEEE 1016. |
| `/navegacion` | `guia-lectura-proyecto` | [`.agents/skills/guia-lectura-proyecto/SKILL.md`](.agents/skills/guia-lectura-proyecto/SKILL.md) | Ruta canónica de 5 fases para lectura del proyecto sin extravío. |
| `/primeng` | `primeng` | [`.agents/skills/primeng/SKILL.md`](.agents/skills/primeng/SKILL.md) | Referencia de patrones de interacción y componentes (adaptados a React). |

### B. Skills de Ingeniería Frontend y Optimización (Vercel Labs / Open Agents)

| Skill | Ubicación | Propósito |
| :--- | :--- | :--- |
| `vercel-react-best-practices` | [`.agents/skills/vercel-react-best-practices/SKILL.md`](.agents/skills/vercel-react-best-practices/SKILL.md) | 58 reglas de optimización de rendimiento para Next.js y React 19. |
| `frontend-design` | [`.agents/skills/frontend-design/SKILL.md`](.agents/skills/frontend-design/SKILL.md) | Diseño de interfaces de alta calidad, evitando estética genérica de IA. |
| `emil-design-eng` | [`.agents/skills/emil-design-eng/SKILL.md`](.agents/skills/emil-design-eng/SKILL.md) | Detalles invisibles, pulido visual y artesanía de interfaces por Emil Kowalski. |
| `web-animation-design` | [`.agents/skills/web-animation-design/SKILL.md`](.agents/skills/web-animation-design/SKILL.md) | Animaciones con física natural, resortes y transiciones fluidas. |
| `baseline-ui` | [`.agents/skills/baseline-ui/SKILL.md`](.agents/skills/baseline-ui/SKILL.md) | Detección de anti-patrones de layout y accesibilidad en Tailwind CSS. |
| `plan-mode` | [`.agents/skills/plan-mode/SKILL.md`](.agents/skills/plan-mode/SKILL.md) | Modo planificación holística antes de implementar tareas no triviales. |
| `code-review` | [`.agents/skills/code-review/SKILL.md`](.agents/skills/code-review/SKILL.md) | Revisión estructurada de pull requests y diffs. |
| `agent-browser` | [`.agents/skills/agent-browser/SKILL.md`](.agents/skills/agent-browser/SKILL.md) | Automatización e inspección de navegador web. |
| `ai-sdk` | [`.agents/skills/ai-sdk/SKILL.md`](.agents/skills/ai-sdk/SKILL.md) | Integración con Vercel AI SDK, streaming y tool calling. |
| `chat-sdk` | [`.agents/skills/chat-sdk/SKILL.md`](.agents/skills/chat-sdk/SKILL.md) | Bots y adaptadores multi-plataforma de chat. |
| `workflow` | [`.agents/skills/workflow/SKILL.md`](.agents/skills/workflow/SKILL.md) | Flujos de trabajo duraderos y orquestación con Workflow DevKit. |
| `deploy-open-harness` | [`.agents/skills/deploy-open-harness/SKILL.md`](.agents/skills/deploy-open-harness/SKILL.md) | Despliegue y configuración en Vercel. |
| `remove-demo-limits` | [`.agents/skills/remove-demo-limits/SKILL.md`](.agents/skills/remove-demo-limits/SKILL.md) | Remoción de límites y cuotas de demostración. |

### C. Skills de Seguridad y Diseño UI/UX de Alta Gama

| Skill | Ubicación | Propósito |
| :--- | :--- | :--- |
| `security-ciberseguridad-appsec` | [`.agents/skills/security-ciberseguridad-appsec/SKILL.md`](.agents/skills/security-ciberseguridad-appsec/SKILL.md) | OWASP Top 10, HttpOnly JWT cookies, RBAC, Zod, sanitización XSS y SQLi. |
| `director-de-arte` | [`.agents/skills/director-de-arte/SKILL.md`](.agents/skills/director-de-arte/SKILL.md) | Layouts asimétricos Bento Box, tipografía editorial y microinteracciones senior. |
| `framer-motion` | [`.agents/skills/framer-motion/SKILL.md`](.agents/skills/framer-motion/SKILL.md) | Microinteracciones táctiles y físicas con Framer Motion / Motion. |
| `shadcn-ui` | [`.agents/skills/shadcn-ui/SKILL.md`](.agents/skills/shadcn-ui/SKILL.md) | Componentes de código abierto en el proyecto, utilidades `cn` y CVA. |
| `radix-ui` | [`.agents/skills/radix-ui/SKILL.md`](.agents/skills/radix-ui/SKILL.md) | Primitivas headless sin estilo con navegación accesible y WAI-ARIA. |
| `next-themes` | [`.agents/skills/next-themes/SKILL.md`](.agents/skills/next-themes/SKILL.md) | Modo claro/oscuro sin FOUC sincronizado con tokens CSS HSL en Next.js. |

---

## 4. Ejecución de Scripts Técnicos

Cuando se requiera ejecutar scripts de validación desde Antigravity, utilizar:

```bash
# Calidad, contratos y paridad multi-modular del monorepo pnpm (desde la raíz)
pnpm lint
pnpm typecheck
pnpm check:requirements
pnpm check:parity
pnpm test
pnpm test:cloudflare
pnpm test:piloto
pnpm build

# Linter de Requisitos Funcionales (make-rf)
python -I .agents/skills/make-rf/scripts/lint_rf.py "docs/fase de rfh/fichas_rf/RF-NNN.md"

# Auditor de Imports de PrimeReact (primereact-guardian)
python -I .agents/skills/primereact-guardian/scripts/audit_primereact.py apps/web

# Auditor de Puntuación y Salud de Proyecto (project-audit-status)
python -I .agents/skills/project-audit-status/scripts/project_health.py --input evidence.json --readme README.md --report docs/project-health/ESTADO_PROYECTO.md
```

*(Nota: Los comandos también admiten el prefijo `.claude/skills/...` de forma transparente).*

---

## 5. Garantía de No Afectación y Compatibilidad Multi-Agente

1. **Claude Code:** Los directorios de Claude Code ([`.claude/`](.claude/)) se mantienen 100% operativos e incorporan las 25 skills en sincronía.
2. **OpenAI Codex & GitHub Copilot:** Consumen las 25 skills desde [`.agents/skills/`](.agents/skills/), con configuración dedicada en [`CODEX.md`](CODEX.md) y [`.github/copilot-instructions.md`](.github/copilot-instructions.md).
3. **Google Antigravity:** Descubre las 25 skills desde `.agents/skills/` y mediante `.agents/skills.json`.
4. **Núcleo Universal:** El archivo [`AGENTS.md`](AGENTS.md) actúa como contrato agnóstico a cualquier plataforma de IA.
