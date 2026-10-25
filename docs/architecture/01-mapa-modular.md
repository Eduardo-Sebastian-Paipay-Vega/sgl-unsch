# SGL-UNSCH — Mapa Modular de Dominio (Monolito Modular)

**Identificador:** SGL-UNSCH-MOD-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Institución:** Universidad Nacional de San Cristóbal de Huamanga (UNSCH) — Ayacucho, Perú  

---

## 1. Inventario Canónico de Módulos (M1 a M6)

El sistema SGL-UNSCH agrupa los **89 Requisitos Funcionales (`RF-001` al `RF-089`)** en **6 módulos troncales de dominio**, diseñados para operar como un **Monolito Modular** en NestJS / Next.js:

| ID | Nombre Canónico | Responsabilidad Principal | RFs Asociados | Estado de Definición |
|---|---|---|---|---|
| **M1** | **`identity`** (Identidad y Gobierno UNSCH) | Autenticación institucional `@unsch.edu.pe`, RBAC dinámico jerárquico por facultad y laboratorio, trazabilidad y auditoría de accesos Ley N.º 29733. | RF-001 al RF-006, RF-051, RF-077 (8 RFs) | Completo y formalizado |
| **M2** | **`assets`** (Activos y Patrimonio) | Inventario físico, códigos QR institucionales, catálogo de hardware/instrumental, traslados inter-laboratorio, bajas según Directiva MEF N.º 0006-2021, Kardex de reactivos y residuos peligrosos (RESPEL/RAEE). | RF-007 al RF-017, RF-041 al RF-043, RF-046, RF-047, RF-049, RF-053, RF-057, RF-060, RF-064 al RF-067, RF-069, RF-078, RF-081, RF-086 (27 RFs) | Completo y formalizado |
| **M3** | **`support`** (Mesa de Ayuda y SST) | Mesa de ayuda técnica OTIC, tickets de fallas, órdenes de mantenimiento correctivo y preventivo, protocolos de bioseguridad y EPP (Ley N.º 29783), hojas de seguridad MSDS, préstamos de kits de instrumental con firma digital. | RF-018 al RF-032, RF-044, RF-045, RF-048, RF-050, RF-059, RF-061, RF-068, RF-071 al RF-073, RF-075, RF-080, RF-082, RF-084 (26 RFs) | Completo y formalizado |
| **M4** | **`analytics`** (Analítica y Calidad) | Dashboards ejecutivos para Decanatura/OTIC, cálculo de costo total de propiedad (TCO) y reposición, dossier de evidencias de laboratorio para acreditación ICACIT/SUNEDU, telemetría ambiental IoT en salas de cómputo, matriz de riesgo de laboratorio. | RF-033 al RF-036, RF-056, RF-070, RF-072, RF-074, RF-087 al RF-089 (10 RFs) | Completo y formalizado |
| **M5** | **`integrity`** (Integridad del Núcleo) | Registro inmutable de auditoría forense (`auditoria_eventos`), control de concurrencia optimista, idempotencia transaccional (`Idempotency-Key`), verificación de salud en vivo (liveness/readiness) y motor de validación de reglas críticas (AC-01 al AC-14). | RF-037 al RF-040, RF-052 (5 RFs) | Completo y formalizado |
| **M6** | **`academic`** (Prácticas Académicas) | Asignación de puestos de trabajo por alumno, asistencia y bitácora docente de prácticas, motor de *Lab Readiness* (verificación de operatividad previa a la clase), visor 2D del layout de la sala en tiempo real, gestión de Open Lab e investigación VRIP/FIDE. | RF-054, RF-055, RF-058, RF-062, RF-063, RF-076, RF-079, RF-083, RF-085 (13 RFs) | Completo y formalizado |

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
│ M1: identity    │ facultades, escuelas, laboratorios, usuarios, roles,        │
│                 │ permisos, usuario_roles, sesiones_usuario                  │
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
│ M5: integrity   │ auditoria_eventos, registros_idempotencia, health_metrics   │
├─────────────────┼─────────────────────────────────────────────────────────────┤
│ M6: academic    │ puestos_trabajo, sesiones_laboratorio, matricula_puestos,   │
│                 │ asistencias_sesion, layout_2d_config, turnos_open_lab       │
└─────────────────┴─────────────────────────────────────────────────────────────┘
```
