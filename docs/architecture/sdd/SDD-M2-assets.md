# Documento de Diseño de Software (SDD) — M2: Inventario y Activos TI

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Estándar normativo:** IEEE 1016-2009 / ISO/IEC/IEEE 42010  
**Ubicación:** `docs/architecture/sdd/SDD-M2-assets.md` · **Reglas:** [`.agents/rules/sdd_rules.md`](../../../.agents/rules/sdd_rules.md)

---

## Metadatos del documento

| Campo | Detalle |
|---|---|
| **Módulo** | **M2:** Inventario y Activos TI (`assets`) |
| **Responsable técnico** | Eduardo Sebastián Paipay Vega (`@Eduardo-Sebastian-Paipay-Vega`) |
| **Rama de desarrollo** | `dev` (`AGENTS.md` §4) |
| **Backend** | `apps/api/src/modules/assets/`, `infra/cloudflare/workers/assets/`, `infra/cloudflare/workflows/bulk-asset-import.workflow.ts` |
| **Frontend** | `apps/web/src/modules/assets/`, `apps/web/src/app/(dashboard)/activos/`, `apps/web/src/app/(dashboard)/insumos/`, `apps/web/src/app/qr/[codigo]/` |
| **Migración SQL** | [`database/migrations/003_activos.sql`](../../../database/migrations/003_activos.sql), [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) |
| **Requisitos trazables** | **MVP Esenciales (17):** `RF-007`, `RF-008`, `RF-009`, `RF-010`, `RF-011`, `RF-012`, `RF-013`, `RF-014`, `RF-015`, `RF-016`, `RF-017`, `RF-041`, `RF-047`, `RF-056`, `RF-060`, `RF-069`, `RF-078` · **Release 2/3 documentados (14):** `RF-042`, `RF-043`, `RF-046`, `RF-048`, `RF-049`, `RF-053`, `RF-057`, `RF-064`, `RF-065`, `RF-066`, `RF-067`, `RF-074`, `RF-081`, `RF-086` |
| **Casos de uso** | `CU-ACT-07..17`, `CU-ACT-41`, `CU-ACT-47`, `CU-ACT-56`, `CU-ACT-60`, `CU-INV-69`, `CU-ACT-78` (+ R2/R3: `CU-ACT-42`, `CU-ACT-43`, `CU-ACT-46`, `CU-ACT-48`, `CU-INV-49`, `CU-ACT-53`, `CU-ACT-57`, `CU-ACT-64`, `CU-INV-65`, `CU-ACT-66`, `CU-ACT-67`, `CU-ACT-74`, `CU-ACT-81`, `CU-ACT-86`) |
| **Alcance de release** | Incremento 2 del MVP (`PLAN_IMPLEMENTACION_SGL-UNSCH.md` §4 y §5.2) + Serverless Edge (`ADR_CLOUD_EVOLUTION.md`) |
| **Versión del SDD** | v2.0.0 |
| **Estado** | Aprobado (Fase F3 cerrada) |

---

## 1. Introducción y alcance del módulo

### 1.1. Propósito del documento
Este SDD define el diseño técnico del módulo **M2 (`assets`)** para el Incremento 2 del MVP: el agregado `Activo` con su modelo canónico de **tres ejes independientes de estado** (`condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`), identidad UUID e inmutabilidad del código institucional (`RF-008`, `RF-009`), generación y consulta pública segura de códigos QR con token opaco (`RF-010`, `RF-047`), clasificación taxonómica y esquemas de atributos por tipo de laboratorio (`RF-011`, `RF-012`, `RF-060`), búsqueda multicriterio y filtrado jerárquico (`RF-016`, `RF-017`), carga masiva atómica prevalidada en 2 fases (`RF-041`), ingesta de telemetría por computadora (`RF-056`), conciliación patrimonial anual bajo Directiva MEF (`RF-069`) y kardex PEPS por lote de consumibles e insumos (`RF-078`).

### 1.2. Alcance funcional
* **Alta, identidad y catalogación (`RF-007` a `RF-013`, `RF-060`):** registro de activos con `id` UUID v4, `codigo_institucional` estable e inmutable frente a traslados (`RN-ACT-08`), `codigo_patrimonial_sbn` opcional de 12 dígitos (`RN-PAT-01`), categoría validada contra `categorias_activo` (12 categorías oficiales de `RF-011`), normalización y unicidad de serie por marca ignorando `S/N` o vacíos (`C-20`, `RN-ACT-14`, `RN-ACT-63`), validación JSON Schema por versión según `esquemas_atributos` (`RF-060`, `RN-ACT-46`) y ubicación topológica en laboratorio/depósito y puesto (`RF-013`).
* **Estados en tres ejes (`RF-014`, `modelos-estado.md` §1):** separación estricta entre `condicion_tecnica` (`OPERATIVO`, `EN_FALLA`, `EN_MANTENIMIENTO`), `disponibilidad` (`DISPONIBLE`, `PRESTADO`, `EN_TRASLADO`) y `situacion_patrimonial` (`ACTIVO`, `BAJA_EN_TRAMITE`, `DE_BAJA` terminal), con invariantes `INV-ACT-01..07`.
* **Consulta interna, QR público con reporte anónimo, búsqueda y filtrado (`RF-010`, `RF-015` a `RF-017`, `RF-047`):** ficha interna con notas restringidas a `ADMIN`/`RESPONSABLE_LAB`; ficha pública `/qr/[codigo]` respaldada por `token_publico_qr` opaco con lista cerrada de campos (prohibidos IP, MAC, serie y costos; `60 req/min` por IP en lectura) y **reporte directo y anónimo de incidencias** (`POST /api/v1/public/activos/qr/:token/incidencias`, `P-02 (b)`, rate limit `10 req/min` por IP, sin exigir cuenta ni inicio de sesión).
* **Carga masiva atómica y Workflows (`RF-041`):** flujo en dos pasos (`prevalidar` sin tocar `activos` → `confirmar` con `hash_lote` válido por 15 min, todo-o-nada e idempotente ante doble confirmación, `C-07`, `RN-ACT-56..61`). Lotes pequeños se procesan en transacción directa; lotes extensos (`> 500` filas) se orquestan mediante **Cloudflare Workflows (`BulkAssetImportWorkflow`)** en bloques de `100` filas para mantenerse por debajo de `128 MB` por *isolate*.
* **Telemetría, conciliación MEF y kardex de insumos (`RF-056`, `RF-069`, `RF-078`):** ingesta autenticada con token de máquina por laboratorio (`tokens_ingesta`, `telemetria_lecturas` sin PII); acta anual inmutable en `conciliaciones_patrimoniales` (`RN-PAT-02`); kardex `append-only` por lote con prioridad PEPS por vencimiento (`insumos`, `insumo_lotes`, `kardex_movimientos`, `RN-MAT-01`).

### 1.3. Supuestos y restricciones técnicas
* **Persistencia y caché:** migraciones [`003_activos.sql`](../../../database/migrations/003_activos.sql) y [`006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) sobre PostgreSQL 16 vía **Cloudflare Hyperdrive** con RLS multi-tenant (`tenant_id`) + Kysely ([ADR-003](../adr/ADR-003-persistencia-kysely-sql.md)); caché de catálogos (`categorias_activo`, `tipos_laboratorio`, `esquemas_atributos`) en **Cloudflare Workers KV** con `TTL ≤ 60 s` e invalidación reactiva vía `sgl-domain-events` (`RNF-REN-10`). Prohibido usar KV para sesiones o bloqueos.
* **Concurrencia e idempotencia:** columna `version` (`If-Match`) en `activos`, `insumos` e `insumo_lotes` (`RF-039`); `Idempotency-Key` persistida en `idempotencia_operaciones` para confirmación de importación, traslados y bajas (`ADR-002` §3.4).

### 1.4. Decisiones aplicadas que gobiernan este diseño
| ID | Decisión | Origen | Impacto en este SDD |
|---|---|---|---|
| **DEC-02 / DEC-03** | Modelo de 3 ejes del activo; `RESERVADO` fuera del MVP; retorno a `OPERATIVO` bloqueado solo si quedan otras incidencias abiertas `ALTA` o `CRITICA`. | [`modelos-estado.md`](../../requirements/modelos-estado.md) | `ck_activos_condicion`, `ck_activos_situacion`, columna `disponibilidad` e `INV-ACT-04`. |
| **DEC-04 / C-05** | Traslados (R2): misma facultad solo origen+destino; distinta facultad exige aprobación previa de Control Patrimonial registrada por `ADMIN` (`INV-TRA-01`, `INV-TRA-02`). | `modelos-estado.md` §3 | Máquina de estados de traslado trazada en §3.2. |
| **C-04 / D-02** | El código institucional (`codigo_institucional`) no cambia jamás tras un traslado (`RN-ACT-08`, `INV-TRA-07`). | `conciliacion-conflictos.md` | Trigger `trg_activos_identidad` bloquea `UPDATE` de `id` y `codigo_institucional`. |
| **C-07 / D-13** | Importación masiva todo-o-nada con prevalidación en `lotes_importacion`, vigencia 15 min y confirmación repetida idempotente (`RN-ACT-56..61`). | `conciliacion-conflictos.md` | Tabla `lotes_importacion`, `BulkAssetImportWorkflow` e integración con `idempotencia_operaciones`. |
| **C-20** | Unicidad de serie normalizada por marca (`fn_normalizar_serie`); series nulas o `S/N`, `N/A`, `SIN SERIE` excluidas del índice único. | `003_activos.sql` l. 110–121 | Columna generada `serie_normalizada` e índice parcial `uq_activos_marca_serie`. |
| **P-01 / P-02 (b)** | En bajas (R2): `RESPONSABLE_LAB` solicita, `TECNICO` dictamina, `ADMIN` autoriza. En QR público: reporte **directo y anónimo** (`POST /api/v1/public/activos/qr/:token/incidencias`, `reportado_por_id = NULL`, rate limit por IP). | [`decisiones-negocio.md`](../../requirements/decisiones-negocio.md) | Permisos en [`matriz-rol-operacion.md`](../../requirements/matriz-rol-operacion.md) y `DROP NOT NULL` en `006_multi_tenant_rls.sql`. |

---

## 2. Vista arquitectural del módulo

### 2.1. Diagrama de componentes

```mermaid
flowchart TD
    subgraph Web["apps/web (Next.js 15)"]
        ActListPg["app/(dashboard)/activos/page.tsx"]
        ActNewPg["app/(dashboard)/activos/nuevo/page.tsx"]
        ActDetPg["app/(dashboard)/activos/[id]/page.tsx"]
        ActImpPg["app/(dashboard)/activos/importar/page.tsx"]
        ActConPg["app/(dashboard)/activos/conciliacion/page.tsx"]
        InsPg["app/(dashboard)/insumos/page.tsx"]
        QrPubPg["app/qr/[codigo]/page.tsx (Pública)"]
        AssetsMod["modules/assets/{components,hooks,services}"]
    end

    subgraph Edge["Cloudflare Edge (infra/cloudflare)"]
        AssetsWkr["workers/assets (Hyperdrive + KV)"]
        BulkWf["BulkAssetImportWorkflow (lotes >500 en bloques de 100)"]
        KV[("Workers KV\n(cache:catalogos:* TTL<=60s)")]
    end

    subgraph Api["apps/api (NestJS 10 — Transición)"]
        Guards["SessionAuthGuard + DynamicRbacGuard + ThrottlerGuard"]
        AssetsCtrl["ActivosController / ImportacionController / PatrimonioController / MaterialesController"]
        PublicQrCtrl["PublicActivosQrController (60 req/min GET · 10 req/min POST)"]
        TelemetryCtrl["TelemetriaIngestaController (Token Máquina)"]
        AssetsSvc["ActivosService / ImportacionService / ConciliacionService / KardexService"]
        AuditSvc["AuditWriterService + IdempotencyService + Outbox"]
        AssetsRepo["ActivosRepository / LotesRepository / KardexRepository (Kysely)"]
    end

    subgraph Datos["Persistencia Multi-Tenant (Hyperdrive + PG 16)"]
        PG[("PostgreSQL 16 + RLS\n(activos, categorias_activo,\ntipos_laboratorio, esquemas_atributos,\nlotes_importacion, tokens_ingesta,\ntelemetria_lecturas, conciliaciones_patrimoniales,\ninsumos, insumo_lotes, kardex_movimientos)")]
    end

    ActListPg & ActNewPg & ActDetPg & ActImpPg & ActConPg & InsPg --> AssetsMod
    QrPubPg --> PublicQrCtrl
    AssetsMod -->|"HTTPS /api/v1"| AssetsWkr & Guards
    Guards --> AssetsCtrl
    AssetsCtrl & PublicQrCtrl & TelemetryCtrl --> AssetsSvc
    AssetsSvc --> AuditSvc --> AssetsRepo -->|"Transacción ACID + RLS"| PG
    AssetsWkr -->|"Hyperdrive RLS"| PG
    AssetsWkr --> BulkWf --> PG
    AssetsSvc & AssetsWkr <--> KV
```

### 2.2. Flujo de secuencia: Carga masiva atómica prevalidada (`RF-041`, `C-07`)

```mermaid
sequenceDiagram
    autonumber
    actor RL as RESPONSABLE_LAB / ADMIN
    participant W as Next.js (/activos/importar)
    participant A as ImportacionController
    participant S as ImportacionService
    participant P as PostgreSQL 16

    RL->>W: Sube archivo CSV/XLSX (paso 1)
    W->>A: POST /api/v1/activos/importar/prevalidar
    A->>S: prevalidarLote(archivo, laboratorioId, usuario)
    S->>P: Consulta catálogos, códigos existentes y series por marca (SOLO LECTURA en activos)
    alt Alguna fila inválida (RN-ACT-56 todo-o-nada)
        S-->>W: 422 Unprocessable Entity (lista detallada de errores por fila y columna)
    else 100% de filas válidas (RN-ACT-57..58)
        S->>P: INSERT INTO lotes_importacion (hash_lote, filas_validadas, estado='PREVALIDADO', expira_en=now()+15m)
        S-->>W: 200 OK { hashLote, totalFilas, expiraEn }
        RL->>W: Revisa resumen y confirma importación (paso 3)
        W->>A: POST /api/v1/activos/importar/confirmar (Idempotency-Key + hashLote)
        A->>S: confirmarLote(hashLote, idempotencyKey)
        S->>P: BEGIN; SELECT * FROM lotes_importacion WHERE hash_lote=$1 FOR UPDATE
        alt Lote ya CONFIRMADO (RN-ACT-61 idempotente)
            S->>P: COMMIT
            S-->>W: 200 OK (mismo resultado previo sin duplicar activos)
        else Lote PREVALIDADO vigente
            S->>P: Revalida colisiones concurrentes; INSERT masivo en activos + eventos_dominio + auditoria_eventos; UPDATE lotes_importacion SET estado='CONFIRMADO'; COMMIT
            S-->>W: 201 Created { totalInsertados, loteId }
        end
    end
```

---

## 3. Estados e invariantes

### 3.1. Los tres ejes independientes del activo (`modelos-estado.md` §1)

```mermaid
stateDiagram-v2
    state "Eje 1: condicion_tecnica" as E1 {
        [*] --> OPERATIVO
        OPERATIVO --> EN_FALLA: Incidencia registrada (RF-018) o reapertura (RF-045)
        OPERATIVO --> EN_MANTENIMIENTO: Inicio de preventivo (RF-050, P-05)
        EN_FALLA --> OPERATIVO: Mantenimiento EXITOSO y 0 incidencias ALTA/CRITICA abiertas (INV-ACT-04)
        EN_MANTENIMIENTO --> OPERATIVO: Preventivo EXITOSO y 0 incidencias ALTA/CRITICA abiertas
        EN_MANTENIMIENTO --> EN_FALLA: Preventivo FALLIDO (RN-MAN-08)
    }

    state "Eje 2: disponibilidad" as E2 {
        [*] --> DISPONIBLE
        DISPONIBLE --> EN_TRASLADO: Solicitud de traslado (RF-042, INV-TRA-03)
        EN_TRASLADO --> DISPONIBLE: Traslado APLICADO, RECHAZADO o CANCELADO
        DISPONIBLE --> PRESTADO: Préstamo registrado (RF-048, R3)
        PRESTADO --> DISPONIBLE: Devolución registrada
    }

    state "Eje 3: situacion_patrimonial" as E3 {
        [*] --> ACTIVO
        ACTIVO --> BAJA_EN_TRAMITE: Solicitud de baja (RF-043)
        BAJA_EN_TRAMITE --> ACTIVO: Dictamen reparable o baja denegada (C-06)
        BAJA_EN_TRAMITE --> DE_BAJA: Resolución de autoridad con dictamen previo
        DE_BAJA --> [*]
    }
```

### 3.2. Tabla de invariantes obligatorios del activo (`INV-ACT-01..07`)

| ID | Regla / Invariante | Mecanismo de aplicación |
|---|---|---|
| **INV-ACT-01** | `DE_BAJA` es terminal y prohíbe préstamos, traslados, cambios de estado y nuevas incidencias. | Trigger `trg_activos_identidad` + `ck_activos_baja_sin_movimiento` + validación `422 ASSET_DECOMMISSIONED` en servicios. |
| **INV-ACT-02** | `PRESTADO` no altera `condicion_tecnica`. | Columnas separadas; mutación acotada al eje `disponibilidad`. |
| **INV-ACT-03** | Un mantenimiento `FALLIDO` nunca pone el activo en `OPERATIVO`. | Validación transaccional en `MantenimientosService` y `ActivosService`. |
| **INV-ACT-04** | El activo vuelve a `OPERATIVO` solo si no le quedan otras incidencias abiertas (`REGISTRADA`, `ASIGNADA`, `EN_DIAGNOSTICO`, `EN_ATENCION`) con prioridad `ALTA` o `CRITICA`. | Consulta `SELECT EXISTS(...) FROM tickets_incidencia` dentro de la transacción de cierre técnico. |
| **INV-ACT-05** | Resolver una incidencia no cambia `disponibilidad` ni `situacion_patrimonial`. | Actualización exclusiva de `condicion_tecnica`. |
| **INV-ACT-06** | Solo se traslada o presta un activo con `disponibilidad = DISPONIBLE` y sin incidencias `EN_ATENCION`. | Bloqueo `SELECT ... FOR UPDATE` sobre los activos al solicitar traslado/préstamo. |
| **INV-ACT-07** | Todo cambio en cualquiera de los 3 ejes incrementa `version` y escribe en `eventos_dominio` y `auditoria_eventos`. | `UPDATE activos SET ..., version = version + 1 WHERE id = $1 AND version = $2`. |

---

## 4. Diseño detallado de persistencia (PostgreSQL 16)

### 4.1. Modelo entidad-relación (`001` + `003_activos.sql`)

```mermaid
erDiagram
    CATEGORIAS_ACTIVO ||--o{ ACTIVOS : clasifica
    TIPOS_LABORATORIO ||--o{ ESQUEMAS_ATRIBUTOS : versiona
    ESQUEMAS_ATRIBUTOS ||--o{ ACTIVOS : valida_jsonb
    LABORATORIOS ||--o{ ACTIVOS : ubica
    PUESTOS_TRABAJO ||--o{ ACTIVOS : posiciona
    LOTES_IMPORTACION ||--o{ ACTIVOS : origina
    LABORATORIOS ||--o{ TOKENS_INGESTA : autentica
    ACTIVOS ||--o{ TELEMETRIA_LECTURAS : reporta
    LABORATORIOS ||--o{ CONCILIACIONES_PATRIMONIALES : concilia
    LABORATORIOS ||--o{ INSUMOS : almacena
    INSUMOS ||--o{ INSUMO_LOTES : agrupa
    INSUMO_LOTES ||--o{ KARDEX_MOVIMIENTOS : registra

    ACTIVOS {
        uuid id PK
        varchar codigo_institucional UK
        char codigo_patrimonial_sbn UK
        varchar token_publico_qr UK
        varchar categoria FK
        varchar marca
        varchar modelo
        varchar numero_serie
        varchar serie_normalizada
        varchar condicion_tecnica
        varchar disponibilidad
        varchar situacion_patrimonial
        uuid laboratorio_id FK
        uuid puesto_id FK
        uuid responsable_custodio_id FK
        varchar posicion_fisica
        uuid esquema_atributos_id FK
        jsonb especificaciones_tecnicas
        uuid lote_importacion_id FK
        int version
        timestamptz creado_en
        timestamptz actualizado_en
    }
    LOTES_IMPORTACION {
        uuid id PK
        char hash_lote UK
        uuid laboratorio_id FK
        uuid usuario_id FK
        int total_filas
        jsonb filas_validadas
        varchar estado
        timestamptz expira_en
        timestamptz confirmado_en
    }
    CONCILIACIONES_PATRIMONIALES {
        uuid id PK
        int ejercicio_fiscal
        uuid laboratorio_id FK
        varchar estado
        jsonb resultado
        char hash_acta
        timestamptz suscrita_en
    }
    INSUMOS {
        uuid id PK
        uuid laboratorio_id FK
        varchar codigo
        varchar nombre
        varchar unidad_medida
        numeric stock_minimo
        int version
    }
    INSUMO_LOTES {
        uuid id PK
        uuid insumo_id FK
        varchar lote_codigo
        date fecha_vencimiento
        numeric saldo
        int version
    }
    KARDEX_MOVIMIENTOS {
        uuid id PK
        uuid lote_id FK
        varchar tipo_movimiento
        numeric cantidad
        numeric saldo_resultante
        uuid referencia_sesion_id
        uuid usuario_id FK
        timestamptz registrado_en
    }
```

### 4.2. DDL de referencia
El DDL completo se encuentra en [`database/migrations/003_activos.sql`](../../../database/migrations/003_activos.sql) y [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) (`tenant_id` + políticas RLS en `activos`, `lotes_importacion` y tablas dependientes).

### 4.3. Privacidad y seguridad de datos (`RF-047`, `RF-056`)
* **Ficha pública QR (`RF-047`, `RN-ACT-32..34`):** el endpoint `GET /api/v1/public/activos/qr/:token` proyecta únicamente `{ codigoInstitucional, categoria, marca, modelo, condicionTecnica, disponibilidad, nombreLaboratorio, pabellon }`. Quedan **estrictamente excluidos** dirección IP, MAC, número de serie, costos, valor contable y datos personales del custodio (`RNF-SEG-05`).
* **Telemetría (`RF-056`, `RN-ACT-40`):** `telemetria_lecturas` prohíbe almacenar nombres de usuario del sistema operativo, historial de navegación o archivos personales.

---

## 5. Contratos de comunicación (API REST)

| Método y Ruta | Roles (`matriz-rol-operacion.md`) | Cabeceras | Códigos HTTP | RF / CU |
|---|---|---|---|---|
| `GET /api/v1/activos` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200`, `401`, `403` | `RF-016`, `RF-017` (`CU-ACT-16..17`) |
| `POST /api/v1/activos` | `ADMIN`, `RESPONSABLE_LAB` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `400`, `403`, `409 DUPLICATE_ASSET_CODE`, `422 INVALID_ASSET_CATEGORY` | `RF-007..009`, `RF-011..013` (`CU-ACT-07..13`) |
| `GET /api/v1/activos/:id` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200`, `403`, `404 ASSET_NOT_FOUND` | `RF-015`, `RF-008` (`CU-ACT-15`) |
| `PATCH /api/v1/activos/:id` | `ADMIN`, `RESPONSABLE_LAB` | `If-Match`, `X-CSRF-Token` | `200`, `409`/`412`, `422` | `RF-009`, `RF-012`, `RF-039` (`CU-ACT-12`) |
| `PATCH /api/v1/activos/:id/ubicacion` | `ADMIN`, `RESPONSABLE_LAB` | `If-Match`, `X-CSRF-Token` | `200`, `409`/`412`, `422 ASSET_DECOMMISSIONED` | `RF-013` (`CU-ACT-13`) |
| `PATCH /api/v1/activos/:id/estado` | `ADMIN`, `RESPONSABLE_LAB`, `TECNICO` | `If-Match`, `X-CSRF-Token` | `200`, `409`/`412`, `422 ILLEGAL_STATE_TRANSITION` | `RF-014` (`CU-ACT-14`) |
| `GET /api/v1/activos/:id/qr` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200`, `404` | `RF-010` (`CU-ACT-10`) |
| `GET /api/v1/public/activos/qr/:token` | Público (rate limit 60/min IP) | — | `200`, `404`, `429` | `RF-047` (`CU-ACT-47`) |
| `POST /api/v1/public/activos/qr/:token/incidencias` | Público anónimo (`P-02 (b)`, rate limit 10/min IP) | — | `201`, `404`, `422 ASSET_DECOMMISSIONED`, `429` | `RF-047`, `RF-059`, `RF-018` |
| `GET /api/v1/catalogos/categorias` | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Cookie sesión | `200` (caché Workers KV ≤ 60 s) | `RF-011` (`CU-ACT-11`) |
| `POST /api/v1/configuracion/tipos-laboratorio` | `ADMIN` | `X-CSRF-Token` | `201`, `400`, `409` | `RF-060` (`CU-ACT-60`) |
| `POST /api/v1/activos/importar/prevalidar` | `ADMIN`, `RESPONSABLE_LAB` | `X-CSRF-Token` | `200`, `413`, `422` | `RF-041` (`CU-ACT-41`) |
| `POST /api/v1/activos/importar/confirmar` | `ADMIN`, `RESPONSABLE_LAB` | `Idempotency-Key`, `X-CSRF-Token` | `200`/`201`, `409`, `410 GONE` (lote expirado >15 min), `422` | `RF-041` (`CU-ACT-41`) |
| `POST /api/v1/telemetria/ingesta` | `token-de-maquina` (`X-Telemetry-Token`) | `X-Telemetry-Token` | `202 Accepted`, `401`, `422` | `RF-056` (`CU-ACT-56`) |
| `POST /api/v1/patrimonio/conciliacion-mef` | `ADMIN` | `Idempotency-Key`, `X-CSRF-Token` | `201`, `409`, `422` | `RF-069` (`CU-INV-69`) |
| `POST /api/v1/materiales/kardex/movimiento` | `RESPONSABLE_LAB` | `Idempotency-Key`, `If-Match`, `X-CSRF-Token` | `201`, `409`, `422 INSUFFICIENT_LOT_BALANCE` | `RF-078` (`CU-ACT-78`) |

---

## 6. Diseño de interfaz (Next.js + PrimeReact)

### 6.1. Rutas y estructura Feature-First
```text
apps/web/src/app/
├── qr/[codigo]/page.tsx                    # Ficha pública QR (sin sesión, ≤ 360px mobile-first)
└── (dashboard)/
    ├── activos/
    │   ├── page.tsx                        # Listado multicriterio + filtros jerárquicos
    │   ├── nuevo/page.tsx                  # Alta de activo con formulario dinámico por esquema
    │   ├── [id]/page.tsx                   # Ficha con pestañas: Resumen, Estado (3 ejes), QR, Historial
    │   ├── [id]/editar/page.tsx            # Edición con control If-Match
    │   ├── importar/page.tsx               # Asistente de 3 pasos: Subir → Prevalidar → Confirmar
    │   └── conciliacion/page.tsx           # Reconciliación patrimonial MEF y suscripción de acta
    ├── laboratorios/[id]/estaciones/page.tsx # Estaciones de trabajo y lecturas de telemetría
    └── insumos/page.tsx                    # Kardex de consumibles y alertas de stock mínimo

apps/web/src/modules/assets/
├── components/
│   ├── ActivosDataTable.tsx
│   ├── ActivoForm.tsx
│   ├── ActivoDetailTabs.tsx
│   ├── ActivoQrLabelCard.tsx
│   ├── ImportacionWizard.tsx
│   ├── ConciliacionMefView.tsx
│   └── InsumosKardexView.tsx
├── hooks/
├── services/
│   └── assets.api.ts
├── types.ts
└── index.ts
```

---

## 7. Seguridad, resiliencia y atributos de calidad

* **Rendimiento de búsqueda (`RNF-REN-03`, `RNF-MAN-01`):** listados y filtros combinados p95 ≤ 2 s sobre 10.000 activos, respaldados por `idx_activos_busqueda_codigo`, `idx_activos_busqueda_marca_modelo`, `idx_activos_filtros` y el índice GIN `idx_activos_specs`.
* **Rendimiento de vista móvil QR (`RNF-REN-08`, `RNF-USA-01`):** TTFB ≤ 500 ms, peso transferido ≤ 300 KB y layout adaptable desde 360 px sin desbordamiento horizontal.
* **Validación JSON Schema en memoria (`RNF-REN-04`, `RNF-MAN-02`):** validación de `especificaciones_tecnicas` contra `esquemas_atributos` en ≤ 50 ms antes de persistir.

---

## 8. Matriz de trazabilidad bidireccional

| Requisito | Caso de uso | Reglas / invariantes | Tabla(s) SQL (`001` + `003`) | Endpoint(s) | Componente Next.js | Prueba de verificación |
|---|---|---|---|---|---|---|
| `RF-007` | `CU-ACT-07` | `RN-ACT-04`, `RN-ACT-05`, `RN-ACT-14` | `activos`, `eventos_dominio`, `auditoria_eventos` | `POST /api/v1/activos` | `ActivoForm` (`/activos/nuevo`) | `apps/api/test/assets/create-asset.spec.ts` |
| `RF-008` | `CU-ACT-08` | `RN-ACT-06`, `RN-ACT-07` | `activos.id` (UUID v4) | `GET /api/v1/activos/:id` | `ActivoDetailTabs` (`/activos/[id]`) | `apps/api/test/assets/asset-identity.spec.ts` |
| `RF-009` | `CU-ACT-09` | `RN-ACT-08`, `INV-TRA-07` | `activos.codigo_institucional` | `POST/PATCH /api/v1/activos` | `ActivoForm` | `apps/api/test/assets/immutable-code.spec.ts` |
| `RF-010` | `CU-ACT-10` | `RN-ACT-09..11` | `activos.token_publico_qr` | `GET /api/v1/activos/:id/qr` | `ActivoQrLabelCard` (`/activos/[id]?tab=qr`) | `apps/api/test/assets/qr-render.spec.ts` |
| `RF-011` | `CU-ACT-11` | `RN-ACT-12`, `RN-ACT-13` | `categorias_activo` | `GET /api/v1/catalogos/categorias` | `ActivoForm` | `apps/api/test/assets/categories.spec.ts` |
| `RF-012` | `CU-ACT-12` | `RN-ACT-14..16`, `RN-ACT-63` | `activos.especificaciones_tecnicas`, `serie_normalizada` | `POST/PATCH /api/v1/activos/:id` | `ActivoForm` | `apps/api/test/assets/specs-serial.spec.ts` |
| `RF-013` | `CU-ACT-13` | `RN-ACT-17`, `RN-ACT-18` | `activos.laboratorio_id`, `puesto_id`, `posicion_fisica` | `PATCH /api/v1/activos/:id/ubicacion` | `ActivoDetailTabs` | `apps/api/test/assets/location.spec.ts` |
| `RF-014` | `CU-ACT-14` | `RN-ACT-01..03`, `RN-ACT-47`, `INV-ACT-01..07` | `activos` (3 ejes), `eventos_dominio` | `PATCH /api/v1/activos/:id/estado` | `ActivoDetailTabs` (`?tab=estado`) | `apps/api/test/assets/asset-states.spec.ts` |
| `RF-015` | `CU-ACT-15` | `RN-ACT-19` | `activos` | `GET /api/v1/activos/:id` | `ActivoDetailTabs` | `apps/api/test/assets/get-asset.spec.ts` |
| `RF-016` | `CU-ACT-16` | `RN-ACT-20..21` | `activos` (índices B-Tree/GIN) | `GET /api/v1/activos?q=` | `ActivosDataTable` (`/activos`) | `apps/api/test/assets/search-assets.spec.ts` |
| `RF-017` | `CU-ACT-17` | `RN-ACT-22..23` | `activos` (`idx_activos_filtros`) | `GET /api/v1/activos` | `ActivosDataTable` (`/activos`) | `apps/api/test/assets/filter-assets.spec.ts` |
| `RF-041` | `CU-ACT-41` | `RN-ACT-56..61` | `lotes_importacion`, `activos`, `idempotencia_operaciones` | `POST /api/v1/activos/importar/{prevalidar,confirmar}` + `BulkAssetImportWorkflow` | `ImportacionWizard` (`/activos/importar`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts`, `scripts/test-cloudflare-phase3.mjs` |
| `RF-047` | `CU-ACT-47` | `RN-ACT-32..34`, `RN-ACT-65` | `activos.token_publico_qr`, `tickets_incidencia` | `GET /api/v1/public/activos/qr/:token`, `POST .../incidencias` | `app/qr/[codigo]/page.tsx` | `apps/api/test/unit/jit-and-anonymous-qr.spec.ts` |
| `RF-056` | `CU-ACT-56` | `RN-ACT-38..40` | `tokens_ingesta`, `telemetria_lecturas` | `POST /api/v1/telemetria/ingesta` | `/laboratorios/[id]/estaciones` | `apps/api/test/assets/telemetry.spec.ts` |
| `RF-060` | `CU-ACT-60` | `RN-ACT-45`, `RN-ACT-46` | `tipos_laboratorio`, `esquemas_atributos` | `POST /api/v1/configuracion/tipos-laboratorio` | `ActivoForm` | `apps/api/test/assets/lab-schemas.spec.ts` |
| `RF-069` | `CU-INV-69` | `RN-PAT-01`, `RN-PAT-02` | `conciliaciones_patrimoniales`, `activos.codigo_patrimonial_sbn` | `POST /api/v1/patrimonio/conciliacion-mef` | `ConciliacionMefView` (`/activos/conciliacion`) | `apps/api/test/assets/mef-reconciliation.spec.ts` |
| `RF-078` | `CU-ACT-78` | `RN-MAT-01..03` | `insumos`, `insumo_lotes`, `kardex_movimientos` | `POST /api/v1/materiales/kardex/movimiento` | `InsumosKardexView` (`/insumos`) | `apps/api/test/assets/kardex-peps.spec.ts` |
