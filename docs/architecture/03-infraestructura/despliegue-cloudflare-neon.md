# Despliegue · GitHub Actions → Cloudflare + Neon

![Despliegue · GitHub Actions → Cloudflare + Neon](despliegue-cloudflare-neon.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`despliegue-cloudflare-neon.drawio`](despliegue-cloudflare-neon.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`despliegue-cloudflare-neon.svg`](despliegue-cloudflare-neon.svg) |
| Imagen (2×) | [`despliegue-cloudflare-neon.png`](../07-exportaciones/despliegue-cloudflare-neon.png) |
| Nivel de abstracción | Despliegue / infraestructura (equivalente a un diagrama de despliegue C4). |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Explicar cómo llega el código a producción: jobs de CI, orden real de publicación de `deploy-cloudflare.mjs`, recursos de Cloudflare por entorno, papel de Neon y tareas manuales del líder.

## Tecnologías representadas

GitHub Actions (`ci.yml`, `deploy-cloudflare.yml`), Wrangler, Cloudflare (Workers, Containers, Workflows, KV, R2, Queues, Analytics Engine, Hyperdrive, Turnstile, DNS / Custom Domains), Neon PostgreSQL.

## Estado de verificación

- **Implementado y verificado (código):** jobs `validate`, `seguridad`, `migraciones`; orden de publicación con Gateway *bootstrap* en el primer despliegue.
- **Configurado, no verificado:** KV, R2 y Queues aprovisionados; Turnstile creado; zona `paipay.org` activa.
- **Planificado / pendiente:** Hyperdrive hacia Neon; valores de Neon en `APP_DATABASE_URL` y `CF_HYPERDRIVE_ID` (hoy apuntan a PlanetScale); reasignar `paipay.org`, ligado a otro Worker; staging omitido por decisión de costo (solo producción).

## Relación con el código

Los pasos 1–6 son, en orden, las llamadas `wrangler deploy` de `deploy-cloudflare.mjs`. Las cajas punteadas son pendientes del runbook.

## Fuentes consultadas

`.github/workflows/ci.yml`, `.github/workflows/deploy-cloudflare.yml`, `scripts/deploy-cloudflare.mjs`, `docs/deployment/cloudflare-staging.md`, ADR-004, ADR-005, CHG-0006.

## Limitaciones y notas

Los nombres de recursos siguen el sufijo `-staging` / `-production` de los `wrangler.jsonc`. No se muestran identificadores de cuenta ni secretos.
