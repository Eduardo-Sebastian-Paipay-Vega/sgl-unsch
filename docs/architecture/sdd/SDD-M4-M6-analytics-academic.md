# Documento de Diseño de Software (SDD) — M4 & M6: Analítica, Calidad y Gestión Académica de Laboratorios

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Estándar normativo:** IEEE 1016-2009 / ISO/IEC/IEEE 42010  
**Ubicación:** `docs/architecture/sdd/SDD-M4-M6-analytics-academic.md` · **Reglas:** [`.agents/rules/sdd_rules.md`](../../../.agents/rules/sdd_rules.md)

---

## Metadatos del documento

| Campo | Detalle |
|---|---|
| **Módulos** | **M4:** Analítica, Reportes y Calidad (`analytics`) · **M6:** Gestión Académica de Laboratorios (`academic`) |
| **Responsable técnico** | Eduardo Sebastián Paipay Vega (`@Eduardo-Sebastian-Paipay-Vega`) |
| **Rama de desarrollo** | `dev` (`AGENTS.md` §4) |
| **Backend** | `apps/api/src/modules/{analytics,academic}/`, `infra/cloudflare/workers/{analytics,academic}/`, `infra/cloudflare/edge-gateway/src/lab-room-do.ts`, `infra/cloudflare/workflows/accreditation-dossier.workflow.ts` |
| **Frontend** | `apps/web/src/modules/analytics/`, `apps/web/src/modules/academic/`, `apps/web/src/app/(dashboard)/{inicio,laboratorios,practicas,acreditacion,analitica}/` |
| **Migración SQL** | [`database/migrations/005_academico_analitica.sql`](../../../database/migrations/005_academico_analitica.sql), [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) (más `eventos_dominio` en [`002_identidad_integridad.sql`](../../../database/migrations/002_identidad_integridad.sql)) |
| **Requisitos trazables** | **MVP Esenciales (7):** `RF-031`, `RF-033`, `RF-058`, `RF-087` (M4); `RF-054`, `RF-055`, `RF-079` (M6) · **Release 2/3 documentados (15):** `RF-032`, `RF-034`, `RF-035`, `RF-036`, `RF-052`, `RF-070`, `RF-071`, `RF-072`, `RF-088`, `RF-089` (M4); `RF-062`, `RF-063`, `RF-076`, `RF-083`, `RF-085` (M6) |
| **Casos de uso** | `CU-ANL-31`, `CU-ANL-33`, `CU-ANL-58`, `CU-ANA-87`, `CU-ACA-54`, `CU-ACA-55`, `CU-ACA-79` (+ R2/R3: `CU-ANL-32`, `CU-ANL-34..36`, `CU-AUD-52`, `CU-REP-70..72`, `CU-ANA-88..89`, `CU-ACA-62..63`, `CU-ACA-76`, `CU-ACA-83`, `CU-ACA-85`) |
| **Alcance de release** | Incremento 4 del MVP (`PLAN_IMPLEMENTACION_SGL-UNSCH.md` §4 y §5.4) + Tiempo Real `LabRoomDO` & Workflows (`ADR_CLOUD_EVOLUTION.md`) |
| **Versión del SDD** | v2.0.0 |
| **Estado** | Aprobado (Fase F3 cerrada) |

---

## 1. Introducción y alcance del módulo

### 1.1. Propósito del documento
Este SDD define la arquitectura de componentes, el modelo de datos multi-tenant en PostgreSQL 16 (`005_academico_analitica.sql` + `006_multi_tenant_rls.sql`), la caché en **Workers KV (`TTL ≤ 60 s`)**, la difusión en tiempo real mediante **`LabRoomDO` (WebSocket Hibernation)**, los *Workflows* durables en Cloudflare y las vistas Next.js + PrimeReact para el **Incremento 4 del MVP** (`M4 analytics` y `M6 academic`): historial técnico auditable (`RF-031`), dashboard operativo (`RF-033`, `RF-036`), exportación tabular en *streaming* (`RF-035`), visualizador/editor 2D (`RF-058`), dossier foliado SUNEDU/ICACIT (`RF-087`), matrícula de grupos y puestos (`RF-054`), bitácora inmutable de sesiones (`RF-055`), despacho/devolución de insumos (`RF-079`) y turnos **Open Lab** para estudiantes (`RF-083`).

### 1.2. Alcance funcional
* **Historial técnico auditable del activo (`RF-031`):** lectura cronológica paginada de `eventos_dominio` (`entidad = 'ACTIVO'`), separada de la auditoría forense técnica `auditoria_eventos` (`C-13`, `RN-ANL-22`).
* **Dashboard operativo y tiempo real (`RF-033`, `RF-036`, `C-16`):** agregación de disponibilidad técnica, tickets abiertos por prioridad y alertas de stock mínimo cacheada en **Workers KV** (`TTL ≤ 60 s`, `RNF-REN-10`), complementada con el canal **`WS /ws/v1/laboratorios/:id`** sobre **`LabRoomDO`** (WebSocket Hibernation, *replay buffer* de `50` eventos con `?sinceEventId=`, latencia `< 1 s`, `RNF-REN-07`) alimentado desde `sgl-domain-events`.
* **Exportación tabular en streaming (`RF-035`):** `AnalyticsWorker` emite CSV mediante `ReadableStream` en bloques de `500` filas (`TTFB ≤ 1 s`, consumo `< 128 MB` por *isolate*, `RNF-REN-06`).
* **Mapa 2D interactivo del laboratorio (`RF-058`):** lienzo SVG/Canvas 2D a 60 FPS (`RNF-REN-08`) que posiciona los `puestos_trabajo` (`coordenada_x_2d`, `coordenada_y_2d`, `condicion`) junto con el semáforo de `condicion_tecnica` de los activos asignados a cada estación.
* **Dossier de evidencias SUNEDU / ICACIT (`RF-087`):** consolidación verificable por escuela y semestre (`dossiers_acreditacion`, `append-only`) ejecutada por **`AccreditationDossierWorkflow`**, con depósito de evidencia en **Cloudflare R2** y sello `hash_integridad` SHA-256.
* **Prácticas académicas, Open Lab y despacho de insumos (`RF-054`, `RF-055`, `RF-079`, `RF-083`):**
  * Con **`P-03 (b)`**, `DOCENTE` y `ESTUDIANTE` cuentan con sesión institucional JIT (`@unsch.edu.pe`): `RESPONSABLE_LAB` y `ADMIN` operan matrícula/sesiones en `/practicas` (`DOCENTE` participa en sesiones y despacho cuando corresponde), mientras `ESTUDIANTE` consulta disponibilidad y reserva/hace *check-in* de turnos libres **Open Lab (`RF-083`)** con bloqueo transaccional anti-colisión en PostgreSQL.
  * Apertura y cierre de sesión (`sesiones_practica`): una vez que pasa a `estado = 'CERRADA'`, el trigger `trg_sesion_cerrada_inmutable` bloquea cualquier modificación posterior (`RNF-INT-04`).
  * Despacho y devolución de insumos de la práctica (`RF-079`): descuenta o reintegra stock en `insumo_lotes` (criterio PEPS de M2) insertando movimientos en `kardex_movimientos` con `referencia_sesion_id`.

### 1.3. Supuestos y restricciones técnicas
* **Separación de lecturas y escrituras:** `analytics` (M4) consume vistas y consultas agregadas de solo lectura sobre PostgreSQL 16 vía Hyperdrive (`max: 5` conexiones por *isolate*, con `set_config('app.tenant_id', ..., true)`), persistiendo snapshots inmutables en `dossiers_acreditacion`.
* **Tiempo real (`RF-036`):** `/ws/v1/laboratorios/:id` valida sesión (`sgl_sid` en `SessionDO`) y ámbito antes de actualizar el socket (`4401` / `4403`); prohibido usar Workers KV para el estado de salas o locks de turnos.

### 1.4. Decisiones aplicadas que gobiernan este diseño
| ID | Decisión | Origen | Impacto en este SDD |
|---|---|---|---|
| **P-03 (b) / C-09** | `DOCENTE` y `ESTUDIANTE` acceden con auto-registro JIT (`@unsch.edu.pe`); `ESTUDIANTE` opera turnos Open Lab (`RF-083`) en `AcademicWorker` con locks ACID en PostgreSQL. | [`decisiones-negocio.md`](../../requirements/decisiones-negocio.md) | Permisos en [`matriz-rol-operacion.md`](../../requirements/matriz-rol-operacion.md) y `infra/cloudflare/workers/academic/`. |
| **C-13** | `RF-031` lee `eventos_dominio` (eventos legibles de negocio) mientras `RF-037` lee `auditoria_eventos` (traza técnica HTTP/proceso). | [`conciliacion-conflictos.md`](../../requirements/conciliacion-conflictos.md) | Endpoint `GET /api/v1/activos/:id/historial` consulta `eventos_dominio`. |
| **C-16 / REALTIME** | `RF-033` cachea KPIs en **Workers KV** (`TTL ≤ 60 s`); `RF-036` difunde cambios `< 1 s` vía **`LabRoomDO`** (`WebSocket Hibernation`). | [`REALTIME_ARCHITECTURE.md`](../cloud-evolution/REALTIME_ARCHITECTURE.md) | `LabRoomDO` (`infra/cloudflare/edge-gateway/src/lab-room-do.ts`) y `kv-catalog-cache.ts`. |
| **D-10** | Falla recurrente (`RF-032`, R3) = 3 o más incidencias no canceladas en 60 días; se muestra como indicador analítico sin alterar la regla de triaje `RN-INC-10`. | `decisiones-negocio.md` | Consulta analítica parametrizada sobre `tickets_incidencia`. |

---

## 2. Vista arquitectural del módulo

### 2.1. Diagrama de componentes

```mermaid
flowchart TD
    subgraph Web["apps/web (Next.js 15)"]
        DashPg["app/(dashboard)/inicio/page.tsx"]
        MapPg["app/(dashboard)/laboratorios/[id]/mapa/page.tsx"]
        PracPg["app/(dashboard)/practicas/page.tsx"]
        AcrPg["app/(dashboard)/acreditacion/page.tsx"]
        AnlMod["modules/analytics/{components,hooks,services}"]
        AcaMod["modules/academic/{components,hooks,services}"]
    end

    subgraph Edge["Cloudflare Edge (infra/cloudflare)"]
        AnlWkr["workers/analytics (Streaming CSV + KPIs)"]
        AcaWkr["workers/academic (Open Lab + Sesiones)"]
        LabDO["LabRoomDO (WebSocket Hibernation /ws/v1/laboratorios/:id)"]
        DossierWf["AccreditationDossierWorkflow (RF-087)"]
        KV[("Workers KV\n(dashboard:resumen:* TTL<=60s)")]
        R2[("Cloudflare R2\n(dossiers SUNEDU/ICACIT)")]
    end

    subgraph Api["apps/api (NestJS 10 — Transición)"]
        Guards["SessionAuthGuard + DynamicRbacGuard"]
        AnlCtrl["DashboardController / HistorialController / Layout2dController / CalidadController"]
        AcaCtrl["AcademicoController (Grupos, Sesiones, Despacho)"]
        AnlSvc["DashboardService / HistorialService / Layout2dService / DossierService"]
        AcaSvc["AcademicoService (integra KardexService de M2)"]
        AuditSvc["AuditWriterService + IdempotencyService + Outbox"]
        Repos["AnalyticsRepository / AcademicRepository (Kysely)"]
    end

    subgraph Datos["Persistencia Multi-Tenant (Hyperdrive + PG 16)"]
        PG[("PostgreSQL 16 + RLS\n(puestos_trabajo, grupos_practica,\nmatriculas_puesto_grupo, sesiones_practica,\ndossiers_acreditacion, eventos_dominio,\n+ lecturas de activos, tickets, kardex)")]
    end

    DashPg & MapPg & AcrPg --> AnlMod
    PracPg --> AcaMod
    AnlMod & AcaMod -->|"HTTPS /api/v1 & WS /ws/v1"| AnlWkr & AcaWkr & LabDO & Guards
    Guards --> AnlCtrl & AcaCtrl
    AnlCtrl --> AnlSvc --> Repos
    AcaCtrl --> AcaSvc --> AuditSvc --> Repos
    Repos -->|"Transacción ACID + RLS"| PG
    AnlWkr & AcaWkr -->|"Hyperdrive RLS"| PG
    AnlWkr --> DossierWf --> R2
    AnlSvc & AnlWkr <--> KV
```

### 2.2. Flujo de secuencia: Apertura, despacho de insumos PEPS y cierre inmutable de sesión de práctica (`RF-055`, `RF-079`)

```mermaid
sequenceDiagram
    autonumber
    actor RL as RESPONSABLE_LAB / ADMIN
    participant W as Next.js (/practicas)
    participant A as AcademicoController
    participant S as AcademicoService
    participant P as PostgreSQL 16

    RL->>W: Abre sesión de práctica para grupo matriculado
    W->>A: POST /api/v1/academico/sesiones/abrir
    A->>S: abrirSesion(grupoId, temaPractica, guiaCodigo)
    S->>P: BEGIN; INSERT INTO sesiones_practica (estado='ABIERTA') + auditoria_eventos; COMMIT
    S-->>W: 201 Created { sesionId, estado: 'ABIERTA' }

    RL->>W: Registra despacho de insumos para la guía de práctica (RF-079)
    W->>A: POST /api/v1/academico/sesiones/:id/despacho-insumos (Idempotency-Key)
    A->>S: despacharInsumosSesion(sesionId, items)
    S->>P: BEGIN; SELECT insumo_lotes WHERE insumo_id=$1 AND saldo>0 ORDER BY fecha_vencimiento ASC NULLS LAST FOR UPDATE
    S->>P: Descuenta saldo por lote (PEPS); INSERT INTO kardex_movimientos (tipo='SALIDA', referencia_sesion_id=sesionId); INSERT auditoria_eventos; COMMIT
    S-->>W: 200 OK { movimientosRegistrados }

    RL->>W: Registra asistencia final y cierra bitácora de sesión
    W->>A: POST /api/v1/academico/sesiones/cerrar
    A->>S: cerrarSesion(sesionId, asistenciasDetalle, incidenciasObservadas)
    S->>P: BEGIN; Calcula hash_bitacora SHA-256; UPDATE sesiones_practica SET estado='CERRADA', cerrada_en=now(), hash_bitacora=$2; INSERT auditoria_eventos; COMMIT
    S-->>W: 200 OK { sesionId, estado: 'CERRADA', hashBitacora }
```

---

## 3. Estados e invariantes

### 3.1. Ciclo de vida de la sesión de práctica (`RF-055`)

```mermaid
stateDiagram-v2
    [*] --> ABIERTA: POST /api/v1/academico/sesiones/abrir
    ABIERTA --> CERRADA: POST /api/v1/academico/sesiones/cerrar (sella hash_bitacora SHA-256)
    CERRADA --> [*]
```

* **Invariante de inmutabilidad de bitácora (`RNF-INT-04`):** una vez en `CERRADA`, el trigger `trg_sesion_cerrada_inmutable` rechaza cualquier `UPDATE` o `DELETE` sobre la fila de `sesiones_practica`.
* **Invariante de no solapamiento de puesto por grupo (`RF-054`):** las restricciones `uq_grupo_puesto` `(grupo_id, puesto_id)` y `uq_grupo_estudiante` `(grupo_id, codigo_estudiante)` garantizan en motor que ningún puesto se asigne a dos estudiantes del mismo grupo ni un estudiante ocupe dos puestos simultáneos (`RNF-INT-03`).

---

## 4. Diseño detallado de persistencia (PostgreSQL 16)

### 4.1. Modelo entidad-relación (`001` + `005_academico_analitica.sql`)

```mermaid
erDiagram
    LABORATORIOS ||--o{ PUESTOS_TRABAJO : distribuye_2d
    LABORATORIOS ||--o{ GRUPOS_PRACTICA : programa
    GRUPOS_PRACTICA ||--o{ MATRICULAS_PUESTO_GRUPO : asigna
    PUESTOS_TRABAJO ||--o{ MATRICULAS_PUESTO_GRUPO : ocupa
    GRUPOS_PRACTICA ||--o{ SESIONES_PRACTICA : ejecuta
    SESIONES_PRACTICA ||--o{ KARDEX_MOVIMIENTOS : consume_insumos
    ESCUELAS ||--o{ DOSSIERS_ACREDITACION : certifica

    PUESTOS_TRABAJO {
        uuid id PK
        uuid laboratorio_id FK
        varchar codigo_puesto
        varchar etiqueta
        numeric coordenada_x_2d
        numeric coordenada_y_2d
        varchar condicion
        int version
    }
    GRUPOS_PRACTICA {
        uuid id PK
        uuid laboratorio_id FK
        varchar periodo_academico
        varchar codigo_asignatura
        varchar nombre_asignatura
        varchar grupo_codigo
        varchar docente_responsable_nombre
        int version
    }
    MATRICULAS_PUESTO_GRUPO {
        uuid id PK
        uuid grupo_id FK
        uuid puesto_id FK
        varchar codigo_estudiante
        varchar nombre_estudiante
        timestamptz asignado_en
    }
    SESIONES_PRACTICA {
        uuid id PK
        uuid grupo_id FK
        uuid laboratorio_id FK
        varchar tema_practica
        varchar guia_practica_codigo
        varchar estado
        jsonb asistencias_detalle
        char hash_bitacora
        timestamptz abierta_en
        timestamptz cerrada_en
        int version
    }
    DOSSIERS_ACREDITACION {
        uuid id PK
        uuid escuela_id FK
        varchar periodo_academico
        varchar estandar
        jsonb resumen_indicadores
        char hash_integridad
        timestamptz generado_en
    }
```

### 4.2. DDL de referencia
El DDL ejecutable completo se encuentra en [`database/migrations/005_academico_analitica.sql`](../../../database/migrations/005_academico_analitica.sql) y [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) (`tenant_id` + RLS y `outbox_despacho` hacia `LabRoomDO`).

---

## 5. Contratos de comunicación (API REST y WebSocket)

| Método y Ruta | Roles (`matriz-rol-operacion.md`) | Cabeceras | Códigos HTTP | RF / CU |
|---|---|---|---|---|
| `GET /api/v1/dashboard/resumen` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200` (caché Workers KV ≤ 60 s), `401`, `403` | `RF-033` (`CU-ANL-33`) |
| `WS /ws/v1/laboratorios/:id` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (ámbito verificado) | Cookie `sgl_sid`, `?sinceEventId=` | `101 Switching Protocols`, `4401`, `4403` | `RF-036` (`CU-ANL-36`) |
| `GET /api/v1/exportacion/:recurso` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200` (`text/csv` `ReadableStream` 500 filas/lote), `403` | `RF-035` (`CU-ANL-35`) |
| `GET /api/v1/activos/:id/historial` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200`, `403`, `404` | `RF-031` (`CU-ANL-31`) |
| `GET /api/v1/laboratorios/:id/layout` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200`, `403`, `404` | `RF-058` (`CU-ANL-58`) |
| `PUT /api/v1/laboratorios/:id/layout` | `ADMIN`, `RESPONSABLE_LAB` | `If-Match`, `X-CSRF-Token` | `200`, `403`, `409`/`412`, `422` | `RF-058` (`CU-ANL-58`) |
| `POST /api/v1/calidad/acreditacion/dossier` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | `Idempotency-Key`, `X-CSRF-Token` | `201` / `202` (`AccreditationDossierWorkflow`), `400`, `403` | `RF-087` (`CU-ANA-87`) |
| `GET /api/v1/academico/laboratorios/:id/puestos` | `ADMIN`, `RESPONSABLE_LAB` | Cookie sesión | `200`, `403`, `404` | `RF-054` (`CU-ACA-54`) |
| `POST /api/v1/academico/grupos/:id/matriculas` | `ADMIN`, `RESPONSABLE_LAB` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `409 SEAT_OR_STUDENT_ALREADY_ASSIGNED`, `422` | `RF-054` (`CU-ACA-54`) |
| `POST /api/v1/academico/sesiones/abrir` | `ADMIN`, `RESPONSABLE_LAB` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `409`, `422` | `RF-055` (`CU-ACA-55`) |
| `POST /api/v1/academico/sesiones/cerrar` | `ADMIN`, `RESPONSABLE_LAB` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | `200`, `409`, `422 SESSION_ALREADY_CLOSED` | `RF-055` (`CU-ACA-55`) |
| `POST /api/v1/academico/sesiones/:id/despacho-insumos` | `ADMIN`, `RESPONSABLE_LAB` | `Idempotency-Key`, `X-CSRF-Token` | `200`, `409`, `422 INSUFFICIENT_LOT_BALANCE` | `RF-079` (`CU-ACA-79`) |
| `GET/POST /api/v1/estudiantes/open-lab/{disponibilidad,reservar}` | `ESTUDIANTE`, `DOCENTE`, `ADMIN` (`AcademicWorker`, diferido en NestJS legacy) | Cookie sesión + `X-CSRF-Token` | `200`/`201`, `409`, `422` | `RF-083` (`CU-ACA-83`) |

---

## 6. Diseño de interfaz (Next.js + PrimeReact)

### 6.1. Rutas y estructura Feature-First
```text
apps/web/src/app/(dashboard)/
├── inicio/page.tsx                         # Dashboard operativo con KPIs por laboratorio (RF-033)
├── laboratorios/[id]/mapa/page.tsx         # Visor y editor 2D de estaciones de trabajo (RF-058)
├── practicas/page.tsx                      # Pestañas: Grupos y puestos (RF-054), Asistencia (RF-055), Despacho (RF-079)
└── acreditacion/page.tsx                   # Generador y verificador de Dossier SUNEDU / ICACIT (RF-087)

apps/web/src/modules/analytics/
├── components/
│   ├── DashboardOperativoView.tsx
│   ├── ActivoTimelineTab.tsx               # Se monta en /activos/[id]?tab=historial (RF-031)
│   ├── LaboratorioMapa2dCanvas.tsx
│   └── DossierAcreditacionView.tsx
├── hooks/
├── services/
│   └── analytics.api.ts
├── types.ts
└── index.ts

apps/web/src/modules/academic/
├── components/
│   ├── PracticasTabsView.tsx
│   ├── GrupoPuestosMatrix.tsx
│   ├── SesionAsistenciaForm.tsx
│   └── DespachoInsumosSesionDialog.tsx
├── hooks/
├── services/
│   └── academic.api.ts
├── types.ts
└── index.ts
```

---

## 7. Seguridad, resiliencia y atributos de calidad

* **Latencia de consultas analíticas y streaming (`RNF-REN-02`, `RNF-REN-06`, `RNF-REN-10`):** `GET /api/v1/dashboard/resumen` y `GET /api/v1/activos/:id/historial` responden en p95 ≤ 300 ms (≤ 50 ms con acierto en **Workers KV** de 60 s); exportación CSV vía `ReadableStream` en bloques de 500 filas con `TTFB ≤ 1 s`.
* **Tiempo real (`RNF-REN-07`):** difusión WebSocket mediante `LabRoomDO` (`WebSocket Hibernation`) en p95 ≤ 1 s para salas de 50 clientes concurrentes.
* **Fluidez del mapa 2D (`RNF-REN-08`, `RNF-USA-03`):** renderizado vectorial SVG con soporte de teclado y gestos táctiles a ≥ 60 FPS para salas de hasta 60 puestos.
* **Integridad de evidencias (`RNF-INT-04`, `RNF-FIA-03`):** `sesiones_practica` cerradas y `dossiers_acreditacion` generan un hash SHA-256 canónico del payload y bloquean mutaciones a nivel de trigger en PostgreSQL.

---

## 8. Matriz de trazabilidad bidireccional

| Requisito | Caso de uso | Reglas / invariantes | Tabla(s) SQL (`002`, `005`, `006`) | Endpoint(s) / Canal | Componente Next.js | Prueba de verificación |
|---|---|---|---|---|---|---|
| `RF-031` | `CU-ANL-31` | `RN-ANL-01..03`, `RN-ANL-22` | `eventos_dominio` (`002`) | `GET /api/v1/activos/:id/historial` | `ActivoTimelineTab` (`/activos/[id]?tab=historial`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-033` / `RF-036` | `CU-ANL-33`, `CU-ANL-36` | `RN-ANL-06..08`, `C-16` | `activos`, `tickets_incidencia`, Workers KV, `LabRoomDO` | `GET /api/v1/dashboard/resumen`, `WS /ws/v1/laboratorios/:id` | `DashboardOperativoView` (`/inicio`) | `scripts/test-cloudflare-phase2.mjs`, `tests/load/realtime-ws.k6.js` |
| `RF-035` | `CU-ANL-35` | `RNF-REN-06` | `activos`, `tickets_incidencia` | `GET /api/v1/exportacion/:recurso` | `DashboardOperativoView` | `scripts/test-cloudflare-phase3.mjs` |
| `RF-058` | `CU-ANL-58` | `RN-ANL-19..21` | `puestos_trabajo`, `activos` | `GET/PUT /api/v1/laboratorios/:id/layout` | `LaboratorioMapa2dCanvas` (`/laboratorios/[id]/mapa`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-087` | `CU-ANA-87` | `RN-CAL-01..03` | `dossiers_acreditacion`, R2 | `POST /api/v1/calidad/acreditacion/dossier` (`AccreditationDossierWorkflow`) | `DossierAcreditacionView` (`/acreditacion`) | `scripts/test-cloudflare-phase3.mjs` |
| `RF-054` | `CU-ACA-54` | `RN-ACA-01`, `RN-ACA-02` | `grupos_practica`, `matriculas_puesto_grupo`, `puestos_trabajo` | `GET /api/v1/academico/laboratorios/:id/puestos`, `POST /api/v1/academico/grupos/:id/matriculas` | `GrupoPuestosMatrix` (`/practicas?tab=grupos`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-055` | `CU-ACA-55` | `RN-ACA-03`, `RN-ACA-04` | `sesiones_practica`, `eventos_dominio` | `POST /api/v1/academico/sesiones/{abrir,cerrar}` | `SesionAsistenciaForm` (`/practicas?tab=asistencia`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-079` | `CU-ACA-79` | `RN-ACA-05`, `RN-MAT-01` | `sesiones_practica`, `insumo_lotes`, `kardex_movimientos` | `POST /api/v1/academico/sesiones/:id/despacho-insumos` | `DespachoInsumosSesionDialog` (`/practicas?tab=despacho`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-083` | `CU-ACA-83` | `P-03 (b)` | `puestos_trabajo`, `sesiones_practica` | `GET/POST /api/v1/estudiantes/open-lab/{disponibilidad,reservar}` | `/practicas` (`Open Lab`) | `scripts/test-cloudflare-phase3.mjs` |
