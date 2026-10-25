# SGL - UNSCH 🏛️

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=for-the-badge)](CONTRIBUTING.md)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg?style=for-the-badge)](CODE_OF_CONDUCT.md)
[![UNSCH](https://img.shields.io/badge/UNSCH-Ingenier%C3%ADa%20de%20Sistemas-red.svg?style=for-the-badge)](https://www.unsch.edu.pe)
[![Status: En Desarrollo](https://img.shields.io/badge/Status-En%20Desarrollo-orange.svg?style=for-the-badge)](CHANGELOG.md)

> **Sistema de Gestión (SGL)** de la **Universidad Nacional de San Cristóbal de Huamanga (UNSCH)**.
> Plataforma de software diseñada para la digitalización, trazabilidad, optimización y administración eficiente de procesos institucionales, desarrollada bajo estándares de ingeniería de software de alta calidad.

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

## 📑 Tabla de Contenidos

1. [Acerca del Proyecto](#-acerca-del-proyecto)
2. [Ecosistema de Agentes de IA y Skills](#-ecosistema-de-agentes-de-ia-y-skills)
3. [Arquitectura y Stack Tecnológico](#-arquitectura-y-stack-tecnológico)
4. [Estructura del Repositorio](#-estructura-del-repositorio)
5. [Requisitos Previos](#-requisitos-previos)
6. [Instalación y Configuración](#-instalación-y-configuración)
7. [Flujo de Trabajo y Ramas (Git Flow)](#-flujo-de-trabajo-y-ramas-git-flow)
8. [Convenciones de Commits](#-convenciones-de-commits)
9. [Documentación Oficial de la Comunidad](#-documentación-oficial-de-la-comunidad)
10. [Seguridad](#-seguridad)
11. [Equipo y Reconocimientos](#-equipo-y-reconocimientos)
12. [Licencia](#-licencia)

---

## 🌟 Acerca del Proyecto

El **SGL - UNSCH** surge como una iniciativa estratégica orientada a modernizar y centralizar la gestión operativa, académica y administrativa en el ámbito universitario.

### Objetivos Clave
* **Digitalización Integral**: Reducción de trámites físicos y agilización de flujos de trabajo mediante interfaces accesibles y modernas.
* **Seguridad y Control de Acceso**: Implementación de políticas de autenticación robustas, roles y permisos granulares (RBAC).
* **Trazabilidad y Auditoría**: Registro inmutable de eventos, operaciones y logs para transparencia institucional.
* **Arquitectura Escalable**: Estructura modular, mantenible y desacoplada preparada para la evolución continua.

---

## 🤖 Ecosistema de Agentes de IA y Skills

El repositorio incorpora un conjunto de directivas, reglas de gobernanza y habilidades modulares (*skills*) ubicadas en `.agents/` y `.claude/` para estandarizar el desarrollo asistido por IA:

* **Directivas Principales:** Consulta [AGENTS.md](AGENTS.md), [GEMINI.md](GEMINI.md) (Google Antigravity) y [CODEX.md](CODEX.md) (OpenAI Codex / Copilot) para conocer las reglas de squad, límites de alcance y flujo de trabajo.
* **Secuencia de Lectura Obligatoria:** [`.agents/rules/orden_lectura_obligatorio.md`](.agents/rules/orden_lectura_obligatorio.md).
* **Skills Especializadas Integradas (25 habilidades):**
  * 📋 **`make-rf`**: Generación y verificación de fichas de Requisitos Funcionales v2.0 (ISO/IEC/IEEE 29148:2018).
  * 📊 **`project-audit-status`**: Auditoría cuantitativa de evidencia (0 a 1000) y mantenimiento de la salud del proyecto.
  * 🛡️ **`primereact-guardian`**: Protocolo de calidad para interfaces con PrimeReact en Next.js.
  * 🔒 **`security-ciberseguridad-appsec`**: Controles de ciberseguridad, OWASP Top 10, JWT HttpOnly y prevención SQLi/XSS.
  * 📐 **`sdd-authoring`**: Redacción de documentos de diseño de software bajo la norma IEEE 1016.
  * 🎨 **`director-de-arte` & `frontend-design`**: Diseño visual de autor, Bento Box, microinteracciones y tipografía editorial.
  * ⚡ **`vercel-react-best-practices`**: 58 reglas de optimización de rendimiento en React y Next.js.
  * 🧭 **`plan-mode` & `code-review`**: Planificación de sistemas complejos y revisión automatizada de PRs.

---

## 🛠️ Arquitectura y Stack Tecnológico

El proyecto está concebido siguiendo principios de diseño limpio (**Clean Architecture**, monolito modular institucional y separación estricta de responsabilidades):

* **Frontend Web (`apps/web`)**: Next.js 15 (React 19, App Router, TypeScript 5.7+), Tailwind CSS y PrimeReact 10.9.9 (Lara Light modificado con paleta UNSCH: Verde Botella `#00482B`, Azul `#002855`, Dorado `#D4AF37`).
* **Backend API (`apps/api`)**: NestJS (Node.js 22 LTS, TypeScript), monolito modular estructurado en 6 módulos de dominio (`identity`, `assets`, `support`, `academic`, `analytics`, `integrity`), Dynamic RBAC institucional y documentación OpenAPI 3.1 con Swagger en `/api/docs`.
* **Contratos Compartidos (`packages/contracts`)**: DTOs, interfaces de respuesta, enumeraciones y esquemas de validación compartidos entre backend y frontend.
* **Persistencia y Caché**: PostgreSQL 16 con claves UUID v4/v7, JSONB para fichas técnicas multidisciplinarias y registro inmutable de auditoría (Ley N.º 29733); Redis 7 para listas negras de tokens y colas en segundo plano.
* **Gestor de Monorepo**: `pnpm` workspaces (`pnpm-workspace.yaml`).
* **Contenedores y DevOps (`infra/docker`)**: Orquestación reproducible con Docker Compose v2 y pipelines de validación CI en GitHub Actions.

---

## 📂 Estructura Física del Repositorio (Monorepo)

```text
sgl-unsch/
├── apps/
│   ├── api/                     # Backend NestJS (Monolito Modular)
│   │   ├── src/
│   │   │   ├── common/          # Guards Dynamic RBAC, filtros de error, interceptores
│   │   │   ├── modules/         # Los 6 módulos troncales (M1 a M6) y salud
│   │   │   │   ├── health/      # Endpoint /api/v1/health (RF-040)
│   │   │   │   ├── identity/    # M1: Usuarios, Roles, Facultades, Escuelas
│   │   │   │   ├── assets/      # M2: Inventario, QR, Traslados, Bajas
│   │   │   │   ├── support/     # M3: Incidencias, Mantenimiento, SST
│   │   │   │   ├── academic/    # M6: Puestos, Lab Readiness, Asistencia
│   │   │   │   ├── analytics/   # M4: KPIs, TCO, Acreditación ICACIT
│   │   │   │   └── integrity/   # M5: Auditoría Inmutable, Idempotencia
│   │   │   ├── app.module.ts    # Composición de módulos del backend
│   │   │   └── main.ts          # Bootstrap, Swagger OpenAPI y CORS
│   │   ├── test/                # Pruebas estructurales y de integración
│   │   └── package.json
│   └── web/                     # Frontend Next.js 15 (App Router)
│       ├── src/
│       │   ├── app/             # Rutas por característica y layouts institucionales
│       │   ├── modules/         # Lógica cliente feature-based (M1 a M6)
│       │   └── shared/api/      # Cliente HTTP unificado tipado
│       └── package.json
├── packages/
│   └── contracts/               # Contratos tipados, DTOs y enums compartidos
├── database/
│   ├── migrations/              # DDL transaccional versionado (001_initial_schema.sql)
│   └── seeds/                   # Catálogos maestros (facultades, escuelas, roles)
├── infra/
│   └── docker/                  # Docker Compose v2 y Dockerfiles multi-stage
├── docs/                        # Arquitectura (00 a 05), trazabilidad y requisitos
│   ├── architecture/            # Documentos de diseño arquitectónico formal
│   ├── requirements/            # Matriz de trazabilidad integral RF → Arquitectura
│   ├── deployment/              # Guía de despliegue en servidores UNSCH
│   └── fase de rfh/fichas_rf/   # Catálogo oficial de 89 fichas de requisitos
├── scripts/                     # Scripts de verificación y migraciones de BD
├── .github/workflows/           # CI Pipeline (Lint, Typecheck, Build, Test)
├── pnpm-workspace.yaml          # Configuración de espacios de trabajo
├── package.json                 # Scripts raíz del monorepo
├── tsconfig.base.json           # Configuración base estricta de TypeScript
└── .env.example                 # Plantilla de variables de entorno seguras
```

---

## ⚙️ Requisitos Previos

Antes de desplegar el entorno localmente, asegúrate de contar con:

* **Node.js**: `^20.0.0` o `^22.0.0` LTS (probado en Node.js v26)
* **pnpm**: `^10.0.0` o `^11.0.0` (`corepack enable && corepack prepare pnpm@11.3.0 --activate`)
* **Git**: `^2.30.0`
* **Docker y Docker Compose v2**: *(Para PostgreSQL 16 y Redis 7).*

---

## 🚀 Instalación y Comandos de Ejecución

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

4. **Levantar base de datos y caché en contenedores:**
   ```bash
   pnpm docker:up
   ```

5. **Verificar y aplicar migraciones:**
   ```bash
   pnpm db:migrate
   ```

6. **Iniciar aplicaciones en modo desarrollo:**
   ```bash
   # Iniciar Frontend y Backend simultáneamente:
   pnpm dev

   # O iniciar servicios de forma individual:
   pnpm dev:api   # API NestJS en http://localhost:3001/api/v1 (Swagger en /api/docs)
   pnpm dev:web   # Web Next.js en http://localhost:3000
   ```

7. **Verificación de calidad y pruebas estructurales:**
   ```bash
   pnpm lint        # Verificación de linter
   pnpm typecheck   # Chequeo estricto de tipos TypeScript
   pnpm build       # Compilación completa de contratos, API y Web
   pnpm test        # Ejecución de pruebas estructurales
   ```

---

## 🌿 Flujo de Trabajo y Ramas (Git Flow)

Para mantener una base de código estable, seguimos una estrategia estricta de ramas:

* `main`: Código en producción, versión estable y etiquetada (*releases*).
* `develop`: Rama de integración principal donde convergen las nuevas funcionalidades.
* `feature/<nombre-feature>`: Ramas para desarrollo de nuevas características.
* `bugfix/<nombre-fix>` o `fix/<nombre-fix>`: Ramas para corrección de incidencias.
* `hotfix/<nombre-hotfix>`: Correcciones críticas directas hacia producción.

> ⚠️ **Regla de Oro**: Ningún desarrollador debe realizar `git push` directo a `main` o `develop`. Todo cambio ingresa mediante **Pull Request** revisado y aprobado.

---

## 📝 Convenciones de Commits

Seguimos el estándar **[Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/)**:

Formato general: `<tipo>(<alcance opcional>): <descripción concisa>`

| Tipo | Propósito | Ejemplo |
| :--- | :--- | :--- |
| **`feat`** | Incorporación de una nueva funcionalidad | `feat(auth): agregar soporte para autenticación OAuth2` |
| **`fix`** | Corrección de un error o bug | `fix(api): corregir validación de DNI en registro` |
| **`docs`** | Modificaciones en la documentación | `docs(readme): actualizar guía de despliegue local` |
| **`style`** | Formato, espacios, punto y coma (sin cambios en lógica) | `style(ui): normalizar espaciado en dashboard` |
| **`refactor`**| Refactorización de código sin alterar comportamiento | `refactor(db): optimizar consultas a base de datos` |
| **`test`** | Creación o actualización de pruebas | `test(auth): agregar pruebas unitarias para login` |
| **`chore`** | Mantenimiento de dependencias, scripts o configs | `chore(deps): actualizar versión de librerías` |

---

## 🤝 Documentación Oficial de la Comunidad

El repositorio cuenta con todos los lineamientos de gobernanza y salud comunitaria de GitHub:

* 📖 **[Guía de Contribución](CONTRIBUTING.md)**: Pasos detallados para colaborar, estándares y ciclo de vida de un PR.
* 🛡️ **[Código de Conducta](CODE_OF_CONDUCT.md)**: Normas de convivencia ética y respeto mutuo basadas en Contributor Covenant 2.1.
* 🔒 **[Política de Seguridad](SECURITY.md)**: Procedimiento seguro para reportar vulnerabilidades de manera confidencial.
* 💬 **[Canales de Soporte](SUPPORT.md)**: Dónde y cómo solicitar asistencia o plantear dudas técnicas.
* 📋 **[Registro de Cambios](CHANGELOG.md)**: Historial cronológico de versiones y novedades.

---

## 🔒 Seguridad

La seguridad de los datos de la comunidad universitaria es de máxima prioridad. Si detectas alguna vulnerabilidad, **no abras una incidencia pública**. Por favor consulta nuestra [Política de Seguridad](SECURITY.md) para el reporte responsable.

---

## 👥 Equipo y Reconocimientos

* **Líder de Proyecto / Desarrollador Principal**:
  * **Eduardo Sebastián Paipay Vega** - *Escuela Profesional de Ingeniería de Sistemas* - **UNSCH**
  * Correo de contacto: [paipayvegabastian@gmail.com](mailto:paipayvegabastian@gmail.com)
  * GitHub: [@Eduardo-Sebastian-Paipay-Vega](https://github.com/Eduardo-Sebastian-Paipay-Vega)(alias maricon)

Agradecemos a todos los estudiantes, docentes y colaboradores de la **Universidad Nacional de San Cristóbal de Huamanga** que contribuyen a la mejora continua de este ecosistema de software.

---

## 📄 Licencia

Este proyecto se encuentra bajo la Licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para conocer los términos completos.
