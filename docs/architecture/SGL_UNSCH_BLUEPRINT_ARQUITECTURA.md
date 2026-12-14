# SGL-UNSCH — Blueprint de Arquitectura Institucional
**Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH**

**Identificador:** SGL-UNSCH-ARC-2026-001  
**Versión:** 2.2.0 — Arquitectura Multi-Modular Distribuida (`ADR-006` / `CHG-0012`)  
**Fecha:** 13 de diciembre de 2026  
**Sistema:** Sistema de Gestión de Laboratorios Universitario (IS-488)  
**Institución de Referencia:** Universidad Nacional de San Cristóbal de Huamanga (UNSCH) — Ayacucho, Perú  
**Alcance:** Modelado integral para la estructura orgánica de la UNSCH (10 Facultades, 28 Escuelas, Centros de Cómputo y Laboratorios Multidisciplinarios) con arquitectura de identidad visual desacoplada (White-Labeling) y preparación comercial para universidades pares.

---

> [!IMPORTANT]
> **Enfoque Institucional Insignia (UNSCH) y Arquitectura Multi-Modular (`ADR-006`):**
> El sistema toma a la **UNSCH** como su primera universidad de referencia (`#4F000B` borgoña institucional, `#FAF7F3` marfil y `#AF8846` dorado según [`IDENTIDAD_VISUAL.md`](../design/IDENTIDAD_VISUAL.md)), con stack visual **ADR-001** (PrimeReact + Tailwind + Lucide React) y **arquitectura multi-modular distribuida en Workers de dominio** (**ADR-006**, `packages/<modulo>-core` + `infra/cloudflare/workers/<modulo>`, con `apps/api` como origen transitorio *Strangler Fig*).

---

## 1. Contexto Institucional y Jerarquía Orgánica de la UNSCH

El sistema modela fielmente la estructura orgánica y académica de la **UNSCH** (conforme a su Estatuto Universitario y licenciamiento institucional mediante **Resolución N.º 050-2018-SUNEDU/CD**):

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                   UNIVERSIDAD NACIONAL DE SAN CRISTÓBAL DE HUAMANGA              │
│                                (UNSCH — Ayacucho)                                │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 ▼                                               ▼
    Facultades Universitarias                      Dependencias Centrales y Apoyo
    (10 Facultades Oficiales)                      • OTIC (Oficina de TI y Comunicaciones)
    • FIMGC (Minas, Geología y Civil)              • Unidad de Control Patrimonial (Abastecimiento)
    • FCEAC (Económicas, Admin. y Contables)       • VRIP (Vicerrectorado de Investigación / FIDE)
    • FCB (Ciencias Biológicas)                    • Comité de Seguridad y Salud en el Trabajo (SST)
    • FIQMA (Química y Metalurgia)                 • Comités de Calidad y Acreditación (ICACIT)
    • FCS (Ciencias de la Salud)                   • Oficina de Gestión Ambiental
    • FCE (Ciencias de la Educación)
    • ... y demás facultades
                 │
                 ▼
    Escuelas Profesionales
    (28 Escuelas: Ing. de Sistemas, Ing. Química, Ing. Civil, Biología, etc.)
                 │
                 ▼
    Laboratorios y Talleres Especializados
    • Laboratorios de Cómputo y Redes (LA-18, LA-30, etc.)
    • Laboratorios de Ciencias Básicas (Física, Química General)
    • Laboratorios Especializados (Biotecnología, Suelos, Metalurgia, etc.)
                 │
                 ▼
    Puestos / Estaciones de Trabajo y Activos TI / Instrumental Científico
    (Computadoras, Servidores, Microscopios, Espectrómetros, Kits de Sensores)
```

---

## 2. Los 6 Módulos Troncales del SGL-UNSCH (89 Requisitos Funcionales)

El catálogo de **89 Requisitos Funcionales (`RF-001` al `RF-089`)** se organiza en **6 módulos de dominio** estrictamente delimitados:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      SGL-UNSCH — MAPA DE MÓDULOS DE DOMINIO                            │
├──────────────────────────┬───────────────────────────┬─────────────────────────────────┤
│ M1: Identidad y Gobierno │ M2: Activos y Patrimonio  │ M3: Mesa de Ayuda y SST UNSCH   │
│ (RF-001..006, 051, 077)  │ (RF-007..017, 041..043,   │ (RF-018..032, 044..045, 048,    │
│ • Cuentas @unsch.edu.pe  │  046, 047, 049, 053, 057, │  050, 059, 061, 068, 071..073,  │
│ • RBAC por Facultad/Lab  │  060, 064..067, 069,      │  075, 080, 082, 084)            │
│ • Jerarquía institucional│  078, 081, 086)           │ • Tickets a soporte OTIC        │
│ • Auditoría Ley 29733    │ • Inventario QR UNSCH     │ • Mantenimiento preventivo      │
│                          │ • Conciliación MEF 0006   │ • Protocolos EPP (Ley 29783)    │
│                          │ • Kardex de reactivos     │ • Hojas MSDS y bioseguridad     │
│                          │ • Residuos RESPEL / RAEE  │ • Préstamos de kits con firma   │
├──────────────────────────┼───────────────────────────┼─────────────────────────────────┤
│ M4: Analítica y Calidad  │ M5: Integridad del Núcleo │ M6: Prácticas Académicas UNSCH  │
│ (RF-033..036, 056, 070,  │ (RF-037..040, 052)        │ (RF-054..055, 058, 062..063,    │
│  072, 074, 087..089)     │ • Auditoría inmutable     │  076, 079, 083, 085)            │
│ • Dashboards OTIC/Decano │ • Idempotencia y versión  │ • Matrícula por puesto de lab   │
│ • Dossier ICACIT/SUNEDU  │ • Concurrencia optimista  │ • Asistencia y bitácora docente │
│ • Costo de reemplazo TCO │ • Health checks en vivo   │ • Lab Readiness (disponibilidad)│
│ • Telemetría IoT en sala │ • Motor AC-01 a AC-14     │ • Layout 2D en tiempo real      │
│ • Matriz de riesgo lab   │                           │ • Open Lab para alumnos UNSCH   │
│                          │                           │ • Corridas FIDE/VRIP investigación│
└──────────────────────────┴───────────────────────────┴─────────────────────────────────┘
```

---

## 3. Arquitectura Tecnológica Específica para la UNSCH

Se adopta una arquitectura de **Monolito Modular Enterprise en TypeScript**, diseñada para maximizar la velocidad de despliegue, minimizar los costos operativos y garantizar la soberanía de datos en los servidores universitarios:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                        CAPA DE PRESENTACIÓN (CLIENTE)                           │
│  Next.js 15 (React 19, TypeScript) · Tailwind CSS · PrimeReact 10.9.9          │
│  Identidad Institucional: Verde Botella (#00482B) y Azul UNSCH (#002855)        │
│  PWA Offline-First (IndexedDB para auditorías en sótanos sin señal WiFi)        │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │ HTTPS / WSS (Cifrado TLS 1.3)
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                     BACKEND INSTITUCIONAL (API REST / WSS)                      │
│  NestJS (Node.js 20/24 LTS) — Monolito Modular con Inyección de Dependencias   │
│  • Seguridad: Guards RBAC, JWT HttpOnly, Rate Limiting anti-fuerza bruta        │
│  • Módulos desacoplados: M1 (Identidad) a M6 (Gestión Académica)                │
│  • Contratos tipados: DTOs validados con Zod / class-validator y OpenAPI Swagger│
└──────────────────┬─────────────────────────────┬────────────────────────────────┘
                   │ Consultas / Transacciones   │ Caché / Eventos
                   ▼                             ▼
┌──────────────────────────────────────┐  ┌───────────────────────────────────────┐
│          POSTGRESQL 16 (BD)          │  │                REDIS 7                │
│  Esquema relacional íntegro          │  │  Caché de catálogos y dashboards     │
│  Claves UUID v4/v7 inmutables        │  │  Lista negra de tokens revocados      │
│  JSONB para especificaciones técnicas│  │  Colas de tareas en segundo plano    │
│  Historial append-only de auditoría  │  │  (BullMQ: reportes y notificaciones)  │
└──────────────────────────────────────┘  └───────────────────────────────────────┘
```

### 3.1 Justificación de las Decisiones Técnicas
* **¿Por qué Next.js 15 + TypeScript?**  
  Permite una experiencia de usuario instantánea y fluida para docentes y técnicos mediante Server Components, compilación standalone ultraligera (menos de 180 MB en contenedor Docker) y renderizado adaptativo en computadoras y tabletas de laboratorio.
* **¿Por qué NestJS en lugar de Microservicios Distribuidos?**  
  Un monolito modular proporciona los límites limpios de los microservicios sin su complejidad de red, fallas parciales ni latencia distribuida. Garantiza **transacciones ACID nativas** en PostgreSQL (esencial para evitar que una reserva se confirme dos veces o que un activo se traslade sin confirmación).
* **¿Por qué PostgreSQL 16 como fuente única de verdad?**  
  Motor estándar de código abierto, robusto y sin costos de licenciamiento para la universidad. Soporta tipos de datos JSONB para fichas técnicas multidisciplinarias y transaccionalidad bancaria.

---

## 4. Identidad Visual y Roles Universitarios de la UNSCH

### 4.1 Paleta de Colores y Tokens Oficiales
* **Verde Botella UNSCH (Primario):** `#00482B` — Aplicado en barras de navegación, botones de acción principal y encabezados institucionales.
* **Azul Institucional UNSCH (Secundario):** `#002855` — Empleado en tarjetas de datos, paneles informativos y métricas de analítica.
* **Oro / Dorado Académico (Acento):** `#D4AF37` — Resaltado de distinciones, acreditaciones y estados destacados.
* **Escala de Estados Oficiales CNEB / Técnicos:**
  * Operativo / Aprobado: `#2E7D32` (Verde esmeralda)
  * En Mantenimiento / Observado: `#ED6C02` (Ámbar preventivo)
  * En Falla / Peligro SST: `#D32F2F` (Rojo crítico)
  * Desconocido / Indeterminado: `#757575` (Gris neutro)

### 4.2 Matriz de Roles y Ámbitos en la UNSCH

El sistema implementa **Control de Acceso Basado en Roles y Ámbito (RBAC / ABAC)**:

| Rol Institucional | Ámbito Territorial | Responsabilidades Clave en SGL-UNSCH |
|---|---|---|
| **`ADMIN_GENERAL_OTIC`** | Universidad completa | Configuración global, catálogo patrimonial, auditoría general, gestión de usuarios de soporte. |
| **`DECANO_FACULTAD`** | Su facultad | Consulta de indicadores de operatividad, aprobación de traslados inter-escuelas, solicitud de bajas. |
| **`DIRECTOR_ESCUELA`** | Su escuela profesional | Generación de dossier de acreditación ICACIT, revisión de cumplimiento de guías de laboratorio. |
| **`RESPONSABLE_LABORATORIO`** | Su laboratorio asignado | Programación de mantenimientos, control de inventario físico, recepción de insumos, layout 2D. |
| **`TECNICO_SOPORTE_OTIC`** | Laboratorios asignados | Diagnóstico de averías, ejecución de mantenimientos correctivos y preventivos, calibración. |
| **`DOCENTE_UNSCH`** | Sus asignaturas y horarios | Consulta de disponibilidad previa (*Lab Readiness*), control de asistencia, verificación de EPP. |
| **`ESTUDIANTE_UNSCH`** | Puesto asignado / Open Lab | Marcación de presencia, reporte guiado de averías con foto QR, turnos libres de estudio. |
| **`CONTROL_PATRIMONIAL`** | Toda la universidad | Conciliación de inventarios según Directiva MEF N.º 0006-2021-EF/54.01, dictámenes de baja. |

---

## 5. Invariantes de Dominio y Reglas No Negociables del Sistema

1. **Desacoplamiento Estricto de Estados (CR-01):**
   * **Condición técnica:** `OPERATIVO`, `EN_FALLA`, `EN_MANTENIMIENTO`, `DESCONOCIDO`.
   * **Situación patrimonial:** `ACTIVO`, `BAJA_EN_TRAMITE`, `DE_BAJA`.
   * **Custodia/Ubicación:** Laboratorio y custodio responsable actual.
   * **Ocupación temporal:** Préstamos y reservas son intervalos de tiempo independientes. Un activo no cambia su estado a "RESERVADO" sustituyendo su condición física.
   * **Aptitud académica:** Cálculo dinámico contextual (`APTO`, `NO_APTO`, `INDETERMINADO`) dependiente de fecha, asignatura y software requerido.
2. **Invariante de Mantenimiento Fallido (CR-02):**
   * Si un técnico ejecuta un mantenimiento y el resultado es `FALLIDO`, **el sistema prohíbe pasar el activo a `OPERATIVO` o cerrar la incidencia como resuelta**.
3. **Idempotencia Transaccional (CR-06):**
   * Toda mutación crítica (traslado, baja, calibración, despacho de reactivos) requiere cabecera `Idempotency-Key`. Reintentos de red no duplican registros en PostgreSQL.
4. **Protección de Datos Personales (Ley 29733):**
   * El código QR público visible en los activos de los laboratorios despliega únicamente una ficha técnica segura (categoría, procesador, RAM, condición técnica). **Nunca expone nombres de estudiantes, números de DNI, direcciones IP ni costos institucionales**.

---

## 6. Organización del Repositorio Dedicado

El proyecto se organizará en una arquitectura modular limpia y sostenible:

```
sgl-unsch/
├── apps/
│   ├── web/                     # Frontend Next.js 15 (Interfaz UNSCH)
│   │   ├── src/
│   │   │   ├── app/             # Rutas por rol (admin, docente, técnico, estudiante)
│   │   │   ├── components/      # UI institucional PrimeReact + Tailwind
│   │   │   └── modules/         # Módulos cliente feature-first
│   │   └── package.json
│   └── api/                     # Backend NestJS (API Institucional)
│       ├── src/
│       │   ├── modules/         # Los 6 módulos troncales (M1 a M6)
│       │   │   ├── identity/    # M1: Usuarios, Roles, Facultades, Escuelas
│       │   │   ├── assets/      # M2: Inventario, QR, Traslados, Bajas, Kardex
│       │   │   ├── support/     # M3: Incidencias, Mantenimiento, SST, Préstamos
│       │   │   ├── analytics/   # M4: KPIs, TCO, Acreditación ICACIT, IoT
│       │   │   ├── integrity/   # M5: Auditoría, Idempotencia, Health Checks
│       │   │   └── academic/    # M6: Sesiones, Puestos, Asistencia, Reservas
│       │   ├── common/          # Guards de seguridad, interceptores de auditoría
│       │   ├── database/        # Migraciones versionadas PostgreSQL 16
│       │   └── main.ts
│       └── package.json
├── packages/
│   ├── contracts/               # DTOs, esquemas Zod e interfaces OpenAPI compartidas
│   └── ui-unsch/                # Componentes y tokens de diseño institucional UNSCH
├── infra/
│   ├── docker/                  # Dockerfiles y docker-compose.yml oficial
│   └── backup/                  # Scripts de respaldo cifrado diario
├── docs/
│   ├── architecture/            # Blueprints arquitectónicos y diagramas C4
│   ├── fase de rfh/             # Las 89 fichas canónicas de requisitos (RF-001..089)
│   └── manuals/                 # Manual de instalación y guías de usuario UNSCH
├── tests/
│   ├── integration/             # Pruebas de integración con base de datos real
│   └── e2e/                     # Pruebas de flujos completos de laboratorio
├── pnpm-workspace.yaml
├── package.json
└── README.md
```

---

## 7. Despliegue en la Infraestructura de la UNSCH

### 7.1 Requisitos del Servidor Institucional (Data Center OTIC / Nube UNSCH)
* **Sistema Operativo:** Ubuntu Server 22.04 / 24.04 LTS o Debian 12.
* **Recursos Mínimos Recomendados:**
  * CPU: 4 núcleos vCPU (x86_64).
  * Memoria RAM: 8 GB (mínimo 4 GB para piloto).
  * Almacenamiento: 80 GB SSD (espacio para base de datos y evidencias fotográficas).
* **Software Base:** Docker Engine 26+, Docker Compose v2, Nginx / Traefik como Reverse Proxy con certificado SSL emitido para `*.unsch.edu.pe`.

### 7.2 Orquestación mediante Docker Compose Oficial
El sistema se levanta de forma reproducible y controlada mediante un único archivo de composición:
1. `sgl-api` (NestJS en puerto interno 3001).
2. `sgl-web` (Next.js en puerto interno 3000).
3. `sgl-postgres` (PostgreSQL 16 en red interna aislada).
4. `sgl-redis` (Redis 7 protegido con contraseña criptográfica).

---

## 8. Plan de Implementación por Fases para la UNSCH

Se definen **4 fases claras y verificables** para la puesta en marcha en la universidad:

```
┌────────────────────────────────────────────────────────────────────────┐
│ FASE 1: Núcleo Transaccional y Control de Acceso (Sprints 1 - 2)       │
│ • Estructurar monorepo e inicializar Next.js 15 y NestJS.              │
│ • Cargar facultades, escuelas y laboratorios piloto (FIMGC / Sistemas).│
│ • Autenticación segura, roles RBAC y registro de usuarios institucionales.│
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ FASE 2: Inventario Físico, Códigos QR y Mesa de Ayuda (Sprints 3 - 4)  │
│ • Registro y carga masiva de activos de los laboratorios LA-18 y LA-30.│
│ • Generación e impresión de etiquetas QR con código patrimonial UNSCH. │
│ • Flujo de incidencias, diagnósticos y mantenimiento correctivo/prev.  │
│ • Ficha pública móvil segura para reporte guiado con fotos.            │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ FASE 3: Gestión Académica, Puestos y Bioseguridad SST (Sprints 5 - 6)  │
│ • Asignación de puestos y control de asistencia a prácticas de lab.    │
│ • Visualizador interactivo 2D del layout de la sala en tiempo real.    │
│ • Hojas de seguridad MSDS y verificación de EPP según Ley N.º 29783.   │
│ • Préstamos de kits de instrumental menor con firma táctil digital.    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ FASE 4: Analítica Avanzada, Acreditación y Smart Lab (Sprints 7 - 8)   │
│ • Dossier automatizado de evidencias de equipamiento para ICACIT/SUNEDU│
│ • Telemetría ambiental IoT de centros de cómputo y servidores.         │
│ • Conciliación patrimonial oficial con la Unidad de Control Patrimonial│
│ • Auditoría final de seguridad y entrega de manuales a la OTIC-UNSCH.  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 9. Criterio de Éxito de la Puesta en Marcha en la UNSCH

El sistema se considerará completado con éxito cuando se demuestre operativamente en un laboratorio real de la UNSCH:
1. **Verificación de Entrada:** Un docente ingresa a su práctica en el laboratorio LA-18, consulta el plano 2D y constata que los 30 puestos cuentan con el software y hardware operativo requerido.
2. **Gestión de Incidencia In Situ:** Un estudiante reporta una falla escaneando el código QR del equipo desde su celular; el técnico de la OTIC recibe la notificación con la fotografía, acude, ejecuta el mantenimiento correctivo y el sistema actualiza el historial sin inconsistencias.
3. **Auditoría y Acreditación:** Al finalizar el semestre, el Director de Escuela genera con un solo clic el informe de cumplimiento de laboratorios y disponibilidad de equipos foliado con firma digital para los pares evaluadores de **ICACIT**.
