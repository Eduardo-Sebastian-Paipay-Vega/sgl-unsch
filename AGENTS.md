# Guía de Directivas y Reglas para Agentes (AGENTS.md)

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Gestión de activos TI, instrumental, soporte, seguridad de laboratorio y continuidad académica · IS-488 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

> [!WARNING]
> Este repositorio **no** es el Sistema de Gestión Escolar «Guamán Poma de Ayala». Matrícula escolar, calificaciones CNEB, libretas, kiosco de portería, carnés y las carpetas `frontend/`, `backend/` y `D - Base 1 - 01092026/` pertenecen a ese otro proyecto y **no existen aquí**. Si una regla o skill las menciona, está desactualizada: se sigue este archivo.

## 0. Secuencia y Orden Obligatorio de Lectura (Para no perderse en el proyecto)

> [!IMPORTANT]
> Todo desarrollador, evaluador o agente de IA que interactúe con el repositorio **DEBE seguir esta ruta de lectura** antes de realizar consultas complejas, modificar código o redactar documentación:
> * **Paso 0 — Mapa y límites:** [`docs/plan/PLAN_MAESTRO.md`](docs/plan/PLAN_MAESTRO.md) (secciones VI «Reglas inquebrantables» y VI.4 «Out-of-Scope»).
> * **Paso 1 — Requisitos:** las 89 fichas RF v2.0 en [`docs/fase de rfh/fichas_rf/`](docs/fase%20de%20rfh/fichas_rf/) (fuente canónica de nombre, prioridad, módulo y caso de uso), [`docs/requirements/modelos-estado.md`](docs/requirements/modelos-estado.md) (prevalece sobre cualquier ficha) y [`docs/requirements/conciliacion-conflictos.md`](docs/requirements/conciliacion-conflictos.md).
> * **Paso 2 — Arquitectura y plan:** [`docs/architecture/`](docs/architecture/) (incluidos [ADR-001](docs/architecture/adr/ADR-001-stack-visual-primereact-tailwind.md), [ADR-004](docs/architecture/adr/ADR-004-plataforma-cloudflare.md) y **[ADR-006](docs/architecture/adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)**), [`docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md`](docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md) y el plan activo de transición multi-modular [`docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md).
> * **Paso 3 — Diseño de detalle:** reglas SDD (§2) y el SDD del módulo, cuando exista.
> * **Paso 4 — Código:** `packages/<modulo>-core/` y `packages/core-kernel/` (núcleos portables multi-modulares, cuando existan en su ola), `infra/cloudflare/workers/<modulo>/` + `infra/cloudflare/edge-gateway/`, `packages/contracts/src/`, `apps/web/src/` (Next.js), `apps/api/src/` (adaptador NestJS transitorio *Strangler Fig*) y `database/`.
>
> [`docs/requirements/matriz-rf-arquitectura.md`](docs/requirements/matriz-rf-arquitectura.md) es la **v2.0 generada desde las fichas**: no se edita a mano; se regenera y se verifica con `node scripts/requirements/check-matriz.mjs` (también comprueba módulos canónicos, [catálogo de RNF](docs/requirements/catalogo-rnf.md) y reglas únicas). [`.agents/rules/orden_lectura_obligatorio.md`](.agents/rules/orden_lectura_obligatorio.md) y [`guia-lectura-proyecto`](.agents/skills/guia-lectura-proyecto/SKILL.md) están alineados con esta secuencia y con `ADR-006`.

---

## 1. Contexto del Proyecto y Módulos

SGL-UNSCH da trazabilidad patrimonial a los bienes de laboratorio de la UNSCH (OTIC y Unidad de Control Patrimonial), gestiona la mesa de ayuda y el mantenimiento, la seguridad de laboratorio (SST) y genera evidencias para el licenciamiento SUNEDU y la acreditación ICACIT.

* **Líder de proyecto y arquitectura:** Eduardo Sebastián Paipay Vega (`@Eduardo-Sebastian-Paipay-Vega`).
* **Requisitos:** 89 RF (`RF-001` a `RF-089`), uno por ficha y cada uno con un caso de uso (`CU-…`). Identificadores con **tres dígitos**.
* **Alcance:** MVP = 47 RF Esenciales; Release 2 = 35 Deseables; Release 3 = 7 Opcionales (`PLAN_IMPLEMENTACION_SGL-UNSCH.md` §1 y §8).
* **Fase actual y estado técnico (`ADR-006` / `CHG-0012`):** F1 abierta en requisitos (Gate G1) mientras la plataforma técnica adopta oficialmente la **arquitectura multi-modular distribuida por dominios en Cloudflare + Neon PostgreSQL RLS** ([ADR-006](docs/architecture/adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)). Actualmente el sistema opera como híbrido *Strangler Fig*: `apps/api` (NestJS) expone `169` endpoints como origen transitorio; `32` (`18,9 %`) tienen manejador homónimo en Workers de dominio y `2` (`1,2 %`, lectura pública `landing-media`) se sirven desde R2 en `edge-gateway`, con `0` endpoints verificados por paridad diferencial. **El único pendiente estructural de backend es ejecutar la migración por olas** (`M0-05` spike → `M1` → `O1–O6` → `M8`, [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)).

| Módulo (fichas) | Esenciales / Deseables / Opcionales | Núcleo (`packages/`) | Worker (`infra/cloudflare/workers/`) | NestJS transitorio (`apps/api/src/modules/`) | Frontend (`apps/web/src/modules/`) |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **M1** Identidad, Seguridad y Estructura Organizacional | 7 / 1 / 0 | `identity-core` | `identity` | `identity` | `identity` |
| **M2** Inventario y Activos TI | 17 / 11 / 3 | `assets-core` | `assets` | `assets` | `assets` |
| **M3** Soporte, Mantenimiento, Metrología y SST | 14 / 9 / 1 | `support-core` | `support` | `support` | `support` |
| **M4** Analítica, Reportes y Calidad | 4 / 8 / 2 | `analytics-core` | `analytics` | `analytics` | `analytics` |
| **M5** Seguridad, Integridad y Observabilidad | 2 / 2 / 0 | `integrity-core` | `integrity` | `integrity`, `health` | *(transversal)* |
| **M6** Gestión Académica de Laboratorios | 3 / 4 / 1 | `academic-core` | `academic` | `academic` | `academic` |

El detalle por RF, la jerarquía módulo → pantalla → CU → RF y la matriz E2E están en [`docs/plan/PLAN_MAESTRO.md`](docs/plan/PLAN_MAESTRO.md) §II–§VII.

> [!CAUTION]
> **Reglas que ningún agente debe inventar ni alterar** (detalle en `PLAN_MAESTRO.md` §VI):
> * **Roles:** catálogo cerrado de **6 roles** en el MVP (`P-03 (b)`, aprobada el 06-dic-2026; RN-SEG-24 de RF-002): `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE` y `ESTUDIANTE` (estos dos últimos por auto-registro JIT `@unsch.edu.pe`, más reporte QR público anónimo `P-02 (b)`). Qué puede hacer cada uno lo fija [`docs/requirements/matriz-rol-operacion.md`](docs/requirements/matriz-rol-operacion.md), generada desde `routes-map.json`. No crear roles nuevos ni sinónimos.
> * **Estados:** solo los de `modelos-estado.md` (activo con tres ejes: `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`; incidencia `REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA`, o `CANCELADA`).
> * **Asignación de módulos a integrantes:** pendiente de definir. No reutilizar la distribución de squads del proyecto Guamán Poma.

---

## 2. Elaboración de SDDs (Software Design Documents)

Cuando se solicite crear, estructurar o revisar un **SDD (Documento de Diseño de Software)**:
1. **Activar y consultar la skill `sdd-authoring`** ubicada en [`.agents/skills/sdd-authoring/SKILL.md`](.agents/skills/sdd-authoring/SKILL.md).
2. **Utilizar la plantilla canónica IEEE 1016** ubicada en [`.agents/skills/sdd-authoring/resources/plantilla_sdd.md`](.agents/skills/sdd-authoring/resources/plantilla_sdd.md).
3. **Aplicar las reglas técnicas de diseño** estipuladas en [`.agents/rules/sdd_rules.md`](.agents/rules/sdd_rules.md).
4. **Trazabilidad estricta:** Todo SDD se organiza por módulo (M1–M6) y debe mapear a sus fichas RF en [`docs/fase de rfh/fichas_rf/`](docs/fase%20de%20rfh/fichas_rf/) y al caso de uso que declara cada ficha (campo *Caso de uso*), respetando `docs/requirements/modelos-estado.md`.

---

## 3. Directivas de Código (Arquitectura Multi-Modular ADR-006 · Cloudflare Workers + Next.js + NestJS transitorio)

1. **Arquitectura Multi-Modular Estricta por Dominio (`ADR-006`):**
   * **Núcleos portables (`packages/<modulo>-core/` y `packages/core-kernel/`):** concentran `domain/`, `application/` e `infrastructure/` Kysely sobre puertos (`DbPort`). **Frontera estricta (forzada por ESLint en CI):** cero imports cruzados entre paquetes `*-core` de distintos módulos y cero dependencias de `@nestjs/*`, `ioredis`, `sharp`, `express` o APIs Node-only (`node:fs`, `node:net`). La comunicación entre dominios ocurre exclusivamente mediante `@sgl-unsch/contracts` o eventos asíncronos (Transactional Outbox + Cloudflare Queues).
   * **Workers de dominio (`infra/cloudflare/workers/<modulo>/`):** adaptadores independientes por módulo (`identity`, `assets`, `support`, `analytics`, `integrity`, `academic`) detrás de `infra/cloudflare/edge-gateway/`. Ningún cambio mueve tráfico en producción por *commit*: la propiedad de rutas vive en KV con valor por defecto `nest`.
   * **Backend transitorio (`apps/api/src/modules/<modulo>/`):** adaptador NestJS *Strangler Fig* mientras se ejecutan las olas `O1–O6`. Prohibido introducir nueva lógica acoplada a NestJS o Redis fuera de núcleos portables. Lo transversal de NestJS vive en `apps/api/src/common/`.
   * **Frontend (`apps/web/src/`):** Feature-First en `apps/web/src/modules/<modulo>/` (`identity`, `assets`, `support`, `academic`, `analytics`; `landing` para el sitio público). Las páginas de `apps/web/src/app/` solo orquestan rutas y *layouts* (`(auth)`, `(dashboard)`, `(system)`). Lo compartido vive en `apps/web/src/shared/`.
   * **Contratos y Base de datos:** DTOs, enums y esquemas Zod compartidos en `packages/contracts/src/`; contrato HTTP congelado en `docs/api/openapi.v1.json`. Esquema de BD en migraciones SQL (`database/migrations/`) y semillas (`database/seeds/`), sin ORM de modelos.
2. **Calidad de Código** (monorepo pnpm; ejecutar desde la raíz):
   * `pnpm lint` con 0 errores (ESLint 9 en `eslint.config.mjs`, incluye fronteras multi-modulares y `infra/cloudflare`).
   * `pnpm typecheck` sin errores (incluye `infra/cloudflare/tsconfig.json`).
   * `pnpm check:requirements` y `pnpm check:parity` (1:1 NestJS ↔ Anexo A ↔ `docs/api/openapi.v1.json`) en verde.
   * `pnpm test` (Jest en `apps/api` con cobertura mínima del 70 % vía `test:cov`; Vitest en `apps/web`), `pnpm test:cloudflare` y `pnpm test:piloto` en verde.
   * `pnpm build` (contracts → api → web) sin errores.
   * Para un solo paquete: `pnpm --filter @sgl-unsch/web …`, `@sgl-unsch/api` o `@sgl-unsch/contracts`.
3. **Identidad Visual:**
   * La fuente de verdad única es [`docs/design/IDENTIDAD_VISUAL.md`](docs/design/IDENTIDAD_VISUAL.md): borgoña institucional `#4F000B`, marfil `#FAF7F3`, dorado `#AF8846`, granate de portal `#7A1E30`, tipografía Inter/Outfit/Roboto, movimiento y foco. Su sección de escala de calificación CNEB proviene del sistema escolar de referencia y no aplica a SGL.
   * Implementar esos tokens en [`apps/web/tailwind.config.ts`](apps/web/tailwind.config.ts) y [`apps/web/src/app/globals.css`](apps/web/src/app/globals.css). Si el código difiere del documento, manda el documento.
   * La paleta anterior (verde botella `#00482B`, azul `#002855`) queda **reemplazada** y no se usa en código nuevo.

---

## 4. Política de Ramas Git (GitFlow Ligero)

1. **`main` (Producción, espejo de `dev`):**
   * Decisión del líder (12-dic-2026): todo lo que entra en `dev` pasa también a `main`. Lo hace el job `promover-main` de `.github/workflows/ci.yml`: si el push a `dev` supera `validate`, `seguridad` y `migraciones`, avanza `main` al mismo commit (solo *fast-forward*) y despliega producción en el mismo run.
   * Interruptor de despliegue (12-dic-2026): `deploy-cloudflare.yml` solo publica si el environment tiene la variable `DESPLIEGUE_HABILITADO=true`. Hoy está apagado en `production` hasta completar H-1 a H-10 (`docs/plan/PLAN_CIERRE_PENDIENTES.md`, B-5). La promoción a `main` sigue funcionando.
   * Nadie (persona ni agente) hace push directo a `main`: se sube a `dev` y la promoción es automática. Si `main` llegara a tener commits que no están en `dev`, el job falla; se integran primero en `dev`.
2. **`dev` (Desarrollo Activo e Integración Continua):**
   * Rama principal de trabajo donde convergen los módulos M1–M6.
   * Todo avance se prueba (`pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`) y se integra directamente en `dev`.
3. **Ramas temporales / de soporte (Opcionales y Efímeras):**
   * Si un desarrollador necesita aislar un experimento o feature específica, crea una rama temporal desde `dev` (ej. `temp/kiosco-test`) y la elimina inmediatamente tras mergearla hacia `dev`, manteniendo el repositorio limpio.

## 5. Preferencia de interfaces: PrimeNG

Por solicitud del usuario, usar la skill local [`primeng`](.agents/skills/primeng/SKILL.md) al diseñar o modificar sus interfaces en este repositorio. Su fuente de referencia es `https://github.com/primefaces/primeng.git`.

PrimeNG pertenece al ecosistema Angular. En el frontend Next.js, adaptar sus patrones de componentes e interacción a componentes React y a los tokens de tema del frontend. Esta preferencia no cambia el stack tecnológico ni autoriza por sí misma una migración a Angular. Para tareas sin interfaz, continuar con las skills y reglas que correspondan.

### 5.1 Protocolo PrimeReact Guardian (obligatorio en UI React)

Para cada edición de interfaz en el frontend Next.js con PrimeReact, aplicar el protocolo de [`primereact-guardian`](.agents/skills/primereact-guardian/SKILL.md) (espejo en [`.claude/skills/primereact-guardian/SKILL.md`](.claude/skills/primereact-guardian/SKILL.md)) (fases G0–G6), aun cuando no se mencione la skill: convertir el pedido en matriz Rn, detectar versión/modo instalados (hoy PrimeReact 10.9.9, styled, tema `unsch-lara.css`), verificar la API contra los `.d.ts` locales, reutilizar wrappers y componentes existentes, ejecutar el auditor (`py -I .agents/skills/primereact-guardian/scripts/audit_primereact.py apps/web` o `.claude/...`), `pnpm lint` y `pnpm build`, releer el diff y reportar si no fue posible inspeccionar la UI. No aplicar a Angular/PrimeNG ni Vue/PrimeVue. Invocación explícita: `/primereact-guardian`.

---

## 6. Skills de Vercel Labs y Frontend Engineering (Open Agents)

Se incorporaron las skills de ingeniería y diseño frontend procedentes de [`vercel-labs/open-agents`](https://github.com/vercel-labs/open-agents.git) en [`.agents/skills/`](.agents/skills/):

1. **Rendimiento React y Next.js:** [`vercel-react-best-practices`](.agents/skills/vercel-react-best-practices/SKILL.md) — 58 reglas de optimización (eliminación de waterfalls, bundle splitting, React.cache, memoización y server actions).
2. **Diseño de Interfaces de Alta Calidad:** [`frontend-design`](.agents/skills/frontend-design/SKILL.md) y [`emil-design-eng`](.agents/skills/emil-design-eng/SKILL.md) — Directivas visuales de Emil Kowalski y diseño frontend sin patrones genéricos de IA.
3. **Animaciones y Microinteracciones:** [`web-animation-design`](.agents/skills/web-animation-design/SKILL.md) y [`baseline-ui`](.agents/skills/baseline-ui/SKILL.md) — Físicas con Framer Motion, timing curves y accesibilidad visual.
4. **Planificación y Revisión de Código:** [`plan-mode`](.agents/skills/plan-mode/SKILL.md) y [`code-review`](.agents/skills/code-review/SKILL.md) — Análisis arquitectónico sistémico y revisión automatizada de PRs y diffs.
5. **Automatización y Flujos:** [`workflow`](.agents/skills/workflow/SKILL.md), [`agent-browser`](.agents/skills/agent-browser/SKILL.md), [`ai-sdk`](.agents/skills/ai-sdk/SKILL.md) y [`chat-sdk`](.agents/skills/chat-sdk/SKILL.md).

### 6.1 Skills de Seguridad, Arquitectura y UI/UX de Alta Gama
6. **Seguridad y AppSec:** [`security-ciberseguridad-appsec`](.agents/skills/security-ciberseguridad-appsec/SKILL.md) — OWASP Top 10, HttpOnly JWT cookies, RBAC, Zod, sanitización XSS y prevención SQLi.
7. **Dirección de Arte y Layouts Asimétricos:** [`director-de-arte`](.agents/skills/director-de-arte/SKILL.md) — Layouts Bento Box, tipografía editorial y microinteracciones de autor.
8. **Física y Animaciones Fluidas:** [`framer-motion`](.agents/skills/framer-motion/SKILL.md) — Microinteracciones táctiles con resortes y aceleraciones con inercia.
9. **Componentes y Diseño:** [`shadcn-ui`](.agents/skills/shadcn-ui/SKILL.md) y [`radix-ui`](.agents/skills/radix-ui/SKILL.md) — Primitivas headless accesibles WAI-ARIA y componentes con código en el proyecto.
10. **Temas Claro / Oscuro:** [`next-themes`](.agents/skills/next-themes/SKILL.md) — Sincronización sin FOUC con tokens HSL.

---

## 7. Especificación Profesional de Requisitos: `make-rf`

Para redactar, estandarizar o auditar cualquier Requisito Funcional (`RF-01` al `RF-89`), se utiliza la skill especializada [`make-rf`](.agents/skills/make-rf/SKILL.md) (espejo en [`.claude/skills/make-rf/SKILL.md`](.claude/skills/make-rf/SKILL.md)):
* **Estándar:** Ficha técnica v2.0 basada en ISO/IEC/IEEE 29148:2018 e IREB CPRE (precondiciones `PRE`, entradas `EN`, flujo principal `FA`, excepciones `EX`, reglas de negocio `RN`, validaciones `VAL`, postcondiciones `POST`, criterios de aceptación Gherkin `CA` y dependencias `DEP`).
* **Regla de oro:** Un desarrollador debe poder implementar el RF y un tester verificarlo sin inventar reglas no escritas. Las incertidumbres se marcan como `[PENDIENTE: pregunta - actor]`.
* **Herramienta de verificación:** Linter de calidad automatizado:
  ```bash
  python .agents/skills/make-rf/scripts/lint_rf.py "docs/fase de rfh/fichas_rf/RF-NNN.md"
  # O alternativamente desde .claude/skills/...
  ```
* **Invocación:** `/make-rf RF-XX` o *"documenta el RF-XX"*.

---

## 8. Auditoría Integral y Medición de Madurez: `project-audit-status`

Para medir el estado real de avance, consistencia y calidad técnica del repositorio con rigor de auditoría, se utiliza la skill [`project-audit-status`](.agents/skills/project-audit-status/SKILL.md) (espejo en [`.claude/skills/project-audit-status/SKILL.md`](.claude/skills/project-audit-status/SKILL.md)):
* **Metodología:** Evaluación basada en evidencias directas sobre los 89 RFs, 20 RNFs, 16 fases del ciclo de vida SDLC (F00 a F15), código, pruebas, seguridad y compuertas de paso (*deployment gates*).
* **Escala:** 0 a 1000 puntos estrictos. No se inventan porcentajes ni estados sin evidencia física. Si el inventario no es verificable al 100%, se clasifica como `N/D — NO VERIFICABLE`.
* **Gestión de README:** Administra con exclusividad e idempotencia el bloque delimitado por:
  ```markdown
  <!-- PROJECT-HEALTH:START -->
  ...
  <!-- PROJECT-HEALTH:END -->
  ```
* **Herramienta de cálculo y reporte:**
  ```bash
  # Previsualizar informe sin escribir
  python .agents/skills/project-audit-status/scripts/project_health.py --input evidence.json --readme README.md --report docs/project-health/ESTADO_PROYECTO.md
  # Publicar cambios en README y reporte
  python .agents/skills/project-audit-status/scripts/project_health.py --input evidence.json --readme README.md --report docs/project-health/ESTADO_PROYECTO.md --write
  ```
* **Invocación:** `/project-audit-status` o *"audita el estado del proyecto"*.

---

## 9. Matriz de Invocación Rápida de Comandos / Skills

| Comando Slash (Antigravity / Claude) | Comando Codex CLI (`$`) | Skill Asignada | Ubicación (.agents / .claude) | Propósito Principal |
| :--- | :--- | :--- | :--- | :--- |
| `/plan` | `$plan-mode` | [`plan-mode`](.agents/skills/plan-mode/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Análisis holístico y diseño arquitectónico antes de implementar. |
| `/make-rf` | `$make-rf` | [`make-rf`](.agents/skills/make-rf/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Redacción y linter de fichas de requisitos funcionales v2.0 (ISO 29148). |
| `/project-audit-status` | `$project-audit-status` | [`project-audit-status`](.agents/skills/project-audit-status/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Auditoría de avance de 0 a 1000 y actualización de `PROJECT-HEALTH`. |
| `/primereact-guardian` | `$primereact-guardian` | [`primereact-guardian`](.agents/skills/primereact-guardian/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Guardián estricto para componentes PrimeReact en Next.js (G0–G6). |
| `/review` | `$code-review` | [`code-review`](.agents/skills/code-review/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Revisión de código, detección de regresiones y feedback accionable. |
| `/sdd` | `$sdd-authoring` | [`sdd-authoring`](.agents/skills/sdd-authoring/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Redacción de Software Design Documents bajo norma IEEE 1016. |
| `/navegacion` | `$guia-lectura-proyecto` | [`guia-lectura-proyecto`](.agents/skills/guia-lectura-proyecto/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Secuencia canónica de 5 fases para lectura del proyecto sin extravío. |
| *(auto)* | `$security-ciberseguridad-appsec` | [`security-ciberseguridad-appsec`](.agents/skills/security-ciberseguridad-appsec/SKILL.md) | `.agents/skills/` & `.claude/skills/` | OWASP Top 10, HttpOnly JWT cookies, RBAC, Zod, sanitización XSS/SQLi. |
| *(auto)* | `$director-de-arte` | [`director-de-arte`](.agents/skills/director-de-arte/SKILL.md) | `.agents/skills/` & `.claude/skills/` | Diseño Bento Box, tipografía editorial y microinteracciones de autor. |

---

## 10. Compatibilidad Multi-Agente (Trifecta: Antigravity, Claude Code & OpenAI Codex)

El repositorio mantiene paridad total e interoperabilidad sin colisiones entre los 3 ecosistemas líderes de agentes:
1. **Google Antigravity / Gemini CLI:** Carga reglas desde `AGENTS.md` y [`GEMINI.md`](GEMINI.md). Descubre automáticamente las 25 skills desde `.agents/skills/` y mediante `.agents/skills.json`.
2. **Claude Code:** Carga habilidades nativamente desde `.claude/skills/` (25 skills en sincronía) y directivas desde `AGENTS.md`.
3. **OpenAI Codex CLI & GitHub Copilot:**
   * **Codex CLI (`codex`):** Lee `AGENTS.md` y [`CODEX.md`](CODEX.md). Invoca las 25 skills con prefijo `$skill-name` desde `.agents/skills/`. Configuración en [`.codex/`](.codex/).
   * **GitHub Copilot:** Lee automáticamente [`.github/copilot-instructions.md`](.github/copilot-instructions.md) en VS Code, JetBrains y GitHub.com.
4. **Scripts y Herramientas:** Todos los scripts de validación (`lint_rf.py`, `audit_primereact.py`, `project_health.py`) son independientes del entorno y aceptan rutas relativas o absolutas sin efectos secundarios.



---

## 11. Toolkit global `developer-autopilot-skills` (uso en este repositorio)

El toolkit personal [`developer-autopilot-skills`](https://github.com/Eduardo-Sebastian-Paipay-Vega/developer-autopilot-skills) se instala **a nivel de usuario** (`~/.claude/skills/`, con `install.ps1` o `install.sh`). **No se copia en `.claude/skills/` de este repositorio** para no mezclarlo con las 25 skills propias del proyecto.

### 11.1 Precedencia
1. `AGENTS.md`, las reglas de `.agents/rules/` y las skills del proyecto (`.claude/skills/`, `.agents/skills/`) **prevalecen siempre** sobre el toolkit global.
2. Si una skill del toolkit contradice el stack real o la política Git de este repositorio, se ignora esa parte y se sigue la regla del proyecto.

### 11.2 Stack real que deben asumir las skills del toolkit
* Monorepo **pnpm**: `packages/core-kernel`, `packages/<modulo>-core` (núcleos portables multi-modulares), `packages/contracts`, `infra/cloudflare/` (Gateway + 6 Workers de dominio + Workflows + `notifications` + `evidence-pdf`), `apps/web` (Next.js 15, React 19, PrimeReact 10.9.9, Tailwind) y `apps/api` (NestJS 10 como adaptador transitorio *Strangler Fig*).
* Base de datos: migraciones SQL en `database/migrations/` y semillas en `database/seeds/` (sin ORM de modelos).
* Despliegue y arquitectura objetivo: **Cloudflare + Neon en arquitectura multi-modular distribuida** ([ADR-004](docs/architecture/adr/ADR-004-plataforma-cloudflare.md) y **[ADR-006](docs/architecture/adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)**, CHG-0004, CHG-0006 y CHG-0012): base **Neon PostgreSQL** (staging y producción `paipay.org`); Workers/Workflows en `infra/cloudflare/` acceden por Hyperdrive con RLS por transacción; NestJS en Cloudflare Containers (transitorio hasta M8) conecta por `DATABASE_URL` al **endpoint directo** de Neon (nunca `-pooler`: rompe el aislamiento RLS por sesión); Next.js con OpenNext. Runbook: [`docs/deployment/cloudflare-staging.md`](docs/deployment/cloudflare-staging.md). Docker Compose (`infra/docker/`) queda para desarrollo local y como reversión. PlanetScale queda **retirado** de la topología. **No hay GCP / Cloud Run.**

### 11.3 Aplicabilidad por skill
| Skill del toolkit | Uso en este repositorio |
| :--- | :--- |
| `/iniciar-toolkit` | Permitido. Genera `toolkit.config.json` (ignorado por Git: contiene nombres y correos). Verificar que registre `apps/web` y `apps/api` como rutas de frontend y backend. |
| `/frontend-standards`, `/frontend-review` | **No aplicar tal cual**: están escritas para Angular + PrimeNG + Signals. En `apps/web` mandan `primereact-guardian` (§5.1) y `vercel-react-best-practices`. Solo como referencia conceptual. |
| `/mejorar-vista-fija`, `/responsividad`, `/resaltar-fila-abierta`, `/tabla-orden-dinamico` | Permitidas como **patrón**, implementadas con PrimeReact y bajo el protocolo G0–G6 de `primereact-guardian`. |
| `/support-db`, `/diccionario-datos` | Adaptar: la fuente de verdad son los `.sql` de `database/migrations/`, no modelos Django/ORM. `/diccionario-datos` documenta con `COMMENT ON` en una migración nueva, nunca editando migraciones aplicadas. |
| `/crear-plan-maestro` | Solo en modo auditoría: el alcance ya está definido en `docs/requirements/`, `docs/plan/` y `docs/architecture/`. No regenerar requisitos. |
| `/actualizar-contexto` | Permitido; la documentación viva está en `docs/architecture/`. |
| `/crear-guia-tecnica`, `/crear-manual-usuario` | Permitidos; salida en `docs/manuales/`. |
| `/resolver-conflicto-merge`, `/reporte-semanal-resumen` | Permitidos. |
| `/landing-*` | Permitidos solo sobre rutas públicas declaradas en `.claude/landing-design/scope.json`. |
| `/diagnostico-staging` | **No aplica** (GCP). |
| `/update-main-staging` | **No aplica** (Cloud Build / Cloud Run). Además contradice §4: prohibido push directo a `main`; todo se integra en `dev`. |
