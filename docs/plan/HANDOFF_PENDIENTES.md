# Handoff de pendientes — SGL-UNSCH (2026-12-11)

Documento para retomar el trabajo en **otra sesión / otra cuenta de Claude**. Complementa a [`PENDIENTES_PLANES_DE_IMPLEMENTACION.md`](PENDIENTES_PLANES_DE_IMPLEMENTACION.md) (planes P1–P9 con la lista de archivos de contexto de cada uno).

## 0. Cómo arrancar la nueva sesión

1. Leer `AGENTS.md` y `docs/plan/PLAN_MAESTRO.md` (secciones VI y VI.4).
2. Leer este archivo y luego el plan del pendiente elegido en `PENDIENTES_PLANES_DE_IMPLEMENTACION.md`.
3. Trabajar en `dev`. Desde el 12-dic-2026 `main` es espejo de `dev`: el job `promover-main` del CI la avanza sola tras un push a `dev` en verde (AGENTS.md §4). Nunca push directo a `main`.
4. Antes de integrar: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (desde la raíz) y `node scripts/requirements/check-matriz.mjs` si se tocó documentación de requisitos.

### Trampas conocidas del entorno (Windows)
- `next build` choca con un `next dev` en marcha: compilar una copia aislada o detener el dev server.
- Si `pnpm install` falla con `database disk image is malformed`, el store está corrupto: renombrar `C:\Users\HP\AppData\Local\pnpm\store\v11\index.db` (no borrar).
- Mucho de `apps/web` está **sin versionar**: antes de borrar nada, `git ls-files`.
- La API local necesita Redis con contraseña en WSL (puerto 6380) vía el lanzador `api-dev`.
- `routes-map.json` está normalizado a mano a `/api/v1`; re-ejecutar el extractor con `--merge` reintroduce rutas crudas.
- Pruebas web inestables bajo carga (`AppSidebar`, `LandingMediaScreen` «muestra la portada…`): fallan por timeout en la corrida completa y pasan solas.
- gitleaks revisa todo el historial (`.gitleaks.toml`); un token ficticio en pruebas necesita allowlist.
- Quedan sin versionar a propósito: `.agents/`, `.claude/`, `.cursor/`, `dump.rdb`, `docs/architecture/README.md`.

## 1. Estado actual (ya en `main`)

PR #32 a #36 integrados: carruseles F3/F4 de la landing, rendimiento F2.4, endurecimiento de producción en código (T-01 parcial, T-02, T-03, T-06, T-07), propuesta WAF (no aplicada), CHG-0007 y CHG-0008 (ambos **PROPOSED**), Workers `notifications` y `evidence-pdf`, migración `009`, recuperación de contraseña (API + pantallas), prevalidación por fila de Importar Lote (RF-041, 422 con detalle) y `LOTE_EXPIRADO` 422 (RF-041 EX-02, PR #36).

Ramas locales ya fusionadas en `dev` (se pueden descartar): `claude/carruseles-f5-894d42`, `claude/riesgos-tecnicos-7d67ed`, `claude/cloudflare-email-pdf-57e540`, `claude/datos-piloto-c27205`.

## 2. Acciones que solo puede hacer el responsable (humano)

| # | Acción | Detalle |
| :-- | :-- | :-- |
| H-1 | Aprobar **CHG-0007** (asistente IA / búsqueda) | `.change-management/changes/CHG-0007.md`, plan en `docs/plan/FASE0_ASISTENTE_IA_BUSQUEDA.md`. Decidir D-IA-01..08. |
| H-2 | Aprobar **CHG-0008** (correo + PDF + recuperación de contraseña) | `.change-management/changes/CHG-0008.md`. |
| H-3 | Rotar S-01 | Contraseña inicial del admin expuesta. |
| H-4 | Rotar S-02 | Contraseña del rol Neon `sgl_app`. |
| H-5 | S-03 | Guardar la URL **directa** de Neon (sin `-pooler`; el pooler rompe RLS por sesión). |
| H-6 | Aplicar en Cloudflare | Reglas WAF/rate limit (`infra/cloudflare/security/waf-rate-limiting.json`, guía `docs/deployment/cloudflare-seguridad-borde.md`), HSTS y SSL «Full (strict)». |
| H-7 | Activar dominio de envío `paipay.org` en Cloudflare Email Service | Prerrequisito de CHG-0008. |
| H-8 | Crear colas y desplegar en este orden | `notifications` → `evidence-pdf` → `edge-gateway` → `workflows` → API. |
| H-9 | Variables | `NOTIFICATIONS_INGEST_URL`, `PASSWORD_RESET_BASE_URL=https://paipay.org/restablecer-contrasena`, `EDGE_INTERNAL_SECRET`. |
| H-10 | Aplicar migración `database/migrations/009_recuperacion_contrasena.sql` en Neon | Aún no aplicada en ninguna base. |

## 3. Pendientes de implementación (para una sesión de código)

> **Actualizado el 12-dic-2026:** el orden de trabajo vigente está en [`PLAN_CIERRE_PENDIENTES.md`](PLAN_CIERRE_PENDIENTES.md). P3, P5, P6, P7 y P8 avanzaron en esa fecha; la lista siguiente queda como antecedente.

Prioridad sugerida de arriba abajo. Cada uno tiene su plan detallado en `PENDIENTES_PLANES_DE_IMPLEMENTACION.md`.

1. **P1 — Asistente IA y búsqueda con Cloudflare** (Workers AI + Vectorize, RAG). **Bloqueado** por H-1 y por el corpus de conocimiento vacío (hay un borrador en `docs/deployment/base-conocimientos-piloto.md`).
2. **P2 — Carruseles F5** (resto de la landing): ver plan P2.
3. **P3 — Limpieza**: retirar endpoints del manifiesto v1 y de *slots* cuando el `manifest.json` de producción sea v2; decidir la purga de huérfanos en R2 (A6).
4. **P5 — Riesgos técnicos** T-04, T-05 y T-08: solo documentados, falta implementar.
5. **P6 — Datos piloto** D-01/D-02: carga real con `scripts/cargar-piloto.mjs` (**`--apply` nunca probado**; empezar en seco) y `scripts/validar-activos-csv.mjs`; guía en `docs/deployment/carga-inicial-piloto.md`.
6. **P7 — Mejoras Cloudflare** C-03, C-05, C-06 (C-01, C-02, C-04 ya tratadas).
7. **P8 — Rendimiento**: medir TBT con Lighthouse tras el despliegue (no verificado).
8. **P9 — «Matrículas»**: el usuario lo mencionó, nunca se aclaró. Probablemente M6 Gestión Académica. **Preguntar antes de actuar.**
9. **Registro de cambios**: `changes.json` inconsistente para CHG-0006 («Render + Neon»/PROPOSED) frente a `CHG-0006.md` («Adoptar Neon»/APPROVED). Corregir el registro.

## 4. Verificaciones que quedaron pendientes (no probadas)

- Envío real de correo y generación real de PDF.
- R2 y `edge-gateway` reales; T-03 en Cloudflare real.
- Flujo completo en navegador de Importar Lote con un CSV defectuoso (prevalidación por fila y `LOTE_EXPIRADO`).
- Despliegue a producción tras los merges (los jobs de deploy salieron «skipping» en los PR).
- Turnstile en local muestra «Verificación de seguridad no configurada» (igual que el login): para probar recuperación de contraseña de punta a punta hace falta configurarlo.

## 5. Contratos y decisiones útiles para no re-derivar

- **RF-041**: prevalidación sin mutación; hash de lote vigente 15 min; confirmación atómica (todo o nada) e idempotente (RN-ACT-61); revalida colisiones al confirmar (RN-ACT-62). Errores por fila → 422 `IMPORT_ROW_ERRORS` con `errores[{fila, columna, codigo, mensaje}]` y `totalFilas` (la fila 1 es el encabezado). Lote vencido o inexistente → 422 `LOTE_EXPIRADO` (conflicto C-07 cerrado en RF-041 v2.2; manda sobre la especificación de pantalla que decía 410).
- **Recuperación de contraseña (RF-001 / CHG-0008)**: `POST /api/v1/auth/recuperar-contrasena` (202, misma respuesta exista o no la cuenta, Turnstile acción `password-reset`, 5/min); `POST /api/v1/auth/restablecer-contrasena` (204, token 20–100 `[A-Za-z0-9_-]`, contraseña 10–128, cierra todas las sesiones, error `RESET_TOKEN_INVALID` 400). El enlace del correo lleva el token en el **fragmento** (`#token=`), no en la query.
- **Roles**: catálogo cerrado de 6 (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`). No inventar roles ni estados fuera de `docs/requirements/modelos-estado.md`.
- **UI**: PrimeReact 10.9.9 bajo el protocolo `primereact-guardian` (G0–G6) y tokens de `docs/design/IDENTIDAD_VISUAL.md`.
- **Plataforma**: Cloudflare + Neon (ADR-004); NestJS en Cloudflare Containers con `DATABASE_URL` al endpoint directo de Neon.
