# Despliegue SGL-UNSCH en Cloudflare

**Estado:** recursos parciales de staging creados; aplicación aún no desplegada ni validada. La publicación automática está definida en CHG-0005 y depende de los prerrequisitos de este runbook.
**Alcance aprobado:** `dev` publica en `staging.paipay.org` y `main` publica producción en `paipay.org` después de CI exitoso (ADR-005). No se hace push directo ni merge automático a `main`.

## Topología

```text
Navegador → OpenNext Worker → Edge Gateway → API NestJS Container
                                   ↘ Workers de dominio → PostgreSQL/Hyperdrive
                                     R2 · Queue · Workflows
```

El Worker web envía páginas dinámicas y `/_next/*` a `ORIGIN_WEB_URL`; la API Gateway usa `ORIGIN_API_URL`. El Worker no autentica por sí mismo las sesiones: el origen Next.js sigue ejecutando el middleware real.

## Recursos de staging provisionados (2026-12-10)

Creados con Wrangler en la cuenta Cloudflare del líder del proyecto, solo para staging:

| Recurso | Nombre | ID / nota | Usado por |
| :--- | :--- | :--- | :--- |
| KV namespace | `sgl-unsch-config-staging` | `9f53d7a5ac224c94b184d8ea2afc04f9` | edge-gateway, identity, assets, analytics (`CONFIG_KV`) |
| R2 bucket | `sgl-unsch-evidencias-staging` | — | edge-gateway, workflows (`EVIDENCE_R2`) |
| Queue | `sgl-unsch-domain-events-staging` | — | edge-gateway (productor y consumidor), integrity, workflows |
| Analytics Engine | `sgl_unsch_edge_metrics_staging` | se crea al primer write | edge-gateway |

El `wrangler deploy --dry-run` de las nueve configuraciones pasa con estos IDs. **Ningún Worker está desplegado.**

### Base de datos y Hyperdrive (CHG-0004: todo en Cloudflare)

Por [ADR-004](../architecture/adr/ADR-004-plataforma-cloudflare.md) la base de staging es **PlanetScale Postgres creado desde el panel de Cloudflare** (Storage & Databases → crear base PlanetScale Postgres), facturado en la cuenta Cloudflare. Pasos:

1. **Líder (panel, con cargo):** crear la base `sgl-unsch-staging` en la región disponible más cercana a Perú y el plan más pequeño. Crear un rol de **migración** (propietario del esquema) y un rol de **aplicación** sin superusuario ni `BYPASSRLS`.
2. **Líder (local, sin versionar):** poner la URL del rol de migración en `.env.staging` como `DATABASE_URL=...` (el archivo no se sube a Git).
3. **Agente:** `node --env-file=.env.staging scripts/run-migrations.mjs --check` y luego sin `--check`; verificar extensiones `uuid-ossp`/`pgcrypto` y RLS forzado. Cargar solo la semilla base sintética.
4. **Líder:** crear Hyperdrive con la cadena del rol de aplicación (o enlazarlo desde el panel de la base) con el nombre `sgl-unsch-db-staging`.
5. **Agente:** reemplazar `REPLACE_WITH_HYPERDRIVE_ID` en las ocho configuraciones y repetir el dry-run.

### Hyperdrive con una base externa (alternativa de reversión a CHG-0003)

No existe aún una base PostgreSQL de staging accesible desde Cloudflare, por lo que no hay configuración Hyperdrive ni ID. Cuando exista (base aislada, migraciones `database/migrations/001–008` aplicadas, usuario de aplicación sin privilegios de superusuario), el responsable crea la configuración escribiendo él mismo la cadena de conexión:

```powershell
pnpm exec wrangler hyperdrive create sgl-unsch-db-staging --connection-string="postgres://USUARIO:CLAVE@HOST:5432/BASE"
```

Para una base privada de OTIC usar Cloudflare Tunnel + Access (`wrangler hyperdrive create ... --origin-host ... --access-client-id ... --access-client-secret ...`). Después, reemplazar `REPLACE_WITH_HYPERDRIVE_ID` en las ocho configuraciones que lo usan.

## Bloqueadores antes del primer despliegue

- Provisionar cuenta/proyecto de staging, Workers separados por entorno, Hyperdrive, KV, R2, Queue, Analytics Engine y Durable Objects según los bindings usados.
- Reemplazar los `REPLACE_WITH_*` restantes (Hyperdrive y orígenes `ORIGIN_API_URL`/`ORIGIN_WEB_URL`) por identificadores del entorno staging; KV, R2 y Queue ya están provisionados. Ningún ID puede inventarse o copiarse desde producción.
- Configurar los Service Bindings a scripts de staging con nombres exactos; los seis domain Workers y sus bindings deben publicarse primero.
- Definir conectividad segura entre Cloudflare y el origen privado (Tunnel o endpoint HTTPS restringido). No exponer PostgreSQL/Redis públicamente.
- Añadir como secretos los valores realmente usados por el código (`R2_SIGNING_SECRET` y `EDGE_INTERNAL_SECRET` donde aplique) y configurar `ORIGIN_API_URL`/`ORIGIN_WEB_URL` como variables no secretas. Verificar secretos requeridos contra el código antes de publicar.
- Los Workflows construyen `CHUNK_IMPORTER` y `DOSSIER_COLLECTOR` sobre el binding `HYPERDRIVE` (`infra/cloudflare/workflows/src/hyperdrive-persistence.ts`). Sin un Hyperdrive válido siguen rechazando la ejecución (`*_NOT_CONFIGURED`). El importador espera la cabecera de la plantilla del API (`codigoInstitucional,categoria,marca,modelo,numeroSerie,posicionFisica`), inserta cada bloque de 100 filas en una transacción RLS y registra la clave del bloque en `idempotencia_operaciones`, de modo que un reintento no duplica activos; un bloque con filas inválidas falla completo, sin revertir los bloques anteriores ya confirmados. Esta lógica está probada contra un pool simulado: validarla en staging contra la base migrada antes de habilitar los flujos.
- Ejecutar migraciones en una base aislada de staging y cargar datos sintéticos autorizados. No conectar Workers de ensayo a producción.

## Secuencia operativa

1. Completar los bloqueadores y revisar configuraciones con `pnpm exec wrangler deploy --dry-run --config <ruta-wrangler.jsonc>` para cada script. Los nombres de script y recursos de estos archivos terminan en `-staging`; conservar `APP_ENV=staging`. El dry-run no crea recursos y no acredita conectividad.
2. Desplegar primero Edge Gateway (crea las clases Durable Objects y aplica su migración), luego Workers de dominio y Workflow Worker, y finalmente web Worker; comprobar que Service Bindings resuelven los nombres de staging.
3. Probar en staging `/health/live`, `/health/ready`, login/logout, refresh, autorización por rol/tenant, QR público, carga/descarga R2, rutas Next.js con y sin sesión y fallback al origen.
4. Ejecutar suites locales `node scripts/test-cloudflare-phase2.mjs`, `phase3` y `phase4`; luego pruebas E2E y k6 contra staging. Registrar versión, fecha, URL no productiva, datos de prueba y resultados.
5. Detener la oleada ante cualquier divergencia de sesión/RBAC, persistencia, RLS o estados. El origen NestJS sigue siendo autoridad durante la transición.

## Variables y secretos

No guardar valores en Git. Reemplazar placeholders solo por IDs de recursos aislados de staging. Guardar secretos con `wrangler secret put <NOMBRE> --config <ruta-wrangler.jsonc>` usando exclusivamente las configuraciones cuyos scripts se llaman `*-staging`; nunca cargar secretos con una configuración de producción.

## Evidencia actual

La cuenta Cloudflare de Paipay quedó identificada y los recursos KV, R2 y Queue de staging figuran provisionados en el inventario. Wrangler confirma que `sgl-unsch-web-opennext-staging` todavía no existe; no hay Worker desplegado ni Hyperdrive configurado. GitHub ya tiene los environments `staging` y `production` y la variable compartida `CLOUDFLARE_ACCOUNT_ID`; todavía no hay secretos de Cloudflare en el repositorio. No se han creado bases ni recursos de producción, ni se ha comprobado la zona `paipay.org`. No marcar `DESPLEGADO_STAGING` hasta verificar URL, API, autenticación y persistencia reales.

## Despliegue automático por ramas (CHG-0005)

`ci.yml` (`SGL-UNSCH CI Pipeline`) termina con dos jobs, `desplegar-staging` (push a `dev`) y `desplegar-produccion` (push a `main`), que dependen de `validate`, `seguridad` y `migraciones` y llaman al workflow reutilizable `.github/workflows/deploy-cloudflare.yml` (`workflow_call`). No se despliegan Pull Requests ni se saltan validaciones. La rama `main` no se modifica ni se integra automáticamente: se conserva el flujo protegido de `AGENTS.md`.

> Se descartó `workflow_run`: GitHub solo lo dispara desde la copia del workflow en la rama por defecto (`main`), así que `dev` no habría desplegado hasta el primer merge a `main`, y su `github.ref` es siempre `main`, lo que mezclaba la concurrencia de ambos entornos.

El job usa el GitHub Environment del destino, se encola por entorno (`cloudflare-deploy-<entorno>`, sin cancelar uno en curso) y al final comprueba que `https://<CF_WEB_HOSTNAME>/` responda 2xx/3xx. `scripts/deploy-cloudflare.mjs`:

1. Valida `CF_WEB_HOSTNAME` y las variables obligatorias; deriva `APP_CORS_ORIGIN`, `TURNSTILE_HOSTNAMES` y `NEXT_PUBLIC_SITE_URL` del hostname si el environment no los fija.
2. Genera configuraciones `*.ci.generated.jsonc` por entorno (sufijo `-staging`/`-production`, Hyperdrive, KV, R2, Queue, Analytics Engine y Service Bindings del entorno) y adjunta `CF_WEB_HOSTNAME` como Custom Domain del Worker OpenNext.
3. Construye OpenNext y publica: API Container → (solo en el primer despliegue del entorno) Gateway *bootstrap* sin Service Bindings de dominio → seis Workers de dominio → Workflows → Gateway completo → frontend. El *bootstrap* resuelve la dependencia circular Gateway ⇄ Workers de dominio (`SessionDO` con `script_name`); se activa solo si Wrangler responde que `sgl-unsch-identity-worker-<entorno>` no existe (código 10007) y cualquier otro error detiene el despliegue.
4. Carga secretos con `wrangler secret bulk` (API Container, Gateway, integrity) y borra configuraciones generadas y archivos temporales de secretos aun si un paso falla.

> El script tiene modo `CF_DEPLOY_DRY_RUN=true`: empaqueta la web y comprueba las configuraciones con `wrangler deploy --dry-run` sin consultar Workers existentes, desplegar ni cargar secretos. Construye dentro de `apps/web/.next`; no ejecutarlo mientras esté activo `next dev`.

### GitHub Environments

Crear los environments `staging` y `production` en Settings → Environments y añadir en **cada uno**:

- **Secrets:** `CLOUDFLARE_API_TOKEN`, `APP_DATABASE_URL`, `APP_REDIS_URL`, `APP_JWT_SECRET`, `EDGE_INTERNAL_SECRET`, `R2_SIGNING_SECRET`, `TURNSTILE_SECRET`.
- **Turnstile del login (RF-001):** variables `TURNSTILE_SITE_KEY` (clave pública del widget; se inyecta como `NEXT_PUBLIC_TURNSTILE_SITE_KEY` al construir OpenNext) y `TURNSTILE_HOSTNAMES` (`staging.paipay.org` en staging, `paipay.org` en production; admite `*.paipay.org` para subdominios de carrera). El widget se crea en Cloudflare → Turnstile en modo *Managed* con los dominios `staging.paipay.org`, `paipay.org`, `localhost` y `127.0.0.1`. El API valida en Siteverify `success`, la acción `login` y el hostname antes de revisar credenciales; sin estos valores el despliegue se detiene en el preflight y, si faltaran en ejecución, el login responde 503.
- **Variables:** `CF_WEB_HOSTNAME` (`staging.paipay.org` en staging, `paipay.org` en production; sin `https://`), `CLOUDFLARE_ACCOUNT_ID` (hoy ya existe a nivel de repositorio), `CF_HYPERDRIVE_ID` y, opcional, `APP_CORS_ORIGIN` (por defecto `https://<CF_WEB_HOSTNAME>`).
- En `production`, además: `CF_CONFIG_KV_ID`.

El token debe pertenecer a la cuenta correcta y tener permisos de escritura para Workers/Containers y acceso a los bindings existentes que administra Wrangler. No pegar el token en el repositorio, issues ni chat; cargarlo directamente como secret del environment. La variable `CF_HYPERDRIVE_ID` de staging es la configuración Hyperdrive de staging; la de producción debe apuntar a otra base. `CF_CONFIG_KV_ID` también debe ser el namespace de producción.

### Recursos pendientes de aprovisionar

- Staging: completar PlanetScale Postgres y Hyperdrive, resolver el sustituto o disponibilidad de Redis y cargar secretos. El KV, bucket R2 y Queue listados arriba ya existen; no se ha confirmado un Hyperdrive operativo.
- Producción: crear base Postgres y Hyperdrive, KV independiente, bucket `sgl-unsch-evidencias-production`, Queue `sgl-unsch-domain-events-production` y Analytics Engine `sgl_unsch_edge_metrics_production`. La cuenta debe tener activa la zona `paipay.org` para que Wrangler adjunte los Custom Domains `staging.paipay.org` y `paipay.org` al Worker OpenNext.
- Aplicar migraciones y semilla sintética en staging. Producción requiere autorización y datos iniciales propios; nunca ejecutar la semilla de demostración sobre datos reales.
- `APP_REDIS_URL` es requerido por NestJS en Containers. Resolver D-CF-01 antes de que la API pueda iniciar en Cloudflare.

El preflight detiene la publicación si faltan secretos, Hyperdrive u otros identificadores obligatorios. Tras configurar GitHub Environments, un push a `dev` iniciará staging y un merge autorizado a `main` iniciará producción. No se afirma que el entorno esté desplegado hasta probar URL, API, sesión, acceso a datos y rutas.

### Estado del dominio (verificado el 2026-12-10, solo lectura)

- La cuenta Cloudflare `7d69bb72d33b3bf51f152b3e99edc9f0` tiene **una sola zona: `pagpa.org`** (activa). **`paipay.org` no está en la cuenta.**
- `paipay.org` está registrado en Namecheap y **suspendido por verificación WHOIS pendiente** (sus nameservers son `failed-whois-verification.namecheap.com` y `verify-contact-details.namecheap.com`): hoy no resuelve.
- **Actualización 2026-12-10:** zona `paipay.org` añadida a la cuenta (ID `cc837125d489cf66e11c57301b42392f`, plan Free, estado `pending`). Nameservers asignados: `etienne.ns.cloudflare.com` y `nadia.ns.cloudflare.com`; deben configurarse en Namecheap tras levantar la suspensión WHOIS. Variable `CF_WEB_HOSTNAME` creada en los environments (`staging.paipay.org` / `paipay.org`).
- No hay ningún Worker `sgl-unsch-*` publicado ni Hyperdrive creado. Existen KV `sgl-unsch-config-staging`, R2 `sgl-unsch-evidencias-staging` y Queue `sgl-unsch-domain-events-staging`.

### Pasos externos que dependen del líder (en orden)

1. **Dominio:** verificar los datos de contacto en Namecheap para levantar la suspensión de `paipay.org`; añadir `paipay.org` como zona en Cloudflare (plan Free) y cambiar en Namecheap los nameservers por los dos que asigne Cloudflare; esperar a que la zona quede `active`. (Si el dominio correcto fuera `pagpa.org`, basta con fijar `CF_WEB_HOSTNAME` en consecuencia: el repo no tiene el dominio cableado.)
2. **Token:** crear en Cloudflare un API Token de cuenta con *Workers Scripts: Edit*, *Workers KV Storage: Edit*, *Workers R2 Storage: Edit*, *Queues: Edit*, *Hyperdrive: Edit*, *Containers: Edit*, *Workers Routes / Zone: Edit* y *DNS: Edit* sobre la zona, y *Account Analytics: Read*; cargarlo como secret `CLOUDFLARE_API_TOKEN` en ambos environments de GitHub.
3. **Datos:** crear PlanetScale Postgres + Hyperdrive de staging (sección anterior) y resolver Redis (D-CF-01).
4. **GitHub Environments:** cargar los secrets y variables listados arriba (incluida `CF_WEB_HOSTNAME`). Recomendado: en `production`, regla *Required reviewers* y *Deployment branches: main*; en `staging`, *Deployment branches: dev*.
5. **Producción:** crear KV, R2 `sgl-unsch-evidencias-production`, Queue `sgl-unsch-domain-events-production`, base y Hyperdrive de producción, y cargar `CF_CONFIG_KV_ID`/`CF_HYPERDRIVE_ID` en `production`.
6. **Primer despliegue:** con todo lo anterior, el commit de esta configuración en `dev` (push aprobado) dispara staging. Producción solo tras un merge autorizado `dev → main`.
