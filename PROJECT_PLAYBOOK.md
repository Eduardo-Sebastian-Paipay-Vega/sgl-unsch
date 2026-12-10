# PROJECT_PLAYBOOK.md — Manual de Ingeniería, Arquitectura y Desarrollo del Proyecto

**Tipo de documento:** Software Repository Engineering Playbook  
**Propósito:** Reconocimiento técnico, documentación arquitectónica y estandarización de modificaciones seguras (Vibe Coding / SDD).  
**Principio rector:** *Comprender antes de modificar.*

---

## 00. Control Documental y Convenciones de Evidencia

| Parámetro | Valor |
| :--- | :--- |
| **Nombre del proyecto** | `sgl-unsch` — Sistema de Gestión Integral de Laboratorios (UNSCH) |
| **Repositorio** | `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch.git` |
| **Rama / Commit analizado** | `dev` @ `45bb790` (árbol de trabajo con cambios en curso) |
| **Fecha de auditoría** | 2026-11-30 |
| **Estado documental** | Validado F6 (`autopilot playbook verificar --strict`) |
| **Stack detectado** | Next.js `^15.1.6`, React `^19.0.0`, PrimeReact `^10.9.9`, Tailwind CSS `^3.4.17`, Vitest `^3.2.7`, NestJS `^10.4.15`, Kysely `^0.28.20`, `pg ^8.23.1`, `ioredis ^5.11.1`, `helmet ^8.3.0`, `@nestjs/throttler ^6.8.0`, `zod ^4.6.7`, `class-validator ^0.14.1`, `nestjs-pino ^4.6.1`, Jest `^29.7.0`, Supertest `^7.3.2`, PostgreSQL 16, Redis 7, pnpm `11.3.0`, Docker Compose |

### Convenciones de evidencia obligatorias
- **CONFIRMADO:** Evidencia directa en código, migraciones o configuración verificada.
- **INFERIDO:** Deducido de la implementación sin documentación explícita adicional.
- **NO IDENTIFICADO:** Sin evidencia suficiente en el repositorio.
- **PENDIENTE:** Requiere confirmación del responsable del proyecto o área usuaria.
- **OBSOLETO:** Presente en el repo pero fuera del flujo vigente (ej. paleta verde/azul anterior reemplazada por borgoña `#4F000B`).

---

## 01. Identidad y Alcance del Proyecto

- **Problema y objetivo (`CONFIRMADO`):** SGL-UNSCH da trazabilidad patrimonial a los bienes de laboratorio de la Universidad Nacional de San Cristóbal de Huamanga (OTIC y Unidad de Control Patrimonial), gestiona la mesa de ayuda y el mantenimiento, la seguridad de laboratorio (SST) y genera evidencias para el licenciamiento SUNEDU y la acreditación ICACIT (`AGENTS.md` §1).
- **Alcance de requisitos (`CONFIRMADO`):** 89 fichas RF v2.0 (`RF-001` a `RF-089`) en [`docs/fase de rfh/fichas_rf/`](docs/fase%20de%20rfh/fichas_rf/): **47 Esenciales (MVP)**, **35 Deseables (Release 2)** y **7 Opcionales (Release 3)** (`docs/plan/PLAN_MAESTRO.md` §II).
- **Out-of-Scope (`CONFIRMADO`):** Docentes y estudiantes no tienen cuenta en el MVP; sin nube pública (GCP/Cloudflare) ni Kubernetes en el MVP (`docs/plan/PLAN_MAESTRO.md` §VI.4, `toolkit.config.json`).
- **Fuentes vivas ya detectadas en el repositorio (`CONFIRMADO`):**
  - `toolkitConfig`: [`toolkit.config.json`](toolkit.config.json)
  - `agentsMd`: [`AGENTS.md`](AGENTS.md)
  - `planMaestro`: [`docs/planeacion/plan-maestro.md`](docs/planeacion/plan-maestro.md) y [`docs/plan/PLAN_MAESTRO.md`](docs/plan/PLAN_MAESTRO.md)
  - `routesMap`: [`docs/arquitectura/routes-map.json`](docs/arquitectura/routes-map.json) y [`docs/arquitectura/CATALOGO_RUTAS.md`](docs/arquitectura/CATALOGO_RUTAS.md)
  - `dbDictionary`: [`docs/bd/db-schema.json`](docs/bd/db-schema.json), [`docs/bd/DICCIONARIO_BD.md`](docs/bd/DICCIONARIO_BD.md) y [`docs/bd/HISTORIAL_CAMBIOS_BD.md`](docs/bd/HISTORIAL_CAMBIOS_BD.md)
  - `designTokens`: [`docs/diseno/design-tokens.json`](docs/diseno/design-tokens.json), [`docs/diseno/DESIGN_TOKENS.md`](docs/diseno/DESIGN_TOKENS.md) y [`docs/design/IDENTIDAD_VISUAL.md`](docs/design/IDENTIDAD_VISUAL.md)
  - `screensSpec`: [`docs/frontend/screens-spec.json`](docs/frontend/screens-spec.json) y [`docs/frontend/00_INDICE_PANTALLAS.md`](docs/frontend/00_INDICE_PANTALLAS.md)
  - `backend`: [`docs/backend/BACKEND_ARCHITECTURE.md`](docs/backend/BACKEND_ARCHITECTURE.md), [`docs/backend/boundaries.json`](docs/backend/boundaries.json) y [`docs/backend/AUDIT_REPORT.md`](docs/backend/AUDIT_REPORT.md)
  - `security` / `qa`: [`docs/seguridad/APPSEC_BASELINE.md`](docs/seguridad/APPSEC_BASELINE.md) y [`docs/qa/QA_STRATEGY.md`](docs/qa/QA_STRATEGY.md)
  - `seo` / `optimization`: [`docs/seo/seo-config.json`](docs/seo/seo-config.json), [`docs/seo/SEO_REPORT.md`](docs/seo/SEO_REPORT.md) y [`docs/optimizacion/landing-opt.config.json`](docs/optimizacion/landing-opt.config.json)
  - `changeManagement`: [`.change-management/registry/changes.json`](.change-management/registry/changes.json) y [`docs/CHANGELOG_INTERNO.md`](docs/CHANGELOG_INTERNO.md)

---

## 02. Inventario Tecnológico (`CONFIRMADO` desde Manifiestos)

- **Manifiestos leídos:** `package.json`, `apps/api/package.json`, `apps/web/package.json`, `packages/contracts/package.json` (`pnpm-workspace.yaml`).
- **Frontend (`apps/web/package.json`):** Next.js `^15.1.6` (App Router), React `^19.0.0`, TypeScript `^5.7.3`, PrimeReact `^10.9.9` (styled, tema `unsch-lara.css`), Tailwind CSS `^3.4.17`, `lucide-react ^0.474.0`, `clsx ^2.1.1`, `tailwind-merge ^3.0.1`, Vitest `^3.2.7`, Testing Library (`@testing-library/react ^16.3.3`).
- **Backend (`apps/api/package.json`):** NestJS `^10.4.15` (`@nestjs/platform-express`, `@nestjs/swagger ^8.1.1`, `@nestjs/throttler ^6.8.0`), Kysely `^0.28.20` + `pg ^8.23.1`, `ioredis ^5.11.1`, `helmet ^8.3.0`, `class-validator ^0.14.1`, `class-transformer ^0.5.1`, `zod ^4.6.7`, `nestjs-pino ^4.6.1`, Jest `^29.7.0`, Supertest `^7.3.2`.
- **Contratos (`packages/contracts/package.json`):** `@sgl-unsch/contracts` en TypeScript `^5.7.3`.
- **Base de datos y caché:** PostgreSQL 16 (`database/migrations/001..005` en SQL plano, sin ORM de modelos — `ADR-003`), Redis 7.

---

## 03. Arquitectura de Software Real

- **Patrón real (`CONFIRMADO`):** Monorepo `pnpm` con **Monolito Modular en NestJS** organizado por dominio y 4 capas (`presentation → application → domain ← infrastructure`) en `apps/api/src/modules/`, **Frontend Feature-First en Next.js 15** (`apps/web/src/modules/` + orquestación de rutas en `apps/web/src/app/`) y paquete de contratos compartidos `@sgl-unsch/contracts` (`packages/contracts/src/`).
- **Dirección de dependencias (`CONFIRMADO`):** `Presentation (Controllers/Routes) → Application (Use Cases/Services) → Domain (Entities/State Machines) ← Infrastructure (Kysely/Redis/Adapters)`. Ningún módulo importa `infrastructure/` o `domain/` internos de otro módulo (`docs/backend/boundaries.json`, `BE-007`).

```mermaid
flowchart LR
    WEB["apps/web (Next.js 15 · Feature-First)"] -->|"@sgl-unsch/contracts + HTTP"| API["apps/api (NestJS 10 · Presentation)"]
    API --> APP["Application Services / Use Cases"]
    APP --> DOM["Domain (FSM & Invariantes)"]
    INF["Infrastructure (Kysely + Redis)"] --> DOM
    INF --> PG[("PostgreSQL 16 (001..005)")]
    INF --> RD[("Redis 7")]
```

---

## 04. Estructura del Repositorio y Archivos Críticos

| Directorio | Responsabilidad | ¿Modificar? | Restricciones |
| :--- | :--- | :---: | :--- |
| `/apps/web` | Frontend Next.js 15 (`app/`, `modules/`, `shared/`) | Según alcance | Cumplir `primereact-guardian` (G0–G6), `IDENTIDAD_VISUAL.md` y `scope.json` |
| `/apps/api` | Backend NestJS 10 (`modules/`, `common/`, `infrastructure/`) | Según alcance | Respetar capas `BE-001..BE-008`, `boundaries.json` y `routes-map.json` |
| `/packages/contracts` | DTOs, enums e interfaces compartidas `@sgl-unsch/contracts` | Con cuidado | Compila primero en `pnpm build`; alinear con `001..005` y `modelos-estado.md` |
| `/database` | Migraciones SQL (`001..005`) y semilla (`01_catalogo_institucional.sql`) | Solo aditivo | Prohibido editar migraciones ya aplicadas; crear `006+` y registrar con `autopilot bd registrar` |
| `/docs` | Documentación viva (requisitos, arquitectura, SDDs, diseño, BD, QA, seguridad, SEO) | Sí (actualización) | No editar manualmente `matriz-rf-arquitectura.md` (usar `check-matriz.mjs`) |
| `/infra` | Docker Compose y configuración on-premise OTIC-UNSCH | Solo con aprobación | Sin credenciales reales |
| `/scripts` | Utilidades de migración, requisitos (`check-matriz.mjs`) y specs | Según alcance | Mantener compatibilidad con CI (`.github/workflows/ci.yml`) |
| `/scr` | Carpeta heredada en raíz (`CONFIRMADO` presente en disco) | No | Verificar contenido antes de tocar o depurar |

---

## 05. Arquitectura Modular y Matriz de Dependencias

- **Módulos de dominio (`CONFIRMADO`, `AGENTS.md` §1 y `docs/backend/boundaries.json`):**
  - **M1 `identity`:** Autenticación, sesiones `sgl_sid`, roles/ámbitos RBAC y estructura organizacional (`facultades`, `escuelas`, `laboratorios`). En `apps/api`: capas `application/domain/infrastructure/presentation` creadas en avance parcial.
  - **M2 `assets`:** Inventario patrimonial, bienes TI, fichas QR públicas, traslados, bajas, insumos y conciliación. En `apps/api`: capas `domain/infrastructure/presentation` en avance parcial.
  - **M3 `support`:** Mesa de ayuda, incidencias (FSM única), diagnósticos, mantenimientos, metrología, SST y préstamos de kits. En `apps/api`: stub (`NotImplementedException`).
  - **M4 `analytics`:** Dashboards ejecutivos, confiabilidad, TCO y dossiers SUNEDU/ICACIT. En `apps/api`: stub (`NotImplementedException`).
  - **M5 `integrity` + `health`:** Auditoría WORM, idempotencia híbrida y probes de salud. En `apps/api`: `health` implementado (3 endpoints productivos); `integrity` con estructura de capas en construcción.
  - **M6 `academic`:** Puestos de trabajo, reservas, prácticas y asistencia. En `apps/api`: stub (`NotImplementedException`).
- **Frontend (`CONFIRMADO`):** `50` pantallas especificadas en `docs/frontend/screens-spec.json` (`100%` cobertura de rutas); `18` adaptadores en `apps/web/src/modules/*/adapters/` operando como `@frontend-first-stub` (`docs/backend/AUDIT_REPORT.md` §3); `15` pantallas de estado/error del sistema cableadas (`CHG-0001`).

---

## 06. Flujos de Ejecución (E2E y Críticos)

- **Autenticación y Sesión (`RF-001`, `CONFIRMADO` en diseño/contratos):** `POST /api/v1/auth/login` → cookie `sgl_sid` (`HttpOnly; Secure; SameSite=Strict`, 60 min / 30 min) en Redis + `X-CSRF-Token` → `SessionAuthGuard` → `CsrfGuard` → `DynamicRbacGuard` (`ambitos_usuario`).
- **Ficha Pública QR (`RF-047`, `CONFIRMADO` en `routes-map.json`):** `GET /qr/[codigo]` → `GET /api/v1/public/activos/qr/{token}` sin sesión, DTO de campos cerrados, rate limit 60 req/min por IP, enmascaramiento en logs (`safeUrl`), `noindex, nofollow`.
- **Mutaciones Patrimoniales Críticas (`RF-037`, `RF-038`, `RF-039`, `CONFIRMADO`):** Validación DTO → verificación `Idempotency-Key` (`idempotencia_operaciones` + Redis) → locking optimista (`version` / `If-Match`) → transacción Kysely → inserción obligatoria en `auditoria_eventos` (protegida WORM por `fn_bloquear_mutacion()`).
- **Ciclo de Incidencias (`modelos-estado.md`, `CONFIRMADO`):** FSM única `REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA` (o `CANCELADA`).

---

## 07. Arquitectura de Base de Datos

- **Fuente viva confirmada (`CONFIRMADO`):** [`docs/bd/db-schema.json`](docs/bd/db-schema.json), [`docs/bd/DICCIONARIO_BD.md`](docs/bd/DICCIONARIO_BD.md) (con diagrama `erDiagram` Mermaid) y [`docs/bd/HISTORIAL_CAMBIOS_BD.md`](docs/bd/HISTORIAL_CAMBIOS_BD.md) (`DB-0001`), extraídos desde `database/migrations/001..005` y `database/seeds/01_catalogo_institucional.sql`.
- **Métricas reales (`CONFIRMADO`):** **37 tablas** y **68 relaciones FK** en PostgreSQL 16 que cubren los 47 RFs Esenciales del MVP (`33` tablas adicionales proyectadas `POR DEFINIR R2/R3` en `docs/backend/boundaries.json`).
- **Inmutabilidad WORM (`CONFIRMADO`):** `fn_bloquear_mutacion()` protege `auditoria_eventos` (`UPDATE/DELETE/TRUNCATE`) y 7 tablas *append-only*.
- **Nota de auditoría (`CONFIRMADO`):** `002_identidad_integridad.sql` contiene `DROP COLUMN esta_activo`, `DROP COLUMN facultad_id` (migración histórica ya aplicada) y la sentencia `TRUNCATE ON auditoria_eventos` dentro del `CREATE TRIGGER` WORM; por ello `autopilot bd auditar` requiere `--allow-destructive` para línea base histórica.

---

## 08. Contratos de Comunicación (API, Internos e Integraciones)

- **Fuente viva confirmada (`CONFIRMADO`):** [`docs/arquitectura/routes-map.json`](docs/arquitectura/routes-map.json) y [`docs/arquitectura/CATALOGO_RUTAS.md`](docs/arquitectura/CATALOGO_RUTAS.md) (`0` errores, `0` avisos en `autopilot rutas auditar --strict`), más [`docs/backend/00_INDICE_RUTAS_BACKEND_RF_CU.md`](docs/backend/00_INDICE_RUTAS_BACKEND_RF_CU.md).
- **Formato de errores (`CONFIRMADO` en `HttpExceptionFilter` y `BACKEND_ARCHITECTURE.md`):** RFC 9457 (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`, `code`, `statusCode`, `message`, `path`, `correlationId`, `timestamp`). Pendiente cerrar decisión `PM-03` sobre compatibilidad del sobre `{ success, data, error }`.

---

## 09. Frontend y Sistema de Diseño

- **Tokens y fuente de verdad (`CONFIRMADO`):** [`docs/design/IDENTIDAD_VISUAL.md`](docs/design/IDENTIDAD_VISUAL.md) (borgoña `#4F000B`, marfil `#FAF7F3`, dorado `#AF8846`), [`docs/diseno/design-tokens.json`](docs/diseno/design-tokens.json), [`docs/diseno/DESIGN_TOKENS.md`](docs/diseno/DESIGN_TOKENS.md) y [`docs/diseno/design-tokens.generated.css`](docs/diseno/design-tokens.generated.css). `autopilot tokens auditar --strict` pasa con `0` errores y 4/4 checks WCAG 2.2 AA en verde.
- **Librería UI (`CONFIRMADO`):** PrimeReact `10.9.9` (modo styled, tema `unsch-lara.css`) + Tailwind CSS `3.4`, gobernado por el protocolo `primereact-guardian` (G0–G6).
- **Aislamiento del Landing Público (`CONFIRMADO`):** [`.claude/landing-design/scope.json`](.claude/landing-design/scope.json) + [`.claude/landing-design/tokens-bridge.json`](.claude/landing-design/tokens-bridge.json) protegen la intranet frente a estilos exclusivos de `/` (`apps/web/src/modules/landing/`).
- **Especificación SDD (`CONFIRMADO`):** `50` pantallas en [`docs/frontend/screens-spec.json`](docs/frontend/screens-spec.json) y 15 pantallas de estado del sistema (`CHG-0001`).

---

## 10. Seguridad y Control de Acceso

- **Fuente viva confirmada (`CONFIRMADO`):** [`docs/seguridad/APPSEC_BASELINE.md`](docs/seguridad/APPSEC_BASELINE.md) y [`docs/requirements/matriz-rol-operacion.md`](docs/requirements/matriz-rol-operacion.md).
- **Roles MVP (`CONFIRMADO`):** Catálogo cerrado de 4 roles (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`).
- **Postura actual (`CONFIRMADO`):** `helmet`, `@nestjs/throttler`, `class-validator`, `zod`, Kysely parametrizado, `nestjs-pino` con redacción de secretos/cookies, `.env` en `.gitignore` y `.gitleaks.toml`. Sin credenciales reales en documentación ni código.

---

## 11. Infraestructura y Despliegue

- **Entorno objetivo (`CONFIRMADO`):** Despliegue on-premise en servidores **OTIC-UNSCH** mediante Docker Compose ([`infra/docker/docker-compose.yml`](infra/docker/docker-compose.yml), [`docs/deployment/guia-despliegue.md`](docs/deployment/guia-despliegue.md)).
- **Dominio canónico (`CONFIRMADO`):** `https://laboratorios.unsch.edu.pe` (TLS terminado por proxy inverso OTIC con certificado `*.unsch.edu.pe`).
- **Cloud excluido (`CONFIRMADO`):** No aplica Google Cloud Platform (`diagnostico-staging`, `update-main-staging`) ni Cloudflare (`cl-flare`).

---

## 12. Estándares de Desarrollo

- Respetar arquitectura Feature-First por módulo, cero duplicación de lógica y cero valores hex hardcodeados en UI (`IDENTIDAD_VISUAL.md` §15).
- Mantener la cadena de calidad del monorepo (`pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`) y los auditores del toolkit (`autopilot pt gate`).
- Todo cambio `C2–C4` requiere ficha `CHG-XXXX` (`/change-governance`), actualización de `docs/CHANGELOG_INTERNO.md` y commits convencionales `tipo(CHG-XXXX): ...`.

---

## 13. Zonas Protegidas y Matriz de Permisos de Modificación

| Tipo de modificación | Política |
| :--- | :--- |
| Lectura y auditoría | Permitida |
| Corrección localizada en módulo asignado | Permitida dentro del alcance aprobado (`CHG-XXXX` en C2–C4) |
| `AGENTS.md`, `main` (rama blindada), `database/migrations/001..005` ya aplicadas | **Solo lectura — prohibido sobrescribir o hacer push directo a `main`** |
| `protectedSourcePaths` de `.claude/landing-design/scope.json` | **Protegido frente a cambios del landing público** |
| Cambios de arquitectura / esquema BD (`006+`) / dependencias / Auth-RBAC / despliegue | **Requiere aprobación explícita y ficha `CHG-XXXX`** |

---

## 14. Testing, Comandos Verificados y Línea Base

| Script | Comando real | Estado |
| :--- | :--- | :---: |
| `build` | `pnpm --filter @sgl-unsch/contracts run build && pnpm --filter @sgl-unsch/api run build && pnpm --filter @sgl-unsch/web run build` | CONFIRMADO |
| `typecheck` | `pnpm --filter @sgl-unsch/contracts run build && pnpm --recursive run typecheck` | CONFIRMADO |
| `lint` | `pnpm --recursive run lint` | CONFIRMADO |
| `test` | `pnpm --recursive run test` (Jest en `api` + Vitest en `web`) | CONFIRMADO |
| `test:cov` | `pnpm --filter @sgl-unsch/api run test:cov` (meta ≥ 70 %) | CONFIRMADO |
| `check:requirements` | `node scripts/requirements/check-matriz.mjs && node scripts/requirements/build-matriz-roles.mjs` | CONFIRMADO |
| `db:migrate:check` | `node scripts/run-migrations.mjs --check` | CONFIRMADO |

- **Estrategia QA (`CONFIRMADO`):** [`docs/qa/QA_STRATEGY.md`](docs/qa/QA_STRATEGY.md) (`21` archivos de pruebas unitarias, `0` hallazgos `QA-001..QA-006`).
- **Línea base registrada (`CONFIRMADO`):** [`docs/engineering/baseline.json`](docs/engineering/baseline.json) (archivos modificados/no rastreados preexistentes en `git status` al auditar: **300**).

---

## 15. Flujo Estándar de Modificación (Fases 0–9)

Seguir obligatoriamente: `0 Delimitar → 1 Auditar → 2 Mapa de Impacto → 3 Diseñar → 4 Autorización → 5 Implementar → 6 Validar → 7 Revisar git diff → 8 Documentar → 9 Integrar en dev (con permiso)`.

---

## 16. Deuda Técnica y Riesgos (`DT-XXX`)

| ID | Problema | Impacto | Prioridad | Evidencia | Estado |
| :--- | :--- | :--- | :---: | :--- | :---: |
| `DT-001` | Módulos `support`, `analytics`, `academic` y parte de `identity`/`assets`/`integrity` con stubs `NotImplementedException` y endpoints legacy en inglés | Bloquea flujo real E2E en producción | Alta | `docs/backend/AUDIT_REPORT.md` §1 | Pendiente |
| `DT-002` | Los 18 adaptadores de `apps/web/src/modules/*/adapters/` operan como `@frontend-first-stub` (incluye 3 rutas bloqueadas y drift de nombres) | Sin persistencia real desde UI | Alta | `docs/backend/AUDIT_REPORT.md` §3 | Pendiente |
| `DT-003` | Desfase en `packages/contracts/src/` (`identity`, `assets`, `support`, `academic`, `analytics`) y `database.types.ts` (solo 1/37 tablas) | Riesgo de incompatibilidad API-Web-BD | Alta | `docs/backend/AUDIT_REPORT.md` §2 y §4 | Pendiente |
| `DT-004` | Faltan `SessionAuthGuard`, `CsrfGuard`, `MachineTokenGuard`, `DynamicRbacGuard` *fail-closed* y `--appendonly yes` en Redis | Riesgo crítico de seguridad y revocación | Crítica | `docs/backend/AUDIT_REPORT.md` §4, `APPSEC_BASELINE.md` | Pendiente |
| `DT-005` | 2 hallazgos `SEC-003` (`HIGH`) por `dangerouslySetInnerHTML` en `SafeMarkdownView.tsx:7` y `layout.tsx:32` | Riesgo XSS si `SafeMarkdownView` renderiza entrada no sanitizada | Alta | `autopilot seguridad auditar`, `APPSEC_BASELINE.md` | Pendiente |
| `DT-006` | `313` avisos de tokens duplicados en `.agents/skills/motion-design-engineer` y `.claude/skills/motion-design-engineer`; ausencia de `tests/seo/` (`SEO-QA-001`) | Ruido en auditoría de tokens y falta de regresión SEO automatizada | Baja | `autopilot tokens auditar`, `autopilot busqueda auditar` | Pendiente |

---

## 17. Decisiones Arquitectónicas (ADR)

- **Fuente primaria de ADRs arquitectónicos (`CONFIRMADO`):** [`docs/architecture/adr/`](docs/architecture/adr/):
  - `ADR-001-stack-visual-primereact-tailwind.md`
  - `ADR-002-estilo-arquitectonico.md`
  - `ADR-003-persistencia-kysely-sql.md`
- Registro de línea base de ingeniería en [`docs/engineering/adr/ADR-001.md`](docs/engineering/adr/ADR-001.md).

---

## 18. Criterios de Finalización del Playbook

- [x] Stack y estructura confirmados (`package.json` raíz + `api` + `web` + `contracts`)
- [x] Patrón real y capas demostrados (`BACKEND_ARCHITECTURE.md`, `boundaries.json`)
- [x] Módulos y flujos E2E documentados (`AUDIT_REPORT.md`, `routes-map.json`)
- [x] BD y contratos mapeados (`DICCIONARIO_BD.md`, `DB-0001`, `37` tablas / `68` FKs)
- [x] Zonas protegidas, comandos y línea base validados (`baseline.json`, `APPSEC_BASELINE.md`, `QA_STRATEGY.md`, `DESIGN_TOKENS.md`, `SEO_REPORT.md`)

---

## 19. Preguntas Pendientes (`P-XXX` / `PM-XXX`)

| ID | Pregunta | Motivo | Responsable | Estado |
| :--- | :--- | :--- | :--- | :---: |
| `P-01..P-09` | Decisiones de conciliación funcional de requisitos (ej. cierre tácito a los 7 días, roles MVP) | Documentadas en `docs/requirements/conciliacion-conflictos.md` §4 | Líder de Proyecto / Área Usuaria | Pendiente |
| `PM-01, PM-03..PM-06` | Catálogo cerrado de roles (4 vs 8), sobre RFC 9457 vs `{success,data,error}`, tratamiento de DNI (Ley 29733), multi-lab por rol y unificación visual | Documentadas en `docs/planeacion/plan-maestro.md` | Líder de Proyecto / Arquitectura | Pendiente |

---

## 20. Principio Final de Ingeniería

**Primero comprender. Después diseñar. Luego implementar. Finalmente validar.**
