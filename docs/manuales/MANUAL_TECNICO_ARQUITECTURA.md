# Manual Técnico de Arquitectura — SGL-UNSCH (`F5-08`)

- **Repositorio:** `sgl-unsch` (rama de integración activa: `dev`; producción blindada: `main`)
- **Stack:** Monorepo `pnpm` (`packages/contracts`, `apps/api` NestJS 10, `apps/web` Next.js 15 + React 19 + PrimeReact 10.9.9, `infra/cloudflare` Workers + Durable Objects + Hyperdrive + R2 + Queues, PostgreSQL 16 + Redis 7)

---

## 1. Estructura Modular (Feature-First)

| Módulo | Dominio | Backend (`apps/api/src/modules/`) | Frontend (`apps/web/src/modules/`) | Worker Cloudflare (`infra/cloudflare/workers/`) |
|---|---|---|---|---|
| **M1** | Identidad, Seguridad y Organización | `identity` | `identity` | `identity` |
| **M2** | Inventario y Activos TI | `assets` | `assets` | `assets` |
| **M3** | Soporte, Mantenimiento, Metrología y SST | `support` | `support` | `support` |
| **M4** | Analítica, Reportes, Calidad e IoT | `analytics` | `analytics` | `analytics` |
| **M5** | Auditoría WORM, Integridad y Salud | `integrity`, `health` | *(transversal)* | `integrity` |
| **M6** | Gestión Académica e Investigación | `academic` | `academic` | `academic` |

---

## 2. Persistencia, RLS Multi-Tenant y Outbox
- **Migraciones SQL (`database/migrations/`):** `001` a `007` (`63` tablas con `tenant_id` y políticas Row-Level Security).
- **Aislamiento obligatorio:** Toda operación transaccional en NestJS usa `dbService.withTenant(tenantId, ...)` y en Workers usa `withHyperdriveTenantTx(pool, tenantId, ...)` ejecutando `SET LOCAL app.tenant_id`.
- **Consistencia de eventos:** Toda mutación de estado sobre `activos` incrementa `version` (`INV-ACT-07`) y registra en la misma transacción `eventos_dominio`, `auditoria_eventos` y `outbox_despacho`.

---

## 3. Contratos, Estados Canónicos y Errores
- **Contratos compartidos:** Todos los DTOs, enums e interfaces transversales viven en `packages/contracts/src/`.
- **Estados canónicos:** Definidos en [`docs/requirements/modelos-estado.md`](../requirements/modelos-estado.md) (activo en 3 ejes: `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`; incidencia: `REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA | CANCELADA`).
- **Errores HTTP:** Estándar RFC 9457 (`application/problem+json`) con `correlationId` (`X-Correlation-Id`).

---

## 4. Comandos de Verificación del Monorepo
```bash
pnpm typecheck
pnpm build
pnpm lint
pnpm check:requirements
pnpm qa:f5
pnpm test
```
