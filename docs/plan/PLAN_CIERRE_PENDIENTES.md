# Plan de implementación para cerrar los pendientes — SGL-UNSCH (12-dic-2026)

Sustituye la lista de §3 de [`HANDOFF_PENDIENTES.md`](HANDOFF_PENDIENTES.md) como orden de trabajo. Los planes detallados por pendiente siguen en [`PENDIENTES_PLANES_DE_IMPLEMENTACION.md`](PENDIENTES_PLANES_DE_IMPLEMENTACION.md).

**Política de ramas desde hoy (AGENTS.md §4):** se sube a `dev`; si el CI pasa, el job `promover-main` avanza `main` al mismo commit y despliega producción. Nadie hace push directo a `main`.

## 0. Estado al 12-dic-2026

Integrado en `dev` hoy:

| Pendiente | Qué quedó | Qué falta |
| :-- | :-- | :-- |
| Registro de cambios | CHG-0006 alineado (Neon, APPROVED); CHG-0008 registrado (PROPOSED) | — |
| P3 carruseles | Patrón andino y logo como slots fijos tipados; v1 marcado `@deprecated` | Retirar v1 cuando producción sea `version: 2`; decidir purga A6 |
| P5 riesgos | `GET /api/v1/health/metrics` (404 sin `X-Metrics-Token`), `scripts/medir-latencia.mjs`, T-06 en Insumos, OpenNext en Linux (`empaquetar-opennext.yml`, `scripts/empaquetar-opennext-wsl.sh`) | Medir T-04/T-05 con usuarios reales; secreto `APP_METRICS_TOKEN` |
| P6 piloto | Pruebas del cargador (`pnpm test:piloto`), validador CSV alineado con RF-041, CSV de ejemplo, semilla de 13 artículos en `BORRADOR` | Revisión y aprobación de los artículos; carga real |
| P7 Cloudflare | CHG-0009 (Access), CHG-0010 (Images), CHG-0011 (Web Analytics) PROPOSED; código apagado por defecto | Aprobación y configuración en Cloudflare |
| P8 rendimiento | `scripts/lighthouse-movil.mjs` | Medir en producción |
| CI | Promoción automática `dev → main` | Observar el primer run |

## Fase A — Integración (agente, hoy)

1. Verificación local: `pnpm lint`, `pnpm typecheck`, `pnpm test` (repetir solas las pruebas inestables `LandingMediaScreen` y `AppSidebar`), `pnpm test:piloto`, `node scripts/requirements/check-matriz.mjs`, `pnpm build`.
2. Push de `dev`. Como el workflow nuevo aún no está en GitHub, la primera vez `main` se iguala con un PR `dev → main`; después la promoción es automática.
3. Revisar el run del CI en GitHub: `validate`, `seguridad`, `migraciones`, `promover-main` y `desplegar-*` (este último se omite con aviso mientras el environment no tenga `CLOUDFLARE_API_TOKEN`).

**Hecho cuando:** `origin/main` y `origin/dev` apuntan al mismo commit y el CI está en verde.

## Fase B — Acciones del responsable (en este orden)

Cada paso desbloquea los siguientes; no se puede delegar a un agente porque usa credenciales o decide alcance.

| Orden | Acción | Desbloquea |
| :-- | :-- | :-- |
| B-1 | Rotar S-01 (admin), S-02 (`sgl_app`) y guardar S-03 (URL **directa** de Neon, sin `-pooler`) | Despliegue seguro |
| B-2 | Aplicar la migración `009_recuperacion_contrasena.sql` en Neon | Recuperación de contraseña |
| B-3 | En el environment `production`: secreto `APP_METRICS_TOKEN` (≥ 24 caracteres) y variables `APP_NOTIFICATIONS_INGEST_URL=https://api.paipay.org/internal/notifications/ingest` y `APP_PASSWORD_RESET_BASE_URL=https://paipay.org/restablecer-contrasena` (el despliegue las pasa a la API). `CLOUDFLARE_API_TOKEN` y `EDGE_INTERNAL_SECRET` ya existen | Despliegue automático, métricas y recuperación de contraseña |
| B-4 | Aprobar CHG-0008 y activar el dominio de envío `paipay.org` en Email Service | Correo real |
| B-5 | Crear colas y desplegar en orden: `notifications` → `evidence-pdf` → `edge-gateway` → `workflows` → API. Después, encender el despliegue automático: variable `DESPLIEGUE_HABILITADO=true` en el environment `production` (hoy apagado; sin ella CI omite el despliegue con un aviso) | Verificaciones de la Fase D y despliegue automático |
| B-6 | WAF y rate limit (primero en modo Log), SSL Full (strict), HSTS gradual | Endurecimiento de producción |
| B-7 | Aprobar o rechazar CHG-0007 y decidir D-IA-01..08 | P1 |
| B-8 | Aprobar CHG-0009/0010/0011; crear organización Zero Trust e IdP, sitio de Web Analytics y activar Image Transformations; confirmar con OTIC la Ley 29733 | C-03, C-05, C-06 |
| B-9 | Un técnico de nivel superior revisa los 13 artículos y los marca `APROBADO` con revisor y fecha | Corpus de P1 y carga de conocimiento |
| B-10 | Decidir la purga de huérfanos en R2 (A6) | Cron de purga |
| B-11 | Aclarar qué significa «matrículas» (P9) | P9 |

## Fase C — Código que se habilita después de la Fase B

| Paso | Requiere | Trabajo |
| :-- | :-- | :-- |
| C-1 | B-7, B-9 | P1 por fases F1–F5 de `PLAN_ASISTENTE_IA_BUSQUEDA.md` (Vectorize, AI Gateway, `POST /api/v1/public/asistente`, búsqueda con filtro por permisos, evaluación de inyección) |
| C-2 | B-8 | Conectar `cdnImageUrl` a las imágenes del landing y de activos; añadir CSP con `static.cloudflareinsights.com` si se activa Web Analytics; aplicar `infra/cloudflare/access/access-admin.json` probando primero `/auditoria` |
| C-3 ✅ (dry-run) | B-10 | Cron del Worker que borra objetos de R2 sin referencia en el manifiesto con más de N días |
| C-4 ✅ | `manifest.json` de producción en `version: 2` | Retirar `LANDING_MEDIA_SLOT_IDS`, `LandingMediaManifest` v1 y los prefijos de slot (PLAN_CARRUSELES §9.4); regenerar `routes-map.json` a mano y `matriz-rol-operacion.md` |
| C-5 | B-11 | Plan y fichas de P9, probablemente en M6 |
| C-6 | B-5 | Pantallas de descarga del PDF del dossier (nuevo endpoint y CHG propio, excluido de CHG-0008) |

Cada paso: rama temporal o directamente `dev`, protocolo `primereact-guardian` si hay UI, verificación completa y push a `dev` (la promoción a `main` es automática).

## Fase D — Verificaciones que siguen sin hacerse

| Verificación | Requiere | Cómo |
| :-- | :-- | :-- |
| Correo y PDF reales | B-4, B-5 | Solicitar recuperación con una cuenta `@unsch.edu.pe` de prueba; generar un dossier y abrir el PDF en R2 |
| R2, `edge-gateway` y T-03 | B-5 | Login, `/health/ready`, subir una imagen del portal |
| Importar Lote con CSV defectuoso | API local (Redis en WSL) o staging | Subir `docs/deployment/ejemplos-importar-lote/activos_defectuosos.csv`; deben salir los 10 errores de `activos_defectuosos.esperado.json`; esperar 15 min y confirmar → 422 `LOTE_EXPIRADO` |
| Turnstile en local | Claves de prueba de Turnstile | Recuperación de contraseña de punta a punta |
| T-04 / T-05 | B-3, B-5, usuarios reales | `node scripts/medir-latencia.mjs --base-url https://… --espera-minutos 6` con `METRICS_TOKEN` en el entorno |
| Lighthouse móvil | Producción desplegada | `node scripts/lighthouse-movil.mjs --url https://paipay.org/ --corridas 5` |
| Datos piloto | B-9 y orden del líder | Ensayo en local o staging y luego `--apply --permitir-remoto` con copias de las plantillas fuera del repositorio |

## Criterio de cierre del proyecto (MVP)

1. Fases A y B completas; CHG-0007 a CHG-0011 aprobados o rechazados por escrito.
2. Fase C hecha para lo aprobado; Fase D con evidencia registrada en el CHG correspondiente.
3. `pnpm lint`, `typecheck`, `test`, `build` y el CI en verde sobre `main`.
4. `/project-audit-status` actualizado en el README con la evidencia final.
5. **Carril estructural activo (`ADR-006` / `CHG-0012`):** el único pendiente de arquitectura backend tras cerrar esta lista es la **migración multi-modular por olas hacia Workers de dominio** (`M0-05` spike → `M1` → `O1–O6` → `M8`), gobernada en [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](../architecture/cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md).
