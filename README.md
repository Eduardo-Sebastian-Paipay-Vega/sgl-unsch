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

El proyecto está concebido siguiendo principios de diseño limpio (*Clean Architecture*, desacoplamiento modular y patrones orientados al dominio):

* **Arquitectura de Software**: Modelo Modular / Clean Architecture / RESTful APIs.
* **Control de Versiones**: Git & GitHub con flujo de integración continua (CI/CD).
* **Control de Calidad**: Linters, analizadores estáticos de código y suites de pruebas automatizadas.
* **Entornos y Contenedores**: Soporte para entornos locales y contenedores Docker para reproducibilidad.

---

## 📂 Estructura del Repositorio

```text
sgl-unsch/
├── .github/                     # Configuraciones y plantillas oficiales de GitHub
│   ├── ISSUE_TEMPLATE/          # Plantillas de Bugs y Solicitud de Funcionalidades
│   │   ├── bug_report.yml
│   │   ├── feature_request.yml
│   │   └── config.yml
│   ├── workflows/               # Automatización e Integración Continua (CI/CD)
│   │   └── ci.yml
│   └── pull_request_template.md # Plantilla formal para Pull Requests
├── docs/                        # Documentación técnica, diseño de arquitectura y manuales
├── .gitignore                   # Reglas de exclusión de Git
├── CHANGELOG.md                 # Historial estructurado de versiones y cambios
├── CODE_OF_CONDUCT.md           # Código de conducta para la comunidad
├── CONTRIBUTING.md              # Guía completa de contribución para desarrolladores
├── LICENSE                      # Términos de la Licencia MIT
├── README.md                    # Este documento principal
├── SECURITY.md                  # Política de divulgación de vulnerabilidades
└── SUPPORT.md                   # Canales oficiales de soporte y ayuda
```

---

## ⚙️ Requisitos Previos

Antes de desplegar el entorno localmente, asegúrate de contar con:

* **Git**: `^2.30.0`
* **Entorno de ejecución / Runtime**: Acorde a la pila tecnológica elegida (Node.js LTS, PHP o Python según el módulo).
* **Docker y Docker Compose**: *(Recomendado para levantar servicios y bases de datos).*

---

## 🚀 Instalación y Configuración

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch.git
   cd sgl-unsch
   ```

2. **Configurar las variables de entorno:**
   Copia el archivo de ejemplo a tu configuración local:
   ```bash
   cp .env.example .env
   ```
   *(Ajusta las credenciales de base de datos, llaves secretas y URLs según tu entorno).*

3. **Instalar dependencias:**
   Ejecuta el comando correspondiente al gestor de paquetes de tu módulo:
   ```bash
   # Para proyectos Node.js / Frontend
   npm install
   # o pnpm install
   ```

4. **Levantar el entorno de desarrollo:**
   ```bash
   npm run dev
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
