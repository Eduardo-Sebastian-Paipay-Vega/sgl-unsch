# Guía de Directivas y Reglas para Agentes (AGENTS.md)

### Sistema de Gestión Escolar — Planteles de Aplicación "Guamán Poma de Ayala" (UNSCH)
**Servicio Social Universitario IS-480 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

## 0. Secuencia y Orden Obligatorio de Lectura (Para no perderse en el proyecto)

> [!IMPORTANT]
> Todo desarrollador, evaluador o agente de IA que interactúe con el repositorio **DEBE seguir la ruta de lectura ordenada** antes de realizar consultas complejas, modificar código o redactar documentación:
> 1. **Consultar la regla de navegación:** [`.agents/rules/orden_lectura_obligatorio.md`](.agents/rules/orden_lectura_obligatorio.md).
> 2. **Activar la skill de navegación:** [`.agents/skills/guia-lectura-proyecto/SKILL.md`](.agents/skills/guia-lectura-proyecto/SKILL.md).
> 3. **Secuencia de 5 Fases:**
>    * **Paso 0:** Límites y Out-of-Scope (`limites_y_alcance_proyecto.md`).
>    * **Paso 1:** 89 Requisitos Funcionales (`requisitos_funcionales.md`) y 89 Casos de Uso.
>    * **Paso 2:** Stack Tecnológico (`stack_tecnologico_proyecto.md`) y Arquitectura C4 (`arquitectura_sistema.md`).
>    * **Paso 3:** Diseño de Detalle por Squad (Reglas SDD y SDD del Squad asignado).
>    * **Paso 4:** Código Frontend en Next.js (`frontend/app/` y `frontend/modules/squads/squad_[X]_[modulo]/`) y Backend en Node.js (`backend/src/`).

---

## 1. Contexto del Proyecto y Squads

El proyecto cuenta con **89 Requisitos Funcionales (`RF-01` al `RF-89`)** y **89 Casos de Uso** distribuidos en **5 Squads Técnicos Especializados**:

1. **Squad 1 - Core y Seguridad:** Brandon Fernando Montero Gutiérrez (`@brandonmontero27-g`)  
   *M1, M2, M3, M12 (RF-01 al RF-14, RF-65 al RF-68, RF-72, RF-73, RF-75, RF-76)* — JWT, RBAC, Configuración escolar y Auditoría Ley 29733.
   * **Entrega (Outputs):** módulo core compartido (frontend), middlewares `authenticateJwt` y `requireRoles` (Node.js), endpoints `/api/v1/auth`, `/api/v1/users`, `/api/v1/audit`.
   * **Consume (Inputs):** `docker-compose.yml` (PostgreSQL 16, Redis 7) y `database/init/01_esquema_consolidado.sql`.
2. **Squad 2 - Matrícula y Asistencia:** Eduardo Sebastian Paipay Vega (`@Eduardo-Sebastian-Paipay-Vega`) — *Líder de Proyecto*  
   *M4, M5, M6, M7 (RF-15 al RF-35, RF-74, RF-77, RF-78)* — Matrícula, Kiosco Offline-First (IndexedDB), Carnés QR y Horas SSU.
   * **Entrega (Outputs):** Kiosco de portería (<200ms), carné QR (`RF-26`), endpoint de sync masivo (`POST /api/v1/attendance/sync-batch`), WebSocket Gateway (`RF-27`).
   * **Consume (Inputs):** módulo core del Squad 1 (`AccessControlService`, sesiones), tablas `instituciones`, `usuarios` y `anios_lectivos`.
3. **Squad 3 - Calificaciones y Modo Excel:** Steve Smith Ovalle Luyo (`@steveovalle27-lgtm`) — *Sub Líder*  
   *M8 (RF-36 al RF-46, RF-79 al RF-82)* — Planilla "Modo Excel", Debounce 400ms, Conclusiones MINEDU y Conversión Dual.
   * **Entrega (Outputs):** Planilla ágil a 60 FPS por teclado (`RF-38`), asistente de conclusiones (`RF-39`), endpoint en lote (`PATCH /api/v1/grades/batch`) y motor CNEB (`RF-46`).
   * **Consume (Inputs):** `GradingScaleService` (escala CNEB AD, A, B, C de Squad 1), lista de `matriculas` (Squad 2) y tablas `calificaciones` / `evaluaciones`.
4. **Squad 4 - Analítica y Dashboards:** Grissel Arascely Rodríguez Quispe (`@Arascely`)  
   *M9, M10 (RF-47 al RF-58, RF-83, RF-89)* — Mapas de Calor Drill-Down, Ficha 360°, Deserción y Métricas SSU IS-480.
   * **Entrega (Outputs):** Mapas de calor interactivos, radar chart Ficha 360° (`RF-56`), endpoints de agregación (`/api/v1/analytics/*`).
   * **Consume (Inputs):** Récord de asistencia (Squad 2), notas (Squad 3), vistas materializadas `vm_rendimiento_seccion` y `vm_asistencia_mensual`.
5. **Squad 5 - Secretaría y Portal Web:** Cesar Antonio Leon Reyna (`@cesarleon27-ai`)  
   *M11, M13 (RF-59 al RF-64, RF-69 al RF-71, RF-84 al RF-88)* — Libretas PDF, Verificación QR SHA-256 y Portal Web Institucional.
   * **Entrega (Outputs):** Libretas escolares en PDF vectorial (`RF-59`), Verificador Público QR sin autenticación (`GET /api/v1/public/verify/:token` — `RF-60`), Portal Web en Vercel (`RF-71`).
   * **Consume (Inputs):** Membrete oficial (Squad 1), actas/notas consolidadas (Squad 3), cuadros de mérito (Squad 4), configuración `vercel.json`.

---

## 2. Elaboración de SDDs (Software Design Documents)

Cuando se solicite crear, estructurar o revisar un **SDD (Documento de Diseño de Software)**:
1. **Activar y consultar la skill `sdd-authoring`** ubicada en [`.agents/skills/sdd-authoring/SKILL.md`](.agents/skills/sdd-authoring/SKILL.md).
2. **Utilizar la plantilla canónica IEEE 1016** ubicada en [`.agents/skills/sdd-authoring/resources/plantilla_sdd.md`](.agents/skills/sdd-authoring/resources/plantilla_sdd.md).
3. **Aplicar las reglas técnicas de diseño** estipuladas en [`.agents/rules/sdd_rules.md`](.agents/rules/sdd_rules.md).
4. **Trazabilidad estricta:** Todo SDD debe mapear a sus Requisitos Funcionales (`D - Base 1 - 01092026/Fase 2/Requisitos Funcionales/Squad X/`) y Casos de Uso (`D - Base 1 - 01092026/Fase 2/Casos de uso/Squad X/`).

---

## 3. Directivas de Código Frontend (Next.js + TypeScript)

1. **Arquitectura Feature-First:**
   * El código del squad debe residir exclusivamente en `frontend/modules/squads/squad_[X]_[modulo]/`.
   * El código transversal y compartido reside en `frontend/modules/shared/` y `frontend/components/`.
2. **Calidad de Código:**
   * Todo cambio en el frontend debe pasar limpiamente:
     * `npm run lint` (0 errores).
     * `npm run build` (compilación TypeScript sin errores).
   * Todo cambio en el backend debe pasar `npm run build` en `backend/`.
3. **Identidad Visual:**
   * La fuente de verdad única es [`docs/design/IDENTIDAD_VISUAL.md`](docs/design/IDENTIDAD_VISUAL.md): borgoña institucional `#4F000B`, marfil `#FAF7F3`, dorado `#AF8846`, granate de portal `#7A1E30`, escala CNEB, tipografía Inter/Outfit/Roboto, movimiento y foco.
   * Implementar esos tokens en [`apps/web/tailwind.config.ts`](apps/web/tailwind.config.ts) y [`apps/web/src/app/globals.css`](apps/web/src/app/globals.css). Si el código difiere del documento, manda el documento.
   * La paleta anterior (verde botella `#00482B`, azul `#002855`) queda **reemplazada** y no se usa en código nuevo.

---

## 4. Política de Ramas Git (GitFlow Ligero)

1. **`main` (Blindada / Producción):**
   * Contiene únicamente versiones cerradas, probadas y listas para sustentaciones, demos o despliegue oficial.
   * Prohibido hacer push directo a `main`. Solo recibe merges desde `dev` tras alcanzar hitos validados por el líder.
2. **`dev` (Desarrollo Activo e Integración Continua):**
   * Rama principal de trabajo donde convergen los módulos de los 5 squads.
   * Todo avance se prueba (`npm run lint` y `npm run build`) y se integra directamente en `dev`.
3. **Ramas temporales / de soporte (Opcionales y Efímeras):**
   * Si un desarrollador necesita aislar un experimento o feature específica, crea una rama temporal desde `dev` (ej. `temp/kiosco-test`) y la elimina inmediatamente tras mergearla hacia `dev`, manteniendo el repositorio limpio.

## 5. Preferencia de interfaces: PrimeNG

Por solicitud del usuario, usar la skill local [`primeng`](.agents/skills/primeng/SKILL.md) al diseñar o modificar sus interfaces en este repositorio, especialmente el módulo del Squad 3. Su fuente de referencia es `https://github.com/primefaces/primeng.git`.

PrimeNG pertenece al ecosistema Angular. En el frontend Next.js, adaptar sus patrones de componentes e interacción a componentes React y a los tokens de tema del frontend. Esta preferencia no cambia el stack tecnológico ni autoriza por sí misma una migración a Angular. Para tareas sin interfaz, continuar con las skills y reglas que correspondan.

### 5.1 Protocolo PrimeReact Guardian (obligatorio en UI React)

Para cada edición de interfaz en el frontend Next.js con PrimeReact, aplicar el protocolo de [`primereact-guardian`](.agents/skills/primereact-guardian/SKILL.md) (espejo en [`.claude/skills/primereact-guardian/SKILL.md`](.claude/skills/primereact-guardian/SKILL.md)) (fases G0–G6), aun cuando no se mencione la skill: convertir el pedido en matriz Rn, detectar versión/modo instalados (hoy PrimeReact 10.9.9, styled, tema `unsch-lara.css`), verificar la API contra los `.d.ts` locales, reutilizar wrappers y componentes existentes, ejecutar el auditor (`py -I .agents/skills/primereact-guardian/scripts/audit_primereact.py frontend` o `.claude/...`), `npm run lint` y `npm run build`, releer el diff y reportar si no fue posible inspeccionar la UI. No aplicar a Angular/PrimeNG ni Vue/PrimeVue. Invocación explícita: `/primereact-guardian`.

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
  python .agents/skills/make-rf/scripts/lint_rf.py "D - Base 1 - 01092026/Fase 2/Requisitos Funcionales/Squad X - .../RF-NN.md"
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
* Monorepo **pnpm**: `apps/web` (Next.js 15, React 19, PrimeReact 10.9.9, Tailwind), `apps/api` (NestJS 10), `packages/contracts`.
* Base de datos: migraciones SQL en `database/migrations/` y semillas en `database/seeds/` (sin ORM de modelos).
* Despliegue: Docker Compose en servidores OTIC-UNSCH (`infra/docker/`, `docs/deployment/guia-despliegue.md`). **No hay GCP / Cloud Run.**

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
