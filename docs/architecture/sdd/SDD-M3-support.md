# Documento de Diseño de Software (SDD) — M3: Soporte, Mantenimiento, Metrología y SST

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Estándar normativo:** IEEE 1016-2009 / ISO/IEC/IEEE 42010  
**Ubicación:** `docs/architecture/sdd/SDD-M3-support.md` · **Reglas:** [`.agents/rules/sdd_rules.md`](../../../.agents/rules/sdd_rules.md)

---

## Metadatos del documento

| Campo | Detalle |
|---|---|
| **Módulo** | **M3:** Soporte, Mantenimiento, Metrología y SST (`support`) |
| **Responsable técnico** | Eduardo Sebastián Paipay Vega (`@Eduardo-Sebastian-Paipay-Vega`) |
| **Rama de desarrollo** | `dev` (`AGENTS.md` §4) |
| **Backend** | `apps/api/src/modules/support/`, `apps/api/src/infrastructure/storage/`, `infra/cloudflare/workers/support/`, `infra/cloudflare/edge-gateway/src/r2-handler.ts` |
| **Frontend** | `apps/web/src/modules/support/`, `apps/web/src/app/(dashboard)/{incidencias,mantenimientos,sst,prestamos-instrumental}/` |
| **Migración SQL** | [`database/migrations/004_soporte_mantenimiento_sst.sql`](../../../database/migrations/004_soporte_mantenimiento_sst.sql), [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) |
| **Requisitos trazables** | **MVP Esenciales (14):** `RF-018`, `RF-019`, `RF-021`, `RF-022`, `RF-023`, `RF-024`, `RF-025`, `RF-026`, `RF-030`, `RF-050`, `RF-059`, `RF-080`, `RF-082`, `RF-084` · **Release 2/3 documentados (10):** `RF-020`, `RF-027`, `RF-028`, `RF-029`, `RF-044`, `RF-045`, `RF-061`, `RF-068`, `RF-073`, `RF-075` |
| **Casos de uso** | `CU-INC-18`, `CU-INC-19`, `CU-INC-21`, `CU-INC-22`, `CU-INC-23`, `CU-INC-24`, `CU-MAN-25`, `CU-MNT-26`, `CU-INC-30`, `CU-MAN-50`, `CU-MNT-59`, `CU-SOP-80`, `CU-SOP-82`, `CU-SOP-84` (+ R2/R3: `CU-EVI-20`, `CU-MNT-27..29`, `CU-MNT-44..45`, `CU-MNT-61`, `CU-MNT-68`, `CU-MNT-73`, `CU-MNT-75`) |
| **Alcance de release** | Incremento 3 del MVP (`PLAN_IMPLEMENTACION_SGL-UNSCH.md` §4 y §5.3) + R2 Storage & Serverless (`ADR_CLOUD_EVOLUTION.md`) |
| **Versión del SDD** | v2.0.0 |
| **Estado** | Aprobado (Fase F3 cerrada) |

---

## 1. Introducción y alcance del módulo

### 1.1. Propósito del documento
Este SDD especifica el diseño técnico del módulo **M3 (`support`)** para el Incremento 3 del MVP sobre arquitectura **Serverless Multi-Tenant** (`004_soporte_mantenimiento_sst.sql` + `006_multi_tenant_rls.sql`): la mesa de ayuda técnica con su **máquina de estados finita única de incidencias** (`modelos-estado.md` §2), categorización y triaje automático sin inflar prioridad por tipo de equipo (`RF-019`, `RF-022`, `C-21`), código correlativo atómico (`RF-021`), asignación de técnico (`RF-023`), diagnóstico preliminar en dos pasos (`ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION`, `RF-024`, `DEC-01`), mantenimiento correctivo con invariante de bloqueo ante fallo (`RF-025`, `INV-ACT-03`, `INV-ACT-04`, `INV-INC-03`), programación y ejecución de mantenimiento preventivo (`RF-026`, `RF-050`, `P-05`), **reporte público anónimo guiado vía QR (`RF-059`, `P-02 (b)`)**, almacenamiento de evidencias y hojas MSDS en **Cloudflare R2 (`sgl-unsch-evidencias`)**, seguridad y salud en el trabajo (`RF-080`, `RF-082`) y préstamo de kits de instrumental menor (`RF-084`, `C-19`).

### 1.2. Alcance funcional
* **Mesa de ayuda e incidencias (`RF-018` a `RF-025`, `RF-030`, `RF-059`):**
  * **Canal público anónimo vía QR (`POST /api/v1/public/activos/qr/:token/incidencias`, `P-02 (b)`):** permite reportar fallas sin sesión ni cuenta (`tickets_incidencia.reportado_por_id = NULL`, `actor_sistema = 'PUBLIC_QR'`), con `informante_externo` opcional, árbol diagnóstico `respuestas_arbol_qr`, rate limit `10 req/min` por IP y transición inmediata del activo a `EN_FALLA` en la misma transacción ACID.
  * **Canal autenticado (`POST /api/v1/incidencias`, `POST /api/v1/incidencias/reporte-guiado`):** disponible para `RESPONSABLE_LAB`, `TECNICO` y cuentas `DOCENTE`/`ESTUDIANTE` provistas vía JIT (`@unsch.edu.pe`, `P-03 (b)`).
  * Numeración correlativa atómica (`seq_ticket_incidencia`, formato `INC-YYYY-NNNNNN`, `RF-021`).
  * Triaje automático basado en severidad e impacto en práctica académica en curso (`RN-INC-10`: prohibido fijar `ALTA` solo por la categoría del equipo, `C-21`).
  * Máquina de estados única (`REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA` o `CANCELADA`), con cierre manual por `RESPONSABLE_LAB` o cierre tácito programado a los 7 días en `RESUELTA` sin observación (`P-04`, `RN-INC-20`).
* **Almacenamiento de evidencias y MSDS en Cloudflare R2 (`RF-020`, `RF-080`):** URLs pre-firmadas con firma HMAC-SHA256 (`POST /api/v1/evidencias`, `GET /api/v1/evidencias/descarga`) y *streaming* binario directo en Edge (`r2-handler.ts`), validación MIME estricta (`image/jpeg`, `image/png`, `image/webp`, `application/pdf` → `415`), límites `10 MB` (imagen) / `25 MB` (PDF) → `413` y prefijos aislados por tenant `{tenant_id}/{categoria}/{entidad_id}/{uuid}.{ext}`.
* **Mantenimiento preventivo (`RF-026`, `RF-050`, `P-05`):** programación por equipo (`ordenes_mantenimiento_preventivo`); al iniciar la intervención el activo pasa a `condicion_tecnica = 'EN_MANTENIMIENTO'` y al finalizar con checklist completo y resultado `EXITOSO` vuelve a `OPERATIVO` (si cumple `INV-ACT-04`) o pasa a `EN_FALLA` si el resultado es `FALLIDO` (`RN-MAN-08`).
* **Seguridad de laboratorio SST (`RF-080`, `RF-082`) y préstamo de kits (`RF-084`):** catálogo de hojas de seguridad `hojas_seguridad_msds`, bitácora inmutable de verificación de EPP `verificaciones_epp_practica`, inventario e inspección de dispositivos de emergencia (`dispositivos_emergencia_sst`, `inspecciones_dispositivos_sst`) y entrega/devolución de kits con checklist y hash de aceptación (`prestamos_kits_instrumental`).

### 1.3. Supuestos y restricciones técnicas
* **Ruta frontend sin colisión (`FE-ROUTE-COLLISION`):** la vista de mantenimiento preventivo usa `/mantenimientos` (plural) para no colisionar con `/mantenimiento` (pantalla del sistema HTTP 503).
* **Sincronización con M2 (`assets`) y eventos (`Outbox`):** toda transición de incidencia o mantenimiento que afecte `activos.condicion_tecnica` se ejecuta en la **misma transacción Kysely** con `set_config('app.tenant_id', ..., true)` (RLS), escribiendo en `eventos_dominio`, `auditoria_eventos` y `outbox_despacho` hacia **Cloudflare Queues (`sgl-domain-events`)** para alimentar a `LabRoomDO` y notificaciones asíncronas (`RF-044`).

### 1.4. Decisiones aplicadas que gobiernan este diseño
| ID | Decisión | Origen | Impacto en este SDD |
|---|---|---|---|
| **DEC-01 / C-01** | El diagnóstico no salta estados: recorre `ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION` con un evento por transición (`INV-INC-02`). Si `requiere_repuestos = true`, permanece en `EN_DIAGNOSTICO`. | [`modelos-estado.md`](../../requirements/modelos-estado.md) §2 y §4 | Tabla `diagnosticos_incidencia` y lógica de `IncidenciasStateMachineService`. |
| **DEC-02 / C-02** | Una incidencia pasa a `RESUELTA` por su propio mantenimiento `EXITOSO`; el activo vuelve a `OPERATIVO` solo si no tiene otras incidencias abiertas `ALTA` o `CRITICA` (`INV-ACT-04`). | `modelos-estado.md` §1.4 | Índice parcial `idx_tickets_activo_abiertos` y validación transaccional. |
| **P-02 (b) / P-03 (b)** | Reporte público QR anónimo directo sin login (`reportado_por_id = NULL`, rate limit por IP); `DOCENTE` y `ESTUDIANTE` autenticables por JIT `@unsch.edu.pe`. | [`decisiones-negocio.md`](../../requirements/decisiones-negocio.md) | `POST /api/v1/public/activos/qr/:token/incidencias`, `DROP NOT NULL` en `006_multi_tenant_rls.sql`. |
| **P-04 / C-10** | Sin `RF-045` en el MVP, `RESUELTA → CERRADA` ocurre por cierre manual del `RESPONSABLE_LAB` o por proceso programado a los 7 días (`SISTEMA:cierre-tacito`, `RN-INC-20`). | `decisiones-negocio.md` | Índice `idx_tickets_resueltas_cierre_tacito` y job diario de cierre tácito. |
| **P-05 / C-11** | Los preventivos se programan por equipo; iniciar la orden (`POST .../iniciar`) pone el activo en `EN_MANTENIMIENTO`. | `decisiones-negocio.md` | Tabla `ordenes_mantenimiento_preventivo` y endpoints `/iniciar` y `/ejecutar`. |
| **P-08 / C-25** | Retención de datos personales (`informante_externo`, receptor de kit) por 5 años tras la baja del activo (`RN-INC-21`, `RNF-SEG-05`). | `decisiones-negocio.md` | Columna `depurado_pii_en` para anonimización programada sin romper integridad referencial. |

---

## 2. Vista arquitectural del módulo

### 2.1. Diagrama de componentes

```mermaid
flowchart TD
    subgraph Web["apps/web (Next.js 15)"]
        IncListPg["app/(dashboard)/incidencias/page.tsx"]
        IncDetPg["app/(dashboard)/incidencias/[id]/page.tsx"]
        MntPg["app/(dashboard)/mantenimientos/page.tsx"]
        SstPg["app/(dashboard)/sst/page.tsx"]
        KitsPg["app/(dashboard)/prestamos-instrumental/page.tsx"]
        SupMod["modules/support/{components,hooks,services}"]
    end

    subgraph Edge["Cloudflare Edge (infra/cloudflare)"]
        SupWkr["workers/support (Hyperdrive + R2)"]
        R2[("Cloudflare R2\n(sgl-unsch-evidencias)")]
        Queues[("Cloudflare Queues\n(sgl-domain-events)")]
    end

    subgraph Api["apps/api (NestJS 10 — Transición)"]
        Guards["SessionAuthGuard + DynamicRbacGuard"]
        PubQrCtrl["PublicQrIncidentsController (Anónimo P-02b)"]
        IncCtrl["IncidenciasController"]
        EviCtrl["EvidenciasController (R2StorageService)"]
        MntCtrl["MantenimientosController"]
        SstCtrl["SstController"]
        KitsCtrl["PrestamosKitsController"]
        FsmSvc["IncidenciasStateMachineService (INV-INC-01..05)"]
        MntSvc["MantenimientosService (INV-ACT-03..04)"]
        SstSvc["SstService / PrestamosKitsService"]
        AuditSvc["AuditWriterService + IdempotencyService + Outbox"]
        SupRepo["SupportRepository (Kysely)"]
    end

    subgraph Datos["Persistencia Multi-Tenant (Hyperdrive + PG 16)"]
        PG[("PostgreSQL 16 + RLS\n(tickets_incidencia, diagnosticos_incidencia,\nmantenimientos_correctivos,\nordenes_mantenimiento_preventivo,\nhojas_seguridad_msds, verificaciones_epp_practica,\ndispositivos_emergencia_sst, inspecciones_dispositivos_sst,\nprestamos_kits_instrumental, outbox_despacho)")]
    end

    IncListPg & IncDetPg & MntPg & SstPg & KitsPg --> SupMod
    SupMod -->|"HTTPS /api/v1"| SupWkr & Guards
    Guards --> IncCtrl & EviCtrl & MntCtrl & SstCtrl & KitsCtrl
    PubQrCtrl & IncCtrl --> FsmSvc --> AuditSvc
    MntCtrl --> MntSvc --> FsmSvc
    SstCtrl & KitsCtrl --> SstSvc --> AuditSvc
    EviCtrl & SupWkr <-->|"Streaming + HMAC"| R2
    AuditSvc --> SupRepo -->|"Transacción ACID + RLS"| PG
    SupWkr -->|"Hyperdrive RLS"| PG
    AuditSvc -->|"Outbox"| Queues
```

### 2.2. Flujo de secuencia: Mantenimiento correctivo y evaluación de retorno a `OPERATIVO` (`RF-025`, `INV-ACT-03`, `INV-ACT-04`)

```mermaid
sequenceDiagram
    autonumber
    actor T as TECNICO Asignado
    participant W as Next.js (/incidencias/[id])
    participant A as MantenimientosController
    participant M as MantenimientosService
    participant P as PostgreSQL 16

    T->>W: Registra intervención correctiva (acciones, duracion, resultado)
    W->>A: POST /api/v1/mantenimientos (Idempotency-Key + If-Match)
    A->>M: registrarMantenimientoCorrectivo(dto, usuario)
    M->>P: BEGIN; SELECT ticket, activo FOR UPDATE
    M->>P: INSERT INTO mantenimientos_correctivos (...)
    alt resultado == 'FALLIDO' (INV-ACT-03, INV-INC-03)
        M->>P: Ticket permanece EN_ATENCION; Activo permanece EN_FALLA
        M->>P: INSERT eventos_dominio (MANTENIMIENTO_FALLIDO) + auditoria_eventos; COMMIT
        M-->>W: 201 Created { ticketEstado: 'EN_ATENCION', activoCondicion: 'EN_FALLA' }
    else resultado == 'EXITOSO' (DEC-02, INV-ACT-04)
        M->>P: UPDATE tickets_incidencia SET estado='RESUELTA', fecha_resolucion=now(), version=version+1
        M->>P: SELECT COUNT(*) FROM tickets_incidencia WHERE activo_id=$1 AND id<>$2 AND estado NOT IN ('RESUELTA','CERRADA','CANCELADA') AND prioridad IN ('ALTA','CRITICA')
        alt Quedan otras incidencias ALTA o CRITICA abiertas
            M->>P: Activo conserva condicion_tecnica='EN_FALLA'
        else 0 incidencias ALTA o CRITICA abiertas
            M->>P: UPDATE activos SET condicion_tecnica='OPERATIVO', version=version+1
        end
        M->>P: INSERT eventos_dominio + auditoria_eventos; COMMIT
        M-->>W: 201 Created { ticketEstado: 'RESUELTA', activoCondicion }
    end
```

---

## 3. Estados e invariantes

### 3.1. Máquina de estados única de incidencias (`modelos-estado.md` §2)

```mermaid
stateDiagram-v2
    [*] --> REGISTRADA: Reporte (RF-018 / RF-059)
    REGISTRADA --> ASIGNADA: Asignar técnico (RF-023)
    ASIGNADA --> EN_DIAGNOSTICO: Iniciar diagnóstico (RF-024)
    EN_DIAGNOSTICO --> EN_ATENCION: Diagnóstico sin repuestos pendientes (RF-024, DEC-01)
    EN_ATENCION --> RESUELTA: Mantenimiento EXITOSO (RF-025)
    RESUELTA --> CERRADA: Cierre manual RESPONSABLE_LAB o tácito 7d (RF-030, P-04)
    RESUELTA --> EN_ATENCION: Disconformidad con motivo (RF-045, R2)
    REGISTRADA --> CANCELADA: Motivo + permiso (RESPONSABLE_LAB / ADMIN)
    ASIGNADA --> CANCELADA: Motivo + permiso
    EN_DIAGNOSTICO --> CANCELADA: Motivo + permiso
    EN_ATENCION --> CANCELADA: Motivo + permiso
    CERRADA --> [*]
    CANCELADA --> [*]
```

### 3.2. Tabla de transiciones e invariantes (`INV-INC-01..05`)

| Desde | Hacia | Actor autorizado | Precondición | Motivo obligatorio |
|---|---|---|---|---|
| `REGISTRADA` | `ASIGNADA` | `RESPONSABLE_LAB`, `ADMIN` | Técnico con cuenta `ACTIVO` y ámbito en el laboratorio | No |
| `ASIGNADA` | `EN_DIAGNOSTICO` | `TECNICO` asignado, `ADMIN` | — | No |
| `EN_DIAGNOSTICO` | `EN_ATENCION` | `TECNICO` asignado, `ADMIN` | Fila en `diagnosticos_incidencia` con `requiere_repuestos = false` (`DEC-01`) | No |
| `EN_ATENCION` | `RESUELTA` | `TECNICO` asignado, `ADMIN` | Fila en `mantenimientos_correctivos` con `resultado = 'EXITOSO'` (`INV-INC-03`) | No |
| `RESUELTA` | `CERRADA` | `RESPONSABLE_LAB`, `SISTEMA:cierre-tacito` | Conformidad manual o 7 días sin observación (`P-04`, `RN-INC-20`) | No |
| `REGISTRADA..EN_ATENCION` | `CANCELADA` | `RESPONSABLE_LAB`, `ADMIN` | No estar `RESUELTA` ni `CERRADA` (`INV-INC-05`) | Sí (`motivo_cancelacion`) |

Cualquier transición fuera de esta tabla retorna **`422 ILLEGAL_STATE_TRANSITION`**.

---

## 4. Diseño detallado de persistencia (PostgreSQL 16)

### 4.1. Modelo entidad-relación (`001` + `004` + `006_multi_tenant_rls.sql`)

```mermaid
erDiagram
    ACTIVOS ||--o{ TICKETS_INCIDENCIA : sufre
    TICKETS_INCIDENCIA ||--o{ DIAGNOSTICOS_INCIDENCIA : evalua
    TICKETS_INCIDENCIA ||--o{ MANTENIMIENTOS_CORRECTIVOS : repara
    ACTIVOS ||--o{ ORDENES_MANTENIMIENTO_PREVENTIVO : programa
    LABORATORIOS ||--o{ VERIFICACIONES_EPP_PRACTICA : audita_epp
    LABORATORIOS ||--o{ DISPOSITIVOS_EMERGENCIA_SST : equipa
    DISPOSITIVOS_EMERGENCIA_SST ||--o{ INSPECCIONES_DISPOSITIVOS_SST : inspecciona
    LABORATORIOS ||--o{ PRESTAMOS_KITS_INSTRUMENTAL : presta

    TICKETS_INCIDENCIA {
        uuid id PK
        uuid tenant_id FK
        varchar codigo_ticket UK
        uuid activo_id FK
        uuid laboratorio_id FK
        uuid reportado_por_id FK "NULL permitido para QR anónimo P-02b"
        uuid tecnico_asignado_id FK
        varchar categoria_falla
        varchar prioridad
        varchar estado
        boolean afecta_practica_en_curso
        varchar informante_externo
        jsonb respuestas_arbol_qr
        text motivo_cancelacion
        int version
        timestamptz fecha_creacion
        timestamptz fecha_resolucion
        timestamptz fecha_cierre
    }
    DIAGNOSTICOS_INCIDENCIA {
        uuid id PK
        uuid incidencia_id FK
        uuid tecnico_id FK
        text causa_raiz
        text accion_propuesta
        int tiempo_estimado_minutos
        boolean requiere_repuestos
        timestamptz registrado_en
    }
    MANTENIMIENTOS_CORRECTIVOS {
        uuid id PK
        uuid incidencia_id FK
        uuid activo_id FK
        uuid tecnico_id FK
        text acciones_realizadas
        varchar resultado
        int duracion_minutos
        timestamptz ejecutado_en
    }
    ORDENES_MANTENIMIENTO_PREVENTIVO {
        uuid id PK
        uuid activo_id FK
        uuid laboratorio_id FK
        uuid tecnico_asignado_id FK
        date fecha_programada
        varchar estado
        varchar resultado
        jsonb checklist_plantilla
        jsonb checklist_ejecutado
        int version
    }
    DISPOSITIVOS_EMERGENCIA_SST {
        uuid id PK
        uuid laboratorio_id FK
        varchar codigo_dispositivo UK
        varchar tipo_dispositivo
        date fecha_vencimiento_carga
        varchar estado_operativo
        int version
    }
    PRESTAMOS_KITS_INSTRUMENTAL {
        uuid id PK
        uuid laboratorio_id FK
        uuid responsable_entrega_id FK
        varchar receptor_identificacion
        varchar receptor_nombre
        jsonb items_checklist
        char trazo_aceptacion_hash
        varchar estado
        int version
    }
```

### 4.2. DDL de referencia
El DDL ejecutable completo se encuentra en [`database/migrations/004_soporte_mantenimiento_sst.sql`](../../../database/migrations/004_soporte_mantenimiento_sst.sql) y [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) (`tenant_id` + RLS y `reportado_por_id DROP NOT NULL`).

---

## 5. Contratos de comunicación (API REST)

| Método y Ruta | Roles (`matriz-rol-operacion.md`) | Cabeceras | Códigos HTTP | RF / CU |
|---|---|---|---|---|
| `GET /api/v1/incidencias` *(alias actual `/api/v1/incidents`)* | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200`, `401`, `403` | `RF-018`, `RF-030` (`CU-INC-18`, `CU-INC-30`) |
| `POST /api/v1/incidencias` | `RESPONSABLE_LAB`, `TECNICO` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `400`, `422 ASSET_DECOMMISSIONED` | `RF-018`, `RF-019`, `RF-021`, `RF-022` (`CU-INC-18..22`) |
| `POST /api/v1/public/activos/qr/:token/incidencias` | Público anónimo (`P-02 (b)`, rate limit 10/min IP) | — | `201`, `404`, `422 ASSET_DECOMMISSIONED`, `429` | `RF-047`, `RF-059`, `RF-018` |
| `POST /api/v1/incidencias/reporte-guiado` | `RESPONSABLE_LAB`, `TECNICO` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `400`, `422` | `RF-059` (`CU-MNT-59`) |
| `POST /api/v1/evidencias` | `ADMIN`, `RESPONSABLE_LAB`, `TECNICO` | `X-CSRF-Token` | `201` (URL pre-firmada R2), `413`, `415` | `RF-020` (`CU-EVI-20`) |
| `GET /api/v1/evidencias/descarga` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200` (URL/stream R2), `403`, `404` | `RF-020` (`CU-EVI-20`) |
| `PATCH /api/v1/incidencias/:id/asignacion` | `ADMIN`, `RESPONSABLE_LAB` | `If-Match`, `X-CSRF-Token` | `200`, `403`, `409`/`412`, `422` | `RF-023` (`CU-INC-23`) |
| `PATCH /api/v1/incidencias/:id/diagnostico` | `TECNICO` | `If-Match`, `X-CSRF-Token` | `200`, `403`, `409`/`412`, `422 ILLEGAL_STATE_TRANSITION` | `RF-024` (`CU-INC-24`, `DEC-01`) |
| `PATCH /api/v1/incidencias/:id/estado` | `ADMIN`, `RESPONSABLE_LAB`, `TECNICO` | `If-Match`, `X-CSRF-Token` | `200`, `403`, `409`/`412`, `422 ILLEGAL_STATE_TRANSITION` | `RF-030` (`CU-INC-30`) |
| `POST /api/v1/mantenimientos` | `TECNICO` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | `201`, `403`, `409`, `422` | `RF-025` (`CU-MAN-25`) |
| `POST /api/v1/mantenimientos/programacion` | `RESPONSABLE_LAB` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `400`, `422` | `RF-026` (`CU-MNT-26`) |
| `POST /api/v1/mantenimientos/preventivos/:id/iniciar` | `ADMIN`, `TECNICO` | `If-Match`, `X-CSRF-Token` | `200`, `409`, `422` (pone activo en `EN_MANTENIMIENTO`, `P-05`) | `RF-050` (`CU-MAN-50`) |
| `POST /api/v1/mantenimientos/preventivos/:id/ejecutar` | `ADMIN`, `TECNICO` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | `200`, `409`, `422 INCOMPLETE_CHECKLIST` | `RF-050` (`CU-MAN-50`) |
| `POST /api/v1/sst/verificaciones-epp` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | `X-CSRF-Token` | `201`, `400`, `422` | `RF-080` (`CU-SOP-80`) |
| `POST /api/v1/sst/inspecciones-dispositivos` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | `X-CSRF-Token` | `201`, `400`, `422` | `RF-082` (`CU-SOP-82`) |
| `POST /api/v1/prestamos/kits/despacho-checklist` | `RESPONSABLE_LAB`, `TECNICO` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `400`, `422` | `RF-084` (`CU-SOP-84`) |

---

## 6. Diseño de interfaz (Next.js + PrimeReact)

### 6.1. Rutas y estructura Feature-First
```text
apps/web/src/app/(dashboard)/
├── incidencias/
│   ├── page.tsx                        # Bandeja con filtros por estado/prioridad + botón Nuevo Ticket
│   └── [id]/page.tsx                   # Timeline de estados + diálogos Asignar, Diagnóstico, Correctivo, Cancelar
├── mantenimientos/page.tsx             # Calendario y órdenes de mantenimiento preventivo (RF-026, RF-050)
├── sst/page.tsx                        # Hojas MSDS, verificación de EPP e inspección de extintores/duchas
└── prestamos-instrumental/page.tsx     # Despacho y devolución de kits con checklist y aceptación táctil

apps/web/src/modules/support/
├── components/
│   ├── IncidenciasDataTable.tsx
│   ├── IncidenciaStepperDetail.tsx
│   ├── DiagnosticoDialog.tsx
│   ├── MantenimientoCorrectivoDialog.tsx
│   ├── PreventivosCalendarView.tsx
│   ├── SstPanelView.tsx
│   └── PrestamoKitChecklistForm.tsx
├── hooks/
├── services/
│   └── support.api.ts
├── types.ts
└── index.ts
```

---

## 7. Seguridad, resiliencia y atributos de calidad

* **Atomicidad e idempotencia (`RNF-INT-02`, `RNF-INT-05`):** el cierre de mantenimiento correctivo (`RF-025`) y la confirmación de preventivo (`RF-050`) son atómicos e idempotentes con `Idempotency-Key`.
* **Inmutabilidad regulatoria (`RNF-INT-04`):** `diagnosticos_incidencia`, `mantenimientos_correctivos`, `verificaciones_epp_practica` e `inspecciones_dispositivos_sst` bloquean `UPDATE` y `DELETE` mediante triggers `fn_bloquear_mutacion()`.
* **Retención y privacidad (`RNF-SEG-05`, `P-08`):** `informante_externo` y datos de receptor en préstamos se anonimizan a los 5 años de la baja del activo asociado (`RN-INC-21`).

---

## 8. Matriz de trazabilidad bidireccional

| Requisito | Caso de uso | Reglas / invariantes | Tabla(s) SQL (`001` + `004`) | Endpoint(s) | Componente Next.js | Prueba de verificación |
|---|---|---|---|---|---|---|
| `RF-018` | `CU-INC-18` | `RN-INC-05..07`, `RN-INC-21`, `INV-ACT-01` | `tickets_incidencia`, `activos` | `POST /api/v1/incidencias` | `IncidenciasDataTable` (`/incidencias`) | `apps/api/test/support/create-incident.spec.ts` |
| `RF-019` | `CU-INC-19` | `RN-INC-08` | `tickets_incidencia.categoria_falla` | `POST /api/v1/incidencias` | `IncidenciasDataTable` | `apps/api/test/support/create-incident.spec.ts` |
| `RF-021` | `CU-INC-21` | `RN-INC-09` | `seq_ticket_incidencia`, `codigo_ticket` | `POST /api/v1/incidencias` | `IncidenciasDataTable` | `apps/api/test/support/ticket-sequence.spec.ts` |
| `RF-022` | `CU-INC-22` | `RN-INC-10`, `RN-INC-11` | `tickets_incidencia.prioridad` | `POST /api/v1/incidencias` | `IncidenciasDataTable` | `apps/api/test/support/triage-priority.spec.ts` |
| `RF-023` | `CU-INC-23` | `RN-INC-12`, `RN-INC-13` | `tickets_incidencia.tecnico_asignado_id` | `PATCH /api/v1/incidencias/:id/asignacion` | `IncidenciaStepperDetail` (`/incidencias/[id]`) | `apps/api/test/support/assign-technician.spec.ts` |
| `RF-024` | `CU-INC-24` | `RN-INC-14`, `DEC-01`, `INV-INC-02` | `diagnosticos_incidencia`, `tickets_incidencia` | `PATCH /api/v1/incidencias/:id/diagnostico` | `DiagnosticoDialog` (`/incidencias/[id]`) | `apps/api/test/support/diagnostic-fsm.spec.ts` |
| `RF-025` | `CU-MAN-25` | `RN-MAN-01..03`, `INV-ACT-03..04`, `INV-INC-03` | `mantenimientos_correctivos`, `tickets_incidencia`, `activos` | `POST /api/v1/mantenimientos` | `MantenimientoCorrectivoDialog` | `apps/api/test/support/corrective-maintenance.spec.ts` |
| `RF-026` | `CU-MNT-26` | `RN-MNT-01..03`, `RN-MNT-30` | `ordenes_mantenimiento_preventivo` | `POST /api/v1/mantenimientos/programacion` | `PreventivosCalendarView` (`/mantenimientos`) | `apps/api/test/support/preventive-schedule.spec.ts` |
| `RF-030` | `CU-INC-30` | `RN-INC-01..04`, `RN-INC-17..20`, `INV-INC-01..05` | `tickets_incidencia`, `eventos_dominio` | `PATCH /api/v1/incidencias/:id/estado` | `IncidenciaStepperDetail` | `apps/api/test/support/incident-state-machine.spec.ts` |
| `RF-050` | `CU-MAN-50` | `RN-MAN-04..08`, `P-05` | `ordenes_mantenimiento_preventivo`, `activos` | `POST /api/v1/mantenimientos/preventivos/:id/{iniciar,ejecutar}` | `PreventivosCalendarView` (`/mantenimientos`) | `apps/api/test/support/preventive-execution.spec.ts` |
| `RF-059` | `CU-MNT-59` | `RN-MNT-19..21`, `RN-MNT-29`, `P-02 (b)` | `tickets_incidencia.respuestas_arbol_qr` | `POST /api/v1/public/activos/qr/:token/incidencias`, `POST /api/v1/incidencias/reporte-guiado` | `app/qr/[codigo]/page.tsx` | `apps/api/test/unit/jit-and-anonymous-qr.spec.ts` |
| `RF-080` | `CU-SOP-80` | `RN-SST-01`, `RN-SST-02` | `hojas_seguridad_msds`, `verificaciones_epp_practica` | `POST /api/v1/sst/verificaciones-epp`, `POST /api/v1/evidencias` (R2) | `SstPanelView` (`/sst`) | `apps/api/test/unit/phase2-serverless.spec.ts`, `scripts/test-cloudflare-phase2.mjs` |
| `RF-082` | `CU-SOP-82` | `RN-SST-03`, `RN-SST-04` | `dispositivos_emergencia_sst`, `inspecciones_dispositivos_sst` | `POST /api/v1/sst/inspecciones-dispositivos` | `SstPanelView` (`/sst`) | `apps/api/test/support/sst-inspections.spec.ts` |
| `RF-084` | `CU-SOP-84` | `RN-SOP-01..03` | `prestamos_kits_instrumental` | `POST /api/v1/prestamos/kits/despacho-checklist` | `PrestamoKitChecklistForm` (`/prestamos-instrumental`) | `apps/api/test/support/kit-loans.spec.ts` |
