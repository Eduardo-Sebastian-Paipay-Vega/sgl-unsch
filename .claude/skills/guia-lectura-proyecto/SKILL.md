---
name: guia-lectura-proyecto
description: >-
  Guía y ruta canónica de navegación y secuencia de lectura obligatoria para desarrolladores
  y agentes en SGL-UNSCH, el Sistema de Gestión Integral de Laboratorios de la UNSCH
  (activos TI, soporte, mantenimiento, SST y continuidad académica).
  Usar siempre que alguien se incorpore al proyecto, pregunte qué leer primero, cómo ubicarse,
  cuál es el orden de los documentos o cómo no perderse dentro de la arquitectura, requisitos y código.
---

# Skill: Guía de Navegación y Secuencia de Lectura Obligatoria

Esta skill define la **ruta de lectura secuencial** del repositorio de SGL-UNSCH, el Sistema de Gestión Integral de Laboratorios de la UNSCH. La regla equivalente está en [`.agents/rules/orden_lectura_obligatorio.md`](../../rules/orden_lectura_obligatorio.md).

Su objetivo es que nadie programe antes de entender los límites del proyecto y evitar el *scope creep*.

> [!WARNING]
> Este repositorio **no** es el Sistema de Gestión Escolar «Guamán Poma de Ayala». Si algún documento menciona `frontend/`, `backend/`, `D - Base 1 - 01092026/`, squads, matrícula o calificaciones CNEB, está desactualizado.

---

## 1. Cuándo activar esta skill

* Un desarrollador o agente nuevo pregunta: *«¿Por dónde empiezo?»*, *«¿Qué debo leer primero?»* o *«¿Dónde está la arquitectura?»*.
* Se necesita auditar si el equipo sigue la secuencia lógica de desarrollo.
* Se propone una funcionalidad y hay que verificar en qué documento está normada o si está fuera de alcance.

---

## 2. Mapa de navegación secuencial

```mermaid
flowchart TD
    subgraph PASO_0 ["0. LÍMITES Y REGLAS"]
        A1["AGENTS.md<br>(módulos, GitFlow, directivas)"] --> A2["PLAN_MAESTRO.md §VI<br>(roles, estados, Out-of-Scope)"]
    end

    subgraph PASO_1 ["1. REQUISITOS"]
        B1["fichas_rf/RF-001..089<br>(89 RF v2.0 + CU)"] --> B2["modelos-estado.md<br>(prevalece sobre las fichas)"]
        B2 --> B3["conciliacion-conflictos.md<br>(conflictos y preguntas abiertas)"]
    end

    subgraph PASO_2 ["2. ARQUITECTURA Y PLAN"]
        C1["docs/architecture/ + ADR-001<br>(monolito NestJS, Next.js, PrimeReact)"] --> C2["PLAN_IMPLEMENTACION_SGL-UNSCH.md<br>(fases, gates, MVP de 47 RF)"]
    end

    subgraph PASO_3 ["3. DISEÑO DE DETALLE"]
        D1[".agents/rules/sdd_rules.md"] --> D2["SDD del módulo M1–M6"]
    end

    subgraph PASO_4 ["4. CÓDIGO"]
        E1["apps/web/src/modules/&lt;modulo&gt;<br>apps/api/src/modules/&lt;modulo&gt;"] --> E2["packages/contracts + database/"]
        E2 --> E3["pnpm build + pnpm typecheck"]
    end

    PASO_0 --> PASO_1
    PASO_1 --> PASO_2
    PASO_2 --> PASO_3
    PASO_3 --> PASO_4
```

---

## 3. Guía rápida: «¿Qué debo leer si quiero…?»

| Si necesitas saber… | Documento | Ubicación |
|---|---|---|
| **¿Cuáles son los módulos y las reglas del repositorio?** | [AGENTS.md](../../../AGENTS.md) | Raíz |
| **¿Qué está fuera de alcance? ¿Qué roles y estados existen?** | [PLAN_MAESTRO.md](../../../docs/plan/PLAN_MAESTRO.md) §VI | `docs/plan/` |
| **¿Cuáles son los 89 requisitos y sus casos de uso?** | [fichas_rf/](../../../docs/fase%20de%20rfh/fichas_rf/) | `docs/fase de rfh/fichas_rf/` |
| **¿Qué estados puede tener un activo, una incidencia o un traslado?** | [modelos-estado.md](../../../docs/requirements/modelos-estado.md) | `docs/requirements/` |
| **¿Qué conflictos y preguntas siguen abiertos?** | [conciliacion-conflictos.md](../../../docs/requirements/conciliacion-conflictos.md) | `docs/requirements/` |
| **¿Qué stack usamos y cómo se conectan las capas?** | [docs/architecture/](../../../docs/architecture/) y [ADR-001](../../../docs/architecture/adr/ADR-001-stack-visual-primereact-tailwind.md) | `docs/architecture/` |
| **¿En qué fase estamos y qué entra en el MVP?** | [PLAN_IMPLEMENTACION_SGL-UNSCH.md](../../../docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md) | `docs/plan/` |
| **¿Qué pantallas, endpoints y tablas existen ya?** | [PLAN_MAESTRO.md](../../../docs/plan/PLAN_MAESTRO.md) §V, §VII y §VIII | `docs/plan/` |
| **¿Cómo redacto un SDD?** | [sdd_rules.md](../../rules/sdd_rules.md) y skill [`sdd-authoring`](../sdd-authoring/SKILL.md) | `.agents/` |
| **¿Qué colores, fuentes y espaciados uso?** | [IDENTIDAD_VISUAL.md](../../../docs/design/IDENTIDAD_VISUAL.md), implementada en `apps/web/tailwind.config.ts` y `apps/web/src/app/globals.css` | `docs/design/`, `apps/web/` |

---

## 4. Los 5 errores que provocan desorientación

1. **Programar antes de leer la ficha del RF.**  
   *Consecuencia:* pantallas que no cumplen los criterios de aceptación (`CA`) ni las reglas (`RN`) de la ficha.
2. **Usar la matriz `matriz-rf-arquitectura.md` v1.0 como fuente.**  
   *Consecuencia:* implementar un RF con el nombre y la ruta de otro; desde RF-003 no coincide con las fichas.
3. **Inventar roles o estados.**  
   *Consecuencia:* romper la autorización y la máquina de estados. Solo valen los de `PLAN_MAESTRO.md` §VI y `modelos-estado.md`; el catálogo de roles sigue abierto (PM-01).
4. **Hardcodear colores o estilos en los componentes.**  
   *Consecuencia:* romper la identidad visual (borgoña `#4F000B`, marfil, dorado). Usar siempre los tokens y el tema PrimeReact `unsch-lara.css`.
5. **Enviar código sin `pnpm build` y `pnpm typecheck`, o presentar el `lint` actual como evidencia.**  
   *Consecuencia:* romper `dev`. Mientras F2-03 esté pendiente, `pnpm lint` es un `echo` y no valida nada.
