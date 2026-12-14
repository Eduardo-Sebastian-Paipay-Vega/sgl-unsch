# SGL-UNSCH — Mapa Modular de Dominio (Serverless Multi-Tenant)

**Identificador:** SGL-UNSCH-MOD-2026-001  
**Versión:** 2.0.0  
**Fecha:** 6 de diciembre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Institución:** Universidad Nacional de San Cristóbal de Huamanga (UNSCH) — Ayacucho, Perú  

---

## 1. Inventario Canónico de Módulos (M1 a M6)

El sistema SGL-UNSCH agrupa los **89 Requisitos Funcionales (`RF-001` al `RF-089`)** en **6 módulos troncales de dominio**, diseñados bajo una **Arquitectura Multi-Modular Distribuida, Serverless, Event-Driven y Multi-Tenant** sobre Cloudflare Workers (`packages/<modulo>-core` + `infra/cloudflare/workers/<modulo>`, con `apps/api` NestJS únicamente como origen transitorio *Strangler Fig*; ver [`ADR-006`](adr/ADR-006-arquitectura-multi-modular-workers-dominio.md) y [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)):

| ID | Nombre Canónico | Responsabilidad Principal | RFs Asociados | SDD, Pantallas y Migración (Fase F3) |
|---|---|---|---|---|
| **M1** | **`identity`** (Identidad, Seguridad y Estructura Organizacional) | Autenticación institucional `@unsch.edu.pe` (incluyendo auto-registro JIT `P-03 (b)`), RBAC dinámico jerárquico por facultad y laboratorio (**6 roles canónicos**), aislamiento multi-tenant (`tenants` + RLS) y trazabilidad Ley N.º 29733. | RF-001 al RF-006, RF-051, RF-077 (8 RFs) | [`SDD-M1-M5-identity-integrity.md`](sdd/SDD-M1-M5-identity-integrity.md) · [Pantallas M1](ESPECIFICACION_PANTALLAS_SGL_UNSCH.md#sección-2-m1--identidad-seguridad-y-estructura-organizacional) · [`002_identidad_integridad.sql`](../../database/migrations/002_identidad_integridad.sql) + [`006_multi_tenant_rls.sql`](../../database/migrations/006_multi_tenant_rls.sql) |
| **M2** | **`assets`** (Inventario y Activos TI) | Inventario físico (3 ejes de estado), códigos QR institucionales, catálogo de hardware/instrumental, carga masiva atómica, telemetría por PC, conciliación MEF y Kardex PEPS de insumos. | RF-007 al RF-017, RF-041 al RF-043, RF-046..049, RF-053, RF-056, RF-057, RF-060, RF-064..067, RF-069, RF-074, RF-078, RF-081, RF-086 (31 RFs) | [`SDD-M2-assets.md`](sdd/SDD-M2-assets.md) · [Pantallas M2](ESPECIFICACION_PANTALLAS_SGL_UNSCH.md#sección-3-m2--inventario-y-activos-ti) · [`003_activos.sql`](../../database/migrations/003_activos.sql) |
| **M3** | **`support`** (Soporte, Mantenimiento, Metrología y SST) | Mesa de ayuda técnica OTIC (máquina de estados única), órdenes de mantenimiento correctivo y preventivo, reporte guiado QR, protocolos SST/MSDS/EPP y préstamos de kits de instrumental. | RF-018 al RF-030, RF-044, RF-045, RF-050, RF-059, RF-061, RF-068, RF-073, RF-075, RF-080, RF-082, RF-084 (24 RFs) | [`SDD-M3-support.md`](sdd/SDD-M3-support.md) · [Pantallas M3](ESPECIFICACION_PANTALLAS_SGL_UNSCH.md#sección-4-m3--soporte-mantenimiento-metrología-y-sst) · [`004_soporte_mantenimiento_sst.sql`](../../database/migrations/004_soporte_mantenimiento_sst.sql) |
| **M4** | **`analytics`** (Analítica, Reportes y Calidad) | Dashboard operativo por laboratorio, timeline de dominio del activo, mapa 2D interactivo, dossier de evidencias SUNEDU/ICACIT, TCO, riesgos y monitoreo ambiental IoT. | RF-031 al RF-036, RF-052, RF-058, RF-070 al RF-072, RF-087 al RF-089 (14 RFs) | [`SDD-M4-M6-analytics-academic.md`](sdd/SDD-M4-M6-analytics-academic.md) · [Pantallas M4](ESPECIFICACION_PANTALLAS_SGL_UNSCH.md#sección-5-m4--analítica-reportes-y-calidad) · [`005_academico_analitica.sql`](../../database/migrations/005_academico_analitica.sql) |
| **M5** | **`integrity`** (Seguridad, Integridad y Observabilidad) | Registro inmutable de auditoría forense (`auditoria_eventos`), historial de dominio (`eventos_dominio`), Transactional Outbox (`outbox_despacho`), concurrencia optimista (`version`), idempotencia durable y sondas `/health/live` y `/health/ready`. | RF-037 al RF-040 (4 RFs) | [`SDD-M1-M5-identity-integrity.md`](sdd/SDD-M1-M5-identity-integrity.md) · [Pantallas M5](ESPECIFICACION_PANTALLAS_SGL_UNSCH.md#sección-6-m5--seguridad-integridad-y-observabilidad) · [`002_identidad_integridad.sql`](../../database/migrations/002_identidad_integridad.sql) + [`006_multi_tenant_rls.sql`](../../database/migrations/006_multi_tenant_rls.sql) |
| **M6** | **`academic`** (Gestión Académica de Laboratorios) | Grupos y asignación de puestos de trabajo, asistencia y bitácora inmutable de sesiones de práctica, despacho de insumos PEPS por sesión, reservas, Open Lab e investigación. | RF-054, RF-055, RF-062, RF-063, RF-076, RF-079, RF-083, RF-085 (8 RFs) | [`SDD-M4-M6-analytics-academic.md`](sdd/SDD-M4-M6-analytics-academic.md) · [Pantallas M6](ESPECIFICACION_PANTALLAS_SGL_UNSCH.md#sección-7-m6--gestión-académica-de-laboratorios) · [`005_academico_analitica.sql`](../../database/migrations/005_academico_analitica.sql) |

---

## 2. Detalle de Límites y Responsabilidades por Módulo

### M1: Módulo `identity` (Identidad y Gobierno UNSCH)
* **Propósito:** Ser la autoridad de autenticación y autorización del sistema.
* **Entidades Propietarias:** `usuarios`, `roles`, `permisos`, `facultades`, `escuelas`, `laboratorios_usuarios` (relación de asignación).
* **Dependencias Permitidas:** `packages/contracts`, infraestructura de hash criptográfico (bcrypt/argon2).
* **Dependencias Prohibidas:** Depender de `assets`, `support`, `academic` o `analytics`.
* **Contratos Expuestos:** `IIdentityService`, `ValidateUserToken`, `HasPermission(role, scope)`.

### M2: Módulo `assets` (Activos y Patrimonio)
* **Propósito:** Mantener el estado físico, técnico, documental y patrimonial de todos los bienes de los laboratorios.
* **Entidades Propietarias:** `activos`, `componentes_hardware`, `software_instalado`, `traslados_activos`, `bajas_patrimoniales`, `kardex_reactivos`, `residuos_laboratorio`.
* **Dependencias Permitidas:** `identity` (para validar custodios y laboratorios), `packages/contracts`, `integrity` (para auditoría e idempotencia).
* **Dependencias Prohibidas:** Depender directamente de la lógica de presentación de soporte técnico o reservas académicas.
* **Contratos Expuestos:** `IAssetLookupService` (consulta de condición técnica), `IAssetMutationService`.

### M3: Módulo `support` (Mesa de Ayuda y SST)
* **Propósito:** Gestionar incidentes operativos, mantenimientos y cumplimiento de la Ley N.º 29783.
* **Entidades Propietarias:** `tickets_incidencia`, `ordenes_mantenimiento`, `protocolos_sst`, `firmas_prestamo`, `hojas_msds`.
* **Dependencias Permitidas:** `identity`, `assets` (consulta de activos para asociar tickets), `packages/contracts`, `integrity`.
* **Dependencias Prohibidas:** No muta directamente las tablas patrimoniales de `assets`; solicita actualización mediante eventos o puertos de servicio.

### M4: Módulo `analytics` (Analítica y Calidad)
* **Propósito:** Agregación de datos históricos, cálculo de indicadores y exportación de evidencias para SUNEDU/ICACIT.
* **Entidades Propietarias:** `telemetria_iot_sala`, `snapshots_indicadores`, `matrices_riesgo`.
* **Dependencias Permitidas:** Lectura mediante puertos de consulta hacia `assets`, `support`, `academic`.
* **Dependencias Prohibidas:** Ningún módulo depende de `analytics`. Las operaciones transaccionales no dependen de analítica.

### M5: Módulo `integrity` (Integridad del Núcleo)
* **Propósito:** Salvaguardar la consistencia transaccional, trazabilidad inmutable y observabilidad del sistema.
* **Entidades Propietarias:** `auditoria_log`, `transacciones_idempotencia`, `system_health`.
* **Dependencias Permitidas:** Módulo transversal. Provee interceptores, filtros y decoradores a todos los demás módulos.
* **Dependencias Prohibidas:** No contiene lógica de negocio específica de ninguna facultad o laboratorio.

### M6: Módulo `academic` (Prácticas Académicas)
* **Propósito:** Vincular la infraestructura de laboratorio con las sesiones académicas, docentes y estudiantes.
* **Entidades Propietarias:** `puestos_trabajo`, `sesiones_practica`, `matricula_puestos`, `asistencias_laboratorio`, `layout_2d_salas`.
* **Dependencias Permitidas:** `identity`, `assets` (para consultar operatividad del puesto en *Lab Readiness*), `integrity`.
* **Dependencias Prohibidas:** No administra inventarios patrimoniales ni contratos de mantenimiento de terceros.

---

## 3. Matriz de Propiedad de Datos (Data Ownership)

```
┌─────────────────┬─────────────────────────────────────────────────────────────┐
│ Módulo          │ Tablas Exclusivas en PostgreSQL 16                         │
├─────────────────┼─────────────────────────────────────────────────────────────┤
│ M1: identity    │ tenants, facultades, escuelas, laboratorios, usuarios,    │
│                 │ roles, usuario_roles, ambitos_usuario (sesiones SessionDO)│
├─────────────────┼─────────────────────────────────────────────────────────────┤
│ M2: assets      │ activos, activos_especificaciones, licencias_software,      │
│                 │ traslados_activos, actas_baja, kardex_reactivos,            │
│                 │ residuos_peligrosos                                         │
├─────────────────┼─────────────────────────────────────────────────────────────┤
│ M3: support     │ tickets_soporte, diagnosticos_tecnicos, ordenes_mantenim,   │
│                 │ protocolos_sst_epp, hojas_msds, prestamos_kits_instrumental │
├─────────────────┼─────────────────────────────────────────────────────────────┤
│ M4: analytics   │ telemetria_iot_sala, kpi_snapshots, matrices_riesgo_lab     │
├─────────────────┼─────────────────────────────────────────────────────────────┤
│ M5: integrity   │ auditoria_eventos, eventos_dominio, outbox_despacho,      │
│                 │ idempotencia_operaciones                                  │
├─────────────────┼─────────────────────────────────────────────────────────────┤
│ M6: academic    │ puestos_trabajo, sesiones_laboratorio, matricula_puestos,   │
│                 │ asistencias_sesion, layout_2d_config, turnos_open_lab       │
└─────────────────┴─────────────────────────────────────────────────────────────┘
```
