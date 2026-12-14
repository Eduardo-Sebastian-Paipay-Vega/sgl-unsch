# Reglas Técnicas y Directivas de Diseño de Software (SDD)

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Aplicable a:** desarrolladores y agentes de IA que diseñen cualquier módulo M1–M6

> [!WARNING]
> Estas reglas sustituyen a las del sistema escolar «Guamán Poma de Ayala». No aplican squads escolares, carpetas `frontend/` / `backend/` / `D - Base 1 - 01092026/`, ni reglas de calificaciones.

---

## 1. Reglas generales de elaboración de SDDs

1. **Estándar oficial:** todo SDD se estructura conforme a **IEEE 1016-2009 / ISO/IEC/IEEE 42010**, con la plantilla [`sdd-authoring/resources/plantilla_sdd.md`](../skills/sdd-authoring/resources/plantilla_sdd.md).
2. **Un SDD por módulo:** `docs/architecture/sdd/SDD-M<n>-<modulo>.md` (por ejemplo, `SDD-M3-support.md`), enlazado desde [`docs/architecture/01-mapa-modular.md`](../../docs/architecture/01-mapa-modular.md). Un módulo grande puede partirse por submódulo (`SDD-M3-support-incidencias.md`).
3. **Fuentes que el SDD no puede contradecir:** las fichas RF de [`docs/fase de rfh/fichas_rf/`](../../docs/fase%20de%20rfh/fichas_rf/), [`docs/requirements/modelos-estado.md`](../../docs/requirements/modelos-estado.md) y las reglas de [`docs/plan/PLAN_MAESTRO.md`](../../docs/plan/PLAN_MAESTRO.md) §VI. Si el diseño exige cambiar una de ellas, se registra como decisión pendiente, no se cambia en silencio.
4. **Diagramas Mermaid obligatorios:** al menos un diagrama de componentes (`flowchart`), uno entidad-relación (`erDiagram`), un diagrama de estados (`stateDiagram-v2`) por cada entidad con estados, y diagramas de secuencia (`sequenceDiagram`) para los flujos críticos (por ejemplo, registro de incidencia, traslado, carga masiva).

---

## 2. Reglas del modelo de datos (PostgreSQL 16)

1. **Aislamiento multi-tenant con RLS:** toda entidad de negocio incluye `tenant_id` (por defecto la instancia UNSCH) protegido mediante políticas **Row-Level Security (RLS)** (`006_multi_tenant_rls.sql`, `set_config('app.tenant_id', ..., true)`) y aislamiento adicional por ámbito organizacional (facultad → escuela → laboratorio, RF-002).
2. **Migraciones SQL versionadas** en `database/migrations/NNN_descripcion.sql` y semillas en `database/seeds/`. Nunca editar una migración ya aplicada en un entorno compartido; se corrige con una nueva.
3. **Claves primarias:** `UUID PRIMARY KEY DEFAULT uuid_generate_v4()` (extensión `uuid-ossp`, como en `001_initial_schema.sql`). Los códigos legibles (código patrimonial, código de ticket) son columnas `UNIQUE` aparte y no cambian (RF-008, RF-009).
4. **Nombres en español y snake_case**, coherentes con la migración 001: `creado_en` y `actualizado_en` (`TIMESTAMP WITH TIME ZONE`) en toda tabla mutable.
5. **Estados como dominio cerrado:** cada columna de estado lleva `CHECK (… IN (…))` con los valores exactos de `modelos-estado.md`. El activo usa tres columnas independientes: `condicion_tecnica`, `disponibilidad` y `situacion_patrimonial`.
6. **Concurrencia optimista:** columna `version INTEGER NOT NULL DEFAULT 1` en toda entidad mutable (RF-039, INV-ACT-07).
7. **Auditoría inmutable:** cada mutación crítica inserta un evento en `auditoria_eventos` **en la misma transacción** (RF-037). Esa tabla y cualquier historial de dominio llevan *triggers* o permisos que impiden `UPDATE` y `DELETE`.
8. **Datos personales:** documentar para cada columna personal (DNI, correo, firma, foto) su base legal, retención y protección, conforme a la Ley 29733 y al D.S. 016-2024-JUS (ver PM-04 y P-08 en el Plan Maestro).

---

## 3. Reglas de contratos de API y Arquitectura Multi-Modular (`ADR-006`)

1. **Prefijo y estilo:** `/api/v1`, recursos en español y kebab-case conforme a [`docs/arquitectura/routes-map.json`](../../docs/arquitectura/routes-map.json) y al snapshot congelado [`docs/api/openapi.v1.json`](../../docs/api/openapi.v1.json). `GET` lee, `POST` crea o ejecuta una acción, `PATCH`/`PUT` actualiza; no hay borrado físico de entidades auditables.
2. **Núcleo portable y contratos:** lógica de dominio, casos de uso y repositorios Kysely en `packages/<modulo>-core/` (sin dependencias de NestJS, Node-only ni imports cruzados entre paquetes `*-core`); DTOs y esquemas Zod en `packages/contracts/src/<modulo>/`, expuestos en paralelo por el Worker de dominio (`infra/cloudflare/workers/<modulo>/`) y el adaptador NestJS transitorio (`apps/api`).
3. **Sobre de respuesta:** errores en formato **RFC 9457 (`application/problem+json`)** y sobre estructurado de respuesta en `packages/contracts/src/common`.
4. **Cabeceras:** `If-Match` con la `version` en toda mutación de una entidad versionada (RF-039); `Idempotency-Key` en operaciones sensibles (RF-038).
5. **Códigos HTTP explícitos por endpoint:** `200`/`201`/`202`, `400` (validación), `401` (sin sesión), `403` (rol o ámbito, RF-002), `404`, `409`/`412` (conflicto de versión), `413`/`415` (cargas R2), `422` (regla de negocio o `ILLEGAL_STATE_TRANSITION`), `429` (rate limit) y `500`.
6. **Autorización:** cada endpoint declara los roles permitidos dentro del catálogo cerrado de **6 roles (`P-03 (b)`)** (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`). Un endpoint sin roles declarados debe justificarse como público (ficha pública QR `RF-047`, reporte anónimo QR `P-02 (b)`, auto-registro JIT `POST /api/v1/auth/jit` o sondas `/health/*`).

---

## 4. Reglas de frontend (Next.js + PrimeReact)

1. **Feature-First por módulo:** pantallas, hooks y servicios del módulo en `apps/web/src/modules/<modulo>/`; `apps/web/src/app/` solo contiene rutas y *layouts*; lo compartido va en `apps/web/src/shared/`.
2. **Separación de responsabilidades:** los componentes de vista no llaman a `fetch` directamente; usan servicios del módulo construidos sobre `apps/web/src/shared/api/client.ts`.
3. **UI:** componentes PrimeReact 10.9.9 bajo el protocolo [`primereact-guardian`](../skills/primereact-guardian/SKILL.md) y los tokens de [`docs/design/IDENTIDAD_VISUAL.md`](../../docs/design/IDENTIDAD_VISUAL.md).
4. **Estados de interfaz:** toda acción contempla inactivo, cargando, éxito y error, y toda vista de datos contempla carga, vacío y error, reutilizando `apps/web/src/shared/system-states/`. Un estado vacío nunca afirma «no hay datos» si no consultó la API.

---

## 5. Trazabilidad obligatoria

Cada elemento de diseño del SDD lleva su identificador cruzado:
* Requisito funcional: `RF-NNN` (tres dígitos)
* Caso de uso: el `CU-…` que declara la ficha
* Regla de negocio: `RN-…` (identificadores únicos tras `renumeracion-reglas.md`)
* Invariante de estado: `INV-ACT-…`, `INV-INC-…`, `INV-TRA-…`
* Endpoint: `VERBO /api/v1/ruta`
* Tabla SQL: `nombre_tabla`
* Componente Next.js: `NombreComponente`
