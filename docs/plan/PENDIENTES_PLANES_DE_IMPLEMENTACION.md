# Pendientes sin empezar: planes de implementación y ruta de contexto

**Fecha:** 11-dic-2026 · **Uso:** cada bloque se puede entregar a una sesión nueva. Se le da primero la lista «Contexto a leer» (en ese orden) y luego el plan.
**Regla común a todas las sesiones:** leer `AGENTS.md`; trabajar en `dev`; verificar con `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`; no hacer push directo a `main` (se promueve sola desde `dev`, AGENTS.md §4); no tocar roles, estados ni tablas fuera de lo aprobado.

Fuente de los pendientes: `docs/deployment/produccion-errores-y-mejoras.md`, `docs/plan/PLAN_CARRUSELES_IMAGENES_PORTAL.md`, `docs/plan/PLAN_ASISTENTE_IA_BUSQUEDA.md`.

---

## P1. Asistente y buscador con IA (Cloudflare Workers AI + Vectorize)

**Bloqueado por:** aprobación del líder del CHG-0007 y decisiones D-IA-01 a D-IA-08.
**Contexto a leer:**
1. `.change-management/changes/CHG-0007.md` (alcance, decisiones, rollback)
2. `docs/plan/PLAN_ASISTENTE_IA_BUSQUEDA.md` (partes 1–3 y fases)
3. `docs/plan/FASE0_ASISTENTE_IA_BUSQUEDA.md` (banco de 30 preguntas, comparación Vectorize/AI Search)
4. `docs/fase de rfh/fichas_rf/RF-073.md` y `docs/plan/PLAN_MAESTRO.md` §VI.4–VI.5
5. `docs/architecture/adr/ADR-004-plataforma-cloudflare.md` y `docs/deployment/cloudflare-staging.md`
6. Skills: `cloudflare`, `workers-best-practices`, `security-ciberseguridad-appsec`

**Plan:**
1. F0: líder aprueba CHG-0007; ejecutar el banco de 30 preguntas contra 2–3 modelos; fijar modelo de embeddings y de texto, presupuesto mensual y retención de preguntas.
2. F1: índice Vectorize, AI Gateway, bindings `AI` y `VECTORIZE`, pipeline de indexado y reindexado (Queues/Workflows ya existen).
3. F2: landing (corpus solo público) con `POST /api/v1/public/asistente`, Turnstile y rate limit.
4. F3: búsqueda global con filtro por permisos y revalidación en PostgreSQL.
5. F4: asistente técnico con citas de fuente y respuesta «No encuentro información» si no hay fragmentos.
6. F5: evaluación, pruebas de inyección de instrucciones y fuga entre facultades, manual de usuario.
**Antes de empezar:** el corpus de Base de Conocimientos de producción está vacío; alguien debe cargarlo (D-IA-08).

---

## P2. Carruseles F5: verificación y salida a producción

> **Estado (11-dic-2026):** pasos 1–4 hechos en local (resultado y defectos corregidos en `PLAN_CARRUSELES_IMAGENES_PORTAL.md` §9). Falta: probar con R2 real en staging, integrar en `dev` → `main` por orden del líder.

**Contexto a leer:** `docs/plan/PLAN_CARRUSELES_IMAGENES_PORTAL.md` §6–§8; código en `apps/web/src/modules/landing/`, `apps/web/src/modules/analytics/landing-media/`, `apps/api/src/modules/analytics/landing-media/`; skills `primereact-guardian`, `web-perf`.
**Plan:**
1. Con la API local (ver memoria de Redis en WSL), abrir el portal y la pantalla ADMIN a 360, 768 y 1280 px; subir, reemplazar, reordenar y eliminar imágenes reales.
2. Comprobar conflicto 412 con dos sesiones de administrador.
3. Lighthouse móvil del landing con varias imágenes (LCP, CLS, TBT).
4. Decidir si el hero necesita botón de pausa (WCAG 2.2.2).
5. `pnpm build` en copia aislada; integrar en `dev` y luego `main` por orden del líder.

## P3. Carruseles: limpieza posterior (A6 y retiro de v1)

> **Estado (11-dic-2026):** A6 queda como propuesta (§9.2 del plan, sin implementar; espera decisión del líder). Patrón andino y logo se quedan como **slots fijos** (decisión en §9.4): endpoints por slot restringidos a ellos y con tipos `LandingMediaFixedSlotId`. `LANDING_MEDIA_SLOT_IDS` y el manifiesto v1 siguen como lectura de compatibilidad (`@deprecated`) hasta confirmar que `manifest.json` de producción ya es v2 (§9.3, §9.4); es lo único que falta del punto 2.

**Contexto:** mismo plan, §3, §4 (A6) y §8; `packages/contracts/src/analytics/landing-media-collections.ts`.
**Plan:**
1. Líder decide si se purgan objetos huérfanos de R2 (A6). Si sí: Cron del Worker que borra objetos sin referencia en el manifiesto con más de N días.
2. Mover el patrón andino y el logo a la API de colecciones o dejar slots fijos; después retirar endpoints por slot, `LANDING_MEDIA_SLOT_IDS` y `LandingMediaManifest` v1. Regenerar `routes-map.json` y `matriz-rol-operacion.md` y correr `node scripts/requirements/check-matriz.mjs`.

---

## P4. Seguridad de producción que solo puede hacer una persona

**Contexto:** `docs/deployment/produccion-errores-y-mejoras.md` §2, `docs/deployment/cloudflare-seguridad-borde.md`, `infra/cloudflare/security/waf-rate-limiting.json`.
**Plan (en este orden):**
1. S-01: nueva `ADMIN_INICIAL_PASSWORD` en `.env.production` y `node --env-file=.env.production scripts/create-admin.mjs`.
2. S-02 y S-03: `ALTER ROLE sgl_app PASSWORD '<aleatoria>'`; actualizar Hyperdrive `sgl-unsch-db-production-neon` y el secreto `APP_DATABASE_URL` con la URL directa (sin `-pooler`).
3. S-04 y S-05: aplicar las reglas WAF y de Rate Limiting primero en modo Log, luego en bloqueo.
4. S-06: SSL Full (strict), Always Use HTTPS, HSTS gradual.
5. S-07 y S-08: decidir sobre el Worker `paipay` antiguo y el token del environment `staging`.
6. Desplegar para que T-01 (diagnóstico del Container) tenga efecto.

## P5. Riesgos técnicos abiertos

**Contexto:** `docs/deployment/produccion-errores-y-mejoras.md` §3; `apps/api/src/.../session-store.service.ts`; `infra/cloudflare/api-container/`.
**Plan:**
- T-03: 🟡 hecho en código, sin desplegar: Service Binding `EDGE_GATEWAY` + intercepción de `session-do.internal` en el Container (`infra/cloudflare/api-container/src/`), binding añadido por `scripts/deploy-cloudflare.mjs` cuando el Gateway existe. Falta desplegar y verificar login/`/health/ready`.
- T-04 y T-05: 🟡 instrumentación lista en código (`scripts/medir-latencia.mjs`, `GET /api/v1/health/metrics` con `APP_METRICS_TOKEN`); falta desplegar y medir (método en `produccion-errores-y-mejoras.md` §3.1) con usuarios reales antes de subir el Container a `standard` o cambiar el plan de Neon.
- T-06: 🟡 revisado en código (inventario móvil e Insumos con error de laboratorios corregidos, con prueba); confirmar con datos reales. Pantallas a revisar que dependen de seleccionar laboratorio (patrón `enabled: !!labId`) con datos reales.
- T-08: 🟡 workflow `empaquetar-opennext.yml` y `scripts/empaquetar-opennext-wsl.sh` listos; falta ejecutarlos una vez (CI o WSL).

## P6. Datos y puesta en marcha piloto

**Contexto:** `docs/deployment/produccion-errores-y-mejoras.md` §4; `database/seeds/`; RF de Importar Lote en M2.
**Plan:** registrar facultades y laboratorios; importar activos con *Importar Lote*; crear usuarios RESPONSABLE_FACULTAD, RESPONSABLE_LAB y TECNICO del piloto; cargar artículos de conocimiento (necesario también para P1).

## P7. Mejoras Cloudflare (C-01 a C-06)

**Contexto:** `docs/deployment/produccion-errores-y-mejoras.md` §5, ADR-004, skills `cloudflare-email-service`, `cloudflare-one`, `web-perf`. Cada una necesita su CHG si cambia el alcance.
| Id | Plan mínimo |
|---|---|
| C-01 Email Service | Recuperación de contraseña y avisos de garantías, calibraciones y stock; plantillas y cola en Queues |
| C-02 Browser Rendering | PDF de evidencias SUNEDU/ICACIT y reportes desde un Worker |
| C-03 Access | Proteger administración y futuro staging |
| C-05 Images | Optimizar fotos de activos y del landing en el borde |
| C-06 Web Analytics | Métricas del portal sin cookies |

## P8. Rendimiento del portal (resto)

**Contexto:** `docs/plan/PLAN_OPTIMIZACION_RENDIMIENTO.md`. Hay un agente trabajando F2.4; lo que quede tras su reporte se retoma aquí, más la medición con Lighthouse en producción: 🟡 `scripts/lighthouse-movil.mjs` (5 corridas, versión fija, mediana LCP/CLS/TBT) y tamaño del bundle en `empaquetar-opennext.yml`; falta ejecutarlos contra `paipay.org`.

## P9. «Matrículas»

No hay ningún pendiente escrito con ese nombre. Posible relación: módulo M6 Gestión Académica de Laboratorios (`apps/api/src/modules/academic`, fichas RF de M6 en `docs/fase de rfh/fichas_rf/`). **Falta que el usuario aclare a qué se refería** antes de planificar.
