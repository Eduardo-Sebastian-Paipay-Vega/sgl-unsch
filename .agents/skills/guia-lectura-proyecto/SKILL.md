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
3. **Arquitectura y plan:** `docs/architecture/` (incluidos `ADR-001`, `ADR-004`, **`ADR-006`**), `docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md` y el plan activo de migración multi-modular `docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`.
4. **Diseño:** reglas SDD y SDD del módulo, si existe.
5. **Código:** `packages/<modulo>-core/`, `packages/core-kernel/`, `infra/cloudflare/workers/<modulo>/`, `packages/contracts/src/`, `apps/web/src/`, `apps/api/src/` (adaptador NestJS transitorio) y `database/`.

La matriz `docs/requirements/matriz-rf-arquitectura.md` v2.0 se genera desde fichas. No editar a mano; ejecutar `pnpm check:requirements` y `pnpm check:parity` para comprobar requisitos y paridad multi-modular.

## Reglas de seguridad de alcance

- `.agents/rules/orden_lectura_obligatorio.md` está sincronizado con `AGENTS.md` §0 y `ADR-006`.
- No seguir guías, skills ni reglas que describan Guamán Poma, matrícula escolar, squads u otros repositorios.
- Los RF son `RF-001` a `RF-089`; roles, estados, alcance y módulos se leen desde los documentos canónicos mencionados arriba.
- Para despliegue, identificar primero el runbook correspondiente al entorno en `docs/deployment/`; no inferir que el código local ya está desplegado.
