# SGL Enterprise — Sistema de Gestión Integral de Laboratorios 🏛️

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![PrimeReact](https://img.shields.io/badge/PrimeReact-10.9-06B6D4?style=for-the-badge&logo=prime)](https://primereact.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![NestJS](https://img.shields.io/badge/NestJS-10.4-E0234E?style=for-the-badge&logo=nestjs)](https://nestjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![pnpm workspaces](https://img.shields.io/badge/pnpm-Workspaces-F69220?style=for-the-badge&logo=pnpm)](https://pnpm.io/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=for-the-badge)](CONTRIBUTING.md)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg?style=for-the-badge)](CODE_OF_CONDUCT.md)

> **Plataforma Universitaria Enterprise para la Gestión de Activos TI, Instrumental Científico, Continuidad Operativa y Acreditación de Laboratorios.**  
> Diseñada bajo arquitectura modular, configurable y comercializable para instalarse en distintas universidades sin duplicar código.  
> **Instancia de Referencia Inicial:** Universidad Nacional de San Cristóbal de Huamanga (**UNSCH** — Ayacucho, Perú).

---

<!-- PROJECT-HEALTH:START -->
## 📊 ESTADO ACTUAL DEL PROYECTO

**Puntuación verificada: N/D — NO VERIFICABLE**

| Dato | Valor |
|---|---|
| Requisitos funcionales | En proceso de auditoría y conciliación inicial |
| Última auditoría | 2026-10-23 |
| Rama / commit | `main` |

*Para ejecutar una auditoría basada en evidencia física, consultar la skill [project-audit-status](.claude/skills/project-audit-status/SKILL.md).*
<!-- PROJECT-HEALTH:END -->

---

## 📌 Enlaces Rápidos y Documentación Central

* 📄 **[Ficha Detallada del Proyecto (ABOUT.md)](ABOUT.md)**: Visión comercial, propuesta de valor, metadatos y cumplimiento normativo.
* 🏛️ **[ADR-001: Stack Visual PrimeReact + Tailwind CSS](docs/architecture/adr/ADR-001-stack-visual-primereact-tailwind.md)**: Decisión aprobada sobre el stack visual, exclusión de Ant Design y auditoría v10.9.9 vs v11.
* 🏢 **[Preparación Comercial Multi-Universidad](docs/architecture/06-preparacion-comercial-multi-universidad.md)**: White-labeling, modelos de aislamiento (Single-Tenant vs SaaS RLS), exportación y auditoría WORM.
* 📋 **[Matriz de Trazabilidad (89 Requisitos Funcionales)](docs/requirements/matriz-rf-arquitectura.md)**: Mapeo completo de `RF-001` al `RF-089` hacia módulos de arquitectura y contratos.
* 📐 **[Blueprint de Arquitectura Institucional](SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md)**: Especificación profunda de la jerarquía orgánica y reglas de negocio.

---

## 📑 Tabla de Contenidos

1. [Acerca del Proyecto](#-acerca-del-proyecto)
2. [Arquitectura y Stack Tecnológico (ADR-001)](#-arquitectura-y-stack-tecnológico-adr-001)
3. [Personalización Institucional y White-Labeling](#-personalización-institucional-y-white-labeling)
4. [Los 6 Módulos Troncales (89 Requisitos Funcionales)](#-los-6-módulos-troncales-89-requisitos-funcionales)
5. [Estructura Física del Repositorio (Monorepo)](#-estructura-física-del-repositorio-monorepo)
6. [Marco Normativo y Legal Peruano](#-marco-normativo-y-legal-peruano)
7. [Requisitos Previos e Instalación Local](#-requisitos-previos-e-instalación-local)
8. [Ecosistema de Agentes de IA y Skills](#-ecosistema-de-agentes-de-ia-y-skills)
9. [Flujo de Trabajo y Ramas (Git Flow)](#-flujo-de-trabajo-y-ramas-git-flow)
10. [Convenciones de Commits](#-convenciones-de-commits)
11. [Gobernanza y Documentación Comunitaria](#-gobernanza-y-documentación-comunitaria)
12. [Equipo y Reconocimientos](#-equipo-y-reconocimientos)
13. [Licencia](#-licencia)

---

## 🌟 Acerca del Proyecto

**SGL Enterprise** es un sistema de gestión integral de nivel universitario que resuelve la fragmentación y falta de trazabilidad en los centros de cómputo, laboratorios de ciencias básicas, biotecnología, ingeniería y talleres especializados.

### Objetivos Clave y Desafíos Resueltos
* **Digitalización y Trazabilidad Patrimonial**: Conciliación física y lógica de bienes muebles (computadoras, servidores, instrumental de laboratorio) con código patrimonial único y QR dinámico según estándares MEF.
* **Continuidad Operativa y Mesa de Ayuda**: Gestión de incidentes con OTIC, seguimiento de mantenimiento preventivo/correctivo y control de disponibilidad (*Lab Readiness*).
* **Seguridad y Salud en el Trabajo (SST)**: Inspecciones periódicas de bioseguridad, hojas de datos de seguridad (MSDS), gestión de residuos peligrosos (RESPEL/RAEE) y protocolos de entrega de EPPs (Ley N.º 29783).
* **Acreditación y Calidad Académica**: Generación automatizada de reportes e indicadores de aforo, tasa de uso de estaciones de trabajo y dossiers de evidencia para licenciamiento **SUNEDU** y acreditación **ICACIT / ABET**.
* **Protección de Datos Personales**: Pista de auditoría inmutable tipo WORM y control de acceso estricto conforme a la **Ley N.º 29733** y su reglamento (**D.S. N.º 016-2024-JUS**).

---

## 🛠️ Arquitectura Multi-Modular y Stack Tecnológico (`ADR-006`)

El sistema adopta el estándar visual **[ADR-001](docs/architecture/adr/ADR-001-stack-visual-primereact-tailwind.md)**, la plataforma **[ADR-004](docs/architecture/adr/ADR-004-plataforma-cloudflare.md)** (Cloudflare + Neon PostgreSQL RLS) y la **arquitectura multi-modular distribuida en Workers de dominio** (**[ADR-006](docs/architecture/adr/ADR-006-arquitectura-multi-modular-workers-dominio.md)** / `CHG-0012`):

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│              CAPA CLIENTE: Next.js 15 + OpenNext (apps/web en Workers)          │
│   PrimeReact 10.9.9 (unsch-lara) + Tailwind CSS + Tokens UNSCH (#4F000B/#AF8846)│
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │ HTTPS / WSS (@sgl-unsch/contracts)
┌────────────────────────────────────────▼────────────────────────────────────────┐
│           EDGE GATEWAY (infra/cloudflare/edge-gateway) + SessionDO / LabRoomDO  │
│   Enrutamiento Strangler Fig (KV ROUTE_OWNERSHIP) · R2 · WAF · Rate Limiting    │
└───────────────────┬───────────────────────────────────────┬─────────────────────┘
                    │ Dominio migrado (O1–O6)               │ Fallback transitorio (M8)
┌───────────────────▼───────────────────────┐   ┌───────────▼─────────────────────┐
│   6 DOMAIN WORKERS (infra/cloudflare/     │   │  apps/api (NestJS 10 Container)  │
│   workers/<modulo>)                       │   │  Origen transitorio Strangler   │
│   identity · assets · support             │   │  Fig (mismos paquetes *-core)   │
│   analytics · integrity · academic        │   └───────────┬─────────────────────┘
└───────────────────┬───────────────────────┘               │
                    │  Núcleos compartidos:                 │
                    │  packages/core-kernel + *-core        │
                    ▼                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│       Neon PostgreSQL 16 (RLS forzado, Kysely + SQL, sin ORM — ADR-003)         │
│       Workers vía Hyperdrive · Transactional Outbox + Cloudflare Queues + R2    │
└─────────────────────────────────────────────────────────────────────────────────┘
```

* **Frontend Web (`apps/web`)**: Next.js 15.5 (React 19, TypeScript estricto) con OpenNext en Cloudflare Workers, Tailwind CSS y PrimeReact 10.9.9 en styled mode (`unsch-lara.css`). **Sin Ant Design**.
* **Núcleos Multi-Modulares (`packages/core-kernel`, `packages/<modulo>-core`)**: Lógica de dominio, casos de uso y repositorios Kysely portables por módulo (`identity`, `assets`, `support`, `analytics`, `integrity`, `academic`), **sin imports cruzados entre dominios** ni dependencias NestJS/Node (forzado por ESLint).
* **Workers de Dominio (`infra/cloudflare/workers/<modulo>`) y Origen Transitorio (`apps/api`)**: 6 Workers independientes sobre Hyperdrive + `SessionDO`; `apps/api` (NestJS 10) actúa únicamente como respaldo transitorio *Strangler Fig* mientras se completan las olas `O1–O6` ([`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](docs/architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)).
* **Contratos Compartidos (`packages/contracts` y `docs/api/openapi.v1.json`)**: DTOs, enums, esquemas Zod y snapshot OpenAPI congelado.
* **Persistencia y Almacenamiento**: Neon PostgreSQL 16 con RLS multi-tenant, migraciones SQL explícitas (`database/migrations/001..009`), R2 para evidencias/manifiestos y `SessionDO` + Queues.

---

## 🎨 Personalización Institucional y White-Labeling

SGL está diseñado para **desplegarse en múltiples universidades sin crear versiones separadas del código**:

1. **Configuración de Referencia Inicial (UNSCH — [`IDENTIDAD_VISUAL.md`](docs/design/IDENTIDAD_VISUAL.md)):**
   * **Borgoña Institucional:** `#4F000B` (granate de portal `#7A1E30`)
   * **Marfil / Fondo Editorial:** `#FAF7F3`
   * **Dorado Académico:** `#AF8846`
2. **Inyección Dinámica sin Recompilación:**
   * La identidad visual se administra a través de `InstitutionProvider` (`apps/web/src/shared/providers/institution-provider.tsx`), el cual inyecta CSS custom properties (`--brand-primary`, `--brand-secondary`, `--brand-accent`, `--brand-header`) en tiempo de ejecución.
   * Las clases de Tailwind CSS utilizan los tokens `bg-brand-primary`, `text-brand-accent`, `bg-brand-header`, permitiendo adaptar el sistema a cualquier otra universidad simplemente ajustando variables de entorno (`NEXT_PUBLIC_INSTITUTION_*`) o cargando la configuración desde un endpoint institucional.
3. **Componentes Empresariales Reutilizables:**
   * **`StatusBadge`**: Insignias semánticas con accesibilidad visual para estados patrimoniales y condiciones técnicas de equipos.
   * **`EmptyState`**: Estados vacíos interactivos con iconografía contextual de Lucide React y acciones sugeridas.
   * **`LoadingSkeleton`**: Animación de carga fluida basada en PrimeReact `Skeleton` para tablas y tarjetas.

---

## 📦 Los 6 Módulos Troncales (89 Requisitos Funcionales)

El catálogo funcional de 89 Requisitos (`RF-001` al `RF-089`) se encuentra estructurado en 6 módulos de dominio:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        SGL — MAPA MODULAR ENTERPRISE (89 RF)                           │
├──────────────────────────┬───────────────────────────┬─────────────────────────────────┤
│ M1: Identidad y Gobierno │ M2: Activos e Instrumental│ M3: Mesa de Ayuda y SST         │
│ (RF-001..006, 051, 077)  │ (RF-007..017, 041..043,   │ (RF-018..032, 044..045, 048,    │
│ • Cuentas institucionales│  046..047, 049, 053, 057, │  050, 059, 061, 068, 071..073,  │
│ • RBAC por Facultad/Lab  │  060, 064..067, 069, 078, │  075, 080, 082, 084)            │
│ • Jerarquía orgánica     │  081, 086)                │ • Tickets de soporte técnico    │
│ • Auditoría Ley 29733    │ • Inventario QR dinámico  │ • Mantenimiento preventivo/corr.│
│                          │ • Conciliación MEF 0006   │ • Protocolos EPP (Ley 29783)    │
│                          │ • Kardex y custodia       │ • Hojas MSDS y bioseguridad     │
│                          │ • Residuos RESPEL / RAEE  │ • Préstamos de kits con firma   │
├──────────────────────────┼───────────────────────────┼─────────────────────────────────┤
│ M4: Analítica y Calidad  │ M5: Integridad del Núcleo │ M6: Prácticas Académicas        │
│ (RF-033..036, 056, 070,  │ (RF-037..040, 052)        │ (RF-054..055, 058, 062..063,    │
│  072, 074, 087..089)     │ • Auditoría inmutable WORM│  076, 079, 083, 085)            │
│ • Dashboards de aforo    │ • Concurrencia optimista  │ • Matrícula por puesto en sala  │
│ • Dossier ICACIT/SUNEDU  │ • Idempotencia (UUID)     │ • Asistencia y bitácora docente │
│ • Costo de reemplazo TCO │ • Health check /health    │ • Lab Readiness de software     │
│ • Telemetría ambiental   │ • Reglas motor AC-01..14  │ • Layout 2D en tiempo real      │
│ • Matriz de riesgo lab   │                           │ • Open Lab y turnos de reserva  │
└──────────────────────────┴───────────────────────────┴─────────────────────────────────┘
```

---

## 📂 Estructura Física del Repositorio (Monorepo)

```text
sgl-unsch/
├── apps/
│   ├── api/                     # Backend NestJS 10 (Monolito Modular)
│   │   ├── src/
│   │   │   ├── common/          # Dynamic RBAC guards, interceptores, filtros globales
│   │   │   ├── modules/         # Los 6 módulos troncales (M1 a M6) y salud
│   │   │   │   ├── health/      # Endpoint /api/v1/health (RF-040)
│   │   │   │   ├── identity/    # M1: Usuarios, Roles, Facultades, Escuelas
│   │   │   │   ├── assets/      # M2: Inventario, QR, Traslados, Bajas
│   │   │   │   ├── support/     # M3: Incidencias, Mantenimiento, SST
│   │   │   │   ├── academic/    # M6: Puestos, Lab Readiness, Asistencia
│   │   │   │   ├── analytics/   # M4: KPIs, TCO, Acreditación ICACIT
│   │   │   │   └── integrity/   # M5: Auditoría Inmutable, Idempotencia
│   │   │   ├── app.module.ts    # Composición de módulos
│   │   │   └── main.ts          # Bootstrap, Swagger OpenAPI 3.1 y CORS
│   │   ├── test/                # Pruebas estructurales e integración
│   │   └── package.json
│   └── web/                     # Frontend Next.js 15 (App Router)
│       ├── src/
│       │   ├── app/             # Rutas por característica y layouts institucionales
│       │   │   ├── (auth)/login # Portal de acceso institucional
│       │   │   ├── (dashboard)/ # Vistas operativas: activos, labs, tickets, analítica
│       │   │   ├── globals.css  # CSS Variables dinámicas (--brand-*) y temas PrimeReact
│       │   │   └── layout.tsx   # Envoltorio con PrimeProvider e InstitutionProvider
│       │   ├── shared/
│       │   │   ├── components/  # StatusBadge, EmptyState, LoadingSkeleton
│       │   │   ├── config/      # institution.ts (Fallback UNSCH y lector de branding)
│       │   │   └── providers/   # institution-provider.tsx, prime-provider.tsx
│       │   └── modules/         # Vistas y componentes feature-based (M1 a M6)
│       ├── tailwind.config.ts   # Mapeo a tokens brand-* y compatibilidad unsch-*
│       └── package.json
├── packages/
│   └── contracts/               # Contratos compartidos (DTOs, branding, enums)
├── database/
│   ├── migrations/              # DDL transaccional versionado (001_initial_schema.sql)
│   └── seeds/                   # Catálogos maestros (facultades, escuelas, roles)
├── infra/
│   └── docker/                  # Docker Compose v2 (PostgreSQL 16, Redis 7)
├── docs/                        # Documentación técnica formal
│   ├── architecture/            # Documentos arquitectónicos (00 a 06)
│   │   ├── adr/                 # ADR-001 (Decisión oficial de stack visual)
│   │   └── 06-preparacion-comercial-multi-universidad.md # Guía comercial y tenencia
│   ├── requirements/            # Matriz integral de requisitos funcionales
│   ├── deployment/              # Guía de despliegue en producción
│   └── fase de rfh/fichas_rf/   # Catálogo completo de las 89 fichas de requisitos
├── scripts/                     # Scripts de validación y migraciones
├── ABOUT.md                     # Ficha comercial y metadatos de repositorio
├── SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md # Blueprint institucional v2.1
├── pnpm-workspace.yaml          # Configuración de espacios de trabajo
├── package.json                 # Scripts raíz del monorepo
├── tsconfig.base.json           # Configuración base estricta de TypeScript
└── .env.example                 # Variables de entorno seguras de referencia
```

---

## ⚖️ Marco Normativo y Legal Peruano

El diseño del sistema cumple estrictamente con el marco legal peruano vigente:

| Norma / Estándar | Ámbito de Aplicación en SGL Enterprise |
| :--- | :--- |
| **Ley N.º 29733 y D.S. N.º 016-2024-JUS** | Protección de datos personales de estudiantes y docentes, consentimiento informado, bitácora de accesos inmutable y derecho ARCO. |
| **Ley N.º 30220 (Ley Universitaria)** | Estándares de calidad de infraestructura y laboratorios para la enseñanza e investigación. |
| **Directiva N.º 0006-2021-EF/54.01 (MEF)** | Gestión de bienes muebles patrimoniales: altas, bajas, traslados internos y conciliación física-contable. |
| **Ley N.º 29783** | Seguridad y Salud en el Trabajo: inspección de botiquines, extintores, señalética, hojas MSDS y entrega de EPPs en talleres. |
| **SUNEDU & ICACIT** | Recopilación de métricas cuantitativas de aforo, tasa de disponibilidad de computadoras y software con licencias vigentes. |

---

## ⚙️ Requisitos Previos e Instalación Local

### Requisitos del Sistema
* **Node.js**: `^20.0.0` o `^22.0.0` LTS (probado en Node.js v22/v26)
* **pnpm**: `^10.0.0` o `^11.0.0` (recomendado: `pnpm@11.3.0`)
* **Git**: `^2.30.0`
* **Docker y Docker Compose v2**: Para instancias locales de PostgreSQL 16 y Redis 7.

### Pasos de Instalación y Ejecución

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch.git
   cd sgl-unsch
   ```

2. **Configurar las variables de entorno:**
   ```bash
   cp .env.example .env
   ```

3. **Instalar dependencias del monorepo:**
   ```bash
   pnpm install
   ```

4. **Levantar base de datos y caché con Docker:**
   ```bash
   pnpm docker:up
   ```

5. **Aplicar migraciones de base de datos:**
   ```bash
   pnpm db:migrate
   ```

6. **Iniciar aplicaciones en modo desarrollo:**
   ```bash
   # Iniciar Frontend y Backend simultáneamente:
   pnpm dev

   # O iniciar cada servicio por separado:
   pnpm dev:api   # API NestJS en http://localhost:3001/api/v1 (Swagger en /api/docs)
   pnpm dev:web   # Web Next.js en http://localhost:3000
   ```

7. **Verificación de calidad, paridad y compilación:**
   ```bash
   pnpm lint              # ESLint 9 + fronteras multi-modulares (0 errores)
   pnpm typecheck         # Chequeo estricto de tipos TypeScript (apps, packages, infra/cloudflare)
   pnpm check:requirements # Línea base de 89 fichas RF y matriz rol × operación
   pnpm check:parity      # Paridad 1:1 NestJS ↔ Anexo A ↔ docs/api/openapi.v1.json
   pnpm test              # Pruebas unitarias/integración API (Jest) y Web (Vitest)
   pnpm test:cloudflare   # Pruebas locales de Workers, DOs, R2 y Workflows
   pnpm build             # Compilación completa de contratos, API y Web
   ```

---

## 🤖 Ecosistema de Agentes de IA y Skills

El repositorio incorpora gobernanza estricta para asistentes de Inteligencia Artificial (Google Antigravity, Claude Code y OpenAI Codex / Copilot):

* **Directivas Principales:** Consulta [AGENTS.md](AGENTS.md), [GEMINI.md](GEMINI.md) y [CODEX.md](CODEX.md).
* **Secuencia de Lectura Canónica:** [`.agents/rules/orden_lectura_obligatorio.md`](.agents/rules/orden_lectura_obligatorio.md).
* **Skills Especializadas (25 habilidades modulares):**
  * 📋 **`make-rf`**: Fichas técnicas de Requisitos Funcionales v2.0 (ISO 29148:2018).
  * 📊 **`project-audit-status`**: Medición de avance y mantenimiento de `PROJECT-HEALTH`.
  * 🛡️ **`primereact-guardian`**: Protocolo de auditoría para componentes PrimeReact en Next.js.
  * 🔒 **`security-ciberseguridad-appsec`**: OWASP Top 10, JWT HttpOnly, validación Zod y sanitización.
  * 📐 **`sdd-authoring`**: Especificaciones de diseño de software bajo la norma IEEE 1016.
  * 🎨 **`director-de-arte` & `frontend-design`**: Interfaces profesionales con diseño de autor.
  * ⚡ **`vercel-react-best-practices`**: Optimización de rendimiento para Next.js 15 y React 19.

---

## 🌿 Flujo de Trabajo y Ramas (Git Flow)

* `main`: Versión estable, blindada y lista para producción (*releases*).
* `develop` / `dev`: Rama de integración continua donde convergen las funcionalidades validadas.
* `feature/<nombre>`: Desarrollo de nuevas características.
* `fix/<nombre>`: Corrección de incidentes o bugs reportados.
* `hotfix/<nombre>`: Parches de emergencia directos para producción.

> ⚠️ **Regla de Integración**: Todo cambio ingresa mediante **Pull Request** revisado, pasando limpiamente `pnpm typecheck`, `pnpm build` y `pnpm test`.

---

## 📝 Convenciones de Commits

Seguimos el estándar **[Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/)**:

Formato: `<tipo>(<alcance opcional>): <descripción concisa>`

| Tipo | Propósito | Ejemplo |
| :--- | :--- | :--- |
| **`feat`** | Incorporación de una nueva funcionalidad | `feat(ui): implement ADR-001 visual stack and white-label branding` |
| **`fix`** | Corrección de un error o bug | `fix(api): fix optimistic concurrency check on asset transfer` |
| **`docs`** | Modificaciones en la documentación | `docs(readme): update enterprise architecture and white-label guide` |
| **`refactor`**| Modificación de código sin alterar comportamiento | `refactor(web): extract status-badge and empty-state components` |
| **`test`** | Creación o actualización de pruebas | `test(api): add e2e test for health check endpoint` |
| **`chore`** | Mantenimiento de dependencias o scripts | `chore(deps): update pnpm lockfile and workspace build approval` |

---

## 🤝 Gobernanza y Documentación Comunitaria

* 📖 **[Acerca de SGL Enterprise (ABOUT.md)](ABOUT.md)**: Ficha técnica, visión y propuesta de valor comercial.
* 🤝 **[Guía de Contribución (CONTRIBUTING.md)](CONTRIBUTING.md)**: Proceso para enviar colaboraciones y crear PRs.
* 🛡️ **[Código de Conducta (CODE_OF_CONDUCT.md)](CODE_OF_CONDUCT.md)**: Normas éticas de convivencia (Contributor Covenant 2.1).
* 🔒 **[Política de Seguridad (SECURITY.md)](SECURITY.md)**: Reporte confidencial y responsable de vulnerabilidades.
* 💬 **[Canales de Soporte (SUPPORT.md)](SUPPORT.md)**: Canales de asistencia y preguntas frecuentes.
* 📋 **[Registro de Cambios (CHANGELOG.md)](CHANGELOG.md)**: Historial cronológico de lanzamientos.

---

## 👥 Equipo y Reconocimientos

* **Líder de Proyecto y Arquitectura de Software**:
  * **Eduardo Sebastián Paipay Vega** — *Escuela Profesional de Ingeniería de Sistemas*
  * **Universidad Nacional de San Cristóbal de Huamanga (UNSCH)**
  * Correo institucional / contacto: [paipayvegabastian@gmail.com](mailto:paipayvegabastian@gmail.com)
  * Perfil de GitHub: [@Eduardo-Sebastian-Paipay-Vega](https://github.com/Eduardo-Sebastian-Paipay-Vega)

Agradecemos a los docentes, personal de soporte de cómputo y estudiantes de la **UNSCH** por sus aportes y colaboración continua en la conceptualización de este sistema de nivel universitario.

---

## 📄 Licencia

Este proyecto está licenciado bajo los términos de la Licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para mayor información.
