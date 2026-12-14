# Topología de Despliegue Cloudflare + Neon y Pipeline CI/CD

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** Infraestructura y Despliegue  
**Audiencia:** DevSecOps, SRE, Tech Leads, Líder de Proyecto  
**Artefactos:** [`despliegue-cloudflare-neon.drawio`](despliegue-cloudflare-neon.drawio) · [`despliegue-cloudflare-neon.svg`](despliegue-cloudflare-neon.svg) · [`despliegue-cloudflare-neon.png`](../07-exportaciones/despliegue-cloudflare-neon.png)

## 1. Flujo GitFlow Ligero y Compuertas

1. **Integración Continua (`ci.yml` en `dev`):** ejecuta `validate` (`pnpm lint`, `typecheck`, `check:requirements`, `check:parity`, `test`, `test:cloudflare`, `test:piloto`, `build`), `seguridad` y `migraciones`.
2. **Promoción Automática (`promover-main`):** si `dev` pasa la suite completa, avanza `main` por *fast-forward* sin intervención humana; el push directo a `main` está prohibido.
3. **Interruptor de Producción (`DESPLIEGUE_HABILITADO`):** `deploy-cloudflare.yml` permanece apagado en producción hasta completar los hitos operativos `H-1..H-10` (`PLAN_CIERRE_PENDIENTES.md`).

## 2. Orden Secuencial de Publicación (`scripts/deploy-cloudflare.mjs`)

1. `sgl-unsch-api-container` (con Service Binding `EDGE_GATEWAY` cuando el Gateway ya existe + cron calentamiento `*/10`).
2. `sgl-unsch-edge-gateway` en modo *bootstrap*.
3. `notifications-worker` (Email Service + digest `0 13 * * *`) y `evidence-pdf-worker` (Browser Rendering + R2).
4. Los 6 Workers de dominio (`identity`, `assets`, `support`, `analytics`, `academic`, `integrity` cron `*/1`) y `sgl-unsch-workflows`.
5. `sgl-unsch-edge-gateway` final con los **8 Service Bindings** activos y secretos cargados.
6. `sgl-unsch-web` (`@opennextjs/cloudflare`) + Custom Domains (`*.sgl-unsch.edu.pe`).
7. Ejecución de migraciones SQL `001–009` en Neon (`us-east-1`) y *smoke tests* de liveness/readiness.
