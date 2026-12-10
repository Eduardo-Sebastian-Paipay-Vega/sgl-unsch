# ADR-004: Plataforma de despliegue 100 % Cloudflare

**Estado:** ACEPTADO para staging el 10-dic-2026 por el líder del proyecto (CHG-0004). La adopción en producción requiere un ADR o una revisión posterior con evidencias de staging.
**Fecha:** 10 de diciembre de 2026
**Decisores:** Líder de proyecto y arquitectura (aprueba) · Agente (redacta)
**Modifica:** ADR-002 §1 y §3.3 (despliegue Docker Compose en servidores OTIC y Redis como dependencia de *readiness*), `AGENTS.md` §11.2 y el alcance de CHG-0003 («Next.js y NestJS permanecen en origen»).
**No modifica:** ADR-002 en estilo (monolito modular + Workers de dominio por extracción progresiva), ADR-003 (Kysely + SQL), el esquema `database/migrations/` ni los contratos de `packages/contracts`.

---

## 1. Contexto

- CHG-0003 dejó un staging híbrido: Workers en Cloudflare y Next.js, NestJS, PostgreSQL y Redis en un origen privado de OTIC.
- No existe un origen de staging en OTIC ni una base PostgreSQL de staging. El líder del proyecto decidió que todo el sistema se aplique en Cloudflare.
- Restricciones técnicas comprobadas:
  - El esquema usa funciones de PostgreSQL (RLS con `FORCE ROW LEVEL SECURITY`, `uuid-ossp`, `pgcrypto`, JSONB, triggers append-only). Cloudflare D1 (SQLite) no las ofrece.
  - Cloudflare permite crear bases **PlanetScale Postgres** desde su panel, facturadas en la cuenta de Cloudflare, y conectarlas a Workers mediante Hyperdrive ([documentación](https://developers.cloudflare.com/hyperdrive/planetscale/)).
  - NestJS es un servidor Node de larga duración; no se ejecuta tal cual como Worker. Cloudflare Containers sí ejecuta imágenes de contenedor detrás de un Worker.
  - Next.js se despliega en Workers con el adaptador OpenNext (`@opennextjs/cloudflare`).

## 2. Decisión

| Capa | Antes (CHG-0003) | Ahora (CHG-0004) |
| :--- | :--- | :--- |
| Base de datos | PostgreSQL 16 en OTIC | **PlanetScale Postgres creado desde el panel de Cloudflare**, accedido por Hyperdrive. Un proyecto/rama exclusivo de staging. |
| Workers de dominio, Gateway, Workflows | Cloudflare | Cloudflare (sin cambios) |
| Frontend Next.js | Origen OTIC | **Worker con OpenNext** (`sgl-unsch-web-worker-staging`). |
| API NestJS | Origen OTIC | **Cloudflare Containers** detrás de un Worker, como destino del *fallback* del Gateway mientras las rutas no estén extraídas a Workers. |
| Redis | Origen OTIC | **Pendiente (decisión D-CF-01).** Opciones: Redis en contenedor efímero para staging, o sustituir revocación de sesiones/límite de peticiones/colas por `SessionDO`, KV y Queues ya existentes. |
| Archivos | R2 | R2 (sin cambios) |

Orden de implementación: (1) base de datos y Hyperdrive, (2) despliegue de Gateway, Workers de dominio y Workflows, (3) API NestJS en Containers, (4) frontend OpenNext, (5) pruebas E2E/k6 en staging.

## 3. Consecuencias

- **Positivas:** un solo proveedor y una sola factura; no hace falta conectividad privada (Tunnel) hacia OTIC; Hyperdrive reutiliza el código ya probado.
- **Negativas / riesgos:**
  - Coste recurrente de la base gestionada y de Containers; la creación de la base la autoriza y paga el líder en el panel de Cloudflare.
  - Datos institucionales fuera de los servidores de la UNSCH: para producción debe validarse con OTIC y la normativa aplicable de protección de datos personales. En staging solo se usan datos sintéticos.
  - Compatibilidad de extensiones (`uuid-ossp`, `pgcrypto`) y de `FORCE ROW LEVEL SECURITY` en PlanetScale Postgres: verificar al aplicar `001–008`.
  - El rol de conexión de la aplicación no debe ser superusuario ni tener `BYPASSRLS`.
  - Containers tiene arranque en frío y disco efímero: NestJS no debe guardar estado local.
- **Reversión:** volver al esquema híbrido de CHG-0003 cambiando `ORIGIN_API_URL`/`ORIGIN_WEB_URL` y la configuración Hyperdrive; el código de Workers no cambia.

## 4. Decisiones abiertas

- **D-CF-01:** sustituto de Redis (ver tabla).
- **D-CF-02:** región de la base (más cercana a Perú disponible en PlanetScale) y plan/tamaño de staging.
- **D-CF-03:** ¿la producción seguirá este ADR o volverá a OTIC? Se decide con evidencias de staging y la respuesta de OTIC a D-12.
