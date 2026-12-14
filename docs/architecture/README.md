# Arquitectura de SGL-UNSCH — Índice Canónico (`ADR-006`)

**Sistema:** Sistema de Gestión Integral de Laboratorios de la UNSCH (`sgl-unsch`, IS-488)  
**Estilo arquitectónico oficial:** **Arquitectura multi-modular distribuida por dominios** en Cloudflare Workers + Neon PostgreSQL RLS (`ADR-004`, `ADR-006` / `CHG-0012`).

---

## 1. Decisiones de Arquitectura (ADRs)

| ADR | Tema | Estado |
| :--- | :--- | :--- |
| [`ADR-001`](adr/ADR-001-stack-visual-primereact-tailwind.md) | Stack visual: Next.js 15 + PrimeReact 10.9.9 + Tailwind CSS | **ACEPTADO** |
| [`ADR-002`](adr/ADR-002-estilo-arquitectonico.md) | Monolito modular NestJS + Redis (origen *Strangler Fig*) | **EN TRANSICIÓN** (reemplazado progresivamente por `ADR-006`) |
| [`ADR-003`](adr/ADR-003-persistencia-kysely-sql.md) | Persistencia explícita con Kysely + migraciones SQL (sin ORM) | **ACEPTADO** |
| [`ADR-004`](adr/ADR-004-plataforma-cloudflare.md) | Plataforma 100 % Cloudflare + Neon PostgreSQL RLS | **ACEPTADO** |
| [`ADR-005`](adr/ADR-005-cicd-cloudflare-por-rama.md) | CI/CD Cloudflare por rama (`dev` → staging, `main` → producción) | **ACEPTADO** |
| **[`ADR-006`](adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)** | **Arquitectura multi-modular distribuida en Workers de dominio** | **ACEPTADO (`CHG-0012`)** |

---

## 2. Documentos Estructurales y Transición Activa

* **Plan maestro de migración multi-modular:** [`cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md) (Anexos [A](cloud-evolution/ANEXO_A_MATRIZ_PARIDAD_RUTAS.md), [B](cloud-evolution/ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md), [C](cloud-evolution/ANEXO_C_ESTRATEGIA_DE_PRUEBAS_Y_PARIDAD.md), [D](cloud-evolution/ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md)).
* **Mapa modular y fronteras:** [`01-mapa-modular.md`](01-mapa-modular.md) · [`02-dependencias.md`](02-dependencias.md) · [`../backend/boundaries.json`](../backend/boundaries.json).
* **Backend y contratos:** [`04-backend.md`](04-backend.md) · [`../backend/BACKEND_ARCHITECTURE.md`](../backend/BACKEND_ARCHITECTURE.md) · [`../api/openapi.v1.json`](../api/openapi.v1.json).
* **Plataforma Cloudflare y despliegue:** [`07-componentes-cloudflare.md`](07-componentes-cloudflare.md) · [`../deployment/cloudflare-staging.md`](../deployment/cloudflare-staging.md).
* **Frontend y diseño de detalle (SDDs):** [`03-frontend.md`](03-frontend.md) · [`sdd/`](sdd/).
