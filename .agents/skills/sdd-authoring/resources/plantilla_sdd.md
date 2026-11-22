# Documento de Diseño de Software (SDD) — [M<n>: NOMBRE DEL MÓDULO]

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Estándar normativo:** IEEE 1016-2009 / ISO/IEC/IEEE 42010  
**Ubicación:** `docs/architecture/sdd/SDD-M<n>-<modulo>.md` · **Reglas:** [`.agents/rules/sdd_rules.md`](../../../rules/sdd_rules.md)

---

## Metadatos del documento

| Campo | Detalle |
|---|---|
| **Módulo** | [M<n>: Nombre según las fichas] |
| **Responsable técnico** | [Nombres y Apellidos] (`@[github-username]`) |
| **Rama de desarrollo** | `dev` (o rama temporal `temp/<tema>` desde `dev`, `AGENTS.md` §4) |
| **Backend** | `apps/api/src/modules/<modulo>/` |
| **Frontend** | `apps/web/src/modules/<modulo>/` |
| **Requisitos trazables** | `RF-[NNN]`, `RF-[NNN]`, … ([total] RF; [n] Esenciales) |
| **Casos de uso** | `CU-[…]`, `CU-[…]`, … (el que declara cada ficha) |
| **Alcance de release** | [MVP (Esenciales) / Release 2 / Release 3] |
| **Versión del SDD** | v1.0.0 |
| **Estado** | [Borrador / En revisión / Aprobado] |

---

## 1. Introducción y alcance del módulo

### 1.1. Propósito del documento
Este SDD describe los componentes, el modelo de persistencia, los contratos de API y la estructura de presentación necesarios para implementar los requisitos del módulo **[M<n>]**.

### 1.2. Alcance funcional
* [Resumen de lo que cubre el módulo, tomado de las fichas].
* [Actores: según las fichas y el catálogo de roles vigente; marcar la dependencia de PM-01].
* **Fuera de alcance:** [RF de releases posteriores y exclusiones del Plan Maestro §VI.4 que afectan al módulo].

### 1.3. Supuestos y restricciones técnicas
* **Frontend:** Next.js 15 (React 19, TypeScript) + PrimeReact 10.9.9 (styled, tema `unsch-lara.css`) + Tailwind, patrón Feature-First.
* **Backend:** NestJS 10, monolito modular; autenticación por sesión en cookie (RF-001) y autorización por rol y ámbito (RF-002).
* **Base de datos:** PostgreSQL 16 sin multi-tenant; aislamiento por facultad / escuela / laboratorio. Redis 7 para sesiones e idempotencia.
* **Despliegue:** Docker Compose en servidores OTIC-UNSCH.
* **Normativa:** Ley N.° 29733 y D.S. N.° 016-2024-JUS (datos personales); OWASP Top 10.

### 1.4. Decisiones pendientes que afectan al módulo
| ID | Pregunta | Origen | Impacto en este diseño |
|---|---|---|---|
| [P-xx / PM-xx / C-xx] | [Pregunta] | [`conciliacion-conflictos.md` / Plan Maestro] | [Qué queda provisional] |

---

## 2. Vista arquitectural del módulo

### 2.1. Diagrama de componentes

```mermaid
flowchart TD
    subgraph Web["apps/web (Next.js)"]
        Page["Ruta app/(dashboard)/..."]
        View["modules/<modulo>/components"]
        Svc["modules/<modulo>/services<br/>(shared/api/client.ts)"]
    end

    subgraph Api["apps/api (NestJS)"]
        Guard["DynamicRbacGuard<br/>(rol + ámbito)"]
        Ctrl["<Modulo>Controller"]
        Dom["<Modulo>Service<br/>(reglas RN e invariantes INV)"]
        Repo["Repositorio"]
    end

    subgraph Datos["Persistencia"]
        DB[(PostgreSQL 16)]
        Cache[(Redis 7)]
    end

    Page --> View --> Svc
    Svc -->|HTTPS /api/v1| Guard --> Ctrl --> Dom --> Repo
    Repo -->|misma transacción: dato + auditoria_eventos| DB
    Dom <--> Cache
```

### 2.2. Componentes principales

| Componente | Responsabilidad | Ubicación |
|---|---|---|
| `[NombreView]` | [Responsabilidad visual] | `apps/web/src/modules/<modulo>/components/` |
| `[NombreController]` | [Endpoints y roles] | `apps/api/src/modules/<modulo>/` |
| `[NombreService]` | [Reglas `RN-…` e invariantes `INV-…`] | `apps/api/src/modules/<modulo>/` |
| `[NombreDto]` | [Contrato compartido] | `packages/contracts/src/<modulo>/` |

---

## 3. Estados e invariantes

Copiar de [`docs/requirements/modelos-estado.md`](../../../../docs/requirements/modelos-estado.md) solo lo que el módulo usa. No añadir estados.

```mermaid
stateDiagram-v2
  [*] --> ESTADO_INICIAL
  ESTADO_INICIAL --> SIGUIENTE: acción (RF-NNN)
```

| Desde | Hacia | Actor | Precondición | Invariantes |
|---|---|---|---|---|
| `[ESTADO]` | `[ESTADO]` | [Rol] | [Condición] | `INV-…` |

---

## 4. Diseño detallado de persistencia (PostgreSQL)

### 4.1. Modelo entidad-relación

```mermaid
erDiagram
    LABORATORIOS ||--o{ NOMBRE_TABLA : contiene
    NOMBRE_TABLA {
        uuid id PK
        uuid laboratorio_id FK
        string codigo
        string estado
        int version
        timestamptz creado_en
        timestamptz actualizado_en
    }
```

### 4.2. DDL (migración nueva `database/migrations/NNN_<descripcion>.sql`)

```sql
-- Migración NNN — M<n> <modulo> (RF-NNN, RF-NNN)
CREATE TABLE IF NOT EXISTS nombre_tabla (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo VARCHAR(30) UNIQUE NOT NULL,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  estado VARCHAR(30) NOT NULL DEFAULT 'ESTADO_INICIAL'
    CHECK (estado IN ('ESTADO_INICIAL', 'SIGUIENTE')),
  version INTEGER NOT NULL DEFAULT 1,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_nombre_tabla_lab ON nombre_tabla(laboratorio_id);
CREATE INDEX idx_nombre_tabla_estado ON nombre_tabla(estado);
```

### 4.3. Datos personales
| Columna | Finalidad | Base legal / retención | Protección |
|---|---|---|---|
| [columna] | [para qué] | [Ley 29733; plazo P-08] | [cifrado, enmascarado, acceso restringido] |

---

## 5. Contratos de comunicación (API REST)

### 5.1. Endpoint: [nombre de la operación] (`RF-NNN`)
* **Método y ruta:** `POST /api/v1/[recurso]` (o `POST /api/v1/[recurso]/:id/[accion]` para una transición)
* **Roles:** `@Roles([ROLES])` · ámbito: [laboratorio / facultad / global]
* **Cabeceras:** `Content-Type: application/json`, `If-Match: <version>` (mutaciones de entidades versionadas), `Idempotency-Key: <uuid>` (operaciones sensibles)
* **DTOs:** `[NombreRequestDto]` → `[NombreResponseDto]` en `packages/contracts/src/<modulo>/`

#### Solicitud
```json
{
  "campoUno": "valor",
  "campoDos": 123
}
```

#### Respuesta exitosa (`200 OK` / `201 Created`)
Sobre vigente de `TransformInterceptor` (sujeto a PM-03):
```json
{
  "success": true,
  "data": {
    "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
    "estado": "ESTADO_INICIAL",
    "version": 1
  }
}
```

#### Errores
* `400` validación del DTO · `401` sin sesión · `403` rol o ámbito (RF-002) · `404` no existe
* `409` / `412` versión desactualizada (RF-039)
* `422` regla de negocio (`RN-…`) o `ILLEGAL_STATE_TRANSITION`

---

## 6. Diseño de interfaz (Next.js + PrimeReact)

### 6.1. Rutas y estructura

```text
apps/web/src/app/(dashboard)/[ruta]/page.tsx   # solo orquesta
apps/web/src/modules/<modulo>/
├── components/      # vistas PrimeReact del módulo
├── hooks/           # estado y efectos
├── services/        # llamadas a la API sobre shared/api/client.ts
├── types.ts         # reexporta tipos de @sgl-unsch/contracts
└── index.ts         # exportación pública
```

### 6.2. Comportamiento de pantallas
* [Descripción de la interacción, pestañas y diálogos (Plan Maestro §V.4)].
* Estados de carga, vacío y error con `shared/system-states/`; un estado vacío solo se muestra tras consultar la API.
* Protocolo `primereact-guardian` (G0–G6) en toda pantalla.

---

## 7. Seguridad, resiliencia y atributos de calidad

* **Rendimiento:** `[PENDIENTE: umbral del catálogo RNF - Arquitecto]` (no inventar cifras).
* **Concurrencia e idempotencia:** RF-039 y RF-038.
* **Auditoría:** cada mutación crítica inserta en `auditoria_eventos` dentro de la misma transacción (RF-037).
* **Privacidad:** según §4.3 y la Ley 29733.

---

## 8. Matriz de trazabilidad bidireccional

| Requisito | Caso de uso | Reglas / invariantes | Tabla(s) | Endpoint(s) | Componente Next.js | Prueba |
|---|---|---|---|---|---|---|
| `RF-[NNN]` | `CU-[…]` | `RN-…`, `INV-…` | `tabla_uno` | `POST /api/v1/recurso` | `RecursoForm` | [archivo de prueba] |
