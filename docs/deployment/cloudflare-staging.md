# Despliegue SGL-UNSCH en Cloudflare

**Estado:** recursos parciales de staging creados; aplicación aún no desplegada ni validada. La publicación automática está definida en CHG-0005 y depende de los prerrequisitos de este runbook.
**Alcance aprobado:** `dev` publica en `staging.paipay.org` y `main` publica producción en `paipay.org` después de CI exitoso (ADR-005). No se hace push directo ni merge automático a `main`.

## Topología

```text
Navegador → OpenNext Worker → Edge Gateway → API NestJS Container
                                   ↘ Workers de dominio → PostgreSQL/Hyperdrive
                                     R2 · Queue · Workflows
```

El Worker web OpenNext sirve Next.js en Cloudflare y conecta las rutas API al Edge Gateway; la API Gateway usa `ORIGIN_API_URL` como fallback a NestJS. En staging Cloudflare, el backend canónico es Container por Service Binding; el fallback HTTP permite un origen externo temporal como Render (CHG-0006). El Worker no autentica por sí mismo las sesiones: el middleware de Next.js sigue ejecutando el control de navegación.

## Recursos de staging provisionados (2026-12-10)

Creados con Wrangler en la cuenta Cloudflare del líder del proyecto, solo para staging:

| Recurso | Nombre | ID / nota | Usado por |
| :--- | :--- | :--- | :--- |
| KV namespace | `sgl-unsch-config-staging` | `9f53d7a5ac224c94b184d8ea2afc04f9` | edge-gateway, identity, assets, analytics (`CONFIG_KV`) |
| R2 bucket | `sgl-unsch-evidencias-staging` | — | edge-gateway, workflows (`EVIDENCE_R2`) |
| Queue | `sgl-unsch-domain-events-staging` | — | edge-gateway (productor y consumidor), integrity, workflows |
| Analytics Engine | `sgl_unsch_edge_metrics_staging` | se crea al primer write | edge-gateway |

El `wrangler deploy --dry-run` de las nueve configuraciones pasa con estos IDs. **Ningún Worker está desplegado.**

### Base de datos Neon y Hyperdrive (CHG-0006)

Por [ADR-004](../architecture/adr/ADR-004-plataforma-cloudflare.md) y CHG-0006 la base de staging y de producción es **Neon PostgreSQL** (una rama o proyecto por entorno). PlanetScale queda retirado; su Hyperdrive `sgl-unsch-db-production` se conserva hasta que el líder autorice borrarlo.

**Regla obligatoria:** usar siempre el endpoint **directo** de Neon (host `ep-xxxx.<región>.aws.neon.tech`), **nunca** el `-pooler`. La API fija `app.tenant_id` con `set_config(..., false)` a nivel de sesión; un pooler en modo transacción compartiría esa sesión entre peticiones de distintos tenants. `env.schema.ts` rechaza un `DATABASE_URL` con `-pooler`. Hyperdrive ya agrupa conexiones, por lo que también debe apuntar al endpoint directo. Incluir `?sslmode=require`.

1. **Líder (panel Neon):** en el proyecto, crear un rol de **aplicación** sin `BYPASSRLS` (los roles de Neon no son superusuario) y usar el rol propietario solo para migraciones. Desactivar *scale to zero* en producción o aceptar el arranque en frío (la API usa `connectionTimeoutMillis: 2000`).
2. **Líder (local, sin versionar):** poner la URL directa del rol propietario en `.env.production` (o `.env.staging`) como `DATABASE_URL=...`.
3. **Migraciones:** `node --env-file=.env.production scripts/run-migrations.mjs --check` y luego sin `--check`; comprobar `uuid-ossp`/`pgcrypto` y `FORCE ROW LEVEL SECURITY`. No cargar la semilla de demostración en producción.
4. **Líder (terminal propia):** `pnpm exec wrangler hyperdrive create sgl-unsch-db-production-neon --connection-string="<URL directa del rol de aplicación>"` y cargar el secret de la API con `gh secret set APP_DATABASE_URL --env production` (pide el valor sin dejarlo en el historial).
5. **Agente:** actualizar la variable `CF_HYPERDRIVE_ID` del environment con el ID nuevo y repetir el dry-run.
6. **Superadministrador inicial:** definir `ADMIN_INICIAL_EMAIL` y `ADMIN_INICIAL_PASSWORD` en el `.env` del entorno (sin versionar) y ejecutar `node --env-file=.env.production scripts/create-admin.mjs`. Es idempotente: crea o actualiza el usuario con rol `ADMIN` en el tenant institucional y nunca imprime la clave.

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

La cuenta Cloudflare de Paipay quedó identificada; los KV, R2 y Queue de staging y producción están provisionados. El KV de producción quedó vinculado a la variable `CF_CONFIG_KV_ID` del environment `production`. Wrangler confirma que aún no hay Workers publicados ni Hyperdrive. GitHub tiene los environments `staging` y `production`, la variable compartida `CLOUDFLARE_ACCOUNT_ID` y hostnames de destino; faltan los secrets de despliegue y Hyperdrive/base de ambos entornos. La zona `paipay.org` está pendiente de activación. Los dry-runs empaquetaron Gateway, seis Workers de dominio y Workflows en ambos entornos, sin publicar. El build OpenNext completo falló en Windows al resolver symlinks de pnpm y Wrangler no pudo validar el API Container porque no hay Docker local. No marcar `DESPLEGADO_STAGING` hasta verificar URL, API, autenticación y persistencia reales.

## Despliegue automático por ramas (CHG-0005)

`ci.yml` (`SGL-UNSCH CI Pipeline`) termina con dos jobs, `desplegar-staging` (push a `dev`) y `desplegar-produccion` (push a `main`), que dependen de `validate`, `seguridad` y `migraciones` y llaman al workflow reutilizable `.github/workflows/deploy-cloudflare.yml` (`workflow_call`). No se despliegan Pull Requests ni se saltan validaciones. La rama `main` no se modifica ni se integra automáticamente: se conserva el flujo protegido de `AGENTS.md`.

> Se descartó `workflow_run`: GitHub solo lo dispara desde la copia del workflow en la rama por defecto (`main`), así que `dev` no habría desplegado hasta el primer merge a `main`, y su `github.ref` es siempre `main`, lo que mezclaba la concurrencia de ambos entornos.

El job usa el GitHub Environment del destino, se encola por entorno (`cloudflare-deploy-<entorno>`, sin cancelar uno en curso) y al final comprueba que `https://<CF_WEB_HOSTNAME>/` responda 2xx/3xx. `scripts/deploy-cloudflare.mjs`:

1. Valida `CF_WEB_HOSTNAME` y las variables obligatorias; deriva `APP_CORS_ORIGIN`, `TURNSTILE_HOSTNAMES` y `NEXT_PUBLIC_SITE_URL` del hostname si el environment no los fija.
2. Genera configuraciones `*.ci.generated.jsonc` por entorno (sufijo `-staging`/`-production`, Hyperdrive, KV, R2, Queue, Analytics Engine y Service Bindings del entorno) y adjunta `CF_WEB_HOSTNAME` como Custom Domain del Worker OpenNext.
3. Construye OpenNext y publica: API Container → (solo en el primer despliegue del entorno) Gateway *bootstrap* sin Service Bindings de dominio → seis Workers de dominio → Workflows → Gateway completo → frontend. El *bootstrap* resuelve la dependencia circular Gateway ⇄ Workers de dominio (`SessionDO` con `script_name`); se activa solo si Wrangler responde que `sgl-unsch-identity-worker-<entorno>` no existe (código 10007) y cualquier otro error detiene el despliegue.
4. Carga los secretos en cuanto se publica cada servicio que los necesita (API Container, integrity, Gateway), y adjunta el Custom Domain del frontend al final. Borra configuraciones generadas y archivos temporales de secretos aun si un paso falla; así la URL pública no se activa antes de tener secrets cargados.

> El script tiene modo `CF_DEPLOY_DRY_RUN=true`: no consulta estado remoto, no publica y no carga secretos. En un host compatible construye OpenNext y valida los paquetes con `wrangler deploy --dry-run`. Para validar los bindings sin Docker ni empaquetado web, se puede combinar con `CF_SKIP_API_CONTAINER=true` y `CF_SKIP_OPENNEXT_BUILD=true`; esa validación es parcial. El build OpenNext escribe en `apps/web/.next`; no ejecutarlo mientras esté activo `next dev`.

### GitHub Environments

Los environments `staging` y `production` ya están creados en GitHub. Añadir en **cada uno**:

- **Secrets:** `CLOUDFLARE_API_TOKEN`, `APP_DATABASE_URL`, `APP_REDIS_URL`, `APP_JWT_SECRET`, `EDGE_INTERNAL_SECRET`, `R2_SIGNING_SECRET`, `TURNSTILE_SECRET`.
- **Turnstile del login (RF-001):** variables `TURNSTILE_SITE_KEY` (clave pública del widget; se inyecta como `NEXT_PUBLIC_TURNSTILE_SITE_KEY` al construir OpenNext) y `TURNSTILE_HOSTNAMES` (`staging.paipay.org` en staging, `paipay.org` en production; admite `*.paipay.org` para subdominios de carrera). El widget se crea en Cloudflare → Turnstile en modo *Managed* con los dominios `staging.paipay.org`, `paipay.org`, `localhost` y `127.0.0.1`. El API valida en Siteverify `success`, la acción `login` y el hostname antes de revisar credenciales; sin estos valores el despliegue se detiene en el preflight y, si faltaran en ejecución, el login responde 503.
- **Variables:** `CF_WEB_HOSTNAME` (`staging.paipay.org` en staging, `paipay.org` en production; sin `https://`), `CF_API_HOSTNAME` (hostname separado del Gateway, p. ej. `api.paipay.org`, necesario si Render usará SessionDO), `CF_ORIGIN_API_URL` (opcional, URL HTTPS del API externo, p. ej. Render), `CLOUDFLARE_ACCOUNT_ID` (hoy ya existe a nivel de repositorio), `CF_HYPERDRIVE_ID` y, opcional, `APP_CORS_ORIGIN` (por defecto `https://<CF_WEB_HOSTNAME>`).
- En `production`, además: `CF_CONFIG_KV_ID`.
- Si se usa DO desde API externa, añadir `APP_SESSION_DO_BASE_URL=https://<CF_API_HOSTNAME>` como variable y el mismo `EDGE_INTERNAL_SECRET` al API y al Gateway.

El token debe pertenecer a la cuenta correcta y tener permisos de escritura para Workers/Containers y acceso a los bindings existentes que administra Wrangler. No pegar el token en el repositorio, issues ni chat; cargarlo directamente como secret del environment. La variable `CF_HYPERDRIVE_ID` de staging es la configuración Hyperdrive de staging; la de producción debe apuntar a otra base. `CF_CONFIG_KV_ID` también debe ser el namespace de producción.

### Recursos pendientes de aprovisionar

- Staging: completar la rama Neon de staging y su Hyperdrive, resolver el sustituto o disponibilidad de Redis y cargar secretos. El KV, bucket R2 y Queue listados arriba ya existen; no se ha confirmado un Hyperdrive operativo.
- Producción: ya están creados el KV independiente `sgl-unsch-config-production`, bucket `sgl-unsch-evidencias-production` y Queue `sgl-unsch-domain-events-production`; Wrangler crea Analytics Engine `sgl_unsch_edge_metrics_production` al primer write. Falta la base Postgres y Hyperdrive. La cuenta debe activar la zona `paipay.org` para que Wrangler adjunte los Custom Domains `staging.paipay.org` y `paipay.org` al Worker OpenNext.
- Aplicar migraciones y semilla sintética en staging. Producción requiere autorización y datos iniciales propios; nunca ejecutar la semilla de demostración sobre datos reales.
- `APP_REDIS_URL` es requerido por NestJS en Containers. Resolver D-CF-01 antes de que la API pueda iniciar en Cloudflare.

**API externa opcional (CHG-0006):** el workflow acepta `CF_ORIGIN_API_URL` como variable no secreta del GitHub Environment y la escribe como `ORIGIN_API_URL` en la configuración generada del Gateway. No reemplaza el binding Container en staging ni es un cambio de topología canónica. Para Render + SessionDO hace falta también un Custom Domain público separado para Gateway (`CF_API_HOSTNAME`, por ejemplo `api.paipay.org`); el dominio web no enruta `/internal/session-do/*` al Gateway y este tiene `workers_dev:false`. Configurar en Render `SESSION_DO_BASE_URL=https://<CF_API_HOSTNAME>` y `EDGE_INTERNAL_SECRET` igual al secreto del Gateway; para Neon, cargar `DATABASE_URL` directamente en Render. Nunca copiar connection strings o secretos a este archivo.

### Publicación parcial del sitio

No existe actualmente un modo `web-only` en `scripts/deploy-cloudflare.mjs`: la secuencia incluye Container API, Gateway bootstrap, Workers de dominio, Workflows, Gateway final y OpenNext; el job de CI solo llega al deploy después de CI, seguridad y migraciones. Además, OpenNext usa un Service Binding a `sgl-unsch-edge-gateway-<entorno>`, y el Gateway necesita su propio despliegue para responder API/health y alojar SessionDO. La zona/dominio no bloquea por sí sola un Worker: el historial de configuración recoge `paipay.org` como `pending` y después `active`; el último estado registrado (10-dic-2026) dice activa. Debe confirmarse en Cloudflare porque es un estado remoto mutable.

Se puede publicar una web parcial, pero requiere un workflow/modo separado: construir y verificar el bundle OpenNext en Linux compatible; publicar el Gateway y SessionDO con fallback API apuntando al servicio externo o devolviendo errores explícitos; publicar OpenNext con el binding al Gateway y el Custom Domain. Para SessionDO el Gateway requiere su propio Custom Domain (`CF_API_HOSTNAME`) porque el binding al Worker web no expone su ruta interna y `workers_dev` está desactivado. Con Neon/Render no se requiere Hyperdrive para la API NestJS, aunque los Workers de dominio que consulten la base mediante Hyperdrive no estarán funcionales hasta provisionarlo. La portada y rutas estáticas pueden servirse antes; login, SSR y funciones dinámicas requieren web desplegada, Gateway, Render, Neon migrada y los secretos enlazados. No usar `CF_SKIP_API_CONTAINER`/`CF_SKIP_OPENNEXT_BUILD` fuera del modo `CF_DEPLOY_DRY_RUN`; el script los rechaza deliberadamente para deploy real.

El preflight detiene la publicación si faltan secretos, Hyperdrive u otros identificadores obligatorios. Tras configurar GitHub Environments, un push a `dev` iniciará staging y un merge autorizado a `main` iniciará producción. No se afirma que el entorno esté desplegado hasta probar URL, API, sesión, acceso a datos y rutas.

### Estado del dominio (verificado el 2026-12-10, solo lectura)

- La cuenta Cloudflare `7d69bb72d33b3bf51f152b3e99edc9f0` tiene **una sola zona: `pagpa.org`** (activa). **`paipay.org` no está en la cuenta.**
- `paipay.org` está registrado en Namecheap y **suspendido por verificación WHOIS pendiente** (sus nameservers son `failed-whois-verification.namecheap.com` y `verify-contact-details.namecheap.com`): hoy no resuelve.
- **Actualización 2026-12-10:** zona `paipay.org` añadida a la cuenta (ID `cc837125d489cf66e11c57301b42392f`, plan Free, estado `pending`). Nameservers asignados: `etienne.ns.cloudflare.com` y `nadia.ns.cloudflare.com`; deben configurarse en Namecheap tras levantar la suspensión WHOIS. Variable `CF_WEB_HOSTNAME` creada en los environments (`staging.paipay.org` / `paipay.org`). Widget Turnstile **«SGL-UNSCH paipay.org»** creado (modo *Managed*, dominio `paipay.org`, que cubre sus subdominios; site key `0x4AAAAAAGplE6Pw3hsHLMhh`) y cargado en ambos environments: secret `TURNSTILE_SECRET` (verificado contra Siteverify), variables `TURNSTILE_SITE_KEY` y `TURNSTILE_HOSTNAMES` (`staging.paipay.org`; `paipay.org,*.paipay.org`). El widget no incluye `localhost`: en desarrollo local se usan las claves de prueba oficiales de Cloudflare.
- No hay ningún Worker `sgl-unsch-*` publicado ni Hyperdrive creado. Existen KV `sgl-unsch-config-staging`, R2 `sgl-unsch-evidencias-staging` y Queue `sgl-unsch-domain-events-staging`.

### Pasos externos que dependen del líder (en orden)

1. **Dominio:** verificar los datos de contacto en Namecheap para levantar la suspensión de `paipay.org`; añadir `paipay.org` como zona en Cloudflare (plan Free) y cambiar en Namecheap los nameservers por los dos que asigne Cloudflare; esperar a que la zona quede `active`. (Si el dominio correcto fuera `pagpa.org`, basta con fijar `CF_WEB_HOSTNAME` en consecuencia: el repo no tiene el dominio cableado.)
2. **Token:** crear en Cloudflare un API Token de cuenta con *Workers Scripts: Edit*, *Workers KV Storage: Edit*, *Workers R2 Storage: Edit*, *Queues: Edit*, *Hyperdrive: Edit*, *Containers: Edit*, *Workers Routes / Zone: Edit* y *DNS: Edit* sobre la zona, y *Account Analytics: Read*; cargarlo como secret `CLOUDFLARE_API_TOKEN` en ambos environments de GitHub.
3. **Datos:** preparar Neon + Hyperdrive (sección «Base de datos Neon y Hyperdrive») y resolver Redis o SessionDO (D-CF-01).
4. **GitHub Environments:** cargar los secrets y variables listados arriba (incluida `CF_WEB_HOSTNAME`). Recomendado: en `production`, regla *Required reviewers* y *Deployment branches: main*; en `staging`, *Deployment branches: dev*.
5. **Producción:** ya existen KV, R2 y Queue; falta base y Hyperdrive de producción y cargar `CF_HYPERDRIVE_ID` en `production`. `CF_CONFIG_KV_ID` ya está configurada.
6. **Primer despliegue:** con todo lo anterior, el commit de esta configuración en `dev` (push aprobado) dispara staging. Producción solo tras un merge autorizado `dev → main`.

### Decisión 2026-12-10: solo producción por ahora

Por costo, el líder decidió publicar únicamente producción en `paipay.org` (merge `dev → main`). El environment `staging` queda sin `CLOUDFLARE_API_TOKEN`, de modo que el job de staging se omite con aviso. Zona `paipay.org` **activa** en Cloudflare. Ya existen en producción: KV `sgl-unsch-config-production`, R2 `sgl-unsch-evidencias-production`, Queue `sgl-unsch-domain-events-production`, y en el environment `production` los secrets `APP_JWT_SECRET`, `EDGE_INTERNAL_SECRET`, `R2_SIGNING_SECRET` (generados aleatoriamente) y `TURNSTILE_SECRET`. Ya cargados después: `CLOUDFLARE_API_TOKEN`, `APP_REDIS_URL`, `APP_DATABASE_URL` y `CF_HYPERDRIVE_ID`, pero los dos últimos apuntan a PlanetScale. **Actualización 10-dic-2026:** el líder decidió pasar a Neon; hay que reemplazar ambos valores por los de Neon (sección «Base de datos Neon y Hyperdrive») antes del merge `dev → main`. Además, `paipay.org` está hoy enlazado como Custom Domain a otro Worker (`paipay`); el despliegue de OpenNext lo reasignaría, por lo que el líder debe decidir antes qué hacer con ese Worker.

## Correo transaccional y PDF de evidencias (CHG-0008, PROPOSED)

El código está en el repositorio y verificado en local (`pnpm test:cloudflare`, `wrangler deploy --dry-run`). **No se creó ningún recurso ni se desplegó nada.** Pasos del líder, en orden:

1. Dominio de envío: `wrangler email sending enable paipay.org`; publicar SPF/DKIM/DMARC; comprobar con `wrangler email sending list`.
2. Colas: `wrangler queues create sgl-unsch-notifications-staging --message-retention-period-secs 3600` y `wrangler queues create sgl-unsch-notifications-dlq-staging`. La retención corta es deliberada: el mensaje de recuperación lleva el token.
3. Migración `009_recuperacion_contrasena.sql` con `pnpm db:migrate` (Neon primero en la rama de staging).
4. Hyperdrive: sustituir `REPLACE_WITH_HYPERDRIVE_ID` en `infra/cloudflare/workers/notifications/wrangler.jsonc` por el ID real.
5. Secretos: `wrangler secret put EDGE_INTERNAL_SECRET` en `sgl-unsch-evidence-pdf-worker-staging` y en `sgl-unsch-workflows-staging` (mismo valor que el Gateway). Variables de la API: `NOTIFICATIONS_INGEST_URL` = `https://<gateway>/internal/notifications/ingest` y `PASSWORD_RESET_BASE_URL` = URL pública de la pantalla de restablecimiento (el token se añade como `#token=`). Se guardan como variables del environment de GitHub `APP_NOTIFICATIONS_INGEST_URL` y `APP_PASSWORD_RESET_BASE_URL`; `deploy-cloudflare.mjs` las sube al Worker de la API en cada despliegue (cargarlas a mano en el Worker no sirve: el siguiente despliegue las pisa). Sin ellas, `POST /api/v1/auth/recuperar-contrasena` responde 503.
6. Browser Rendering: requiere plan Workers Paid; verificar cuotas y precio vigentes antes de activarlo.
7. Orden de despliegue (los service bindings deben existir): `evidence-pdf` → `notifications` → `edge-gateway` → `workflows` → API Container.
8. Frontend pendiente: pantallas «Olvidé mi contraseña» y «Restablecer contraseña» (PrimeReact, protocolo G0–G6).

Pruebas reales pendientes tras el despliegue: un correo de recuperación de extremo a extremo, un aviso de stock y un PDF de dossier abierto en un visor.
