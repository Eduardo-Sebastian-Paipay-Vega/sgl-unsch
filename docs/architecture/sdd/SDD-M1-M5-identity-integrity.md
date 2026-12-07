# Documento de Diseño de Software (SDD) — M1 & M5: Identidad, Estructura Organizacional e Integridad del Núcleo

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Estándar normativo:** IEEE 1016-2009 / ISO/IEC/IEEE 42010  
**Ubicación:** `docs/architecture/sdd/SDD-M1-M5-identity-integrity.md` · **Reglas:** [`.agents/rules/sdd_rules.md`](../../../.agents/rules/sdd_rules.md)

---

## Metadatos del documento

| Campo | Detalle |
|---|---|
| **Módulos** | **M1:** Identidad, Seguridad y Estructura Organizacional (`identity`) · **M5:** Seguridad, Integridad y Observabilidad (`integrity`, `health`, `common`) |
| **Responsable técnico** | Eduardo Sebastián Paipay Vega (`@Eduardo-Sebastian-Paipay-Vega`) |
| **Rama de desarrollo** | `dev` (`AGENTS.md` §4) |
| **Backend** | `apps/api/src/modules/{identity,integrity,health}/`, `apps/api/src/common/`, `apps/api/src/infrastructure/session/`, `infra/cloudflare/edge-gateway/`, `infra/cloudflare/workers/{identity,integrity}/` |
| **Frontend** | `apps/web/src/modules/identity/`, `apps/web/src/app/(auth)/login/`, `apps/web/src/app/(dashboard)/{organizacion,usuarios,laboratorios,auditoria}/` |
| **Migración SQL** | [`database/migrations/002_identidad_integridad.sql`](../../../database/migrations/002_identidad_integridad.sql), [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) |
| **Requisitos trazables** | **MVP Esenciales (9):** `RF-001`, `RF-002`, `RF-003`, `RF-004`, `RF-005`, `RF-006`, `RF-051` (M1); `RF-037`, `RF-040` (M5) · **Transversales/R2 (3):** `RF-038`, `RF-039` (M5), `RF-077` (M1) |
| **Casos de uso** | `CU-AUT-01`, `CU-AUT-02`, `CU-ORG-03`, `CU-ORG-04`, `CU-ORG-05`, `CU-ORG-06`, `CU-SEG-51`, `CU-INT-77`, `CU-SEG-37`, `CU-SEG-38`, `CU-SEG-39`, `CU-SEG-40` |
| **Alcance de release** | Incremento 1 del MVP (`PLAN_IMPLEMENTACION_SGL-UNSCH.md` §4 y §5.1) + soporte transversal de idempotencia, concurrencia y evolución Serverless Multi-Tenant (`ADR_CLOUD_EVOLUTION.md`) |
| **Versión del SDD** | v2.0.0 |
| **Estado** | Aprobado (Fase F3 cerrada) |

---

## 1. Introducción y alcance del módulo

### 1.1. Propósito del documento
Este SDD especifica la arquitectura de componentes, el modelo relacional multi-tenant en PostgreSQL 16 (`002_identidad_integridad.sql` + `006_multi_tenant_rls.sql`), el almacenamiento de sesiones en **Cloudflare Durable Objects (`SessionDO`)** (con soporte dual Redis 7 durante la transición *Strangler Fig*), el despacho asíncrono vía **Transactional Outbox (`outbox_despacho`) → Cloudflare Queues (`sgl-domain-events`)**, los contratos REST/RFC 9457 y las vistas Next.js + PrimeReact necesarios para el **Incremento 1 del MVP**: autenticación institucional con cookie `HttpOnly` + protección CSRF, auto-registro Just-In-Time (JIT) `@unsch.edu.pe`, control de acceso por rol y ámbito territorial (RBAC dinámico), jerarquía Facultad → Escuela → Laboratorio (incluyendo `DEPOSITO`), asignación de custodios, pistas de auditoría inmutables, idempotencia durable, concurrencia optimista y sondas de salud reales (`/health/live`, `/health/ready`).

### 1.2. Alcance funcional
* **Autenticación, JIT y sesión (`RF-001`):** inicio y cierre de sesión con correo institucional, cookie `HttpOnly; Secure; SameSite=Strict`, expiración absoluta de 60 min e inactividad de 30 min (C-23), token CSRF (`Double Submit Cookie` / cabecera `X-CSRF-Token`), bloqueo temporal de 15 min tras 5 intentos fallidos (`RN-SEG-05`), auto-registro **Just-In-Time (`POST /api/v1/auth/jit`)** para `@unsch.edu.pe` (`P-03 (b)`) y revocación inmediata en `SessionDO` (Durable Object) / Redis (`RNF-FIA-04`).
* **Autorización por rol y ámbito (`RF-002`, `RF-051`):** catálogo cerrado de **6 roles** en el MVP (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`; decisión `P-03 (b)`, `RN-SEG-24`). El ámbito vive en `ambitos_usuario` (permite múltiples facultades o laboratorios por usuario, cerrando `PM-05`).
* **Estructura organizacional y custodia (`RF-003` a `RF-006`):** alta y edición de facultades, escuelas profesionales y laboratorios/depósitos (`tipo_ambiente IN ('LABORATORIO', 'DEPOSITO')`, `P-06`, `RN-ORG-09`), código de sala inmutable (`RN-ORG-05`) y designación formal de responsables con documento de sustento e historial (`laboratorio_responsables`).
* **Integridad, Outbox y observabilidad (`RF-037` a `RF-040`):** escritura transaccional en `auditoria_eventos` (`append-only` mediante triggers `fn_bloquear_mutacion`), separación del historial de negocio en `eventos_dominio` (`C-13`, `RF-031`) con escritura atómica en `outbox_despacho` hacia **Cloudflare Queues**, tabla `idempotencia_operaciones` para operaciones patrimoniales críticas (`ADR-002` §3.4, `C-14`), control de versión `If-Match` (`RF-039`) y sondas `/health/live` y `/health/ready` fuera de `/api/v1` (`C-18`, `C-26`).
* **Fuera de alcance del Incremento 1:** sincronización automatizada con sistemas académicos externos (`RF-077`, Release 2).

### 1.3. Supuestos y restricciones técnicas
* **Frontend:** Next.js 15 (React 19, TypeScript) + PrimeReact 10.9.9 (styled, tema `unsch-lara.css`) + Tailwind CSS 3.4 ([ADR-001](../adr/ADR-001-stack-visual-primereact-tailwind.md)), desplegable en Edge (`infra/cloudflare/web/`).
* **Backend:** Arquitectura **modular distribuida, serverless, event-driven y multi-tenant** sobre Cloudflare Workers ([ADR Cloud Evolution](../cloud-evolution/ADR_CLOUD_EVOLUTION.md)), con transición progresiva *Strangler Fig* desde NestJS 10 + Kysely (`apps/api`). Logs estructurados con `X-Correlation-Id`, Analytics Engine y errores RFC 9457 (`application/problem+json`).
* **Base de datos y sesiones:** PostgreSQL 16 vía **Cloudflare Hyperdrive** con aislamiento multi-tenant por `tenant_id` y **Row-Level Security (RLS)** (`set_config('app.tenant_id', ..., true)`). Sesiones en **`SessionDO`** (`infra/cloudflare/edge-gateway/src/session-do.ts`) vía `SessionStoreService`; **prohibido usar Workers KV para sesiones**.
* **Normativa:** Ley N.° 29733 y D.S. N.° 016-2024-JUS (protección de datos personales).

### 1.4. Decisiones aplicadas que gobiernan este diseño
| ID | Decisión | Origen | Impacto en este SDD |
|---|---|---|---|
| **P-03 (b) / PM-01** | Catálogo cerrado de **6 roles** (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`) con auto-registro JIT `@unsch.edu.pe` sin aprobación previa. | [`decisiones-negocio.md`](../../requirements/decisiones-negocio.md) | `006_multi_tenant_rls.sql`, endpoint `POST /api/v1/auth/jit` y [`matriz-rol-operacion.md`](../../requirements/matriz-rol-operacion.md). |
| **CLOUD-RLS / Outbox** | Aislamiento multi-tenant por `tenant_id` + RLS y mensajería asíncrona por Transactional Outbox. | [`ADR_CLOUD_EVOLUTION.md`](../cloud-evolution/ADR_CLOUD_EVOLUTION.md) | Tablas `tenants`, `outbox_despacho` (`006_multi_tenant_rls.sql`) y `DatabaseService.withTenant`. |
| **P-06 / C-22** | Los depósitos se registran en `laboratorios` con `tipo_ambiente = 'DEPOSITO'` y `capacidad_puestos = 0`. | `decisiones-negocio.md` | Columna `tipo_ambiente` y `ck_laboratorios_capacidad` en `laboratorios`. |
| **PM-04** | Minimización del DNI: `usuarios.dni` pasa a opcional (`DROP NOT NULL`) en el MVP. | `PLAN_MAESTRO.md` | Aplicado en `002_identidad_integridad.sql` l. 93. |
| **PM-05** | Un usuario puede tener ámbito sobre varios laboratorios o facultades. | `PLAN_MAESTRO.md` | Nueva tabla `ambitos_usuario` desacoplada de la PK de `usuario_roles`. |
| **C-13 / C-17** | Separación entre `auditoria_eventos` (forense técnica) y `eventos_dominio` (timeline de negocio); ambas escritas en la misma transacción del servicio. | `conciliacion-conflictos.md` | `AuditWriterService` transaccional + inserción en `outbox_despacho`. |
| **C-14 / C-18** | Idempotencia crítica en PostgreSQL (`idempotencia_operaciones`); `SessionDO` / Redis crítico para `/health/ready`. | `ADR-002` §3.3–3.4 | Tabla `idempotencia_operaciones` y sonda `/health/ready` verificando PG + almacén de sesión. |

---

## 2. Vista arquitectural del módulo

### 2.1. Diagrama de componentes

```mermaid
flowchart TD
    subgraph Web["apps/web (Next.js 15)"]
        LoginPg["app/(auth)/login/page.tsx"]
        OrgPg["app/(dashboard)/organizacion/page.tsx"]
        UsrPg["app/(dashboard)/usuarios/page.tsx"]
        AudPg["app/(dashboard)/auditoria/page.tsx"]
        IdMod["modules/identity/{components,hooks,services}"]
        ApiClient["shared/api/client.ts (apiFetch)"]
    end

    subgraph Edge["Cloudflare Edge (infra/cloudflare)"]
        EdgeGw["edge-gateway (Strangler Fig + SessionDO)"]
        IdWkr["workers/identity & workers/integrity"]
        Queues[("Cloudflare Queues\n(sgl-domain-events)")]
    end

    subgraph Api["apps/api (NestJS 10 — Transición)"]
        SessionGuard["SessionAuthGuard + CsrfGuard"]
        RbacGuard["DynamicRbacGuard (6 roles + ambitos_usuario)"]
        IdCtrl["AuthController (+ JIT) / OrganizacionController / UsuariosController"]
        IntCtrl["IntegrityController / HealthController"]
        IdSvc["IdentityService / OrganizacionService"]
        AuditSvc["AuditWriterService + IdempotencyService + OutboxDispatcher"]
        Repo["IdentityRepository / OrganizacionRepository / AuditRepository (Kysely)"]
    end

    subgraph Datos["Persistencia Multi-Tenant (Hyperdrive + PG 16)"]
        PG[("PostgreSQL 16 + RLS\n(tenants, usuarios, roles, ambitos_usuario,\nfacultades, escuelas, laboratorios,\nauditoria_eventos, eventos_dominio,\noutbox_despacho, idempotencia_operaciones)")]
        SessDO[("SessionDO / Redis 7\n(sess:*, login_fail:*)")]
    end

    LoginPg & OrgPg & UsrPg & AudPg --> IdMod --> ApiClient
    ApiClient -->|"HTTPS /api/v1 + Cookie + X-CSRF-Token"| EdgeGw
    EdgeGw --> IdWkr & SessionGuard
    SessionGuard --> RbacGuard
    RbacGuard --> IdCtrl & IntCtrl
    IdCtrl --> IdSvc --> AuditSvc --> Repo
    IntCtrl --> AuditSvc
    Repo -->|"Transacción ACID + set_config(app.tenant_id)"| PG
    IdWkr -->|"Hyperdrive RLS"| PG
    AuditSvc -->|"Outbox"| Queues
    IdSvc & SessionGuard & EdgeGw <--> SessDO
```

### 2.2. Flujo de secuencia: Inicio de sesión, JIT y auditoría (`RF-001`, `RF-037`)

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario Institucional
    participant W as Next.js (/login)
    participant A as AuthController / IdentityWorker
    participant S as SessionDO / Redis 7
    participant P as PostgreSQL 16 (RLS)

    U->>W: Ingresa correo @unsch.edu.pe y contraseña (o solicita JIT)
    W->>A: POST /api/v1/auth/login (o /api/v1/auth/jit)
    A->>S: GET login_fail:{email_lower}
    alt Contador >= 5 (RN-SEG-05)
        S-->>A: TTL restante (ej. 900s)
        A-->>W: 429 Too Many Requests (Retry-After: 900)
    else Contador < 5
        A->>P: SELECT usuario, roles, ambitos WHERE email = lower($1) (o alta JIT DOCENTE/ESTUDIANTE)
        alt Credencial inválida o estado_cuenta != ACTIVO
            A->>S: INCR login_fail:{email_lower} (EX 900)
            A->>P: INSERT INTO auditoria_eventos (LOGIN_FAILED)
            A-->>W: 401 Unauthorized / 403 AccountSuspended
        else Credencial válida / JIT válido
            A->>S: DEL login_fail:{email_lower}
            A->>S: PUT sess:{sid} {userId, tenantId, roles, ambitos, csrf, lastSeen} (TTL 3600)
            A->>P: BEGIN; set_config(app.tenant_id); UPDATE ultimo_acceso; INSERT auditoria_eventos; COMMIT;
            A-->>W: 200 OK + Set-Cookie: sgl_sid (HttpOnly) + sgl_csrf
        end
    end
```

### 2.3. Componentes principales

| Componente | Responsabilidad | Ubicación |
|---|---|---|
| `LoginForm`, `OrganizacionTabsView`, `UsuariosTableView`, `AuditoriaTableView` | Vistas React 19 con PrimeReact 10.9.9 (`DataTable`, `TabView`, `Dialog`, `Tag`) | `apps/web/src/modules/identity/components/` |
| `AuthController`, `OrganizacionController`, `UsuariosController` | Endpoints de sesión (`/auth/login`, `/auth/jit`, `/auth/logout`), estructura y cuentas | `apps/api/src/modules/identity/` |
| `EdgeGateway` & `IdentityWorker` | Enrutamiento *Strangler Fig*, control de sesión en Edge y endpoints migrados con Hyperdrive | `infra/cloudflare/edge-gateway/`, `infra/cloudflare/workers/identity/` |
| `SessionStoreService` / `SessionDO` | Almacén único de sesiones revocables (Durable Object o Redis 7 en fallback local) | `apps/api/src/infrastructure/session/`, `infra/cloudflare/edge-gateway/src/session-do.ts` |
| `SessionAuthGuard`, `DynamicRbacGuard` | Verifica sesión activa (inactividad ≤ 30 min, vida ≤ 60 min), CSRF, 6 roles (`@Roles`) y jurisdicción | `apps/api/src/common/guards/` |
| `AuditWriterService` + `OutboxDispatcherService` | Escribe en `auditoria_eventos`, `eventos_dominio` y `outbox_despacho` (`SKIP LOCKED` → Cloudflare Queues) | `apps/api/src/modules/integrity/` |
| `IdempotencyService` | Verifica y persiste `Idempotency-Key` en `idempotencia_operaciones` (críticas) o almacén efímero (24 h) | `apps/api/src/modules/integrity/` |
| `HealthController`, `HealthService` | Sondas `GET /health/live` y `GET /health/ready` (consulta real `SELECT 1` en PG y `SessionDO`/Redis) | `apps/api/src/modules/health/` |

---

## 3. Estados e invariantes

### 3.1. Ciclo de vida de cuenta de usuario (`RF-051`)

```mermaid
stateDiagram-v2
    [*] --> ACTIVO: Alta por ADMIN (RF-051) o auto-registro JIT @unsch.edu.pe (P-03b)
    ACTIVO --> SUSPENDIDO: Suspensión temporal + revocación SessionDO/Redis
    SUSPENDIDO --> ACTIVO: Reactivación por ADMIN
    ACTIVO --> INACTIVO: Cese definitivo + revocación SessionDO/Redis
    SUSPENDIDO --> INACTIVO: Cese definitivo + revocación SessionDO/Redis
```

| Desde | Hacia | Actor | Precondición | Reglas e invariantes |
|---|---|---|---|---|
| `—` | `ACTIVO` | `ADMIN` | Correo institucional único, persona identificada y al menos un rol con ámbito válido | `RN-SEG-13`, `RN-SEG-14`, `RN-SEG-24` |
| `ACTIVO` | `SUSPENDIDO` / `INACTIVO` | `ADMIN` | No dejar sin custodio principal vigente un laboratorio con activos (`RF-006`) | `RN-SEG-15` (revoca `sess:*` en Redis en el acto), `RN-ORG-07` |

### 3.2. Invariantes de estructura organizacional e integridad
* **`RN-ORG-01` / `RN-ORG-04`:** `codigo_oficial` de facultad y escuela siempre en mayúsculas y único; no se elimina una facultad con escuelas ni una escuela con laboratorios (`ON DELETE RESTRICT`).
* **`RN-ORG-05` / `RN-ORG-06` / `RN-ORG-09`:** `laboratorios.codigo_sala` es inmutable tras su creación (`trg_laboratorios_codigo_inmutable`); `capacidad_puestos > 0` para `LABORATORIO` y `capacidad_puestos = 0` permitido solo cuando `tipo_ambiente = 'DEPOSITO'` (`P-06`).
* **`RN-ORG-07` / `RN-ORG-08`:** un laboratorio con activos activos no puede quedar sin al menos un responsable vigente en `laboratorio_responsables`; máximo un responsable principal vigente por sala (`uq_responsable_principal_vigente`).
* **`RN-SEG-01` / `RN-SEG-20` / `RN-SEG-25`:** `auditoria_eventos` y `eventos_dominio` son `append-only` (`trg_auditoria_append_only`, `trg_auditoria_sin_truncate`) y se insertan en la misma transacción de la mutación.

---

## 4. Diseño detallado de persistencia (PostgreSQL 16)

### 4.1. Modelo entidad-relación (`001` + `002` + `006_multi_tenant_rls.sql`)

```mermaid
erDiagram
    TENANTS ||--o{ FACULTADES : aisla_rls
    TENANTS ||--o{ USUARIOS : aisla_rls
    FACULTADES ||--o{ ESCUELAS : agrupa
    ESCUELAS ||--o{ LABORATORIOS : contiene
    USUARIOS ||--o{ USUARIO_ROLES : posee
    ROLES ||--o{ USUARIO_ROLES : tipifica
    USUARIOS ||--o{ AMBITOS_USUARIO : jurisdiccion
    FACULTADES ||--o{ AMBITOS_USUARIO : ambito_facultad
    LABORATORIOS ||--o{ AMBITOS_USUARIO : ambito_lab
    LABORATORIOS ||--o{ LABORATORIO_RESPONSABLES : custodiado_por
    USUARIOS ||--o{ LABORATORIO_RESPONSABLES : designado
    EVENTOS_DOMINIO ||--|| OUTBOX_DESPACHO : encola

    TENANTS {
        uuid id PK
        varchar slug UK
        varchar nombre
        varchar dominio_institucional
        boolean esta_activo
        timestamptz creado_en
    }
    OUTBOX_DESPACHO {
        uuid evento_id PK,FK
        uuid tenant_id FK
        varchar topico
        varchar estado
        int intentos
        timestamptz creado_en
        timestamptz publicado_en
    }

    FACULTADES {
        uuid id PK
        varchar codigo_oficial UK
        varchar nombre
        boolean esta_activa
        int version
        timestamptz creado_en
        timestamptz actualizado_en
    }
    ESCUELAS {
        uuid id PK
        uuid facultad_id FK
        varchar codigo_oficial UK
        varchar nombre
        boolean esta_activa
        int version
        timestamptz creado_en
        timestamptz actualizado_en
    }
    LABORATORIOS {
        uuid id PK
        uuid escuela_id FK
        varchar codigo_sala UK
        varchar nombre_lab
        varchar tipo_ambiente
        int capacidad_puestos
        boolean es_multidisciplinario
        boolean esta_activo
        int version
        timestamptz creado_en
        timestamptz actualizado_en
    }
    USUARIOS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar nombre_completo
        varchar dni UK
        varchar estado_cuenta
        int version
        timestamptz ultimo_acceso
        timestamptz creado_en
        timestamptz actualizado_en
    }
    AMBITOS_USUARIO {
        uuid id PK
        uuid usuario_id FK
        uuid facultad_id FK
        uuid laboratorio_id FK
        uuid asignado_por_id FK
        timestamptz asignado_en
    }
    LABORATORIO_RESPONSABLES {
        uuid id PK
        uuid laboratorio_id FK
        uuid usuario_id FK
        varchar documento_designacion
        boolean es_principal
        date fecha_inicio
        date fecha_fin
    }
    AUDITORIA_EVENTOS {
        uuid id PK
        uuid usuario_id FK
        varchar actor_sistema
        varchar accion
        varchar entidad
        uuid entidad_id
        jsonb detalles
        varchar direccion_ip
        varchar correlation_id
        timestamptz fecha_evento
    }
    EVENTOS_DOMINIO {
        uuid id PK
        varchar entidad
        uuid entidad_id
        varchar tipo_evento
        varchar estado_previo
        varchar estado_nuevo
        text motivo
        jsonb datos
        uuid usuario_id FK
        varchar actor_sistema
        timestamptz ocurrido_en
    }
    IDEMPOTENCIA_OPERACIONES {
        uuid clave PK
        uuid usuario_id FK
        varchar operacion
        char hash_peticion
        varchar estado
        smallint codigo_respuesta
        jsonb cuerpo_respuesta
        timestamptz expira_en
    }
```

### 4.2. DDL de referencia
El DDL ejecutable completo se encuentra en [`database/migrations/002_identidad_integridad.sql`](../../../database/migrations/002_identidad_integridad.sql) y [`database/migrations/006_multi_tenant_rls.sql`](../../../database/migrations/006_multi_tenant_rls.sql) (tablas `tenants`, `outbox_despacho`, roles `DOCENTE`/`ESTUDIANTE` y políticas RLS en 13 tablas troncales).

### 4.3. Datos personales y protección (Ley N.° 29733)
| Tabla / Columna | Finalidad | Base legal / retención | Protección |
|---|---|---|---|
| `usuarios.email`, `nombre_completo`, `codigo_universitario` | Identificación institucional del servidor público y trazabilidad de custodia | Ley N.° 29733 Art. 14 (funciones de la entidad pública); retención según `P-08` (`RNF-SEG-05`) | Acceso solo autenticado; prohibido exponer en vistas públicas QR o logs de consola |
| `usuarios.dni` | Correlación opcional con legajo de personal (`PM-04`) | Minimización (`DROP NOT NULL` en `002`); si se almacena, restringido a `ADMIN` | Enmascarado en listados; nunca incluido en URLs ni logs HTTP |
| `usuarios.password_hash` | Verificación de credenciales (`RF-001`) | Seguridad de acceso (`RNF-SEG-02`) | Hash Argon2id / bcrypt; jamás serializado en DTOs de respuesta |
| `auditoria_eventos.direccion_ip`, `agente_usuario` | Auditoría forense de seguridad (`RF-037`, `RNF-SEG-06`) | Obligación legal de seguridad; tabla `append-only` (`RN-SEG-25`) | Visible solo para rol `ADMIN` en `/auditoria` |

---

## 5. Contratos de comunicación (API REST)

### 5.1. Autenticación y auto-registro JIT (`RF-001`, `P-03 (b)`)
* **`POST /api/v1/auth/login`** (Público)
  * **Solicitud:** `LoginRequestDto` (`{ email: string, password: string }`)
  * **Respuesta `200 OK`:** `Set-Cookie: sgl_sid=<token>; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=3600` + cuerpo `{ usuario: UserProfileDto, csrfToken: string }`.
  * **Errores:** `400` DTO inválido · `401` credenciales inválidas · `403` cuenta `SUSPENDIDO`/`INACTIVO` · `429` bloqueo de 15 min tras 5 intentos (`Retry-After: 900`).
* **`POST /api/v1/auth/jit`** (Público con rate limit por IP, `P-03 (b)`)
  * **Solicitud:** `JitProvisionRequestDto` (`{ email: string, nombreCompleto: string, rolSolicitado: 'DOCENTE' | 'ESTUDIANTE', codigoUniversitario?: string }`)
  * **Efecto:** valida dominio `@unsch.edu.pe`, crea o recupera la cuenta con rol `DOCENTE` o `ESTUDIANTE` sin aprobación manual previa, registra auditoría `JIT_PROVISION` y emite sesión `sgl_sid` + `csrfToken` en `SessionDO`/Redis.
  * **Errores:** `400` dominio no `@unsch.edu.pe` o DTO inválido · `403` cuenta existente `SUSPENDIDO`/`INACTIVO` o rol incompatible · `429` rate limit.
* **`POST /api/v1/auth/logout`** (Sesión activa en cualquiera de los 6 roles + `X-CSRF-Token`)
  * **Efecto:** elimina `sess:{sid}` en `SessionDO`/Redis, limpia cookies `sgl_sid` y `sgl_csrf`, registra `LOGOUT` en `auditoria_eventos` y retorna `200 OK`.

### 5.2. Estructura organizacional (`RF-003` a `RF-006`)
* **`GET /api/v1/facultades`** (`@Roles('ADMIN')`) y **`POST /api/v1/facultades`** (`@Roles('ADMIN')`, `Idempotency-Key`)
  * Crea o lista facultades (`codigoOficial` en mayúsculas, `nombre`). Error `409 DUPLICATE_FACULTY_CODE`.
* **`GET /api/v1/escuelas`** (`@Roles('ADMIN')`) y **`POST /api/v1/escuelas`** (`@Roles('ADMIN')`)
  * Crea escuela vinculada a `facultadId` activo (`422 INACTIVE_PARENT_FACULTY` si la facultad está inactiva).
* **`GET /api/v1/laboratorios`** (`@Roles('ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO')`, filtrado por ámbito) y **`POST /api/v1/laboratorios`** (`@Roles('ADMIN')`)
  * Soporta `tipoAmbiente: 'LABORATORIO' | 'DEPOSITO'`, `capacidadPuestos`, `pabellon`, `piso`, `tipoLaboratorio`.
* **`POST /api/v1/laboratorios/:id/responsables`** y **`DELETE /api/v1/laboratorios/:id/responsables/:usuarioId`** (`@Roles('ADMIN')`)
  * Designa o finaliza la custodia formal (`documentoDesignacion`, `esPrincipal`). Rechaza con `422 LAB_REQUIRES_ACTIVE_CUSTODIAN` si el laboratorio posee activos y quedaría sin custodio vigente (`RN-ORG-07`).

### 5.3. Gestión de usuarios, roles y ámbitos (`RF-002`, `RF-051`)
* **`POST /api/v1/usuarios`** (`@Roles('ADMIN')`)
  * Crea usuario con `roles: ('ADMIN' | 'RESPONSABLE_FACULTAD' | 'RESPONSABLE_LAB' | 'TECNICO' | 'DOCENTE' | 'ESTUDIANTE')[]` y `ambitos: { facultadId?: string, laboratorioId?: string }[]`.
* **`PATCH /api/v1/usuarios/:id/estado`** (`@Roles('ADMIN')`, cabecera `If-Match`)
  * Cambia `estadoCuenta` (`ACTIVO`, `SUSPENDIDO`, `INACTIVO`), incrementa `version`, revoca sesiones activas en `SessionDO`/Redis si pasa a no activo (`RN-SEG-15`) y registra evento en `auditoria_eventos`.

### 5.4. Visor de auditoría y sondas de salud (`RF-037`, `RF-040`)
* **`GET /api/v1/integrity/audit-logs`** (`@Roles('ADMIN')`)
  * Filtro paginado por `fechaDesde`, `fechaHasta`, `usuarioId`, `entidad`, `accion`, `correlationId`.
* **`GET /health/live`** y **`GET /health/ready`** (Públicos, fuera de `/api/v1`)
  * `/health/live` retorna `200 OK` si el proceso / Worker responde (`RNF-REN-05 ≤ 200 ms`).
  * `/health/ready` ejecuta ping a PostgreSQL (Hyperdrive / `pg`) y almacén de sesión (`SessionDO` / Redis); retorna `200 OK` si ambos están `up`, o `503 Service Unavailable` si cualquiera falla (`ADR-002` §3.3).

---

## 6. Diseño de interfaz (Next.js + PrimeReact)

### 6.1. Rutas y estructura Feature-First
```text
apps/web/src/app/
├── (auth)/login/page.tsx               # Login institucional con soporte ?returnUrl=
└── (dashboard)/
    ├── organizacion/page.tsx           # Pestañas: Facultades, Escuelas, Laboratorios, Custodios
    ├── usuarios/page.tsx               # Gestión de usuarios, roles y ámbitos
    ├── laboratorios/page.tsx           # Directorio de laboratorios por ámbito
    └── auditoria/page.tsx              # Visor forense de auditoría inmutable (ADMIN)

apps/web/src/modules/identity/
├── components/
│   ├── LoginForm.tsx
│   ├── OrganizacionTabsView.tsx
│   ├── UsuariosTableView.tsx
│   └── AuditoriaLogTableView.tsx
├── hooks/
│   ├── useSession.ts
│   └── useOrganizacion.ts
├── services/
│   └── identity.api.ts                 # Consume shared/api/client.ts (apiFetch)
├── types.ts                            # Reexporta DTOs de @sgl-unsch/contracts
└── index.ts
```

### 6.2. Comportamiento de pantallas y estados
* **`/organizacion`:** `TabView` de PrimeReact con 4 pestañas (*Facultades*, *Escuelas*, *Laboratorios/Depósitos*, *Custodios*) y diálogos `Dialog` de alta/edición con validación reactiva.
* **`/usuarios`:** `DataTable` con filtro por rol y estado de cuenta (`Tag`), modal de asignación de ámbitos (`MultiSelect` de facultades o laboratorios) y acción de suspensión con `ConfirmDialog`.
* **Estados del sistema:** carga inicial con `SkeletonScreen variant="table"`, listas sin coincidencias con `EmptyState variant="no-results"` y errores con `ErrorScreen` (`shared/system-states/`), cumpliendo `primereact-guardian` (G0–G6).

---

## 7. Seguridad, resiliencia y atributos de calidad

* **Aislamiento multi-tenant y control de acceso (`RNF-SEG-01`, `RNF-SEG-02`):** cada transacción ejecuta `set_config('app.tenant_id', ..., true)` con políticas RLS en PostgreSQL (`006_multi_tenant_rls.sql`). `DynamicRbacGuard` deniega por defecto (`403 Forbidden`) cualquier ruta sin `@Public()` o fuera del ámbito en `ambitos_usuario`, registrando `ACCESS_DENIED` en `auditoria_eventos`.
* **Rendimiento (`RNF-REN-01`, `RNF-REN-05`, `RNF-REN-09`):** escrituras p95 ≤ 500 ms; sondas `/health/*` y control `If-Match` p99 ≤ 200 ms; jerarquía preparada para 500 laboratorios y 100 usuarios concurrentes.
* **Atomicidad, Outbox e inmutabilidad (`RNF-INT-01`, `RNF-INT-02`, `RNF-INT-04`, `RNF-FIA-04`):** toda mutación, su fila en `auditoria_eventos`, su `evento_dominio` y su registro en `outbox_despacho` ocurren en la misma transacción ACID; `SessionDO` (y Redis AOF en transición) conservan revocaciones ante reinicios.

---

## 8. Matriz de trazabilidad bidireccional

| Requisito | Caso de uso | Reglas / invariantes | Tabla(s) SQL (`001`, `002`, `006`) | Endpoint(s) | Componente Next.js | Prueba de verificación |
|---|---|---|---|---|---|---|
| `RF-001` | `CU-AUT-01` | `RN-SEG-02..05` | `usuarios`, `auditoria_eventos`, `SessionDO` | `POST /api/v1/auth/login`, `POST /api/v1/auth/jit`, `POST /api/v1/auth/logout` | `LoginForm` (`/login`) | `apps/api/test/unit/jit-and-anonymous-qr.spec.ts`, `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-002` | `CU-AUT-02` | `RN-SEG-06`, `RN-SEG-07`, `RN-SEG-24` | `roles`, `usuario_roles`, `ambitos_usuario` | Guard transversal `DynamicRbacGuard` | `UsuariosTableView` (`/usuarios`) | `apps/api/test/unit/dynamic-rbac.guard.spec.ts`, `apps/api/test/e2e/routes/rbac-matrix.e2e-spec.ts` |
| `RF-003` | `CU-ORG-03` | `RN-ORG-01`, `RN-ORG-02` | `facultades`, `tenants`, `auditoria_eventos` | `GET/POST /api/v1/facultades` | `OrganizacionTabsView` (`/organizacion`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-004` | `CU-ORG-04` | `RN-ORG-03`, `RN-ORG-04` | `escuelas`, `facultades` | `GET/POST /api/v1/escuelas` | `OrganizacionTabsView` (`/organizacion`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-005` | `CU-ORG-05` | `RN-ORG-05`, `RN-ORG-06`, `RN-ORG-09` | `laboratorios`, `eventos_dominio` | `GET/POST /api/v1/laboratorios` | `OrganizacionTabsView`, `/laboratorios` | `apps/api/test/e2e/mvp-backend.e2e-spec.ts`, `scripts/test-cloudflare-phase3.mjs` |
| `RF-006` | `CU-ORG-06` | `RN-ORG-07`, `RN-ORG-08` | `laboratorio_responsables`, `ambitos_usuario` | `POST/DELETE /api/v1/laboratorios/:id/responsables` | `OrganizacionTabsView` (`?tab=custodios`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-051` | `CU-SEG-51` | `RN-SEG-13..15`, `RN-SEG-24` | `usuarios`, `usuario_roles`, `ambitos_usuario` | `POST /api/v1/usuarios`, `PATCH /api/v1/usuarios/:id/estado` | `UsuariosTableView` (`/usuarios`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-037` | `CU-SEG-37` | `RN-SEG-01`, `RN-SEG-20`, `RN-SEG-25` | `auditoria_eventos`, `eventos_dominio`, `outbox_despacho` | `GET /api/v1/integrity/audit-logs` | `AuditoriaLogTableView` (`/auditoria`) | `apps/api/test/unit/multi-tenant-outbox.spec.ts` |
| `RF-038` | `CU-SEG-38` | `RN-SEG-16`, `RN-SEG-17`, `RN-SEG-23` | `idempotencia_operaciones` | Cabecera `Idempotency-Key` | `apiFetch` (`shared/api/client.ts`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-039` | `CU-SEG-39` | `RN-SEG-08`, `RN-SEG-09`, `INV-ACT-07` | Columna `version` en tablas mutables | Cabecera `If-Match` → `409`/`412` | `apiFetch` (`shared/api/client.ts`) | `apps/api/test/e2e/mvp-backend.e2e-spec.ts` |
| `RF-040` | `CU-SEG-40` | `RN-SEG-10`, `RN-SEG-11` | `schema_migrations` (ping PG + `SessionDO`/Redis) | `GET /health/live`, `GET /health/ready` | `OfflineIndicator` (`/api/health`) | `apps/api/test/unit/health.service.spec.ts` |
