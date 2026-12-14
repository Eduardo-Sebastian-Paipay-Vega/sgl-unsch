# ADR-004: Plataforma de despliegue 100 % Cloudflare

**Estado:** ACEPTADO para staging el 10-dic-2026 por el líder del proyecto (CHG-0004), con base de datos sustituida por Neon mediante CHG-0006 el 10-dic-2026. El mismo día el líder extendió Neon a producción (`paipay.org`) en lugar de PlanetScale; el resto de la topología de producción sigue en D-CF-03.
**Fecha:** 10 de diciembre de 2026
**Decisores:** Líder de proyecto y arquitectura (aprueba) · Agente (redacta)
**Modifica:** ADR-002 §1 y §3.3 (despliegue Docker Compose en servidores OTIC y Redis como dependencia de *readiness*), `AGENTS.md` §11.2 y el alcance de CHG-0003 («Next.js y NestJS permanecen en origen»).  
**Complementado por:** [`ADR-006`](ADR-006-arquitectura-multi-modular-workers-dominio.md) (`CHG-0012`, 13-dic-2026), que establece la **arquitectura multi-modular distribuida en Workers de dominio** como destino final y define el cierre de `D-CF-01` mediante `D-MIG-04` en [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](../cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md).  
**No modifica:** ADR-003 (Kysely + SQL), el esquema `database/migrations/` ni los contratos de `packages/contracts`.

---

## 1. Contexto

- CHG-0003 dejó un staging híbrido: Workers en Cloudflare y Next.js, NestJS, PostgreSQL y Redis en un origen privado de OTIC.
- No existe un origen de staging en OTIC ni una base PostgreSQL de staging. El líder del proyecto decidió que todo el sistema se aplique en Cloudflare.
- Restricciones técnicas comprobadas:
  - El esquema usa funciones de PostgreSQL (RLS con `FORCE ROW LEVEL SECURITY`, `uuid-ossp`, `pgcrypto`, JSONB, triggers append-only). Cloudflare D1 (SQLite) no las ofrece.
  - El líder ya creó el proyecto Neon PostgreSQL y confirmó que staging debe usarlo. Cloudflare Hyperdrive admite Neon y conecta los Workers de dominio y Workflows a esa base ([documentación de Neon + Hyperdrive](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/)).
  - NestJS es un servidor Node de larga duración; no se ejecuta tal cual como Worker. Cloudflare Containers sí ejecuta imágenes de contenedor detrás de un Worker.
  - Next.js se despliega en Workers con el adaptador OpenNext (`@opennextjs/cloudflare`).
  - Nota de compatibilidad añadida en revisión técnica 10-dic-2026: Hyperdrive enlaza Workers con PostgreSQL, y Cloudflare documenta compatibilidad con Neon. El proceso NestJS Linux dentro de Containers no recibe ese binding como socket PostgreSQL; el controlador Container actual se conecta con `DATABASE_URL` directamente al origen Neon (TLS requerido). D1 no es sustituto porque implementa SQLite, incompatible con el esquema PostgreSQL/RLS actual.

## 2. Decisión

| Capa | Antes (CHG-0003) | Ahora (CHG-0004) |
| :--- | :--- | :--- |
| Base de datos | PostgreSQL 16 en OTIC | **Neon PostgreSQL** (staging y producción, ramas/bases separadas). Workers/Workflows acceden por Hyperdrive; NestJS en Container usa `DATABASE_URL` al endpoint **directo** de Neon (sin `-pooler`, porque `TenantAwareDriver` fija el tenant RLS a nivel de sesión). No usar PlanetScale. |
| Workers de dominio, Gateway, Workflows | Cloudflare | Cloudflare (sin cambios) |
| Frontend Next.js | Origen OTIC | **Worker con OpenNext** (`sgl-unsch-web-worker-staging`). |
| API NestJS | Origen OTIC | **Cloudflare Containers** detrás de un Worker, como destino del *fallback* del Gateway mientras las rutas no estén extraídas a Workers. |
| Redis | Origen OTIC | **Pendiente (decisión D-CF-01).** Opciones: Redis en contenedor efímero para staging, o sustituir revocación de sesiones/límite de peticiones/colas por `SessionDO`, KV y Queues ya existentes. |
| Archivos | R2 | R2 (sin cambios) |

Orden de implementación: (1) base de datos y Hyperdrive, (2) despliegue de Gateway, Workers de dominio y Workflows, (3) API NestJS en Containers, (4) frontend OpenNext, (5) pruebas E2E/k6 en staging.

## 3. Consecuencias

- **Positivas:** no hace falta conectividad privada (Tunnel) hacia OTIC; se reutiliza el proyecto Neon ya creado; Hyperdrive conserva el acceso PostgreSQL de Workers y Workflows.
- **Negativas / riesgos:**
  - Coste recurrente de la base gestionada y de Containers; la creación de la base la autoriza y paga el líder en el panel de Cloudflare.
  - Datos institucionales fuera de los servidores de la UNSCH: para producción debe validarse con OTIC y la normativa aplicable de protección de datos personales. En staging solo se usan datos sintéticos.
  - Se usan dos proveedores (Cloudflare + Neon), con latencia/egress y disponibilidad externa que medir. Verificar en Neon extensiones (`uuid-ossp`, `pgcrypto`), `FORCE ROW LEVEL SECURITY` y migraciones `001–008` antes de declarar staging operativo.
  - El rol de conexión de la aplicación no debe ser superusuario ni tener `BYPASSRLS`.
  - Containers tiene arranque en frío y disco efímero: NestJS no debe guardar estado local.
- **Reversión:** volver al esquema híbrido de CHG-0003 cambiando `ORIGIN_API_URL`/`ORIGIN_WEB_URL` y la configuración Hyperdrive; el código de Workers no cambia.

## 3.1 Adenda CHG-0008 (PROPOSED, 11-dic-2026)

Se añaden dos servicios de plataforma sin cambiar la decisión: **Cloudflare Email Service** (binding `send_email`, Worker `notifications` con cola propia) y **Browser Rendering** (binding `BROWSER`, Worker `evidence-pdf`). Requieren plan Workers Paid y aprobación del líder; ver `.change-management/changes/CHG-0008.md`.

## 4. Decisiones abiertas

- **D-CF-01:** sustituto de Redis (ver tabla). Ruta de cierre definida en [`ADR-006`](ADR-006-arquitectura-multi-modular-workers-dominio.md) (`D-MIG-04`: `SessionDO`, `idempotencia_operaciones` en PostgreSQL/DO, Workers KV TTL ≤ 60 s solo para catálogos y WAF Rate Limiting).
- **D-CF-02:** rama/región y plan Neon para staging y producción (el proyecto ya fue creado por el líder; confirmar región y límites desde el panel sin exponer la cadena de conexión).
- **D-CF-03:** ¿la producción seguirá este ADR o volverá a OTIC? Se decide con evidencias de staging y la respuesta de OTIC a D-12.
