# Documentación Técnica, Arquitectura y Requerimientos Funcionales — SGL-UNSCH

> **Fecha de auditoría:** 2026-12-10  
> **Rama / Commit auditado:** `dev` / `2c9236a` (sin cambios en archivos rastreados; solo hay carpetas sin seguimiento de skills del toolkit y `.cursor/`). Revisión anterior: `1cdde3f`.  
> **Alcance:** Auditoría integral basada en evidencia del código fuente. Documento de solo lectura: no se modificó código.

> [!NOTE]
> **Cambios de esta revisión (commits `a4589af..2c9236a`).** La matriz RF no cambia: los 155 endpoints siguen siendo los mismos y no hubo cambios en controladores, servicios ni adaptadores web. Cambian la plataforma de datos y el despliegue: **Neon PostgreSQL** sustituye a PlanetScale en staging y producción (CHG-0006, ADR-004); las sesiones pueden vivir solo en `SessionDO` y Redis pasa a ser opcional; `DATABASE_URL` rechaza el endpoint `-pooler` de Neon; el Gateway puede tener dominio propio (`CF_API_HOSTNAME`); el Worker web redirige `http` → `https`; el arranque en frío del API Container se amplía a 120 s. Se añaden H-17 a H-19 en §7.

> [!NOTE]
> **Método.** El catálogo RF **no** se renumeró: el proyecto ya fija 89 RF canónicos (`RF-001`…`RF-089`) en [`docs/fase de rfh/fichas_rf/`](fase%20de%20rfh/fichas_rf/) y `AGENTS.md` prohíbe inventar otros. Cada RF se contrastó contra el código real con un script de verificación: endpoints declarados en los controladores NestJS (`@Controller` + `@Get/@Post/@Put/@Patch/@Delete`), páginas `page.tsx` de `apps/web/src/app/` y llamadas `deferred*('RF-NNN', …)` de los adaptadores web. Las rutas web y endpoints esperados salen de [`docs/requirements/matriz-rf-arquitectura.md`](requirements/matriz-rf-arquitectura.md).
>
> **Criterio de estado.**
> - `Implementado`: todos los endpoints canónicos del RF existen en un controlador cuyo módulo persiste con Kysely sobre PostgreSQL, existe la pantalla web declarada y el adaptador web no difiere ninguna función.
> - `Parcial`: los endpoints existen, pero la UI mantiene funciones que devuelven `501 FEATURE_DEFERRED`, o falta parte del flujo.
> - `Stub / Mock`: no hay lógica real (sin código, o un controlador que responde sin persistir).
>
> La verificación es estática: no se ejecutó la API contra una base de datos ni se navegó la UI en esta auditoría.

---

## 1. Resumen Ejecutivo del Sistema

**Propósito.** SGL-UNSCH (Sistema de Gestión Integral de Laboratorios de la UNSCH) da trazabilidad patrimonial a los bienes de laboratorio (OTIC y Unidad de Control Patrimonial), gestiona mesa de ayuda, mantenimiento, metrología y seguridad de laboratorio (SST), la operación académica de laboratorios, y produce evidencias para licenciamiento SUNEDU y acreditación ICACIT (`README.md`, `AGENTS.md` §1).

**Tipo de arquitectura.**

| Aspecto | Valor verificado | Evidencia |
|---|---|---|
| Organización | Monorepo **pnpm** (`pnpm@11.3.0`), workspaces `apps/*` y `packages/*` | `package.json -> packageManager`, `pnpm-workspace.yaml` |
| Frontend | Next.js 15 (App Router, SSR, `output: 'standalone'`) + React 19 + PrimeReact 10.9.9 + Tailwind | `apps/web/package.json`, `apps/web/next.config.ts` |
| Backend | Monolito modular NestJS 10, API REST versionada `/api/v1`, OpenAPI (Swagger) fuera de producción | `apps/api/src/main.ts`, `apps/api/src/app.setup.ts` |
| Persistencia | PostgreSQL con SQL puro (Kysely como *query builder*, sin ORM de modelos); RLS por `tenant_id`. En la nube: **Neon** (endpoint directo para NestJS; Hyperdrive para Workers). En local: PostgreSQL 16 en Docker | `database/migrations/*.sql`, `apps/api/src/modules/*/infrastructure/kysely-*.repository.ts`, `database/migrations/006_multi_tenant_rls.sql`, `apps/api/src/config/env.schema.ts -> DATABASE_URL`, ADR-004 / CHG-0006 |
| Caché / sesiones | Durable Object `SessionDO` en el Edge (con `SESSION_DO_BASE_URL` + `EDGE_INTERNAL_SECRET`) o, si no está configurado, Redis 7 (ioredis). Con `SessionDO`, Redis es opcional | `apps/api/src/infrastructure/session/session-store.service.ts`, `apps/api/src/config/env.schema.ts -> superRefine` |
| Edge | Cloudflare Workers: Gateway (Strangler Fig), 6 Workers de dominio, Workflows, Durable Objects, R2, KV, Queues, Hyperdrive, Containers | `infra/cloudflare/**/wrangler.jsonc` |
| Multitenancy | Subdominio por carrera/facultad (`x-tenant-subdomain`), RLS en PostgreSQL | `apps/web/src/middleware.ts`, `infra/cloudflare/shared/subdomain.ts` |

**Mapa del repositorio.**

| Directorio | Responsabilidad |
|---|---|
| `apps/web/` | Next.js: portal público (`/`, `/qr/[codigo]`), sistema interno `(dashboard)`, terminal móvil `(terminal)`, pantallas de sistema `(system)`; lógica por módulo en `src/modules/{identity,assets,support,academic,analytics,integrity,landing}` |
| `apps/api/` | NestJS: módulos `identity`, `assets`, `support`, `analytics`, `academic`, `integrity`, `health`; transversal en `src/common/` (guards, filtros, interceptores) e `src/infrastructure/` (database, redis, session, storage, logging) |
| `packages/contracts/` | DTOs, enums e interfaces compartidas API ↔ Web |
| `database/` | 8 migraciones SQL (`001_initial_schema.sql` … `008_career_multitenant_hierarchy.sql`) y 2 semillas |
| `infra/cloudflare/` | Workers (edge-gateway, api-container, web, workers de dominio, workflows) y código compartido |
| `infra/docker/` | `Dockerfile.api`, `Dockerfile.web`, `docker-compose.yml` (desarrollo/reversión) y `docker-compose.cloud-cutover.yml` |
| `scripts/` | Migraciones, semillas, despliegue Cloudflare, aprovisionamiento de tenant, pruebas de fase Cloudflare, verificación de requisitos |
| `tests/` | E2E con Playwright (`tests/e2e/`) y carga con k6 (`tests/load/`) |
| `docs/` | Requisitos (fichas RF), arquitectura y ADR, plan, despliegue, diseño, QA |
| `.agents/`, `.claude/`, `.codex/`, `.cursor/` | Reglas y skills para agentes de IA (87 skills espejadas) |

---

## 2. Catálogo de Requerimientos Funcionales (RF)

### 2.1 Resumen por Módulo

| Módulo | Cantidad de RF | Implementados | Parciales | Stub/Mock |
|---|---|---|---|---|
| M1 Identidad | 8 | 5 | 2 | 1 |
| M2 Inventario | 31 | 25 | 6 | 0 |
| M3 Soporte/SST | 24 | 20 | 3 | 1 |
| M4 Analítica | 14 | 14 | 0 | 0 |
| M5 Integridad | 4 | 3 | 1 | 0 |
| M6 Académico | 8 | 6 | 2 | 0 |
| **Total** | **89** | **73** | **14** | **2** |
> El código ya no es un esqueleto: hay **0** apariciones de `NotImplementedException` en `apps/api/src` y **155** endpoints declarados en controladores. La afirmación de `AGENTS.md` §1 («los servicios lanzan `NotImplementedException` y la API aún no tiene conexión a PostgreSQL ni a Redis») está desactualizada (ver §7).

### 2.2 Matriz Detallada de Requerimientos Funcionales

*Actores / Roles* se derivan de los decoradores `@Roles(...)` y `@Public()` de los endpoints listados (catálogo cerrado de 6 roles, `packages/contracts`). *Evidencia*: endpoint real → controlador (`api/…` = `apps/api/src/modules/`) → página web. Las notas en cursiva explican los estados distintos de `Implementado`.

| ID | Módulo | Nombre del RF | Descripción Funcional | Actores / Roles | Evidencia en Código (Rutas / Archivos) | Estado |
|---|---|---|---|---|---|---|
| RF-001 | M1 / Autenticación | Inicio y Cierre de Sesión Seguro | Autenticar usuarios institucionales mediante credenciales y emitir tokens de sesión en cookies seguras | Público (anónimo), ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO, DOCENTE, ESTUDIANTE | `GET /api/v1/auth/tenant`<br>`POST /api/v1/auth/login`<br>`POST /api/v1/auth/jit`<br>`POST /api/v1/auth/logout`<br>`GET /api/v1/auth/me`<br>`api/…/identity/presentation/auth.controller.ts`<br>web `/login` | Implementado |
| RF-002 | M1 / Control de Acceso | Gestión y Control de Roles y Ámbitos de Autorización | Verificar roles y ámbitos geográficos organizacionales en cada solicitud a la plataforma — _UI con funciones `FEATURE_DEFERRED` (501)_ | Público (anónimo), ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO, DOCENTE, ESTUDIANTE | `POST /api/v1/auth/jit`<br>`GET /api/v1/auth/me`<br>`GET /api/v1/usuarios`<br>`GET /api/v1/usuarios/{id}`<br>`PATCH /api/v1/usuarios/{id}`<br>`api/…/identity/presentation/auth.controller.ts`<br>`api/…/identity/presentation/usuarios.controller.ts`<br>web `/usuarios` | Parcial |
| RF-003 | M1 / Facultades | Gestión de Facultades Universitarias | Registrar, modificar y listar las facultades que componen la estructura universitaria | ADMIN | `GET /api/v1/facultades`<br>`POST /api/v1/facultades`<br>`PATCH /api/v1/facultades/{id}`<br>`api/…/identity/presentation/organizacion.controller.ts`<br>web `/organizacion` | Implementado |
| RF-004 | M1 / Escuelas | Gestión de Escuelas Profesionales | Registrar, actualizar y consultar las escuelas profesionales asociadas a cada facultad | ADMIN | `GET /api/v1/escuelas`<br>`POST /api/v1/escuelas`<br>`PATCH /api/v1/escuelas/{id}`<br>`api/…/identity/presentation/organizacion.controller.ts`<br>web `/organizacion` | Implementado |
| RF-005 | M1 / Laboratorios | Gestión de Laboratorios de Cómputo y Especialidad | Registrar, modificar y consultar los laboratorios físicos asociados a cada escuela profesional | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/laboratorios`<br>`POST /api/v1/laboratorios`<br>`GET /api/v1/laboratorios/{id}`<br>`PATCH /api/v1/laboratorios/{id}`<br>`api/…/identity/presentation/organizacion.controller.ts`<br>web `/organizacion`<br>web `/laboratorios` | Implementado |
| RF-006 | M1 / Custodia | Asignación y Desvinculación de Responsables de Laboratorio | Designar custodios formales sobre cada laboratorio y revocar responsabilidades previas | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | `GET /api/v1/laboratorios/{id}/responsables`<br>`POST /api/v1/laboratorios/{id}/responsables`<br>`DELETE /api/v1/laboratorios/{id}/responsables/{usuarioId}`<br>`api/…/identity/presentation/organizacion.controller.ts`<br>web `/organizacion` | Implementado |
| RF-007 | M2 / Altas | Registro Individual de Activos TI | Dar de alta un activo tecnológico en el inventario institucional vinculándolo a su laboratorio — _matriz lista rutas heredadas inexistentes: `POST /api/v1/assets`_ | ADMIN, RESPONSABLE_LAB | `POST /api/v1/activos`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/nuevo` | Implementado |
| RF-008 | M2 / Identidad | Identificador Técnico Único (UUID) | Asignar de forma automática un identificador global único e inmutable a cada activo tecnológico — _matriz lista rutas heredadas inexistentes: `GET /api/v1/assets/:id`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos/{id}`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/nuevo` | Implementado |
| RF-009 | M2 / Codificación | Formateo y Generación de Código Institucional Legible Estable | Formatear, validar y persistir códigos alfanuméricos institucionales estables para identificación física | ADMIN, RESPONSABLE_LAB | `POST /api/v1/activos`<br>`PATCH /api/v1/activos/{id}`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/nuevo`<br>web `/activos/[id]/editar` | Implementado |
| RF-010 | M2 / Identificación Óptica | Generación y Renderizado de Código QR para Ficha Digital | Generar imágenes dinámicas de códigos QR que apunten a la ficha digital segura del activo | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos/{id}/qr`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/[id]` | Implementado |
| RF-011 | M2 / Catálogos | Clasificación Taxonómica por Categorías de Activo TI | Clasificar el equipamiento tecnológico dentro de categorías estandarizadas administradas en catálogo | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/catalogos/categorias`<br>`api/…/assets/presentation/catalogos-config.controller.ts`<br>web `/activos/nuevo`<br>web `/activos/[id]/editar` | Implementado |
| RF-012 | M2 / Ficha Técnica | Registro de Características Técnicas y Hardware en Formato Estructurado | Almacenar especificaciones de hardware y configuración del activo en estructura JSONB flexible | ADMIN, RESPONSABLE_LAB | `PATCH /api/v1/activos/{id}`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/nuevo`<br>web `/activos/[id]/editar` | Implementado |
| RF-013 | M2 / Localización | Gestión de Ubicación Física y Posicionamiento Topológico | Registrar y actualizar las coordenadas de posición física interna del activo dentro del laboratorio | ADMIN, RESPONSABLE_LAB | `PATCH /api/v1/activos/{id}/ubicacion`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/nuevo`<br>web `/activos/[id]/editar` | Implementado |
| RF-014 | M2 / Estados de Activo | Gestión de Estados Operativos y Patrimoniales del Activo | Gestionar los estados desacoplados de condición técnica, disponibilidad y situación patrimonial de un activo | ADMIN, RESPONSABLE_LAB, TECNICO | `PATCH /api/v1/activos/{id}/estado`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/[id]` | Implementado |
| RF-015 | M2 / Consulta | Consulta Detallada de Ficha Técnica y Estado | Visualizar la información patrimonial, técnica, operativa y de custodia de un activo tecnológico — _UI con funciones `FEATURE_DEFERRED` (501); matriz lista rutas heredadas inexistentes: `GET /api/v1/assets/:id`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos/{id}`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/[id]` | Parcial |
| RF-016 | M2 / Búsqueda | Motor de Búsqueda Multicriterio de Inventario | Localizar activos mediante coincidencia parcial o exacta sobre código, serie, marca o modelo — _matriz lista rutas heredadas inexistentes: `GET /api/v1/assets`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos` | Implementado |
| RF-017 | M2 / Filtrado | Filtrado Avanzado y Segmentación Jerárquica de Inventario | Filtrar activos combinando simultáneamente parámetros de facultad, escuela, laboratorio, categoría y estado — _matriz lista rutas heredadas inexistentes: `GET /api/v1/assets`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos` | Implementado |
| RF-018 | M3 / Incidencias | Registro de Incidencias Técnicas sobre Activos | Reportar y formalizar la apertura de una falla o avería técnica vinculada a un activo de laboratorio — _matriz lista rutas heredadas inexistentes: `GET /api/v1/incidents`, `POST /api/v1/incidents`_ | Público (anónimo), ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/incidencias`<br>`POST /api/v1/incidencias`<br>`GET /api/v1/incidencias/{id}`<br>`POST /api/v1/public/activos/qr/{token}/incidencias`<br>`api/…/support/presentation/incidencias.controller.ts`<br>`api/…/support/presentation/public-qr-incidents.controller.ts`<br>web `/incidencias` | Implementado |
| RF-019 | M3 / Clasificación | Categorización Técnica de la Incidencia | Clasificar la avería técnica reportada según su naturaleza física, lógica o de infraestructura | RESPONSABLE_LAB, TECNICO | `POST /api/v1/incidencias`<br>`api/…/support/presentation/incidencias.controller.ts`<br>web `/incidencias` | Implementado |
| RF-020 | M3 / Evidencias | Carga y Adjuntos de Evidencias Digitales | Subir de forma segura archivos fotográficos y documentos de sustento vinculados a incidencias o mantenimientos | ADMIN, RESPONSABLE_LAB, TECNICO, RESPONSABLE_FACULTAD | `POST /api/v1/evidencias`<br>`GET /api/v1/evidencias/descarga`<br>`api/…/support/presentation/evidencias.controller.ts`<br>web `/incidencias/[id]` | Implementado |
| RF-021 | M3 / Numeración | Generación de Código Único de Ticket de Incidencia | Asignar un identificador correlativo anual institucional legible a cada orden de incidencia | RESPONSABLE_LAB, TECNICO | `POST /api/v1/incidencias`<br>`api/…/support/presentation/incidencias.controller.ts`<br>web `/incidencias` | Implementado |
| RF-022 | M3 / Triaje | Determinación Automática de Prioridad Operativa (Triaje) | Calcular la prioridad técnica del ticket mediante matriz de impacto, urgencia y criticidad del activo | RESPONSABLE_LAB, TECNICO | `POST /api/v1/incidencias`<br>`api/…/support/presentation/incidencias.controller.ts`<br>web `/incidencias` | Implementado |
| RF-023 | M3 / Asignación | Asignación y Reasignación de Incidencias a Personal Técnico | Derivar formalmente una incidencia abierta a un técnico de soporte habilitado — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/incidencias/{id}`<br>`PATCH /api/v1/incidencias/{id}/asignacion`<br>`api/…/support/presentation/incidencias.controller.ts`<br>web `/incidencias/[id]` | Parcial |
| RF-024 | M3 / Diagnóstico | Registro de Diagnóstico Técnico Preliminar y Estimación | Asentar formalmente el informe de inspección técnica en sala y transicionar el ticket a atención — _matriz lista rutas heredadas inexistentes: `POST /api/v1/incidents/diagnostics`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/incidencias/{id}`<br>`PATCH /api/v1/incidencias/{id}/diagnostico`<br>`api/…/support/presentation/incidencias.controller.ts`<br>web `/incidencias/[id]` | Implementado |
| RF-025 | M3 / Mantenimiento Correctivo | Ejecución y Registro de Mantenimiento Correctivo | Registrar la intervención de mantenimiento correctivo con evaluación de resultado técnico y actualización de estado — _matriz lista rutas heredadas inexistentes: `POST /api/v1/incidents/maintenance/corrective`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/incidencias/{id}`<br>`POST /api/v1/mantenimientos`<br>`api/…/support/presentation/incidencias.controller.ts`<br>`api/…/support/presentation/mantenimientos.controller.ts`<br>web `/incidencias/[id]` | Implementado |
| RF-026 | M3 / Preventivo | Programación y Calendario de Mantenimientos Preventivos | Planificar calendarios de mantenimiento preventivo para activos individuales o colectivos por laboratorio | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/mantenimientos/preventivos`<br>`POST /api/v1/mantenimientos/programacion`<br>`api/…/support/presentation/mantenimientos.controller.ts`<br>web `/mantenimientos` | Implementado |
| RF-027 | M3 / Preventivo | Cálculo Automático del Próximo Mantenimiento | Calcular y persistir automáticamente la fecha del próximo mantenimiento tras una ejecución exitosa | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/mantenimientos/preventivos`<br>`api/…/support/presentation/mantenimientos.controller.ts`<br>web `/mantenimientos` | Implementado |
| RF-028 | M3 / Alertas | Alertas Visuales de Mantenimientos Vencidos y Próximos | Identificar y alertar activos con mantenimiento preventivo próximo a vencer o vencido | RESPONSABLE_LAB, TECNICO | `GET /api/v1/mantenimientos/alertas`<br>`api/…/support/presentation/support-r2.controller.ts`<br>web `/mantenimientos` | Implementado |
| RF-029 | M3 / Repuestos | Registro de Repuestos y Componentes en Mantenimiento | Registrar componentes, piezas e insumos sustituidos durante órdenes de mantenimiento | TECNICO | `POST /api/v1/mantenimientos/{id}/repuestos`<br>`api/…/support/presentation/support-r2.controller.ts`<br>web `/incidencias/[id]` | Implementado |
| RF-030 | M3 / Gobernanza de Incidencias | Máquina de Estados Finita de Incidencias | Controlar las transiciones del ciclo de vida de incidencias mediante máquina de estados estricta — _matriz lista rutas heredadas inexistentes: `GET /api/v1/incidents`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/incidencias`<br>`GET /api/v1/incidencias/{id}`<br>`PATCH /api/v1/incidencias/{id}/estado`<br>`api/…/support/presentation/incidencias.controller.ts`<br>web `/incidencias` | Implementado |
| RF-031 | M4 / Trazabilidad | Historial Técnico Auditable del Activo (Timeline) | Reconstruir la línea de tiempo cronológica inmutable con todos los eventos de vida del activo | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos/{id}/historial`<br>`api/…/analytics/presentation/analytics.controller.ts`<br>web `/activos/[id]` | Implementado |
| RF-032 | M4 / Diagnóstico | Detección Automática de Fallas Recurrentes y Obsolescencia | Identificar activos con fallas reiteradas para sugerir mantenimiento integral o baja patrimonial | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/analitica/fallas-recurrentes`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/analitica` | Implementado |
| RF-033 | M4 / Dashboard | Dashboard Operativo en Tiempo Real por Laboratorio | Consolidar métricas operativas y estado de salud de laboratorios en un panel interactivo central — _matriz lista rutas heredadas inexistentes: `GET /api/v1/analytics/dashboard`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/dashboard/resumen`<br>`api/…/analytics/presentation/analytics.controller.ts`<br>web `/inicio` | Implementado |
| RF-034 | M4 / Reportabilidad | Generación de Reportes Estructurados de Inventario e Incidencias | Generar informes oficiales consolidados de inventario, fallas y mantenimiento con membrete universitario | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/reportes/{tipo}`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/reportes` | Implementado |
| RF-035 | M4 / Exportación | Exportación Tabular a Formatos Estándar (CSV / XLSX) | Exportar inventarios y reportes a archivos estándar CSV y Microsoft Excel para interoperabilidad | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/exportacion/{recurso}`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/reportes` | Implementado |
| RF-036 | M4 / Tiempo Real | Actualización del Dashboard en Tiempo Real | Transmitir variaciones críticas del laboratorio al panel web mediante canales bidireccionales — _WebSocket servido por `LabRoomDO` en el Edge_ | — | `WS /ws/v1/laboratorios/{id}`<br>`infra/cloudflare/edge-gateway/src/durable-objects/lab-room-do.ts`<br>web `/inicio` | Implementado |
| RF-037 | M5 / Auditoría | Pistas de Auditoría Inmutables de Operaciones Críticas | Registrar en bitácora inmutable toda mutación sobre activos, incidencias y accesos — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN | `GET /api/v1/integrity/audit-logs`<br>`GET /api/v1/integrity/audit-logs/{id}`<br>`api/…/integrity/integrity.controller.ts`<br>web `/auditoria` | Parcial |
| RF-038 | M5 / Resiliencia | Garantía de Idempotencia en Operaciones Sensibles | Prevenir duplicidad de registros ante reintentos de red mediante clave de idempotencia única — _`IdempotencyService` transversal (Redis)_ | — | — | Implementado |
| RF-039 | M5 / Consistencia | Control de Concurrencia Optimista en Entidades Mutables | Detectar modificaciones concurrentes incompatibles mediante control de versiones en entidades | ADMIN, RESPONSABLE_LAB | `PATCH /api/v1/activos/{id}`<br>`PATCH /api/v1/escuelas/{id}`<br>`PATCH /api/v1/facultades/{id}`<br>`PATCH /api/v1/laboratorios/{id}`<br>`PATCH /api/v1/usuarios/{id}`<br>`api/…/assets/presentation/activos.controller.ts`<br>`api/…/identity/presentation/organizacion.controller.ts`<br>`api/…/identity/presentation/usuarios.controller.ts`<br>web `/activos/[id]/editar` | Implementado |
| RF-040 | M5 / Monitoreo | Sondas de Salud de los Servicios (Health Checks) | Exponer endpoints de diagnóstico para verificación de disponibilidad y dependencias críticas — _matriz lista rutas heredadas inexistentes: `GET /api/health`, `GET /api/v1/health`_ | Público (anónimo) | `GET /health/live`<br>`GET /health/ready`<br>`api/…/health/health.controller.ts` | Implementado |
| RF-041 | M2 / Carga Masiva | Carga Masiva Atómica Prevalidada de Activos (CSV / Excel) | Importar lotes de activos con etapa de prevalidación sin mutación y confirmación todo-o-nada — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, RESPONSABLE_LAB | `POST /api/v1/activos/importar/confirmar`<br>`GET /api/v1/activos/importar/plantilla`<br>`POST /api/v1/activos/importar/prevalidar`<br>`api/…/assets/presentation/activos.controller.ts`<br>web `/activos/importar` | Parcial |
| RF-042 | M2 / Movimientos | Traslado de Activos entre Laboratorios con Transferencia de Custodia | Reubicar físicamente equipos entre laboratorios con aprobación patrimonial entre facultades y acta digital — _matriz lista rutas heredadas inexistentes: `POST /api/v1/assets/transfers`_ | ADMIN, RESPONSABLE_LAB, RESPONSABLE_FACULTAD | `PATCH /api/v1/activos/traslados/{id}/aprobar`<br>`PATCH /api/v1/activos/traslados/{id}/cancelar`<br>`PATCH /api/v1/activos/traslados/{id}/recibir`<br>`POST /api/v1/activos/traslados/solicitar`<br>`GET /api/v1/traslados`<br>`GET /api/v1/traslados/{id}/papeleta`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/activos/movimientos` | Implementado |
| RF-043 | M2 / Bajas | Gestión de Baja Patrimonial en Tres Etapas | Administrar la desincorporación formal de activos mediante solicitud, dictamen técnico y resolución | ADMIN, TECNICO, RESPONSABLE_LAB | `POST /api/v1/activos/{id}/baja/autorizar`<br>`POST /api/v1/activos/{id}/baja/dictamen`<br>`POST /api/v1/activos/{id}/baja/solicitar`<br>`GET /api/v1/bajas`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/activos/movimientos` | Implementado |
| RF-044 | M3 / Notificaciones | Notificaciones Multicanal Asíncronas de Eventos de Soporte | Despachar avisos automáticos por correo electrónico y notificaciones internas desacopladas — _sin código de notificaciones_ | — | — | Stub / Mock |
| RF-045 | M3 / Calidad | Conformidad y Validación de Cierre por el Responsable | Evaluar la calidad del servicio técnico y certificar la conformidad antes de cerrar la incidencia | RESPONSABLE_LAB | `PATCH /api/v1/incidencias/{id}/conformidad`<br>`api/…/support/presentation/support-r2.controller.ts`<br>web `/incidencias/[id]` | Implementado |
| RF-046 | M2 / Catálogos | Estandarización de Catálogos Maestros de Hardware | Normalizar marcas, modelos y componentes para evitar dispersión analítica de datos técnicos | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/catalogos/marcas`<br>`GET /api/v1/catalogos/modelos`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/activos/nuevo` | Implementado |
| RF-047 | M2 / Acceso Ciudadano | Ficha Pública Segura vía QR (Escaneo Móvil) | Desplegar vista pública reducida con DTO protegido y botón de reporte que exige iniciar sesión — _matriz lista rutas heredadas inexistentes: `GET /api/v1/assets/public/qr/:qrCode`_ | Público (anónimo) | `GET /api/v1/public/activos/qr/{token}`<br>`POST /api/v1/public/activos/qr/{token}/incidencias`<br>`api/…/assets/presentation/public-qr.controller.ts`<br>`api/…/support/presentation/public-qr-incidents.controller.ts`<br>web `/qr/[codigo]` | Implementado |
| RF-048 | M2 / Préstamos | Control de Préstamos Temporales de Equipamiento | Administrar salidas temporales de proyectores y laptops para clases, conferencias y sustentaciones | ADMIN, RESPONSABLE_LAB | `GET /api/v1/prestamos`<br>`POST /api/v1/prestamos`<br>`PATCH /api/v1/prestamos/{id}/devolucion`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/activos/movimientos` | Implementado |
| RF-049 | M2 / Conciliación Física | Conteo Físico y Conciliación de Inventario por Laboratorio | Ejecutar jornadas de verificación física de activos y generar actas de conciliación de inventario | ADMIN, RESPONSABLE_LAB | `GET /api/v1/inventario/jornadas`<br>`POST /api/v1/inventario/jornadas`<br>`POST /api/v1/inventario/jornadas/{id}/escanear`<br>`GET /api/v1/patrimonio/conciliaciones`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>`api/…/assets/presentation/operaciones-activos.controller.ts`<br>web `/activos/conciliacion` | Implementado |
| RF-050 | M3 / Ejecución Preventiva | Ejecución y Validación de Mantenimiento Preventivo | Registrar la ejecución formal de actividades preventivas programadas y actualizar el calendario de mantenimiento | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/mantenimientos/preventivos`<br>`POST /api/v1/mantenimientos/preventivos/{id}/ejecutar`<br>`POST /api/v1/mantenimientos/preventivos/{id}/iniciar`<br>`api/…/support/presentation/mantenimientos.controller.ts`<br>web `/mantenimientos` | Implementado |
| RF-051 | M1 / Administración de Usuarios | Gestión del Ciclo de Vida de Cuentas y Accesos de Usuario | Gestionar el ciclo de vida, activación, suspensión y revocación de cuentas y permisos de usuario — _UI con funciones `FEATURE_DEFERRED` (501); matriz lista rutas heredadas inexistentes: `GET /api/v1/auth/profile/:id`_ | ADMIN | `GET /api/v1/usuarios`<br>`POST /api/v1/usuarios`<br>`GET /api/v1/usuarios/{id}`<br>`PATCH /api/v1/usuarios/{id}`<br>`PATCH /api/v1/usuarios/{id}/estado`<br>`api/…/identity/presentation/usuarios.controller.ts`<br>web `/usuarios` | Parcial |
| RF-052 | M4 / Consistencia de Datos | Auditoría Automatizada de Consistencia Operacional en Solo Lectura | Ejecutar controles automatizados de consistencia e integridad de datos en modo solo lectura | ADMIN | `GET /api/v1/auditoria/consistencia`<br>`POST /api/v1/auditoria/consistencia/ejecutar`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/auditoria/consistencia` | Implementado |
| RF-053 | M2 / Estaciones de Trabajo | Agrupación Lógica de Activos por Estación de Trabajo | Agrupar componentes y periféricos de inventario bajo un identificador de estación de trabajo | RESPONSABLE_LAB, ADMIN, RESPONSABLE_FACULTAD, TECNICO | `PATCH /api/v1/estaciones/{id}/componentes`<br>`GET /api/v1/laboratorios/{id}/estaciones`<br>`POST /api/v1/laboratorios/{id}/estaciones`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>`api/…/assets/presentation/operaciones-activos.controller.ts`<br>web `/laboratorios/[id]/estaciones` | Implementado |
| RF-054 | M6 / Matrícula y Puestos | Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio | Matricular estudiantes en asignaturas y grupos de práctica asociándolos a puestos de trabajo — _matriz lista rutas heredadas inexistentes: `GET /api/v1/academic/labs/:labId/seats`, `POST /api/v1/academic/seats/assign`_ | ADMIN, RESPONSABLE_LAB | `GET /api/v1/academico/grupos`<br>`POST /api/v1/academico/grupos/{id}/matriculas`<br>`GET /api/v1/academico/laboratorios/{id}/puestos`<br>`api/…/academic/presentation/academico.controller.ts`<br>web `/practicas` | Implementado |
| RF-055 | M6 / Asistencia y Bitácora | Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios | Registrar la apertura de sesiones de práctica, asistencia de alumnos y bitácora de uso por equipo — _UI con funciones `FEATURE_DEFERRED` (501); matriz lista rutas heredadas inexistentes: `POST /api/v1/academic/attendance`_ | ADMIN, RESPONSABLE_LAB | `GET /api/v1/academico/sesiones`<br>`POST /api/v1/academico/sesiones/abrir`<br>`POST /api/v1/academico/sesiones/cerrar`<br>`api/…/academic/presentation/academico.controller.ts`<br>web `/practicas` | Parcial |
| RF-056 | M2 / Telemetría | Ingesta Automática de Información Técnica y Telemetría por Computadora | Capturar y sincronizar especificaciones de hardware y software del equipo cliente mediante script de telemetría | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/estaciones/{id}/telemetria`<br>`GET /api/v1/laboratorios/{id}/estaciones`<br>`POST /api/v1/telemetria/ingesta`<br>`api/…/assets/presentation/operaciones-activos.controller.ts`<br>web `/laboratorios/[id]/estaciones` | Implementado |
| RF-057 | M2 / Desglose de Componentes | Gestión Granular de Componentes Internos y Periféricos por Computadora | Administrar y monitorear partes internas y periféricos vinculados a cada estación de cómputo | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos/{id}/componentes`<br>`POST /api/v1/activos/{id}/componentes`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/activos/[id]` | Implementado |
| RF-058 | M4 / Layouts Interactivos | Visualizador Interactivo 2D de Mapas y Distribución Espacial de Laboratorios | Diseñar y visualizar la distribución física de mesas y puestos con estados en tiempo real | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/laboratorios/{id}/layout`<br>`PUT /api/v1/laboratorios/{id}/layout`<br>`api/…/analytics/presentation/analytics.controller.ts`<br>web `/laboratorios/[id]/mapa` | Implementado |
| RF-059 | M3 / Reportes Guiados | Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico | Guiar el reporte de incidencias desde smartphones mediante árbol de síntomas y evidencia fotográfica | Público (anónimo), RESPONSABLE_LAB, TECNICO | `POST /api/v1/incidencias/reporte-guiado`<br>`POST /api/v1/public/activos/qr/{token}/incidencias`<br>`api/…/support/presentation/incidencias.controller.ts`<br>`api/…/support/presentation/public-qr-incidents.controller.ts`<br>web `/qr/[codigo]` | Implementado |
| RF-060 | M2 / Generalización Multidisciplinaria | Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios | Parametrizar el sistema para catalogar activos e instrumentos de cualquier laboratorio universitario | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/configuracion/tipos-laboratorio`<br>`POST /api/v1/configuracion/tipos-laboratorio`<br>`api/…/assets/presentation/catalogos-config.controller.ts`<br>web `/activos/nuevo` | Implementado |
| RF-061 | M3 / Metrología | Protocolos de Calibración, Metrología y Mantenimiento de Instrumentos Especializados | Administrar certificados de calibración metrológica y vencimientos de instrumentos de laboratorio | ADMIN, RESPONSABLE_LAB, TECNICO | `POST /api/v1/instrumentos/{id}/calibraciones`<br>`GET /api/v1/metrologia/calibraciones`<br>`api/…/support/presentation/support-r2.controller.ts`<br>web `/metrologia` | Implementado |
| RF-062 | M6 / Calendario y Reservas | Calendario y Reservas de Laboratorios, Equipos e Instrumentos | Programar reservas de laboratorios, estaciones e instrumentos previniendo conflictos de agenda — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | `GET /api/v1/academico/reservas`<br>`POST /api/v1/academico/reservas`<br>`api/…/academic/presentation/academic-r2.controller.ts`<br>web `/reservas` | Parcial |
| RF-063 | M6 / Preparación Académica | Verificación de Disponibilidad Previa a Prácticas Académicas | Auditar la preparación operativa del laboratorio y de los puestos antes de cada práctica — _matriz lista rutas heredadas inexistentes: `GET /api/v1/academic/readiness/:sessionId`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `POST /api/v1/academico/sesiones/{id}/auditar-preparacion`<br>`GET /api/v1/academico/sesiones/{id}/preparacion`<br>`api/…/academic/presentation/academic-r2.controller.ts`<br>web `/reservas` | Implementado |
| RF-064 | M2 / Pasaporte Digital | Pasaporte Digital Integral de Activos con Historial Multidimensional | Visualizar el pasaporte digital unificado del activo con trazabilidad técnica, financiera y académica | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/activos/{id}/pasaporte-digital`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/activos/[id]` | Implementado |
| RF-065 | M2 / Operación sin Conexión | Modo Móvil Offline-First para Inventarios y Conciliaciones Físicas | Realizar escaneo físico de inventario en dispositivos móviles sin conexión y sincronizar en lote | TECNICO, RESPONSABLE_LAB | `GET /api/v1/inventario/paquete-offline/{labId}`<br>`POST /api/v1/inventario/sincronizar-lote-offline`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/inventario-movil` | Implementado |
| RF-066 | M2 / Garantías y Proveedores | Gestión de Garantías, Proveedores y Contratos de Mantenimiento | Registrar pólizas de garantía de fábrica, contratos de servicio y alertas preventivas de vencimiento — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, TECNICO | `POST /api/v1/activos/{id}/garantias`<br>`GET /api/v1/garantias`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/contratos-licencias` | Parcial |
| RF-067 | M2 / Licencias de Software | Gestión de Licencias de Software y Matriz de Compatibilidad | Administrar inventario de licencias de software y verificar disponibilidad de asientos por computadora — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, TECNICO | `GET /api/v1/software/licencias`<br>`POST /api/v1/software/licencias/{id}/asignar`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/contratos-licencias` | Parcial |
| RF-068 | M3 / Repuestos e Insumos | Gestión de Existencias, Reservas y Trazabilidad de Repuestos y Consumibles | Administrar stock de seguridad, kardex inmutable y egreso justificado de repuestos e insumos — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, RESPONSABLE_LAB, TECNICO | `GET /api/v1/mantenimiento/repuestos`<br>`POST /api/v1/mantenimiento/repuestos/despacho`<br>`api/…/support/presentation/support-r2.controller.ts`<br>web `/almacen-repuestos` | Parcial |
| RF-069 | M2 / Reconciliación Patrimonial | Reconciliación Patrimonial Institucional bajo Directiva MEF | Contrastar el inventario físico frente al catálogo nacional SBN y generar formatos oficiales del MEF — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN | `POST /api/v1/patrimonio/conciliacion-mef`<br>`GET /api/v1/patrimonio/conciliaciones`<br>`api/…/assets/presentation/operaciones-activos.controller.ts`<br>web `/activos/conciliacion` | Parcial |
| RF-070 | M4 / Economía del Activo | Análisis de Costo Total de Propiedad y Planificación de Bajas | Calcular el costo total de propiedad (TCO) de activos y sustentar técnicamente propuestas de reposición — _matriz lista rutas heredadas inexistentes: `GET /api/v1/analytics/tco/:labId`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/analitica/tco/{id}`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/analitica` | Implementado |
| RF-071 | M4 / Gestión de Riesgos | Matriz de Gestión de Riesgos e Impacto Académico de Fallas | Cuantificar el riesgo operacional y ponderar tickets técnicos según el impacto en sesiones académicas | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `POST /api/v1/analitica/riesgos/evaluar-impacto`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/analitica` | Implementado |
| RF-072 | M4 / Detección de Anomalías | Detección Explicable de Anomalías Técnicas en Telemetría | Detectar desviaciones estadísticas en telemetría de activos y recomendar intervenciones preventivas | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `POST /api/v1/telemetria/analizar-anomalias`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/analitica` | Implementado |
| RF-073 | M3 / Base de Conocimientos | Base de Conocimientos Técnicos y Autoservicio de Diagnóstico | Gestionar artículos de solución técnica, procedimientos estandarizados y diagnóstico guiado — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, RESPONSABLE_LAB, TECNICO | `GET /api/v1/conocimiento/articulos`<br>`POST /api/v1/conocimiento/articulos`<br>`api/…/support/presentation/support-r2.controller.ts`<br>web `/base-conocimientos` | Parcial |
| RF-074 | M2 / Topología de Activos | Gestión de Configuraciones y Dependencias Topológicas entre Activos | Modelar el grafo de dependencias de red, eléctricas y mecánicas entre los activos del laboratorio | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/topologia/dependencias`<br>`POST /api/v1/topologia/dependencias`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/activos/[id]` | Implementado |
| RF-075 | M3 / Trazabilidad Metrológica | Certificados y Trazabilidad Metrológica bajo Estándar ISO/IEC 17025 | Registrar certificados, patrones y cadena de custodia metrológica para instrumentos de ensayo | ADMIN, RESPONSABLE_LAB, TECNICO | `GET /api/v1/metrologia/calibraciones`<br>`POST /api/v1/metrologia/certificados`<br>`api/…/support/presentation/support-r2.controller.ts`<br>web `/metrologia` | Implementado |
| RF-076 | M6 / Contingencias Académicas | Motor de Planificación de Alternativas ante Indisponibilidad Crítica | Generar propuestas de reasignación asistida de puestos o salas espejo ante contingencias graves | ADMIN, RESPONSABLE_LAB | `POST /api/v1/academico/contingencias/buscar-alternativas`<br>`api/…/academic/presentation/academic-r2.controller.ts`<br>web `/reservas` | Implementado |
| RF-077 | M1 / Interoperabilidad | Interoperabilidad e Ingesta con Sistemas Institucionales | Sincronizar datos de matrícula, docentes y planes de estudio mediante API segura con sistemas centrales — _controlador devuelve eco sin persistir_ | — | `POST /api/v1/integracion/academica/sincronizar`<br>`api/…/identity/presentation/integracion.controller.ts` | Stub / Mock |
| RF-078 | M2 / Consumibles e Insumos | Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio | Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio — _UI con funciones `FEATURE_DEFERRED` (501)_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | `GET /api/v1/materiales/insumos`<br>`GET /api/v1/materiales/kardex`<br>`POST /api/v1/materiales/kardex/movimiento`<br>`api/…/assets/presentation/operaciones-activos.controller.ts`<br>web `/insumos` | Parcial |
| RF-079 | M6 / Despacho de Materiales | Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica | Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica | ADMIN, RESPONSABLE_LAB | `GET /api/v1/academico/sesiones`<br>`POST /api/v1/academico/sesiones/{id}/despacho-insumos`<br>`api/…/academic/presentation/academico.controller.ts`<br>web `/practicas` | Implementado |
| RF-080 | M3 / Seguridad Ocupacional (SST) | Consultar hojas de seguridad MSDS y exigir equipos de protección personal por práctica | Consultar hojas de seguridad MSDS y exigir equipos de protección personal por práctica | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/sst/hojas-seguridad`<br>`GET /api/v1/sst/verificaciones-epp`<br>`POST /api/v1/sst/verificaciones-epp`<br>`api/…/support/presentation/sst-kits.controller.ts`<br>web `/sst` | Implementado |
| RF-081 | M2 / Gestión Ambiental | Registrar la trazabilidad y disposición final de residuos peligrosos RESPEL y RAEE | Registrar la trazabilidad y disposición final de residuos peligrosos RESPEL y RAEE | ADMIN, RESPONSABLE_LAB | `GET /api/v1/gestion-ambiental/residuos`<br>`POST /api/v1/gestion-ambiental/residuos/registro`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/insumos` | Implementado |
| RF-082 | M3 / Mantenimiento SST | Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios | Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/sst/dispositivos-emergencia`<br>`POST /api/v1/sst/inspecciones-dispositivos`<br>`api/…/support/presentation/sst-kits.controller.ts`<br>web `/sst` | Implementado |
| RF-083 | M6 / Portal Estudiante | Consultar estaciones disponibles y gestionar turnos libres para estudiantes en modalidad Open Lab | Consultar estaciones disponibles y gestionar turnos libres para estudiantes en modalidad Open Lab | ESTUDIANTE, DOCENTE, ADMIN | `GET /api/v1/estudiantes/open-lab/disponibilidad`<br>`POST /api/v1/estudiantes/open-lab/reservar`<br>`api/…/academic/presentation/academic-r2.controller.ts`<br>web `/open-lab` | Implementado |
| RF-084 | M3 / Préstamos de Instrumental | Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital | Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital — _matriz lista rutas heredadas inexistentes: `POST /api/v1/incidents/loans/kits`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/prestamos/kits`<br>`PATCH /api/v1/prestamos/kits/{id}/devolucion`<br>`POST /api/v1/prestamos/kits/despacho-checklist`<br>`api/…/support/presentation/sst-kits.controller.ts`<br>web `/prestamos-instrumental` | Implementado |
| RF-085 | M6 / Investigación | Registrar la bitácora de uso y corridas experimentales en equipamiento de alta gama | Registrar la bitácora de uso y corridas experimentales en equipamiento de alta gama | ADMIN, RESPONSABLE_LAB | `GET /api/v1/investigacion/corridas-experimentales`<br>`POST /api/v1/investigacion/corridas-experimentales`<br>`api/…/academic/presentation/academic-r2.controller.ts`<br>web `/bitacora-investigacion` | Implementado |
| RF-086 | M2 / Ensayos y Muestras | Gestionar la cadena de custodia y trazabilidad de muestras de ensayo en laboratorios | Gestionar la cadena de custodia y trazabilidad de muestras de ensayo en laboratorios | ADMIN, RESPONSABLE_LAB | `POST /api/v1/laboratorios/muestras/custodia`<br>`GET /api/v1/muestras/custodia`<br>`api/…/assets/presentation/assets-r2.controller.ts`<br>web `/insumos` | Implementado |
| RF-087 | M4 / Acreditación y Calidad | Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU | Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU — _matriz lista rutas heredadas inexistentes: `GET /api/v1/analytics/icacit-dossier`_ | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `POST /api/v1/calidad/acreditacion/dossier`<br>`GET /api/v1/calidad/acreditacion/dossiers`<br>`api/…/analytics/presentation/analytics.controller.ts`<br>web `/acreditacion` | Implementado |
| RF-088 | M4 / Calidad de Servicio | Aplicar encuestas de calidad, orden y satisfacción de infraestructura post-práctica | Aplicar encuestas de calidad, orden y satisfacción de infraestructura post-práctica | ADMIN, RESPONSABLE_LAB | `POST /api/v1/calidad/encuestas-post-practica`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/acreditacion` | Implementado |
| RF-089 | M4 / Smart Lab IoT | Monitorear condiciones ambientales críticas y telemetría de sensores IoT en laboratorios | Monitorear condiciones ambientales críticas y telemetría de sensores IoT en laboratorios | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | `GET /api/v1/iot/telemetria-ambiental/alertas`<br>`POST /api/v1/iot/telemetria-ambiental/ingesta`<br>`GET /api/v1/iot/telemetria-ambiental/lecturas/{labId}`<br>`api/…/analytics/presentation/analytics-r2.controller.ts`<br>web `/monitoreo-ambiental` | Implementado |

### 2.3 Reglas de negocio y flujos críticos por módulo

- **M1 Identidad.** Sesión por cookie HttpOnly `sgl_sid` (no JWT en el navegador); contraseñas con `scrypt` nativo (`apps/api/src/common/security/password-hasher.ts`); guards globales `ThrottlerGuard`, `SessionAuthGuard`, `CsrfGuard` y `DynamicRbacGuard` (`APP_GUARD` en `apps/api/src/app.module.ts`) (`apps/api/src/common/guards/`). Auto-registro JIT limitado a `@unsch.edu.pe` y a los roles `DOCENTE`/`ESTUDIANTE`, validado ya en el Edge (`infra/cloudflare/edge-gateway/src/index.ts`, paso 6). Login protegido con Cloudflare Turnstile (§4.3).
- **M2 Inventario.** El activo tiene tres ejes de estado (`condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`, `docs/requirements/modelos-estado.md`); la máquina de estados se replica en el Edge (`infra/cloudflare/workers/assets/src/state-machine.ts`). La ficha QR pública usa un token opaco (`GET /api/v1/public/activos/qr/{token}`). La importación masiva tiene prevalidación/confirmación en la API y un Workflow durable (`infra/cloudflare/workflows/src/bulk-asset-import.workflow.ts`).
- **M3 Soporte.** Ciclo de incidencia `REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA` (o `CANCELADA`); reporte anónimo por QR (`POST /api/v1/public/activos/qr/{token}/incidencias`) que el Gateway valida (`tituloFalla`, `descripcion`) antes de reenviar. Políticas de transición replicadas en `infra/cloudflare/workers/support/src/policies.ts`.
- **M4 Analítica.** El dossier de acreditación ICACIT tiene Workflow durable (`accreditation-dossier.workflow.ts`); el dashboard en tiempo real se sirve por WebSocket desde `LabRoomDO`. El portal público (landing) consume `GET /api/v1/public/estadisticas` y `GET /api/v1/public/laboratorios` (`api/…/analytics/presentation/public-portal.controller.ts`, `@Public()`), que no corresponden a una ficha RF propia.
- **M5 Integridad.** Bitácora de auditoría (`GET /api/v1/integrity/audit-logs`), idempotencia (`apps/api/src/modules/integrity/application/idempotency.service.ts`) y patrón *outbox* hacia Cloudflare Queues (`/internal/outbox/dispatch` en el Worker de integridad, `/internal/queues/ingest` en el Gateway, ambos con `X-Edge-Secret`).
- **M6 Académico.** Reservas, sesiones y open-lab; el Worker académico atiende `GET /api/v1/academico/laboratorios/{id}/puestos` y reservas de open-lab con Hyperdrive.

---

## 3. Ecosistema de MCPs (Model Context Protocol) Utilizados

### 3.1 Inventario de Servidores MCP

**En el repositorio no hay ningún servidor ni cliente MCP configurado.** Se revisó:

| Ubicación revisada | Resultado |
|---|---|
| `.mcp.json`, `mcp.json`, `.vscode/mcp.json`, `.cursor/mcp.json` | No existen |
| `.claude/` | Solo `launch.json` (servidores de desarrollo `web`, `api-dev`, `web-dev`), `skills/` y `landing-design/`; sin `mcpServers` |
| `.codex/config.json` | Rutas de instrucciones, skills y reglas; sin MCP |
| Dependencias (`package.json`, `pnpm-lock.yaml`) | Sin `@modelcontextprotocol/sdk`, `fastmcp` ni servidores MCP propios |
| Código (`apps/`, `packages/`, `infra/`, `scripts/`) | Sin clientes ni servidores MCP |
| `.playwright-mcp/` | Carpeta de artefactos (capturas y logs de consola) generados por el servidor Playwright MCP del entorno; ignorada por Git (`.gitignore:108`) |

**MCP del entorno local del desarrollador (fuera del repositorio, `~/.claude.json -> mcpServers` y plugins de `~/.claude/settings.json`).** No son reproducibles desde el repositorio; se documentan solo con nombre, transporte y nombres de variables.

| MCP | Tipo / Transporte | Archivo de Configuración | Comando / Endpoint | Variables Requeridas | Propósito en el Proyecto |
|---|---|---|---|---|---|
| `playwright` | stdio (comunidad/oficial Microsoft) | `~/.claude.json` | `playwright-mcp` (npm global) | — | Pruebas y capturas de UI; origen de `.playwright-mcp/` y del flujo descrito en `.claude/landing-design/DESIGN.md:22` |
| `chrome-devtools` | stdio | `~/.claude.json` | `chrome-devtools-mcp` (npm global) | — | Inspección de rendimiento, consola y red del frontend |
| `supabase` | stdio | `~/.claude.json` | `npx -y @supabase/mcp-server-supabase` | `SUPABASE_ACCESS_TOKEN` | Sin relación verificable con SGL-UNSCH (el proyecto usa PostgreSQL/Hyperdrive, no Supabase) |
| `mcpbi` | stdio (custom, .NET) | `~/.claude.json` | `dotnet exec … pbi-local-mcp.dll` | `PBI_DB_ID`, `PBI_PORT` | Power BI local; sin relación verificable con el proyecto |
| `onepagelove` | HTTP | `~/.claude.json` | `https://api.onepagelove.com/mcp` | — | Inspiración de diseño de landing |
| `memorix` | plugin de Claude Code | `~/.claude/settings.json -> enabledPlugins` | plugin `memorix@memorix-local` | — | Memoria de proyecto para agentes (mencionado en `~/.claude/CLAUDE.md`) |

Las skills del repositorio citan además el **MCP de Cloudflare** (`https://mcp.cloudflare.com/mcp`, en `.claude/skills/cloudflare-email-service/references/cli-and-mcp.md`), pero solo como referencia: no está configurado.

### 3.2 Flujo de Uso y Gobernanza de Agentes

- La gobernanza de agentes es **por instrucciones y skills, no por MCP**: `AGENTS.md` (Antigravity, Claude Code, Codex), `CODEX.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/` y 87 skills espejadas en `.agents/skills/` y `.claude/skills/`.
- Reglas con efecto operativo: orden de lectura obligatorio (`AGENTS.md` §0), protocolo `primereact-guardian` G0–G6 en toda UI (§5.1), linter de fichas `lint_rf.py` (§7, ejecutado en CI), prohibición de push directo a `main` (§4) y precedencia del proyecto sobre el toolkit global (§11).
- **Brecha.** No hay política escrita sobre qué MCP pueden usar los agentes ni con qué permisos (lectura/escritura). Si se adopta el MCP de Cloudflare o uno de base de datos, conviene declararlo en un `.mcp.json` versionado, sin secretos, y fijar en `AGENTS.md` su alcance (p. ej. solo lectura sobre staging).

---

## 4. Arquitectura de Cloudflare Aplicada

### 4.1 Diagrama de Arquitectura y Flujo de Tráfico

```mermaid
flowchart LR
    U[Usuario / navegador] -->|HTTP → 301 HTTPS| DNS[Cloudflare DNS + Custom Domain<br/>CF_WEB_HOSTNAME]
    QR[Escaneo QR anónimo] --> DNS
    EXT[API externa opcional<br/>p. ej. NestJS fuera de Cloudflare] -->|SESSION_DO_BASE_URL| DNSAPI[Custom Domain del Gateway<br/>CF_API_HOSTNAME opcional]
    DNSAPI --> GW
    DNS --> WEB[Worker OpenNext<br/>sgl-unsch-web-opennext-*<br/>apps/web/cloudflare-worker.ts]
    WEB -->|estáticos| ASSETS[(Workers Assets<br/>.open-next/assets)]
    WEB -->|/api/v1, /ws/v1, /health<br/>Service Binding API_GATEWAY| GW[Edge Gateway Worker<br/>sgl-unsch-edge-gateway-*]
    U -.->|widget login| TS[Turnstile<br/>challenges.cloudflare.com]

    GW -->|Service Bindings| DOM[Workers de dominio<br/>identity · assets · support<br/>analytics · academic · integrity]
    GW -->|ORIGIN_API_SERVICE<br/>fallback Strangler Fig| APIC[API Container Worker<br/>Durable Object ApiContainer<br/>NestJS :3001]
    GW --> SDO[[SessionDO]]
    GW -->|WebSocket /ws/v1/laboratorios/id| LDO[[LabRoomDO]]
    GW -->|/api/v1/storage/r2 URL firmada HMAC| R2[(R2 sgl-unsch-evidencias-*)]
    GW --> KV[(KV CONFIG_KV)]
    GW --> AE[(Analytics Engine<br/>sgl_unsch_edge_metrics_*)]
    GW <-->|producer + consumer| Q[[Queue sgl-unsch-domain-events-*]]
    Q -->|broadcast| LDO

    DOM -->|Hyperdrive| HD[Hyperdrive]
    DOM --> KV
    DOM -->|script_name| SDO
    WF[Workflows Worker<br/>bulk-asset-import · accreditation-dossier] --> HD
    WF --> R2
    WF --> Q
    APIC -->|DATABASE_URL<br/>endpoint directo TLS| PG[(Neon PostgreSQL<br/>staging y producción, ADR-004 / CHG-0006)]
    APIC -->|SESSION_DO_BASE_URL<br/>x-edge-secret| SDO
    APIC -.->|REDIS_URL opcional| RD[(Redis)]
    APIC -->|siteverify| TS
    HD -->|endpoint directo, sin -pooler| PG
```

*El proveedor Neon proviene de ADR-004 y CHG-0006 (`.change-management/changes/CHG-0006.md`); en el código solo hay el binding `HYPERDRIVE` (ID inyectado en el despliegue) y la validación de `DATABASE_URL` que rechaza hosts `-pooler`. Redis solo se usa si no hay sesiones en `SessionDO`; su proveedor no está en el repositorio. El Custom Domain del Gateway solo se crea si el environment define `CF_API_HOSTNAME`.*

### 4.2 Servicios y Bindings de Cloudflare

| Servicio Cloudflare | Uso en el Proyecto | Archivo de Configuración | Binding / Recurso | Entornos | Estado |
|---|---|---|---|---|---|
| Workers (OpenNext) | SSR de Next.js y estáticos; redirige `http` → `https` (301) y desvía `/api/v1`, `/ws/v1`, `/health/` al Gateway | `apps/web/wrangler.jsonc`, `apps/web/open-next.config.ts`, `apps/web/cloudflare-worker.ts` | `ASSETS`, `WORKER_SELF_REFERENCE`, `API_GATEWAY`; ruta `custom_domain` añadida en el despliegue | staging / production | Configurado y desplegado por CI |
| Workers (Edge Gateway) | Enrutamiento Strangler Fig, liveness, JIT, QR anónimo, R2 firmado, WebSocket, ingesta de cola | `infra/cloudflare/edge-gateway/wrangler.jsonc` | `ORIGIN_API_SERVICE`, `IDENTITY_SVC`, `ASSETS_SVC`, `SUPPORT_SVC`, `ANALYTICS_SVC`, `ACADEMIC_SVC`, `INTEGRITY_SVC`; en el despliegue: ruta `custom_domain` en `CF_API_HOSTNAME` (opcional) y `vars.ORIGIN_API_URL` desde `CF_ORIGIN_API_URL` (opcional) | staging / production | Configurado |
| Workers de dominio (6) | Atención de rutas en el Edge; responden `404` + `x-strangler-unhandled: 1` para caer al origen NestJS | `infra/cloudflare/workers/{identity,assets,support,analytics,academic,integrity}/wrangler.jsonc` | `HYPERDRIVE`, `CONFIG_KV` (identity, assets, analytics), `SESSION_DO` (`script_name` del Gateway), `DOMAIN_EVENTS_QUEUE` (integrity) | staging / production | Configurado |
| Containers + Durable Object | NestJS en contenedor (`Dockerfile.api`), arranque perezoso con espera de hasta 120 s (`STARTUP_TIMEOUT_MS`), inactividad 120 s; exige `DATABASE_URL`, `JWT_SECRET` y `CORS_ORIGIN`, `REDIS_URL` opcional | `infra/cloudflare/api-container/wrangler.jsonc`, `src/index.ts` | `API_CONTAINER` (`ApiContainer`, `scheduling_policy: durable_object`), `workers_dev: false` | staging / production | Configurado |
| Durable Objects | Sesiones en el Edge y salas WebSocket por laboratorio | `edge-gateway/wrangler.jsonc -> durable_objects`, `migrations[v1].new_sqlite_classes` | `SESSION_DO` (`SessionDO`), `LAB_ROOM_DO` (`LabRoomDO`) | staging / production | Configurado |
| Workflows | Importación masiva de activos y dossier de acreditación | `infra/cloudflare/workflows/wrangler.jsonc` | `BULK_ASSET_IMPORT_WORKFLOW`, `ACCREDITATION_DOSSIER_WORKFLOW` | staging / production | Configurado |
| Queues | Eventos de dominio (outbox → cola → difusión WebSocket), consumidor idempotente con KV | `edge-gateway/wrangler.jsonc -> queues`, `workflows/…`, `workers/integrity/…` | `DOMAIN_EVENTS_QUEUE` → `sgl-unsch-domain-events-{staging,production}` (`max_batch_size: 10`, `max_batch_timeout: 5`) | staging / production | Configurado |
| R2 | Evidencias (fotos, certificados, actas) con URL firmada HMAC-SHA256, límite 128 MB | `edge-gateway/wrangler.jsonc -> r2_buckets`, `edge-gateway/src/r2-handler.ts`, `apps/api/src/infrastructure/storage/r2-storage.service.ts` | `EVIDENCE_R2` → `sgl-unsch-evidencias-{staging,production}` | staging / production | Configurado; CORS del bucket y dominio público **NO DETECTADO EN REPO (verificar en panel externo)** |
| Workers KV | Caché de catálogos (TTL ≤ 60 s, `infra/cloudflare/shared/kv-catalog-cache.ts`) y claves de idempotencia de la cola (TTL 24 h) | `edge-gateway`, `workers/{identity,assets,analytics}` | `CONFIG_KV` (ID literal de staging en el archivo; producción exige `CF_CONFIG_KV_ID`) | staging / production | Configurado |
| Hyperdrive | Pool de conexiones a Neon PostgreSQL (endpoint directo) desde Workers y Workflows; el API Container no lo usa | `*/wrangler.jsonc -> hyperdrive` | `HYPERDRIVE` (`id: REPLACE_WITH_HYPERDRIVE_ID`, sustituido por `CF_HYPERDRIVE_ID` en `scripts/deploy-cloudflare.mjs`) | staging / production | Configurado (ID por variable) |
| Workers Analytics Engine | Métricas de latencia y errores del Edge (`infra/cloudflare/shared/observability.ts`) | `edge-gateway/wrangler.jsonc -> analytics_engine_datasets` | `ANALYTICS_ENGINE` → `sgl_unsch_edge_metrics_{staging,production}` | staging / production | Configurado |
| Workers Observability | Logs del runtime | `observability.enabled: true` en gateway, web, api-container | — | staging / production | Configurado |
| Turnstile | Anti-bot en login (acción `login`, validación de hostname) | `apps/web/src/shared/components/turnstile/TurnstileWidget.tsx`, `apps/api/src/modules/identity/infrastructure/turnstile-verifier.service.ts` | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, `TURNSTILE_HOSTNAMES` | staging / production (vacío en desarrollo) | Implementado |
| Cloudflare Tunnel (`cloudflared`) | Exponer el origen local durante el *cutover* | `infra/docker/docker-compose.cloud-cutover.yml` | `CLOUDFLARE_TUNNEL_TOKEN` | cutover | Configurado (opcional) |
| Worker web «vinext» | Entrada alternativa para `apps/web` (guard de navegación, proxy a origen) | `infra/cloudflare/web/wrangler.jsonc`, `src/worker-entry.ts` | `ASSETS`, `API_GATEWAY`, `ORIGIN_WEB_URL` (`REPLACE_WITH_STAGING_WEB_ORIGIN`) | — | **No desplegado**: no figura en `scripts/deploy-cloudflare.mjs` |
| Pages / `_headers` / `_redirects` / D1 / Vectorize | — | — | — | — | NO DETECTADO EN REPO |
| WAF, Rate Limiting Rules, Zero Trust / Access, Cache Rules, SSL/TLS | — | — | — | — | NO DETECTADO EN REPO (verificar en panel externo) |

### 4.3 Seguridad, Headers, Caché y Despliegue

**Seguridad en el Edge y en la API.**
- **Llamadas internas** (`/internal/session-do/*`, `/internal/queues/ingest`, `/internal/outbox/dispatch`) exigen la cabecera `x-edge-secret` igual a `EDGE_INTERNAL_SECRET` (`edge-gateway/src/index.ts -> isAuthorizedInternal`). La comparación es `===`, no en tiempo constante (ver §7).
- **R2**: URL firmada con `exp`, `sig`, `mime`, `max`; rechaza claves con `..` o `/` inicial y solo admite `GET`/`PUT` (`r2-handler.ts`).
- **WebSocket**: exige cookie `sgl_sid`, valida la sesión en `SessionDO` y el ámbito de laboratorio; cierra con `4401`/`4403`.
- **Turnstile**: el widget carga `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`; la API valida en `…/turnstile/v0/siteverify`. Con `NODE_ENV=production` falla cerrado si falta el secreto (`scripts/deploy-cloudflare.mjs`, comentario de `required`).
- **Cabeceras HTTP de la API**: `helmet` con CSP (`default-src 'self'`, con `'unsafe-inline'` para Swagger UI) y `crossOriginResourcePolicy: same-site` (`apps/api/src/app.setup.ts`). CORS con lista de orígenes desde `CORS_ORIGIN` y `credentials: true`.
- **Cabeceras HTTP del frontend**: `next.config.ts` solo fija `poweredByHeader: false`; **no hay CSP, HSTS ni `X-Frame-Options` para las páginas web** y no existe `public/_headers`.
- **HTTPS**: el Worker OpenNext responde `301` hacia `https` a toda petición `http` (`apps/web/cloudflare-worker.ts`). No hay cabecera HSTS que lo fije en el navegador (ver H-01).
- **Base de datos y RLS**: `DATABASE_URL` debe empezar por `postgres(ql)://` y no puede apuntar a un host `-pooler` de Neon, porque `TenantAwareDriver` fija `app.tenant_id` con `set_config(..., false)` a nivel de sesión y un pooler en modo transacción mezclaría tenants (`apps/api/src/config/env.schema.ts`, prueba en `apps/api/test/unit/env.schema.spec.ts`). Hyperdrive debe apuntar también al endpoint directo (CHG-0006 §3.1).
- **Multitenancy**: `x-tenant-subdomain` se calcula en `middleware.ts`, en el Worker web y en el Gateway, con subdominios reservados (`www`, `api`, `edge`, `lab`…).
- **Rate limiting**: `@nestjs/throttler` en memoria del proceso (`THROTTLE_TTL_MS`, `THROTTLE_LIMIT`; `apps/api/src/app.module.ts`). No hay reglas de Rate Limiting de Cloudflare en el repositorio.
- `CF-Connecting-IP` y `CF-Ray`: **NO DETECTADO EN REPO**; la correlación usa `X-Correlation-Id` (`apps/api/src/common/http/correlation-id.ts`).

**Caché.** Catálogos en KV con TTL máximo de 60 s e invalidación por tenant; no hay reglas de caché HTTP ni `Cache-Control` específicos para el Edge.

**Despliegue (ADR-005, CHG-0005).**
1. `.github/workflows/ci.yml` ejecuta `validate` (requisitos, `lint_rf.py`, lint, typecheck, build, Jest con cobertura, Vitest, `test:cloudflare`, export OpenAPI), `seguridad` (`pnpm audit --prod --audit-level high`, gitleaks 8.21.2) y `migraciones` (PostgreSQL 16 en servicio, dos pasadas, `Pendientes: 0`).
2. En **push** a `dev` → `desplegar-staging`; a `main` → `desplegar-produccion`. Nunca en Pull Request.
3. `.github/workflows/deploy-cloudflare.yml` (reutilizable, `concurrency` por entorno sin cancelación) ejecuta `node scripts/deploy-cloudflare.mjs`: genera `*.ci.generated.jsonc` por entorno (renombra recursos `-staging`/`-production`, inyecta Hyperdrive y KV, añade `routes: [{ pattern: CF_WEB_HOSTNAME, custom_domain: true }]` al Worker web y, si existe `CF_API_HOSTNAME`, otra al Gateway), compila `@sgl-unsch/contracts` y OpenNext, y publica en orden: API Container → (Gateway *bootstrap* si es el primer despliegue) → 6 Workers de dominio + Workflows → Gateway → Web. Tras cada Worker que los necesita carga los secretos con `wrangler secret bulk` desde archivos temporales `0600` que se borran al terminar: API Container (`DATABASE_URL`, `REDIS_URL` —vacío si no hay Redis, para pisar un valor anterior—, `SESSION_DO_BASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `EDGE_INTERNAL_SECRET`, `R2_SIGNING_SECRET`, `TURNSTILE_*`), Worker de integridad (`EDGE_INTERNAL_SECRET`) y Gateway (`EDGE_INTERNAL_SECRET`, `R2_SIGNING_SECRET`). `APP_REDIS_URL` solo es obligatoria si falta `APP_SESSION_DO_BASE_URL` y debe ser `redis://` o `rediss://`; con `APP_SESSION_DO_BASE_URL` se exige `CF_API_HOSTNAME`.
4. Comprobación final: hasta 10 intentos de `curl https://$CF_WEB_HOSTNAME/` esperando 2xx/3xx.

No se usa `cloudflare/wrangler-action`; se invoca `pnpm exec wrangler` (`wrangler@4.172.1`).

---

## 5. Tecnologías Externas y Stack Tecnológico Completo

### 5.1 Stack Principal (Core)

Versiones resueltas en `pnpm-lock.yaml`.

| Capa | Tecnología | Versión | Propósito | Evidencia |
|---|---|---|---|---|
| Runtime | Node.js | 22 (`node:22-alpine`, CI `node-version: 22`) | Ejecución de API, web y scripts | `infra/docker/Dockerfile.*`, `.github/workflows/ci.yml` |
| Lenguaje | TypeScript | 5.9.3 | Tipado en todo el monorepo | `package.json`, `tsconfig.base.json` |
| Gestor de paquetes | pnpm | 11.3.0 | Monorepo y *overrides* de seguridad | `package.json -> packageManager`, `pnpm-workspace.yaml` |
| Frontend | Next.js | 15.5.28 | App Router, SSR, middleware | `apps/web/package.json` |
| Frontend | React / React DOM | 19.3.1 | UI | `apps/web/package.json` |
| UI | PrimeReact | 10.9.9 | Componentes (modo *styled*, tema `unsch-lara.css`) | `apps/web/package.json`, `AGENTS.md` §5.1 |
| UI | Tailwind CSS | 3.4.19 | Tokens de identidad visual | `apps/web/tailwind.config.ts` |
| UI | lucide-react | 0.474.0 | Iconografía | `apps/web/package.json` |
| Backend | NestJS (`@nestjs/core`, `common`, `platform-express`) | 10.4.22 | API REST modular | `apps/api/package.json` |
| Backend | `@nestjs/swagger` | 8.1.1 | OpenAPI (export en CI) | `apps/api/src/export-openapi.ts` |
| Backend | `@nestjs/throttler` | 6.8.0 | Límite de peticiones | `apps/api/src/app.module.ts` |
| Validación | Zod | 4.6.7 | Esquema de variables de entorno | `apps/api/src/config/env.schema.ts` |
| Validación | class-validator / class-transformer | 0.14.4 / 0.5.1 | DTOs de entrada | `apps/api/src/modules/*/presentation/*.dtos.ts` |
| Seguridad | helmet | 8.3.0 | Cabeceras HTTP y CSP de la API | `apps/api/src/app.setup.ts` |
| Logging | pino / nestjs-pino / pino-http | 9.14.0 / 4.6.1 / 10.5.x | Logs JSON con `X-Correlation-Id` | `apps/api/src/infrastructure/logging/` |
| Datos | Kysely | 0.28.20 | *Query builder* SQL tipado | `apps/api/src/modules/*/infrastructure/kysely-*.repository.ts` |
| Datos | pg | 8.23.1 | Driver PostgreSQL | `apps/api/package.json`, `scripts/run-migrations.mjs` |
| Edge | Wrangler / `@cloudflare/workers-types` | 4.172.1 / 5.20261207.1 | Despliegue y tipos de Workers | `package.json` |
| Edge | `@opennextjs/cloudflare` | 1.20.20 | Adaptador Next.js → Workers | `apps/web/package.json -> build:cloudflare` |

### 5.2 Servicios Externos, APIs y SDKs de Terceros

| Servicio / Proveedor | Categoría | SDK / Integración | Endpoints / Uso | Variables de Entorno | Evidencia |
|---|---|---|---|---|---|
| Cloudflare (Workers, DO, R2, KV, Queues, Workflows, Hyperdrive, Containers, Analytics Engine) | Plataforma Edge / hosting | Wrangler, bindings nativos | §4.2 | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CF_HYPERDRIVE_ID`, `CF_CONFIG_KV_ID`, `CF_WEB_HOSTNAME` | `infra/cloudflare/**`, `scripts/deploy-cloudflare.mjs` |
| Cloudflare Turnstile | Anti-bot | Script `api.js` + `fetch` a `siteverify` | Login | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, `TURNSTILE_HOSTNAMES` | `TurnstileWidget.tsx`, `turnstile-verifier.service.ts` |
| Neon PostgreSQL (staging y producción; PostgreSQL 16 en Docker para desarrollo) | Base de datos | `pg` + Kysely en NestJS (endpoint directo, TLS); Hyperdrive en Workers y Workflows | Toda la persistencia | `DATABASE_URL` / `APP_DATABASE_URL`, `CF_HYPERDRIVE_ID` | `database/migrations/`, `apps/api/src/config/env.schema.ts`, ADR-004, CHG-0006 |
| Redis 7 | Caché, sesiones e idempotencia cuando no hay `SessionDO` | ioredis 5.11.1 | Sesiones `sess:*`, idempotencia | `REDIS_URL` / `APP_REDIS_URL` (opcional con `SESSION_DO_BASE_URL`) | `apps/api/src/infrastructure/redis/redis.service.ts`; proveedor gestionado **NO DETECTADO EN REPO** |
| Autenticación | Propia (cookie de sesión + scrypt) | `node:crypto` | `/api/v1/auth/*` | Sesión opaca `sgl_sid` (Redis o `SessionDO`) | `apps/api/src/modules/identity/`, `apps/api/src/infrastructure/session/` |
| GitHub Actions | CI/CD | `actions/checkout@v4`, `setup-node@v4`, `pnpm/action-setup@v4`, `actions/cache@v4`, `upload-artifact@v4` | `.github/workflows/` | Secretos y *vars* de GitHub Environments | `.github/workflows/*.yml` |
| gitleaks | Escaneo de secretos | Binario 8.21.2 | Job `seguridad` | — | `.github/workflows/ci.yml`, `.gitleaks.toml` |
| Correo (SMTP, Resend, SendGrid), pagos, LLM/IA, Sentry, PostHog, OpenTelemetry, mapas | — | — | — | — | NO DETECTADO EN REPO |

### 5.3 Infraestructura, CI/CD, Calidad y Testing

- **Contenedores**: `Dockerfile.api` y `Dockerfile.web` multietapa sobre `node:22-alpine`; `docker-compose.yml` con `postgres:16-alpine`, `redis:7-alpine`, `sgl-api`, `sgl-web` en la red `sgl-internal-network` (desarrollo local y reversión); `docker-compose.cloud-cutover.yml` con PostgreSQL y `cloudflare/cloudflared:latest`.
- **Calidad**: ESLint 9.39.5 con configuración única `eslint.config.mjs` (incluye `infra/cloudflare`), Prettier 3.10.1, `tsc --noEmit` por paquete y para `infra/cloudflare/tsconfig.json`.
- **Pruebas**:
  - API: Jest 29.7.0 + ts-jest + supertest 7.3.2; 13 archivos `*.spec.ts`; CI exige cobertura mínima del 70 % (`test:cov`).
  - Web: Vitest 3.2.7 + Testing Library + jsdom; 18 archivos `*.test.ts(x)`.
  - Cloudflare: `scripts/test-cloudflare-phase{2,3,4}.mjs` (sin despliegue, en CI).
  - E2E: Playwright (`tests/e2e/critical-flows.e2e.mjs`, `playwright.config.mjs`) — no se ejecuta en CI.
  - Carga: k6 (`tests/load/rnf-baseline.k6.js`, `concurrency-and-spike.k6.js`, `realtime-ws.k6.js`) — no se ejecuta en CI.
- **Requisitos como código**: `pnpm check:requirements` (matriz y roles) y `lint_rf.py` sobre las 89 fichas en CI.
- **Migraciones**: `scripts/run-migrations.mjs` (con `--check`), validadas en CI contra una base vacía y repetidas para comprobar idempotencia.

---

## 6. Matriz Consolidada de Variables de Entorno

Solo nombres; ningún valor. `.env` y `.env.staging` existen localmente y están ignorados por Git (`.gitignore`); no se leyeron.

| Variable | Servicio Asociado | Entorno (Build / Runtime) | Obligatoria | Archivo donde se lee |
|---|---|---|---|---|
| `NODE_ENV` | API / Web | Runtime | No (def. `development`) | `apps/api/src/config/env.schema.ts` |
| `PORT` | API | Runtime | No (def. 3001) | `env.schema.ts` |
| `API_PREFIX` | API | Runtime | No (def. `api/v1`) | `env.schema.ts` |
| `CORS_ORIGIN` | API (CORS) | Runtime | Sí en el contenedor Cloudflare | `env.schema.ts`, `infra/cloudflare/api-container/src/index.ts` |
| `DATABASE_URL` | PostgreSQL (Neon, endpoint directo; se rechaza `-pooler`) | Runtime | Sí en producción | `env.schema.ts`, `scripts/run-migrations.mjs`, `api-container/src/index.ts` |
| `REDIS_URL` | Redis | Runtime | Sí en producción **salvo** que haya `SESSION_DO_BASE_URL` + `EDGE_INTERNAL_SECRET` | `env.schema.ts`, `api-container/src/index.ts` |
| `JWT_SECRET` | API (respaldo de la firma R2; la sesión es opaca en Redis/`SessionDO`) | Runtime | Sí en producción (≥ 32 caracteres) | `env.schema.ts`, `apps/api/src/infrastructure/storage/r2-storage.service.ts` |
| `LOG_LEVEL` | pino | Runtime | No | `env.schema.ts` |
| `THROTTLE_TTL_MS`, `THROTTLE_LIMIT` | Throttler | Runtime | No (60 000 / 120) | `env.schema.ts` |
| `APP_VERSION` | API | Runtime | No | `env.schema.ts` |
| `SESSION_DO_BASE_URL` | Sesiones en `SessionDO` | Runtime | No (si falta, Redis) | `env.schema.ts`, `session-store.service.ts` |
| `QUEUE_INGEST_URL` | Outbox → Queues | Runtime | No | `env.schema.ts` |
| `EDGE_INTERNAL_SECRET` | Llamadas internas API ↔ Edge | Runtime (secreto Worker) | Sí en despliegue | `env.schema.ts`, `edge-gateway/src/index.ts`, `scripts/deploy-cloudflare.mjs` |
| `R2_PUBLIC_EDGE_URL` | R2 (URL pública del Edge) | Runtime | No | `env.schema.ts` |
| `R2_SIGNING_SECRET` | R2 URLs firmadas | Runtime (secreto Worker) | Sí en despliegue | `env.schema.ts`, `r2-handler.ts` |
| `TURNSTILE_SECRET` | Turnstile (servidor) | Runtime | Sí en despliegue | `env.schema.ts`, `turnstile-verifier.service.ts` |
| `TURNSTILE_HOSTNAMES` | Turnstile | Runtime | Sí en despliegue (derivable de `CF_WEB_HOSTNAME`) | `env.schema.ts`, `deploy-cloudflare.mjs` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile (widget) | Build | Sí en despliegue | `apps/web/src/modules/identity/screens/LoginScreen.tsx` |
| `NEXT_PUBLIC_API_URL` | Web → API | Build | No | `apps/web/src/shared/api/client.ts`, `apps/web/src/app/api/health/route.ts` |
| `INTERNAL_API_URL` | Web (health SSR) | Runtime | No | `apps/web/src/app/api/health/route.ts` |
| `NEXT_PUBLIC_SITE_URL` | SEO / URLs absolutas | Build | No (derivable) | `apps/web/src/app/page.tsx`, `deploy-cloudflare.mjs` |
| `NEXT_PUBLIC_APP_VERSION`, `NEXT_PUBLIC_MIN_APP_VERSION` | Pantalla *Force Update* | Build | No | `apps/web/src/shared/system-states/` |
| `NEXT_PUBLIC_INSTITUTION_*`, `NEXT_PUBLIC_COLOR_*`, `NEXT_PUBLIC_LOGO_URL`, `NEXT_PUBLIC_FAVICON_URL`, `NEXT_PUBLIC_FOOTER_TEXT`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_SYSTEM_NAME` | Marca institucional | Build | No | `apps/web/src/shared/config/institution.ts` |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `REDIS_PASSWORD`, `REDIS_PORT` | Docker Compose | Runtime local | Sí para `docker compose` | `infra/docker/docker-compose.yml` |
| `CLOUDFLARE_TUNNEL_TOKEN` | cloudflared | Runtime cutover | Sí en ese compose | `infra/docker/docker-compose.cloud-cutover.yml` |
| `CLOUDFLARE_API_TOKEN` | Wrangler | CI (secreto) | Sí | `.github/workflows/deploy-cloudflare.yml`, `deploy-cloudflare.mjs` |
| `CLOUDFLARE_ACCOUNT_ID`, `CF_HYPERDRIVE_ID`, `CF_WEB_HOSTNAME` | Wrangler | CI (*vars*) | Sí | `deploy-cloudflare.mjs` |
| `CF_CONFIG_KV_ID` | KV | CI (*var*) | Sí en producción | `deploy-cloudflare.mjs` |
| `CF_DEPLOY_ENV` | Script de despliegue | CI | Sí (`staging`/`production`) | `deploy-cloudflare.mjs` |
| `APP_DATABASE_URL`, `APP_JWT_SECRET` | Secretos del contenedor | CI (secretos) | Sí | `deploy-cloudflare.mjs` |
| `APP_REDIS_URL` | Redis del contenedor | CI (secreto) | Solo si falta `APP_SESSION_DO_BASE_URL`; debe ser `redis://`/`rediss://` | `deploy-cloudflare.mjs` |
| `APP_SESSION_DO_BASE_URL` | Sesiones en `SessionDO` | CI (*var*) | No (si existe, exige `CF_API_HOSTNAME`) | `deploy-cloudflare.yml`, `deploy-cloudflare.mjs` |
| `CF_API_HOSTNAME` | Custom Domain del Gateway | CI (*var*) | No (sí con `APP_SESSION_DO_BASE_URL`) | `deploy-cloudflare.mjs` |
| `CF_ORIGIN_API_URL` | Origen NestJS externo → `ORIGIN_API_URL` del Gateway | CI (*var*) | No | `deploy-cloudflare.mjs` |
| `CF_SKIP_OPENNEXT_BUILD`, `CF_SKIP_API_CONTAINER` | Omitir pasos en *dry-run* | Local / CI | No | `deploy-cloudflare.mjs` |
| `APP_CORS_ORIGIN` | CORS | CI (*var*) | Sí (derivable) | `deploy-cloudflare.mjs` |
| `DEFAULT_TENANT_ID`, `ALLOWED_JIT_DOMAIN`, `APP_ENV` | Gateway / Workers | Runtime (`vars` de Wrangler) | Sí (en `wrangler.jsonc`) | `infra/cloudflare/edge-gateway/wrangler.jsonc` |
| `ORIGIN_API_URL` | Gateway (origen alternativo) | Runtime | No | `edge-gateway/src/index.ts` |
| `ORIGIN_WEB_URL` | Worker web vinext | Runtime | No (no desplegado) | `infra/cloudflare/web/wrangler.jsonc` |
| `API_LIVE_URL`, `SGL_DEMO_ADMIN_PASSWORD`, `PROVISION_ADMIN_PASSWORD` | Scripts de QA y aprovisionamiento | Local | Solo para esos scripts | `scripts/test-multitenant-hierarchy-live.mjs`, `scripts/provision-career-tenant.mjs` |
| `JWT_EXPIRATION`, `REFRESH_TOKEN_EXPIRATION`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_WS_URL` | — | — | — | Declaradas en `.env.example` pero **no leídas en el código** |

---

## 7. Hallazgos de Auditoría, Riesgos y Brechas Documentales

| # | Severidad | Hallazgo | Evidencia | Acción sugerida |
|---|---|---|---|---|
| H-01 | Alta | El frontend no envía CSP, HSTS ni `X-Frame-Options`; solo la API usa `helmet`. | `apps/web/next.config.ts` (sin `headers()`), sin `public/_headers` | Añadir `headers()` en Next.js o fijar las cabeceras en el Worker OpenNext. |
| H-02 | Media | `EDGE_INTERNAL_SECRET` se compara con `===`, no en tiempo constante. | `infra/cloudflare/edge-gateway/src/index.ts -> isAuthorizedInternal` | Comparación en tiempo constante (como ya hace `r2-handler.ts`). |
| H-03 | Media | RF-077 (interoperabilidad académica) responde un eco sin validar ni persistir. | `apps/api/src/modules/identity/presentation/integracion.controller.ts` | Implementar la ingesta o marcarla como diferida en la ficha. |
| H-04 | Media | RF-044 (notificaciones multicanal) no tiene código; no hay proveedor de correo. | Sin coincidencias en `apps/api/src` | Decidir proveedor (p. ej. Cloudflare Email Service) y alcance. |
| H-05 | Media | 14 RF con UI que devuelve `501 FEATURE_DEFERRED` en parte de sus funciones (p. ej. RF-015, RF-041, RF-069, RF-078). | `apps/web/src/modules/*/adapters/*.ts -> deferred*('RF-…')` | Cerrar las especificaciones `PENDIENTE_ESPECIFICACION` o moverlas a R2. |
| H-06 | Media | WAF, Rate Limiting, Zero Trust/Access, SSL/TLS y CORS del bucket R2 no están versionados. | Ausencia en `infra/cloudflare/` | Verificar en el panel de Cloudflare y documentar (o gestionar con IaC). |
| H-07 | Media | El *throttling* es en memoria del proceso: con varias instancias del contenedor el límite no es global. | `apps/api/src/app.module.ts` (comentario) | Almacén Redis para Throttler o reglas de Rate Limiting de Cloudflare. |
| H-08 | Baja | `AGENTS.md` §1 dice que la API es un esqueleto con `NotImplementedException` y sin PostgreSQL/Redis; hoy hay 0 `NotImplementedException`, repositorios Kysely y Redis. | `apps/api/src/**` | Actualizar `AGENTS.md` y el estado de fase. |
| H-09 | Baja | La matriz generada aún lista rutas inglesas heredadas que no existen (`/api/v1/assets`, `/api/v1/incidents`, `/api/v1/academic/*`, `/api/v1/analytics/tco/*`, `/api/v1/auth/profile/*`, `/api/health`), y RF-036 cita «Socket.IO / Gateway NestJS» cuando el WebSocket lo sirve `LabRoomDO`. | `docs/requirements/matriz-rf-arquitectura.md`, `docs/arquitectura/routes-map.json` | Depurar `routes-map.json` y regenerar con `check-matriz.mjs --write`. |
| H-10 | Baja | Archivos `*.fixtures.ts` de `apps/web/src/modules/assets/adapters/` ya no los importa ningún adaptador (solo se importan entre sí). | `grep "from '.*fixtures'"` | Eliminar o mover a pruebas, tras confirmar con `git ls-files`. |
| H-11 | Baja | `infra/cloudflare/web/` (Worker vinext) no se despliega; convive con el Worker OpenNext de `apps/web/wrangler.jsonc`. | `scripts/deploy-cloudflare.mjs -> configs` | Retirarlo o documentarlo como alternativa. |
| H-12 | Baja | Variables de `.env.example` que nadie lee (`JWT_EXPIRATION`, `REFRESH_TOKEN_EXPIRATION`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_WS_URL`). | `.env.example` | Quitarlas o conectarlas. |
| H-13 | Baja | `cloudflare/cloudflared:latest` sin versión fija. | `infra/docker/docker-compose.cloud-cutover.yml` | Fijar etiqueta o digest. |
| H-14 | Info | E2E (Playwright) y carga (k6) no corren en CI. | `.github/workflows/ci.yml` | Añadir job nocturno contra staging. |
| H-16 | Media | Si faltan `R2_SIGNING_SECRET` y `JWT_SECRET`, la firma R2 de la API usa una clave de desarrollo fija escrita en el código. En producción el esquema exige `JWT_SECRET`, así que el riesgo se limita a entornos no productivos expuestos. | `apps/api/src/infrastructure/storage/r2-storage.service.ts:127` | Fallar cerrado fuera de `development`/`test`. |
| H-15 | Info | Ningún MCP versionado en el repositorio; los usados dependen del entorno de cada desarrollador. | §3 | Ver recomendación de §3.2. |
| H-17 | Alta | Según CHG-0006 §3.1, el Hyperdrive de producción y `.env.production` aún apuntan a PlanetScale; hay que sustituir `APP_DATABASE_URL` y `CF_HYPERDRIVE_ID` del environment `production` por Neon antes del merge `dev → main`. Las migraciones 001–008 en Neon tampoco constan como aplicadas. | `.change-management/changes/CHG-0006.md` §3 y §3.1 (casillas sin marcar) | Completar el pendiente de CHG-0006 antes de promover a `main`. |
| H-18 | Media | El runbook se contradice sobre la zona: indica `paipay.org` activa y, más abajo, que la cuenta Cloudflare solo tiene otra zona y que `paipay.org` no está en ella; CHG-0006 añade que otro Worker ocupa hoy el Custom Domain `paipay.org`. | `docs/deployment/cloudflare-staging.md` (líneas 116 y 124), CHG-0006 §3.1 | Verificar en el panel y dejar un solo estado en el runbook. |
| H-19 | Baja | `AGENTS.md` §11.2 y ADR-004 ya fijan Neon, pero `AGENTS.md` §1 sigue describiendo una API sin PostgreSQL (ver H-08). | `AGENTS.md` | Actualizar §1. |

**Requiere verificación manual en consola:** zona DNS y Custom Domains de `CF_WEB_HOSTNAME` y `CF_API_HOSTNAME`, Hyperdrive y proyecto Neon (ramas de staging y producción, roles sin `BYPASSRLS`, migraciones aplicadas), proveedor de Redis si se usa, CORS y acceso público del bucket R2, reglas WAF y de seguridad, *widget* Turnstile (dominios permitidos), y GitHub Environments `staging`/`production` (secretos y *vars* listados en §6).
