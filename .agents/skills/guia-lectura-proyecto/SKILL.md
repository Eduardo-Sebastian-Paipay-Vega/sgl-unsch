---
name: guia-lectura-proyecto
description: >-
  Ruta canónica para orientarse en el repositorio SGL-UNSCH antes de análisis,
  cambios de código o documentación. Consultar cuando se pregunte qué leer primero,
  cómo navegar requisitos/arquitectura o cuál es el alcance vigente.
---

# Skill: Guía de lectura del proyecto

`AGENTS.md` §0 es la fuente autoritativa y define la secuencia obligatoria. Esta skill es un índice; si difiere, prevalece `AGENTS.md`.

## Secuencia vigente

1. **Mapa y límites:** `docs/plan/PLAN_MAESTRO.md`, §VI y §VI.4.
2. **Requisitos:** 89 fichas en `docs/fase de rfh/fichas_rf/`, luego `docs/requirements/modelos-estado.md` (prevalece sobre fichas) y `conciliacion-conflictos.md`.
3. **Arquitectura y plan:** `docs/architecture/` (incluido ADR-001) y `docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md`.
4. **Diseño:** reglas SDD y SDD del módulo, si existe.
5. **Código:** `apps/web/src/`, `apps/api/src/`, `packages/contracts/src/` y `database/`.

La matriz `docs/requirements/matriz-rf-arquitectura.md` v2.0 se genera desde fichas. No editar a mano; ejecutar `node scripts/requirements/check-matriz.mjs` para comprobarla.

## Reglas de seguridad de alcance

- No usar `.agents/rules/orden_lectura_obligatorio.md` como fuente canónica hasta su alineamiento; consulte directamente `AGENTS.md` §0.
- No seguir guías, skills ni reglas que describan Guamán Poma, matrícula escolar, squads u otros repositorios.
- Los RF son `RF-001` a `RF-089`; roles, estados, alcance y módulos se leen desde los documentos canónicos mencionados arriba.
- Para despliegue, identificar primero el runbook correspondiente al entorno en `docs/deployment/`; no inferir que el código local ya está desplegado.
