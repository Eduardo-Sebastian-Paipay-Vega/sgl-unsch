# Producción `paipay.org`: errores encontrados y mejoras pendientes

**Fecha de corte:** 11-dic-2026 · **Ámbito:** despliegue Cloudflare + Neon (ADR-004, CHG-0006) · **Rama:** `main`
**Uso:** registro vivo. Cada punto indica su estado, la evidencia y qué falta. Al cerrar uno, se marca ✅ con el PR.

Leyenda de prioridad: 🔴 alta (afecta a usuarios o seguridad) · 🟠 media · 🟢 baja.

---

## 1. Errores corregidos (referencia)

| # | Síntoma | Causa raíz | Corrección |
|---|---|---|---|
| E-01 | API caída: `API container exited during startup` | La consola de Neon copia por defecto el endpoint *pooled* (`-pooler`). La API lo rechaza al arrancar porque rompe el aislamiento RLS por sesión | ✅ PR #23: el deploy normaliza `APP_DATABASE_URL` al endpoint directo |
| E-02 | API caída con Redis configurado | `APP_REDIS_URL` tenía la URL REST de Upstash (`https://`); NestJS exige `redis://`/`rediss://` | ✅ PR #22: sesiones en SessionDO sin Redis; el deploy rechaza URLs `https://` |
| E-03 | Error 500 en Contratos y Licencias, Metrología, Repuestos, Conocimiento, Traslados, Bajas, Préstamos, Residuos y Custodia | Los Workers de dominio guardaban un pool `pg` por isolate. Workers no permite compartir sockets entre peticiones: la 1.ª petición respondía y la 2.ª se colgaba (`Worker's code had hung`) | ✅ PR #24: pool por petición en `infra/cloudflare/shared/hyperdrive-db.ts` |
| E-04 | Insumos se quedaba "cargando" para siempre | Sin laboratorios registrados nunca había `labId` y los esqueletos no terminaban | ✅ PR #24: estado vacío "Aún no hay laboratorios registrados" |
| E-05 | Avisos informativos en rojo (modo oscuro) | El tema `unsch-lara.css` usaba el borgoña de marca para `info`; en oscuro era casi idéntico al error y tenía contraste 2,49:1 | ✅ PR #27: paleta `utility-*` de IDENTIDAD_VISUAL en Message, InlineMessage y Toast (contraste 5,8–10,2:1) |
| E-06 | Hueco vacío bajo las tablas y estado vacío recortado | `PageShell variant="viewport"` no absorbía el `pb-*` del `<main>` | ✅ PR #27: la tabla llega hasta 1 rem del pie |
| E-07 | `http://paipay.org` sin redirección | No había regla de redirección | ✅ PR #21: 301 a `https` en `apps/web/cloudflare-worker.ts` |
| E-08 | Primera petición de 13–15 s | El Container se apagaba tras 2 min sin uso (arranque en frío) | ✅ PR #26: Cron cada 10 min (lun–sáb 07:00–21:59, Lima) e inactividad de 15 min |
| E-09 | Errores de Workers imposibles de diagnosticar | Los 6 Workers de dominio no tenían `observability` | ✅ PR #25: logs activos y Smart Placement |

---

## 2. Pendientes de seguridad y operación

| # | Prioridad | Punto | Acción |
|---|---|---|---|
| S-01 | 🔴 | **Contraseña del superadministrador expuesta** en una captura de pantalla | Cambiar `ADMIN_INICIAL_PASSWORD` en `.env.production` y ejecutar `node --env-file=.env.production scripts/create-admin.mjs` |
| S-02 | 🔴 | Contraseña del rol `sgl_app` de Neon quedó visible al crearlo | `ALTER ROLE sgl_app PASSWORD '<aleatoria>'`; actualizar la Hyperdrive `sgl-unsch-db-production-neon` y el secreto `APP_DATABASE_URL` |
| S-03 | 🟠 | El secreto `APP_DATABASE_URL` sigue guardado con el host `-pooler` (el deploy lo corrige al vuelo) | Reemplazarlo por la URL directa para no depender de la normalización |
| S-04 | 🟠 | 📝 Propuesta lista, **no aplicada** ([reglas](../../infra/cloudflare/security/waf-rate-limiting.json), [guía](cloudflare-seguridad-borde.md)). Bots escanean `api.paipay.org` (`/.ssh/id_rsa`, `/backup.sql`, `/wp-admin/...`) y despiertan el Container | Regla WAF que bloquee esas rutas y deje pasar solo `/api/v1/*`, `/health/*` e `/internal/*` |
| S-05 | 🟠 | 📝 Propuesta lista, **no aplicada** (mismos archivos). Sin límite de intentos en el borde para `/api/v1/auth/login` | Regla de Rate Limiting de Cloudflare (el bloqueo por cuenta ya existe en SessionDO) |
| S-06 | 🟠 | 📝 Guía paso a paso en [cloudflare-seguridad-borde.md](cloudflare-seguridad-borde.md); **pendiente de aplicar en el panel**. Zona sin *Always Use HTTPS*, HSTS ni SSL *Full (strict)* | Activarlos en el panel de `paipay.org` (el token OAuth actual no puede cambiar la zona) |
| S-07 | 🟢 | El Worker `paipay` anterior sigue existiendo sin dominio | Decidir si se elimina |
| S-08 | 🟢 | El environment `staging` de GitHub no tiene `CLOUDFLARE_API_TOKEN`: el deploy de `dev` siempre se omite | Crear el token o documentar que staging no se publica |

---

## 3. Riesgos técnicos conocidos

| # | Prioridad | Riesgo | Evidencia | Propuesta |
|---|---|---|---|---|
| T-01 | 🔴 | 🟡 Mitigado en código (sin desplegar): `ApiContainer` registra la salida del proceso (`monitor()`) en Workers Logs y la añade al error `exited during startup`. El stdout completo sigue sin poder leerse. La salida (stdout) (stdout) del Container no se puede leer: si NestJS se cae al arrancar solo se ve `exited during startup` | E-01 y E-02 se diagnosticaron por descarte | Volcar el error de arranque a un endpoint o KV de diagnóstico, o revisar los logs del Container en el panel |
| T-02 | 🟠 | ✅ En código (sin commit): con `NODE_ENV=production` no se carga `.env` (salvo `SGL_LOAD_ENV_FILE=1`) y siempre se avisa del archivo cargado; prueba `load-env-file.spec.ts`. La API carga en silencio el `.env` de la raíz del monorepo (`load-env-file.ts`): las pruebas locales "en modo producción" heredan variables que en Cloudflare no existen | Diagnóstico de E-01 | No cargar `.env` cuando `NODE_ENV=production`, o avisar en el log qué archivo se cargó |
| T-03 | 🟠 | 🟡 Mitigado en código (sin desplegar ni verificar en Cloudflare): el Worker del Container intercepta `session-do.internal` con `interceptOutboundHttp` y lo enruta por Service Binding `EDGE_GATEWAY` al Gateway; el deploy añade el binding solo si el Gateway ya existe (el primer despliegue de un entorno sigue usando la URL pública). Además `fetch` a SessionDO tiene tiempo máximo de 5 s. Verificar tras desplegar que `/health/ready` y el login siguen OK y que ya no hay tráfico a `api.paipay.org/internal/session-do`. Antes: la sesión se valida llamando a `https://api.paipay.org/internal/session-do/...` por internet desde el Container | `session-store.service.ts` | Usar un *service binding* o una ruta interna para ahorrar un viaje de red por petición |
| T-04 | 🟠 | Sin cambios; cómo decidirlo: ver §3.1. Container `basic` (1/4 vCPU, 1 GiB): arranque lento y poco margen con carga | Arranque de 13–15 s | Medir con usuarios reales; subir a `standard` si la latencia lo justifica |
| T-05 | 🟠 | Sin cambios; cómo decidirlo: ver §3.1. Neon (plan gratuito) se apaga tras 5 min sin consultas: ~1 s extra en la primera consulta | Medición de latencias | Aceptarlo o pasar a un plan con cómputo siempre activo |
| T-06 | 🟢 | 🟡 Revisado en código: Terminal de inventario móvil repetía el esqueleto infinito sin salas (corregido con estado vacío); Insumos ya estaba (E-04); Estaciones, Mapa y Monitoreo ambiental no usan el patrón (ID de ruta o lista vacía ya manejada). Falta confirmarlo con datos reales. Otras pantallas que dependan de seleccionar un laboratorio podrían repetir el esqueleto infinito de E-04 | Patrón `enabled: !!labId` | Revisar al cargar los primeros datos reales |
| T-07 | 🟢 | ✅ En código (sin commit): `@ts-ignore` con `eslint-disable` en lugar de `@ts-expect-error`; `tsc` pasa con y sin `.open-next`. `pnpm typecheck` local da `TS2578` en `apps/web/cloudflare-worker.ts` si existe una carpeta `.open-next` antigua | Solo local; CI pasa | Borrar `.open-next` antes del typecheck o ajustar el `@ts-expect-error` |
| T-08 | 🟢 | Sin cambios; ver §3.1. El build de OpenNext falla en Windows (`Access is denied` en `.open-next`) | `deploy-cloudflare.mjs` en modo dry-run | Usar WSL o confiar en CI para el paquete web |

### 3.1 Cómo medir o decidir T-04, T-05 y T-08 (sin cambiar planes ni infraestructura)

- **T-04 (Container `basic` → `standard`).** Medir en horario académico con usuarios reales: (a) latencia p50/p95 de `GET /api/v1/...` en Workers Logs/Analytics del Worker `sgl-unsch-api-container-*`; (b) frecuencia de arranques en frío (logs `[api-container] salida del contenedor` y errores `startup`); (c) CPU/memoria del Container en el panel de Cloudflare. Criterio sugerido para subir a `standard`: p95 sostenido > 1,5 s con ≥ 10 usuarios simultáneos, o reinicios por memoria. Si el Cron de calentamiento mantiene el Container vivo y p95 es aceptable, mantener `basic`. El cambio es una línea (`instance` en `api-container/src/index.ts`) y requiere decisión de costo del líder.
- **T-05 (Neon Free se suspende a los 5 min).** Medir la primera consulta tras inactividad frente a una consulta caliente (`/health/ready` dos veces, con >5 min entre medidas) y mirar en el panel de Neon cuántas activaciones por día hay. Aceptarlo si las activaciones ocurren fuera del horario de uso o el extra (~1 s) es tolerable; pasar a un plan con cómputo siempre activo (o desactivar la suspensión) si los usuarios lo notan en horario académico. Decisión de costo: líder del proyecto.
- **T-08 (build OpenNext en Windows).** Es una limitación de `.open-next` en Windows (`Access is denied`): usar WSL o el CI (`deploy-cloudflare.yml`) para empaquetar la web; en local basta `CF_SKIP_OPENNEXT_BUILD=true` con `--dry-run`. No hay cambio de código previsto; aceptar el riesgo si el CI es el único camino de despliegue.

#### Herramientas de medición (en código, sin ejecutar contra producción)

- **Script externo** `scripts/medir-latencia.mjs`: `node scripts/medir-latencia.mjs --base-url https://api.paipay.org --muestras 30 --espera-minutos 6`. Mide `/health/ready` en caliente (p50/p95/máx) y la primera consulta tras N minutos de inactividad (T-05), y aplica los criterios de arriba como «lectura» (la decisión de costo es del líder). Solo hace GET; no envía credenciales de usuario.
- **Endpoint agregado** `GET /api/v1/health/metrics` con cabecera `X-Metrics-Token`: latencia p50/p95/máx de las últimas 1000 peticiones de negocio (las sondas `/health` no cuentan), errores 4xx/5xx, `uptimeSeconds` (un valor bajo delata un arranque en frío), memoria y conexiones del pool hacia Neon (`total/idle/waiting/max`). No guarda rutas, usuarios ni cabeceras. Se habilita definiendo el secreto `APP_METRICS_TOKEN` (>= 24 caracteres) en el GitHub Environment; sin él responde 404. Con el token en el entorno, el script lo consulta: `METRICS_TOKEN=... node scripts/medir-latencia.mjs --base-url ...`.
- **T-08**: `.github/workflows/empaquetar-opennext.yml` (manual y en PR que toquen `apps/web`) compila OpenNext en Linux y mide el Worker con `wrangler deploy --dry-run`, sin secretos ni despliegue. En local: `wsl bash scripts/empaquetar-opennext-wsl.sh`.
- **T-06**: Insumos (`SuppliesScreen`) ya no deja esqueletos infinitos si falla la carga de laboratorios (prueba `SuppliesScreen.test.tsx`).

---

## 4. Datos y puesta en marcha

| # | Prioridad | Punto | Acción |
|---|---|---|---|
| D-01 | 🔴 | La base de producción está vacía (0 laboratorios, 0 activos); casi todas las pantallas muestran estados vacíos | Registrar facultades y laboratorios, luego importar activos con *Importar Lote* |
| D-02 | 🟠 | Solo existe el usuario `admin@unsch.edu.pe` | Crear los usuarios RESPONSABLE_FACULTAD, RESPONSABLE_LAB y TECNICO de la prueba piloto |

---

## 5. Mejoras a futuro con Cloudflare

| # | Prioridad | Tecnología | Para qué |
|---|---|---|---|
| C-01 | 🟠 | **Email Service** | Recuperación de contraseña y avisos de garantías, calibraciones y stock por vencer |
| C-02 | 🟠 | **Browser Rendering** | PDF de evidencias SUNEDU/ICACIT y reportes sin servidor aparte |
| C-03 | 🟠 | **Cloudflare Access** | Proteger la administración y un futuro staging |
| C-04 | 🟢 | **Workers AI + Vectorize / AI Search** | Búsqueda semántica en Base de Conocimientos y sugerencias en Mesa de Incidencias |
| C-05 | 🟢 | **Images** | Optimizar fotos de activos y del landing en el borde |
| C-06 | 🟢 | **Web Analytics** | Métricas del portal público sin cookies |

---

## 6. Rendimiento del portal

El plan detallado está en [`docs/plan/PLAN_OPTIMIZACION_RENDIMIENTO.md`](../plan/PLAN_OPTIMIZACION_RENDIMIENTO.md). Puntos destacados:

- 🟠 Animaciones del landing ligadas al scroll sin `requestAnimationFrame` (p95 7,3 ms por evento en laptop).
- 🟠 `public/emblema-unsch.png` de **3,2 MB** usado como favicon en todas las páginas.
- 🟢 CSS del landing de ~100 KB con reglas sin uso.
