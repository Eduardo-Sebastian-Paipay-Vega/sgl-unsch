# C4 nivel 2 · Contenedores en Cloudflare

![C4 nivel 2 · Contenedores en Cloudflare](c4-n2-contenedores-cloudflare.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`c4-n2-contenedores-cloudflare.drawio`](c4-n2-contenedores-cloudflare.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`c4-n2-contenedores-cloudflare.svg`](c4-n2-contenedores-cloudflare.svg) |
| Imagen (2×) | [`c4-n2-contenedores-cloudflare.png`](../07-exportaciones/c4-n2-contenedores-cloudflare.png) |
| Nivel de abstracción | C4 · Nivel 2 (contenedores). |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Mostrar las unidades desplegables y cómo se comunican en la topología objetivo de ADR-004 (Cloudflare + Neon): web OpenNext, Edge Gateway con enrutamiento *strangler*, seis Workers de dominio, API NestJS en Cloudflare Containers, Workflows, almacenes y la base de datos.

## Tecnologías representadas

Next.js 15 sobre OpenNext; Cloudflare Workers, Durable Objects (`SessionDO`, `LabRoomDO`), KV `CONFIG_KV`, R2 de evidencias, Queues de eventos de dominio, Analytics Engine, Hyperdrive, Workflows y Containers; NestJS 10; Neon PostgreSQL; Redis (opcional, reemplazado por `SessionDO`).

## Estado de verificación

- **Implementado y verificado (código):** enrutamiento por prefijo del Gateway, *fallback* al origen con `X-Strangler-Unhandled: 1`, rutas internas con `X-Edge-Secret`, URL firmadas de R2, WebSocket de laboratorio por `LabRoomDO`, cron de 1 min del Worker de integridad.
- **Configurado, no verificado:** todos los bindings de `wrangler.jsonc`; ningún Worker publicado aún.
- **Planificado:** Hyperdrive (id `REPLACE_WITH_HYPERDRIVE_ID`); disparadores de Workflows (no hay código que los invoque).

## Relación con el código

Cada caja es un `wrangler.jsonc` (o `infra/docker/Dockerfile.api` del Container). Las flechas son Service Bindings, bindings de almacenamiento o llamadas TCP/TLS declaradas en esos archivos.

## Fuentes consultadas

`infra/cloudflare/**/wrangler.jsonc`, `infra/cloudflare/edge-gateway/src/index.ts`, `infra/cloudflare/workers/*/src/index.ts`, `apps/web/cloudflare-worker.ts`, `docs/deployment/cloudflare-staging.md`, ADR-004, CHG-0004/0006, `07-componentes-cloudflare.md`.

## Limitaciones y notas

Neon debe usarse por el **endpoint directo**, nunca `-pooler`: el aislamiento RLS depende de variables de sesión.
