# SGL-UNSCH — Auditoría Inicial y Diagnóstico de Arquitectura

**Identificador:** SGL-UNSCH-AUD-2026-001  
**Versión:** 1.0.0  
**Fecha de Ejecución:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Institución:** Universidad Nacional de San Cristóbal de Huamanga (UNSCH) — Ayacucho, Perú  
**Estado:** AUDITORÍA COMPLETADA — BASE ESTRUCTURAL DEFINIDA  

---

## 1. Estado Inicial del Repositorio

A la fecha de la auditoría (25 de octubre de 2026), el repositorio `sgl-unsch` presenta las siguientes características cuantitativas y cualitativas:

* **Archivos y Directorios Existentes:**
  * Catálogo de Requisitos Funcionales en `docs/fase de rfh/fichas_rf/`: **89 fichas canónicas (`RF-001.md` al `RF-089.md`)**, verificadas con 0 errores mediante linter ISO/IEC/IEEE 29148.
  * Matrices de trazabilidad y consistencia: `EVALUACION_DETALLADA_RF_001_040.md` y `REPORTE_AUDITORIA_CONSISTENCIA_RF.md`.
  * Marco de gobernanza ética y legal en `CODE_OF_CONDUCT.md`: Alineado con Ley N.º 29733 (Datos Personales), Ley N.º 30220 (Ley Universitaria), Ley N.º 29783 (Seguridad y Salud en el Trabajo), y Directiva MEF N.º 0006-2021-EF/54.01.
  * Blueprint arquitectónico de alto nivel en `SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md`.
* **Estado de la Implementación de Código:**
  * **0 líneas de código ejecutable:** No existen manifiestos `package.json`, configuraciones de TypeScript `tsconfig.json`, carpetas `apps/`, `packages/` ni `node_modules/` en la raíz del proyecto.
  * **Persistencia:** No existe esquema físico de base de datos ni migraciones aplicadas.
  * **Infraestructura:** No existen contenedores Docker ni pipelines de CI/CD ejecutables.

---

## 2. Fuentes de Verdad Consultadas

En estricto orden de prelación:
1. **Directiva explícita del usuario:** Enfoque exclusivo, dedicado e institucional para la UNSCH (descarte de sobreingeniería multitenant comercial abstracta).
2. **Catálogo de Requisitos Funcionales Aprobados:** 89 fichas de requisitos funcionales (`RF-001` a `RF-089`).
3. **Normativa Legal y Técnica Universitaria Peruana:**
   * Ley N.º 30220 (Ley Universitaria) y Resolución N.º 050-2018-SUNEDU/CD (Licenciamiento UNSCH).
   * Ley N.º 29733 y D.S. N.º 016-2024-JUS (Protección de Datos Personales).
   * Directiva N.º 0006-2021-EF/54.01 (Gestión de Bienes Muebles Estatales).
   * Estándar OWASP ASVS 5.0 (Nivel 2 de verificación de seguridad).
4. **Blueprint Institucional:** `SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md` (v2.0.0).

---

## 3. Tecnologías Detectadas y Entorno de Ejecución

* **Sistema Operativo:** Windows 10/11 con shell PowerShell.
* **Node.js:** v26.2.0 instalado en PATH.
* **Gestores de Paquetes:** `pnpm` v11.3.0 y `npm` v11.13.0 disponibles.
* **Control de Versiones:** Git 2.4x operativo con rama limpia.
* **Python:** v3.12+ disponible para linters y scripts de verificación.

---

## 4. Problemas e Inconsistencias Observadas

1. **Ausencia de Esqueleto de Aplicación:** Aunque la documentación funcional es exhaustiva (89 RFs formalizados), no existía estructura de carpetas ni contratos que permitan a desarrolladores comenzar a implementar sin riesgo de desalineación arquitectónica.
2. **Riesgo de Divergencia de Contratos:** Sin un paquete compartido de interfaces TypeScript o contratos OpenAPI, el frontend y el backend correrían el riesgo de definir modelos de datos incompatibles (por ejemplo, discrepancias en estados de activos o formatos de fechas).
3. **Potencial Acoplamiento de Base de Datos:** Si no se establecen fronteras modulares claras desde el día 1, las entidades de activos, soporte técnico y gestión académica podrían acoplarse en consultas SQL espagueti sin trazabilidad.

---

## 5. Elementos Reutilizables Identificados

* **Fichas Técnicas de Requisitos:** Las 89 fichas en `docs/fase de rfh/fichas_rf/` contienen precondiciones, entradas, salidas, reglas de negocio y criterios de aceptación Gherkin ya estructurados.
* **Paleta de Identidad Visual Institucional:** Verde Botella (`#00482B`), Azul UNSCH (`#002855`) y Dorado Académico (`#D4AF37`) documentados y listos para ser convertidos en tokens CSS/Tailwind.
* **Jerarquía de Roles Universitarios:** 8 roles claramente tipificados (`ADMIN_GENERAL_OTIC`, `DECANO_FACULTAD`, `DIRECTOR_ESCUELA`, `RESPONSABLE_LABORATORIO`, `TECNICO_SOPORTE_OTIC`, `DOCENTE_UNSCH`, `ESTUDIANTE_UNSCH`, `CONTROL_PATRIMONIAL`).

---

## 6. Riesgos de Modificación y Mitigaciones

| Riesgo Identificado | Impacto | Estrategia de Mitigación |
|---|---|---|
| **R-1: Destrucción de fichas de requisitos existentes** | Crítico | Conservar intacta la ruta `docs/fase de rfh/fichas_rf/` y todas las referencias existentes. |
| **R-2: Introducción de lógica de negocio prematura** | Alto | Construir exclusivamente esqueletos, puertos, contratos, rutas tipadas y DTOs vacíos con código de estado HTTP y mensajes de "no implementado". |
| **R-3: Sobreingeniería de microservicios** | Alto | Adoptar un **Monolito Modular** con paquetes desacoplados en el mismo repositorio, permitiendo transacciones ACID nativas en PostgreSQL. |
| **R-4: Bloqueos de red al instalar dependencias pesadas** | Medio | Utilizar `pnpm workspaces` con enlaces simbólicos locales y dependencias mínimas para la estructura base. |

---

## 7. Decisiones Pendientes (Requieren Aprobación Futura)

* **DP-01: Proveedor de Correo Institucional:** Confirmar si el envío de notificaciones y alertas de soporte técnico utilizará Google Workspace for Education (`@unsch.edu.pe`) vía OAuth2 o servidor SMTP institucional de la OTIC.
* **DP-02: Mecanismo de Firma Táctil en Móvil:** Definir si la captura de firma en entrega de kits de instrumental almacena SVG vectorial o PNG en base64 en storage de objetos (MinIO / S3 on-premise).
* **DP-03: Sensores IoT en Sala de Servidores:** Definir el broker MQTT (Mosquitto o EMQX) para la ingestión de telemetría de temperatura y humedad en centros de cómputo.

---

## 8. Propuesta de Organización Estructural (Monorepo Modular)

Se establece la siguiente estructura canónica:

```
sgl-unsch/
├── apps/
│   ├── api/                     # Backend NestJS (Monolito Modular)
│   └── web/                     # Frontend Next.js 15 (App Router, PrimeReact)
├── packages/
│   └── contracts/               # Contratos compartidos, tipos e interfaces
├── infra/
│   └── docker/                  # Docker Compose y Dockerfiles reproducibles
├── database/
│   └── migrations/              # DDL versionado para PostgreSQL 16
├── docs/                        # Arquitectura, requisitos y guías operativas
├── pnpm-workspace.yaml          # Orquestador del monorepo
└── package.json                 # Scripts raíz unificados
```
