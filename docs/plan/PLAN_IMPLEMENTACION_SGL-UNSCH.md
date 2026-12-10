# SGL-UNSCH — Plan de Implementación por Fases hasta Despliegue y Hoja de Ruta Futura

**Identificador:** SGL-UNSCH-PLN-2026-001
**Versión:** 1.0.0 (propuesta para revisión)
**Fecha:** 7 de noviembre de 2026
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios — UNSCH (IS-488)
**Línea base evaluada:** rama `main`, commit `dcb7fbb`
**Estado:** PROPUESTA — requiere aprobación del líder del proyecto y del área usuaria (OTIC / responsables de laboratorio)

---

## 0. Diagnóstico de partida (evidencia verificada)

### 0.1 ¿Está cerrada la primera fase (Ingeniería de Requisitos)?

**No.** La fase de requisitos está *redactada*, pero **no está cerrada** (no existe línea base aprobada). Evidencia:

| # | Hallazgo | Evidencia | Severidad |
|---|---|---|---|
| H-01 | 28 conflictos abiertos entre RF: **4 BLOQUEANTES**, 15 ALTA, 9 MEDIA. | `docs/fase de rfh/REPORTE_AUDITORIA_CONSISTENCIA_RF.md` (C-01…C-28). Dictamen: *"no se recomienda congelar los RF como contrato final todavía"*. | Bloqueante |
| H-02 | La matriz de trazabilidad no corresponde a las fichas: los nombres de RF difieren (p. ej. RF-002 «Recuperación de Contraseña» vs ficha «Gestión y Control de Roles»; RF-003 «Gestión de Usuarios» vs «Gestión de Facultades»; RF-048 «Base de Conocimiento» vs «Control de Préstamos»). | `docs/requirements/matriz-rf-arquitectura.md` vs `docs/fase de rfh/fichas_rf/RF-*.md` | Alta |
| H-03 | Catálogo de módulos inconsistente: el mismo módulo aparece con 3–4 nombres distintos (p. ej. M2 «Inventario y Activos TI», «Gestión de Inventario, Activos TI y Códigos QR», «Gestión de Activos, Hardware, Instrumental y Ciclo de Vida»; RF-052 en «M4: Auditoría y Calidad»). | Campo «Módulo / submódulo» de las fichas | Media |
| H-04 | No existe catálogo de RNF: las fichas citan 38 identificadores `RNF-xx` distintos sin documento fuente. | `grep -ohE "RNF-[0-9]+" docs` | Alta |
| H-05 | La fuente normativa citada (`SUPPORT.md`) no está aprobada formalmente (C-24). | Reporte de consistencia | Alta |
| H-06 | Decisión arquitectónica abierta: microservicios + RabbitMQ + K8s declarados obligatorios sin estudio de necesidad (C-26), mientras el código implementa un monolito modular NestJS. | Reporte C-26, `apps/api` | Alta |
| H-07 | `AGENTS.md` describe otro sistema (Gestión Escolar «Guamán Poma de Ayala», carpeta `frontend/`, 5 squads). | `AGENTS.md` | Media |

Fortaleza: las 89 fichas pasan el linter estructural `lint_rf.py` con 0 errores, 0 avisos y 0 marcas `[PENDIENTE]`. El linter revisa estructura y redacción; **no** valida reglas de negocio, por eso los conflictos H-01 siguen abiertos.

### 0.2 Inventario de requisitos (fuente: fichas)

| Prioridad | Cantidad |
|---|---|
| Esencial | 47 |
| Deseable | 35 |
| Opcional | 7 |
| **Total** | **89** |

### 0.3 Estado técnico del esqueleto

| Componente | Estado verificado |
|---|---|
| `packages/contracts` | Compila (`tsc -b`). |
| `apps/web` (Next.js 15, PrimeReact 10.9.9) | `tsc --noEmit` y `next build` OK; 8 rutas placeholder. |
| `apps/api` (NestJS 10) | **No compila**: `tsconfig.json` (`module: commonjs` + `moduleResolution: NodeNext` heredado → TS5110; `declarationMap` sin `declaration` → TS5069). 21 métodos lanzan `NotImplementedException`. Sin ORM ni driver PostgreSQL instalado. |
| Base de datos | `001_initial_schema.sql` con 11 tablas; insuficiente para los 89 RF. |
| Lint / tests | Simulados (`echo 'Linting ... OK'`, `\|\| echo 'Structural tests executed'`). |
| CI | Fallaría: `--frozen-lockfile` sin `pnpm-lock.yaml`; pnpm 11 bloquea builds no aprobados (`@nestjs/core`, `@scarf/scarf`). |
| Ramas | No existe `dev`; 14 ramas Dependabot pendientes. |

---

## 1. Visión general de fases

| Fase | Nombre | Duración estimada | Semanas | Gate de salida |
|---|---|---|---|---|
| **F1** | Cierre de Ingeniería de Requisitos (línea base) | 2 semanas | S1–S2 | G1: Línea base RF/RNF v1.0 aprobada |
| **F2** | Fundación técnica (Sprint 0) | 2 semanas | S3–S4 | G2: Pipeline verde real + entorno reproducible |
| **F3** | Diseño de detalle (SDD + modelo de datos) | 2 semanas (+ continuo por incremento) | S3–S4 en paralelo con F2 | G3: SDD del Incremento 1 aprobado |
| **F4** | Construcción incremental del MVP (47 RF Esenciales) | 20 semanas (10 sprints) | S5–S24 | G4.n: Demo y aceptación por incremento |
| **F5** | Verificación y validación (QA, seguridad, UAT) | 4 semanas | S25–S28 | G5: Criterios de aceptación de release cumplidos |
| **F6** | Despliegue (staging → piloto → producción) | 3 semanas + 2 de hiperatención | S29–S33 | G6: Go-live aprobado y estabilizado |
| **F7** | Operación y evolución (Release 2 y 3) | Continuo | S34+ | Revisión trimestral de roadmap |

> **Calendario:** las semanas son relativas. Con inicio propuesto el lunes **9-nov-2026**, S1 = 09–13 nov 2026. Debe ajustarse al calendario académico 2026-II/2027-I y a feriados (25-dic, 1-ene, vacaciones de verano), que pueden reducir la capacidad entre S7 y S12.

Diagrama de dependencias:

```
F1 Requisitos ──► G1 ──┬─► F2 Fundación ──► G2 ──┐
                       └─► F3 SDD Inc.1 ──► G3 ──┴─► F4 Inc.1 ─► Inc.2 ─► Inc.3 ─► Inc.4
                                                       ▲ SDD Inc.n+1 se elabora durante Inc.n
                                                                                   │
                                          F7 Operación ◄─ F6 Despliegue ◄─ F5 QA ◄─┘
```

---

## 2. F1 — Cierre de la Fase de Ingeniería de Requisitos

**Objetivo:** congelar una línea base de requisitos consistente, trazable y aprobada (ISO/IEC/IEEE 29148).

### 2.1 Tareas

| ID | Tarea | Entrada | Salida | Responsable (rol) |
|---|---|---|---|---|
| F1-01 | Resolver los 4 conflictos BLOQUEANTES: C-01 y C-02 (máquina de estados de incidencias), C-03 (estado `PRESTADO`), C-05 (traslados y custodia). | Reporte C-xx, CR-01, CR-02, CR-03 | Fichas RF-014, 024, 025, 030, 042, 045, 048 actualizadas | Analista de requisitos + OTIC |
| F1-02 | Definir dos modelos de estado canónicos: (a) **activo**, que separa condición técnica, disponibilidad/custodia y estado patrimonial; (b) **incidencia**, con transiciones, actor autorizado, reapertura y cancelación. | CR-01, CR-02 | `docs/requirements/modelos-estado.md` (diagramas de estados + tabla de transiciones) | Arquitecto + analista |
| F1-03 | Resolver los 15 conflictos ALTA (C-04, 06, 07, 08, 09, 10, 11, 13, 14, 17, 19, 22, 23, 24, 26). | Reporte C-xx | Fichas actualizadas + registro de decisiones | Analista |
| F1-04 | Resolver o diferir con justificación los 9 conflictos MEDIA (C-12, 15, 16, 18, 20, 21, 25, 27, 28). | Reporte C-xx | Fichas actualizadas o «Diferido a R2» | Analista |
| F1-05 | Validar con el área usuaria las reglas de negocio de las fichas modificadas en F1-01…F1-04 y re-ejecutar `lint_rf.py`. | Fichas modificadas | 0 errores, 0 `PENDIENTE` | Analista + área usuaria |
| F1-06 | Normalizar el catálogo de módulos M1–M6 (un nombre canónico por módulo) y aplicarlo a las 89 fichas. | Fichas | `docs/requirements/catalogo-modulos.md` | Analista |
| F1-07 | Crear el catálogo de RNF: consolidar los 38 `RNF-xx` citados, con métrica, umbral, percentil, entorno y método de verificación (resuelve C-27). | Fichas, ISO/IEC 25010 | `docs/requirements/catalogo-rnf.md` | Arquitecto |
| F1-08 | Regenerar la matriz de trazabilidad RF → módulo → ruta → endpoint → tabla → contrato → prueba, **a partir de las fichas** (no a la inversa). | Fichas normalizadas | `docs/requirements/matriz-rf-arquitectura.md` v2.0 | Arquitecto |
| F1-09 | ADR-001 «Estilo arquitectónico»: monolito modular NestJS + PostgreSQL + Redis para el MVP; RabbitMQ/K8s solo con criterio de activación medible (resuelve C-26). | C-26, guía de despliegue | `docs/architecture/adr/ADR-001.md` | Arquitecto |
| F1-10 | Validar priorización MoSCoW (47/35/7) con el área usuaria y confirmar el alcance del MVP = 47 Esenciales. | Fichas | Acta de priorización | Líder del proyecto |
| F1-11 | Aprobación formal de la fuente normativa (C-24) y de la línea base. | Todo lo anterior | Acta de aprobación + tag Git `rf-baseline-v1.0` | Líder + OTIC |
| F1-12 | Corregir `AGENTS.md`, `GEMINI.md`, `CODEX.md` y `.github/copilot-instructions.md` para que describan SGL-UNSCH (rutas `apps/web`, `apps/api`; equipo real). | Repositorio | Directivas alineadas | Líder |

### 2.2 Gate G1 — Criterios de salida

- [ ] 0 conflictos BLOQUEANTES o ALTA abiertos; los MEDIA están resueltos o diferidos con justificación.
- [ ] 89/89 fichas pasan `lint_rf.py` con 0 errores y 0 `PENDIENTE`.
- [ ] El catálogo RNF existe y cada RNF tiene un método de verificación.
- [ ] La matriz v2.0 coincide 1:1 con los títulos y módulos de las fichas (verificación automatizable).
- [ ] ADR-001 aprobado.
- [ ] Acta firmada y tag `rf-baseline-v1.0`. Desde aquí, todo cambio de RF pasa por **control de cambios** (issue con etiqueta `change-request` + análisis de impacto).

---

## 3. F2 — Fundación técnica (Sprint 0)

**Objetivo:** un pipeline de integración continua real y un entorno local y CI reproducible, antes de escribir lógica de negocio.

### 3.1 Tareas

| ID | Tarea | Criterio de verificación |
|---|---|---|
| F2-01 | Corregir `apps/api/tsconfig.json` (`module`/`moduleResolution` coherentes; `declarationMap: false`). | `pnpm --filter @sgl-unsch/api build` exit 0 |
| F2-02 | Versionar `pnpm-lock.yaml` y declarar `allowBuilds` (`@nestjs/core`, `@scarf/scarf`) en `pnpm-workspace.yaml`. | `pnpm install --frozen-lockfile` exit 0 en CI |
| F2-03 | ESLint real (flat config, `typescript-eslint`, `eslint-config-next`) + Prettier; quitar los `echo`. | `pnpm lint` falla ante un error introducido a propósito |
| F2-04 | Runner de pruebas real: Jest (API, con `@nestjs/testing`) y Vitest + Testing Library (web); quitar el `\|\| echo`. Umbral inicial de cobertura: 70 % en dominio. | `pnpm test` falla ante un test roto |
| F2-05 | Elegir la capa de persistencia (ADR-002: Prisma o TypeORM/Kysely) e instalar el driver PostgreSQL; herramienta de migraciones versionadas. | Migración `001` aplicada en un contenedor limpio |
| F2-06 | Validación de configuración al arranque (Zod o `@nestjs/config` + Joi) contra `.env.example`. | La API no arranca si falta una variable obligatoria |
| F2-07 | `health` real (RF-040): ping a la BD y a Redis, con *liveness* y *readiness* separados (C-18). | `/health/ready` devuelve 503 si PostgreSQL está caído |
| F2-08 | `docker compose up` end-to-end (postgres, redis, api, web), probado. | Las 4 sondas en verde localmente |
| F2-09 | Crear la rama `dev`, protegerla junto con `main` (PR obligatorio, CI requerido, 1 revisión) y procesar o cerrar las 14 PR de Dependabot. | Reglas de protección activas |
| F2-10 | Logging estructurado (pino), *correlation-id*, filtro global de errores con formato RFC 7807. | El log incluye `requestId` |
| F2-11 | Generación de OpenAPI desde los decoradores y publicación como artefacto de CI. | `openapi.json` publicado en cada build |
| F2-12 | Seguridad base: `helmet`, CORS por lista blanca, *rate limiting*, `pnpm audit` y análisis de secretos en CI. | Paso de seguridad en CI |

### 3.2 Estado al 24-nov-2026

| ID | Estado | Evidencia |
|---|---|---|
| F2-01, F2-02 | Hecho | Commit 3aad76d; CI con `--frozen-lockfile` |
| F2-03 | Hecho | [`eslint.config.mjs`](../../eslint.config.mjs) (ESLint 9, `typescript-eslint`, `eslint-config-next`, `eslint-config-prettier`) y [`.prettierrc.json`](../../.prettierrc.json); `pnpm lint` ejecuta ESLint en los 3 paquetes. Prettier queda como `pnpm format` sin exigirse en CI, para no reformatear todo el código de una vez. |
| F2-04 | Hecho | Jest + `@nestjs/testing` + supertest en `apps/api/test` (37 pruebas, cobertura 95 % con umbral 70 % sobre la fundación); Vitest + Testing Library en `apps/web` (9 pruebas) |
| F2-05 | Hecho | [ADR-003](../architecture/adr/ADR-003-persistencia-kysely-sql.md): Kysely + `pg` sobre las migraciones SQL; `DatabaseService` y `RedisService` con conexión perezosa |
| F2-06 | Hecho | [`env.schema.ts`](../../apps/api/src/config/env.schema.ts) (Zod): en producción no arranca sin `DATABASE_URL`, `REDIS_URL` y `JWT_SECRET` de 32+ caracteres |
| F2-07 | Hecho | `/health/live` y `/health/ready` fuera de `/api/v1`; 503 real si PostgreSQL o Redis no responden |
| F2-08 | **No verificado** | El equipo de desarrollo no tiene Docker. Se añadió el *healthcheck* de la API en Compose; la prueba de punta a punta queda para la primera instalación en la OTIC ([guía §3–§4](../deployment/guia-despliegue.md)). |
| F2-09 | **Diferido** | `dev` existe y el CI corre en cada *push*. La protección de ramas con revisión obligatoria bloquearía el trabajo de un solo integrante y es un cambio de configuración de GitHub que decide el líder; se activa cuando se asignen los módulos a integrantes. |
| F2-10 | Hecho | nestjs-pino con *correlation id* (`X-Correlation-Id`) en cada log y respuesta; errores RFC 9457 (`application/problem+json`, decisión PM-03) |
| F2-11 | Hecho | `pnpm --filter @sgl-unsch/api openapi:export`; artefacto `openapi` en cada ejecución del CI |
| F2-12 | Hecho | helmet con CSP, CORS por lista blanca, `ThrottlerGuard` global, `pnpm audit --prod --audit-level high` y gitleaks en el job `seguridad` |

### 3.3 Gate G2

- [ ] CI verde con lint, typecheck, test y build **reales** en `dev`.
- [ ] Una persona nueva levanta el sistema con `pnpm install && pnpm docker:up && pnpm db:migrate` siguiendo el README.
- [ ] ADR-002 (persistencia) aprobado.

---

## 4. F3 — Diseño de detalle (SDD)

**Objetivo:** un SDD por módulo (IEEE 1016, plantilla de la skill `sdd-authoring`), elaborado **justo a tiempo**: el SDD del incremento *n+1* se escribe durante el incremento *n*.

| Entregable | Contenido mínimo |
|---|---|
| SDD-M1/M5 (Inc. 1) | Modelo de identidad, RBAC por ámbito (facultad/escuela/laboratorio), JWT en cookie HttpOnly + CSRF + revocación (C-23), auditoría *append-only* (C-13, C-17). |
| SDD-M2 (Inc. 2) | Agregado Activo, máquina de estados (F1-02), código institucional estable frente a traslados (C-04), importación atómica (C-07), contrato público de la ficha QR (C-08, C-25). |
| SDD-M3 (Inc. 3) | Máquina de incidencias, triaje (C-21), mantenimiento preventivo y su ejecución (C-11), préstamos (C-28). |
| SDD-M4/M6 (Inc. 4) | Lecturas agregadas y vistas materializadas, definición de «tiempo real» (C-16), dossier SUNEDU/ICACIT. |
| Modelo de datos v2 | ERD completo y migraciones `002+`, índices, restricciones de unicidad normalizadas (C-20), optimistic locking con columna `version` (RF-039). |

### 4.1 Estado al 06-dic-2026 (Fase F3 cerrada en repositorio)

| Entregable | Estado | Evidencia |
|---|---|---|
| **SDD-M1/M5 (Inc. 1)** | Hecho (`v2.0.0`) | [`docs/architecture/sdd/SDD-M1-M5-identity-integrity.md`](../architecture/sdd/SDD-M1-M5-identity-integrity.md) (IEEE 1016, 6 roles JIT `P-03 (b)`, `SessionDO`, RLS multi-tenant y Outbox) |
| **SDD-M2 (Inc. 2)** | Hecho (`v2.0.0`) | [`docs/architecture/sdd/SDD-M2-assets.md`](../architecture/sdd/SDD-M2-assets.md) (IEEE 1016, 17 RF Esenciales, 3 ejes, QR anónimo `P-02 (b)`, KV y `BulkAssetImportWorkflow`) |
| **SDD-M3 (Inc. 3)** | Hecho (`v2.0.0`) | [`docs/architecture/sdd/SDD-M3-support.md`](../architecture/sdd/SDD-M3-support.md) (IEEE 1016, 14 RF Esenciales, FSM incidencias, QR anónimo `P-02 (b)`, R2 y SST) |
| **SDD-M4/M6 (Inc. 4)** | Hecho (`v2.0.0`) | [`docs/architecture/sdd/SDD-M4-M6-analytics-academic.md`](../architecture/sdd/SDD-M4-M6-analytics-academic.md) (IEEE 1016, `LabRoomDO` WS, streaming CSV, `AccreditationDossierWorkflow` y Open Lab `RF-083`) |
| **Blueprint Cloud Serverless** | Hecho | [`docs/architecture/cloud-evolution/`](../architecture/cloud-evolution/PLAN_IMPLEMENTACION_CLOUD_SERVERLESS.md) (10 documentos de evaluación, ADR, datos, tiempo real, seguridad y escalabilidad) |
| **Modelo de datos v2.1 (Migraciones `002`–`006`)** | Hecho | [`002_identidad_integridad.sql`](../../database/migrations/002_identidad_integridad.sql), [`003_activos.sql`](../../database/migrations/003_activos.sql), [`004_soporte_mantenimiento_sst.sql`](../../database/migrations/004_soporte_mantenimiento_sst.sql), [`005_academico_analitica.sql`](../../database/migrations/005_academico_analitica.sql) y [`006_multi_tenant_rls.sql`](../../database/migrations/006_multi_tenant_rls.sql) |

**Gate G3:** **Aprobado en repositorio** (los 4 SDD `v2.0.0`, el modelo de datos `001`–`006` y el blueprint Cloud Serverless están alineados con `P-02 (b)` y `P-03 (b)`).

---

## 5. F4 — Construcción incremental del MVP (47 RF Esenciales)

Sprints de 2 semanas. Cada incremento termina con una demo al área usuaria y un despliegue en *staging* a partir de F2.

### 5.1 Incremento 1 — Identidad, estructura organizacional e integridad base (S5–S8, 2 sprints)

| RF | Título (según ficha) |
|---|---|
| RF-001 | Inicio y Cierre de Sesión Seguro |
| RF-002 | Gestión y Control de Roles y Ámbitos de Autorización |
| RF-003 | Gestión de Facultades Universitarias |
| RF-004 | Gestión de Escuelas Profesionales |
| RF-005 | Gestión de Laboratorios de Cómputo y Especialidad |
| RF-006 | Asignación y Desvinculación de Responsables de Laboratorio |
| RF-051 | Gestión del Ciclo de Vida de Cuentas y Accesos de Usuario |
| RF-037 | Pistas de Auditoría Inmutables de Operaciones Críticas |
| RF-040 | Sondas de Salud de los Servicios (Health Checks) |

**Justificación:** todos los demás módulos dependen de la autenticación, el RBAC por ámbito, la jerarquía facultad → escuela → laboratorio y la auditoría.

### 5.2 Incremento 2 — Inventario y activos TI (S9–S14, 3 sprints)

| RF | Título |
|---|---|
| RF-007 | Registro Individual de Activos TI |
| RF-008 | Identificador Técnico Único (UUID) |
| RF-009 | Formateo y Generación de Código Institucional Legible Estable |
| RF-010 | Generación y Renderizado de Código QR para Ficha Digital |
| RF-011 | Clasificación Taxonómica por Categorías de Activo TI |
| RF-012 | Registro de Características Técnicas y Hardware en Formato Estructurado |
| RF-013 | Gestión de Ubicación Física y Posicionamiento Topológico |
| RF-014 | Gestión de Estados Operativos y Patrimoniales del Activo |
| RF-015 | Consulta Detallada de Ficha Técnica y Estado |
| RF-016 | Motor de Búsqueda Multicriterio de Inventario |
| RF-017 | Filtrado Avanzado y Segmentación Jerárquica de Inventario |
| RF-041 | Carga Masiva Atómica Prevalidada de Activos (CSV / Excel) |
| RF-047 | Ficha Pública Segura vía QR (Escaneo Móvil) |
| RF-060 | Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios |
| RF-069 | Reconciliación Patrimonial Institucional bajo Directiva MEF |
| RF-078 | Kardex, lotes y stock mínimo de consumibles e insumos |

### 5.3 Incremento 3 — Mesa de ayuda, soporte, mantenimiento y seguridad de laboratorio (S15–S20, 3 sprints)

| RF | Título |
|---|---|
| RF-018 | Registro de Incidencias Técnicas sobre Activos |
| RF-019 | Categorización Técnica de la Incidencia |
| RF-021 | Generación de Código Único de Ticket de Incidencia |
| RF-022 | Determinación Automática de Prioridad Operativa (Triaje) |
| RF-023 | Asignación y Reasignación de Incidencias a Personal Técnico |
| RF-024 | Registro de Diagnóstico Técnico Preliminar y Estimación |
| RF-025 | Ejecución y Registro de Mantenimiento Correctivo |
| RF-026 | Programación y Calendario de Mantenimientos Preventivos |
| RF-030 | Máquina de Estados Finita de Incidencias |
| RF-031 | Historial Técnico Auditable del Activo (Timeline) |
| RF-050 | Ejecución y Validación de Mantenimiento Preventivo |
| RF-059 | Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico |
| RF-080 | Consulta de hojas MSDS y exigencia de EPP |
| RF-082 | Programación y auditoría de inspección de dispositivos de emergencia |
| RF-084 | Préstamo de kits de instrumental menor con checklist y firma táctil |

### 5.4 Incremento 4 — Gestión académica, telemetría y analítica (S21–S24, 2 sprints)

| RF | Título |
|---|---|
| RF-054 | Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio |
| RF-055 | Control de Asistencia y Bitácora de Sesiones de Práctica |
| RF-079 | Solicitud, despacho y devolución de insumos vinculados a guías de práctica |
| RF-056 | Ingesta Automática de Información Técnica y Telemetría por Computadora |
| RF-058 | Visualizador Interactivo 2D de Mapas y Distribución Espacial |
| RF-033 | Dashboard Operativo en Tiempo Real por Laboratorio |
| RF-087 | Dossier de evidencias para licenciamiento y acreditación |

**Control de cobertura:** 9 + 16 + 15 + 7 = **47 RF Esenciales**.

### 5.5 Definición de Hecho (DoD) para cada RF

1. Los criterios de aceptación Gherkin (`CA`) de la ficha están automatizados: e2e o integración para el flujo principal, unitarias para las reglas de negocio (`RN`) y validaciones (`VAL`).
2. Se cumplen los RNF aplicables del catálogo y existe una medición en CI cuando es posible.
3. El endpoint está documentado en OpenAPI y el DTO vive en `packages/contracts`.
4. La autorización por rol y ámbito está probada, incluido el caso negativo (403).
5. Las operaciones críticas quedan auditadas (RF-037).
6. La UI cumple el protocolo `primereact-guardian` (G0–G6) y WCAG 2.1 AA en el flujo principal.
7. La matriz de trazabilidad está actualizada con la ruta de la prueba.
8. Lint, typecheck, test y build en verde; PR revisada por al menos una persona.

### 5.6 Gate G4.n (por incremento)

- [ ] 100 % de los RF del incremento cumplen la DoD.
- [ ] Demo aceptada por el área usuaria (acta).
- [ ] Desplegado en *staging* sin defectos críticos ni altos abiertos.

---

## 6. F5 — Verificación y validación del release (S25–S28)

| ID | Actividad | Criterio de aceptación |
|---|---|---|
| F5-01 | Pruebas de regresión e2e (Playwright) de los 47 RF. | 100 % de los CA en verde |
| F5-02 | Pruebas de rendimiento (k6) contra los RNF del catálogo. | Cumplir umbrales y percentiles definidos en F1-07 |
| F5-03 | Seguridad: OWASP ASVS nivel 2 y pentest interno (autenticación, IDOR por ámbito, ficha QR pública, carga de archivos). | 0 hallazgos críticos o altos abiertos |
| F5-04 | Protección de datos (Ley N.º 29733): inventario de datos personales, minimización en la ficha QR y política de retención (C-25). | Informe aprobado |
| F5-05 | Accesibilidad WCAG 2.1 AA (axe + revisión manual). | 0 violaciones serias en los flujos principales |
| F5-06 | Migración de datos reales: carga del inventario actual mediante RF-041 en *staging*, con conciliación. | Diferencia ≤ 0,5 % y explicada |
| F5-07 | UAT con OTIC y 2 responsables de laboratorio, con guiones derivados de los CA. | Acta de aceptación |
| F5-08 | Documentación: manual de usuario por rol, manual técnico, runbook de operación. | Publicados en `docs/` |

**Gate G5:** se cumplen F5-01…F5-08 y existe la decisión *go/no-go* del líder y la OTIC.

---

## 7. F6 — Despliegue (S29–S33)

Topología según `docs/deployment/guia-despliegue.md`: Nginx con TLS `*.unsch.edu.pe` delante de `sgl-web` (3000) y `sgl-api` (3001), con PostgreSQL 16 y Redis 7 en la red interna, sobre servidores de la OTIC con Docker Compose v2.

| Paso | Actividad | Criterio |
|---|---|---|
| F6-01 | Aprovisionar los servidores (staging y producción), DNS, certificados y gestión de secretos fuera de Git. | Checklist de infraestructura firmado por la OTIC |
| F6-02 | Pipeline CD: imágenes versionadas (tag SemVer + SHA), registro de contenedores y despliegue con aprobación manual a producción. | Despliegue reproducible desde un tag |
| F6-03 | Copias de respaldo: `pg_dump` diario + WAL, retención de 30 días, **prueba de restauración**. | RPO ≤ 24 h, RTO ≤ 4 h (a confirmar en el catálogo RNF) |
| F6-04 | Observabilidad: métricas, logs centralizados, alertas sobre `/health/ready`, tasa de errores 5xx y latencia p95. | Alertas probadas |
| F6-05 | **Piloto** en 1–2 laboratorios durante 1 semana. | Sin incidentes críticos; feedback registrado |
| F6-06 | Plan de *rollback* (imagen anterior + restauración de la BD) ensayado. | Ensayo documentado |
| F6-07 | Go-live institucional, release `v1.0.0`, merge de `dev` a `main` y tag. | Acta de puesta en producción |
| F6-08 | Hiperatención de 2 semanas: guardia, triaje diario de defectos, capacitación por rol. | Defectos críticos resueltos en ≤ 24 h |

**Gate G6:** `v1.0.0` en producción, estable durante 2 semanas, con capacitación completada.

---

## 8. F7 — Operación y hoja de ruta futura

### 8.1 Release 2 (v1.x) — 35 RF Deseables (estimado: 2 trimestres después del go-live)

| Ola | Tema | RF |
|---|---|---|
| R2-A | Inventario avanzado | RF-042 (traslados con custodia), RF-043 (baja en tres etapas), RF-046 (catálogos maestros), RF-049 (conteo físico), RF-057 (componentes internos), RF-064 (pasaporte digital), RF-065 (offline-first móvil), RF-066 (garantías y contratos), RF-067 (licencias de software), RF-081 (RESPEL/RAEE), RF-086 (cadena de custodia de muestras) |
| R2-B | Soporte avanzado | RF-020 (evidencias), RF-027 (cálculo del próximo preventivo), RF-028 (alertas de vencimiento), RF-044 (notificaciones multicanal), RF-045 (conformidad de cierre), RF-061 (calibración y metrología), RF-068 (repuestos y consumibles), RF-073 (base de conocimientos), RF-075 (ISO/IEC 17025) |
| R2-C | Académico | RF-062 (reservas), RF-063 (verificación previa a prácticas), RF-083 (turnos libres), RF-085 (bitácora de equipos de alta gama) |
| R2-D | Analítica y calidad | RF-034 (reportes), RF-035 (exportación CSV/XLSX), RF-036 (dashboard en tiempo real), RF-052 (auditoría de consistencia), RF-070 (TCO), RF-071 (matriz de riesgos), RF-088 (encuestas), RF-089 (IoT ambiental) |
| R2-E | Integridad e integración | RF-038 (idempotencia), RF-039 (concurrencia optimista; se recomienda adelantarlo al MVP como práctica técnica), RF-077 (interoperabilidad institucional) |

> Antes de R2, revisar en conjunto con el área usuaria si RF-042, RF-043 y RF-045 deben subir a Esencial. Están ligados a conflictos BLOQUEANTES y ALTA (C-05, C-06, C-10), y el proceso real podría necesitarlos desde el MVP.

### 8.2 Release 3 (v2.0) — 7 RF Opcionales y capacidades estratégicas

- **RF opcionales:** RF-029, RF-032, RF-048, RF-053, RF-072, RF-074, RF-076.
- **Capacidades estratégicas:** las definidas en `ESPECIFICACION_TECNICA_10_CAPACIDADES_ESTRATEGICAS.md` y `PROPUESTA_EVOLUCION_SISTEMA_INTELIGENTE.md`:
  - *Lab Readiness Hub*;
  - Pasaporte Digital Universal;
  - detección explicable de anomalías;
  - planificación de alternativas ante indisponibilidad.

  Cada una entra solo con un caso de negocio aprobado y un RF formalizado mediante `make-rf`.
- **Escalamiento de la infraestructura:** pasar a cola de mensajes (RabbitMQ) u orquestación (K8s) solo si se cumplen los criterios de activación del ADR-001 (p. ej. más de N eventos/s sostenidos, o múltiples sedes con SLA diferenciado).

### 8.3 Operación continua

- **Mantenimiento:** Dependabot semanal; parches de seguridad en ≤ 7 días (críticos en ≤ 48 h).
- **Auditoría de madurez trimestral** con `project-audit-status`, que actualiza el bloque `PROJECT-HEALTH` del README.
- **Indicadores del producto:**
  - % de activos inventariados con QR;
  - MTTR de incidencias;
  - % de preventivos ejecutados a tiempo;
  - disponibilidad mensual ≥ 99 % en horario académico.
- **Control de cambios:** toda nueva necesidad entra como *change request* contra la línea base y se versiona como `rf-baseline-vX.Y`.

---

## 9. Registro de riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R-01 | El área usuaria no está disponible para cerrar los conflictos de F1. | Media | Alto | Agendar sesiones fijas semanales; el líder decide por defecto y registra cada decisión como ADR o acta. |
| R-02 | Alcance del MVP demasiado grande (47 RF) para la capacidad del equipo. | Alta | Alto | Medir la velocidad en Inc. 1 y, si es menor a la prevista, re-priorizar Inc. 4 (RF-056, 058, 087) a R2 mediante control de cambios. |
| R-03 | Infraestructura OTIC (servidores, TLS, DNS) no lista a tiempo. | Media | Alto | Abrir la solicitud en F2; preparar *staging* alternativo en contenedores locales. |
| R-04 | Datos de inventario reales incompletos o inconsistentes. | Alta | Medio | Empezar en Inc. 2 la limpieza de datos con plantillas para RF-041 y conciliación temprana. |
| R-05 | Rotación de integrantes por el ciclo académico. | Media | Medio | DoD exigente, SDD actualizado, revisión obligatoria de PR y documentación del runbook. |
| R-06 | Exposición de datos personales vía la ficha QR pública. | Media | Alto | Contrato de campos públicos (C-08), *rate limiting* y revisión de seguridad específica en F5-03. |
| R-07 | Vacaciones o feriados de diciembre a febrero reducen la capacidad. | Alta | Medio | Planificar Inc. 1 con margen; no comprometer demos en semanas festivas. |

---

## 10. Próximas acciones (semana S1)

1. Aprobar este plan (líder del proyecto).
2. Agendar la sesión de resolución de los conflictos C-01, C-02, C-03 y C-05 con la OTIC.
3. Arrancar en paralelo F2-01 y F2-02, que son correcciones técnicas sin dependencia de requisitos, para desbloquear el CI.
4. Crear el tablero de seguimiento (issues por tarea F1-xx / F2-xx con etiquetas `fase:F1`, `fase:F2`).
