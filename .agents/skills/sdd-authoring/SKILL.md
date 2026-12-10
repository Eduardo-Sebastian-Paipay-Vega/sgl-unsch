---
name: sdd-authoring
description: >-
  Guía metodológica y generador estandarizado para la elaboración de Documentos de
  Diseño de Software (Software Design Document - SDD según estándar IEEE 1016 / ISO 42010)
  para los módulos M1–M6 de SGL-UNSCH, el Sistema de Gestión Integral de Laboratorios de la UNSCH.
  Usar siempre que el usuario solicite crear, iniciar, estructurar o revisar un SDD,
  diseño técnico de módulo, arquitectura de software o especificación técnica.
---

# Skill: Elaboración de Documentos de Diseño de Software (SDD)

Esta skill proporciona el procedimiento, los estándares y la plantilla canónica para redactar el **Documento de Diseño de Software (SDD)** de cualquier módulo de SGL-UNSCH (activos TI, soporte y mantenimiento, SST, analítica y gestión académica de laboratorios). Las reglas técnicas obligatorias están en [`.agents/rules/sdd_rules.md`](../../rules/sdd_rules.md).

> [!WARNING]
> No reutilizar contenido del sistema escolar «Guamán Poma de Ayala» (squads, matrícula escolar, calificaciones CNEB, `frontend/`, `backend/`).

---

## 1. Cuándo activar esta skill

* Alguien pregunta *«¿Cómo empiezo el SDD?»*, *«Crea el SDD del módulo M3»* o *«Estructura el documento de diseño»*.
* Se requiere formalizar el diseño de detalle antes de implementar lógica en `apps/api` o `apps/web` (fase F3 del plan de implementación).
* Se necesita verificar que un SDD traza a sus RF (`RF-NNN`), casos de uso (`CU-…`) y modelos de estado.

---

## 2. Flujo de trabajo

```mermaid
flowchart TD
    P1["1. Alcance del módulo<br/>(fichas RF + CU + prioridad)"] --> P2["2. Estados e invariantes<br/>(modelos-estado.md)"]
    P2 --> P3["3. Componentes<br/>(módulo NestJS + módulo web)"]
    P3 --> P4["4. Modelo de datos<br/>(migración SQL)"]
    P4 --> P5["5. Contratos de API<br/>(packages/contracts)"]
    P5 --> P6["6. UI Next.js + PrimeReact"]
    P6 --> P7["7. Seguridad y RNF"]
    P7 --> P8["8. Matriz de trazabilidad<br/>(RF ↔ CU ↔ BD ↔ API ↔ UI)"]
```

### Paso 1: Alcance del módulo
* Tomar del [Plan Maestro](../../../docs/plan/PLAN_MAESTRO.md) §II y §IV la lista de RF del módulo, su prioridad (el MVP son los Esenciales) y la pantalla a la que pertenece cada uno.
* Leer **cada ficha** en [`docs/fase de rfh/fichas_rf/`](../../../docs/fase%20de%20rfh/fichas_rf/): enunciado, PRE/POST, flujos, excepciones, reglas `RN-…` y criterios de aceptación. El SDD no añade reglas que no estén en ellas.
* Revisar los conflictos abiertos del módulo en [`conciliacion-conflictos.md`](../../../docs/requirements/conciliacion-conflictos.md) y listarlos como decisiones pendientes del SDD.

| Módulo | Backend | Frontend |
|---|---|---|
| M1 Identidad, Seguridad y Estructura Organizacional | `apps/api/src/modules/identity` | `apps/web/src/modules/identity` |
| M2 Inventario y Activos TI | `apps/api/src/modules/assets` | `apps/web/src/modules/assets` |
| M3 Soporte, Mantenimiento, Metrología y SST | `apps/api/src/modules/support` | `apps/web/src/modules/support` |
| M4 Analítica, Reportes y Calidad | `apps/api/src/modules/analytics` | `apps/web/src/modules/analytics` |
| M5 Seguridad, Integridad y Observabilidad | `apps/api/src/modules/integrity`, `health`, `apps/api/src/common` | transversal |
| M6 Gestión Académica de Laboratorios | `apps/api/src/modules/academic` | `apps/web/src/modules/academic` |

### Paso 2: Estados e invariantes
* Copiar de [`modelos-estado.md`](../../../docs/requirements/modelos-estado.md) los estados y transiciones que el módulo toca (activo en tres ejes, incidencia, traslado) y citar los invariantes `INV-…`. Un estado nuevo es una decisión pendiente, no un diseño.

### Paso 3: Componentes
* Diagrama Mermaid con: página Next.js → servicio del módulo web → Cloudflare Edge (`EdgeGateway` / Domain Workers / Durable Objects / Queues / R2 / KV) y capa NestJS en transición *Strangler Fig* → repositorio → PostgreSQL 16 (Hyperdrive + RLS), más los transversales de `apps/api/src/common` (guard RBAC, filtros RFC 9457).
* Arquitectura: **modular distribuida, serverless, event-driven y multi-tenant** sobre Cloudflare (`docs/architecture/cloud-evolution/ADR_CLOUD_EVOLUTION.md`), con transición progresiva desde el monolito modular NestJS.

### Paso 4: Modelo de datos
* DDL como migración nueva en `database/migrations/NNN_*.sql`, aplicando [`sdd_rules.md`](../../rules/sdd_rules.md) §2: UUID con `uuid_generate_v4()`, nombres en español, `creado_en` / `actualizado_en`, `version`, `CHECK` de estados, `ON DELETE RESTRICT` en referencias auditables, y `tenant_id` con políticas **Row-Level Security (RLS)** conforme a `006_multi_tenant_rls.sql`.
* Partir de las tablas existentes de `001`–`006` y señalar sus brechas si aplica.

### Paso 5: Contratos de API
* Endpoints bajo `/api/v1/<recurso>` con DTOs en `packages/contracts/src/<modulo>/`:
  * `GET /api/v1/<recurso>?page=1&limit=20` (listado paginado, `PaginatedResult`)
  * `GET /api/v1/<recurso>/:id` (detalle)
  * `POST /api/v1/<recurso>` (creación) y `POST /api/v1/<recurso>/:id/<accion>` (transición de estado)
  * `PATCH /api/v1/<recurso>/:id` (actualización con `If-Match`)
* Para cada endpoint: roles (`@Roles`), solicitud, respuesta exitosa, errores (`400/401/403/404/409/422`) y cabeceras (`If-Match`, `Idempotency-Key`).

### Paso 6: UI Next.js + PrimeReact
* Rutas en `apps/web/src/app/(dashboard)/…` (o `(public)` para el acceso QR), según el mapa propuesto en el Plan Maestro §V.3.
* Módulo en `apps/web/src/modules/<modulo>/`:
  * `components/`: vistas de la funcionalidad.
  * `hooks/`: estado y efectos.
  * `services/`: llamadas a la API sobre `shared/api/client.ts`.
  * `types.ts`: reexporta los tipos de `@sgl-unsch/contracts`; no los duplica.
  * `index.ts`: exportación pública.
* Componentes PrimeReact bajo el protocolo `primereact-guardian`; estados de carga, vacío y error con `shared/system-states/`.

### Paso 7: Seguridad y requisitos no funcionales
* Autorización por rol y ámbito (RF-002): usar el catálogo cerrado de **6 roles (`P-03 (b)`)**: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE` (`docs/requirements/matriz-rol-operacion.md`).
* Auditoría en la misma transacción (RF-037) + `outbox_despacho`; concurrencia (`If-Match`, RF-039); idempotencia (`Idempotency-Key`, RF-038).
* Datos personales según Ley 29733 y D.S. 016-2024-JUS.
* Umbrales de rendimiento: tomarlos directamente de [`docs/requirements/catalogo-rnf.md`](../../../docs/requirements/catalogo-rnf.md); no inventar cifras.

### Paso 8: Matriz de trazabilidad
* Cada tabla, endpoint, componente y prueba mapea a su `RF-NNN`, `CU-…` y, cuando aplique, `RN-…` e `INV-…`.

---

## 3. Recursos

* 📄 **[Plantilla canónica SDD (IEEE 1016)](./resources/plantilla_sdd.md)**
* 📄 Ubicación de salida: `docs/architecture/sdd/SDD-M<n>-<modulo>.md`

---

## 4. Validación del SDD terminado

1. ¿Cubre el 100 % de los RF del módulo dentro del alcance declarado (MVP o release)?
2. ¿Usa solo estados de `modelos-estado.md` y roles de las fichas, con las dependencias de PM-01 marcadas?
3. ¿Los diagramas Mermaid compilan?
4. ¿El DDL es una migración nueva y cumple `sdd_rules.md` §2 (incluyendo `tenant_id` + RLS cuando corresponda)?
5. ¿Los contratos viven en `packages/contracts` y declaran roles y códigos de error?
6. ¿La estructura de frontend sigue `apps/web/src/modules/<modulo>/`?
7. ¿Los conflictos abiertos del módulo figuran como decisiones pendientes?
