import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const environment = process.env.CF_DEPLOY_ENV;
const dryRun = process.env.CF_DEPLOY_DRY_RUN === 'true';
if (!['staging', 'production'].includes(environment ?? '')) {
  throw new Error('CF_DEPLOY_ENV debe ser staging o production.');
}

// Hostname público del Worker OpenNext (variable `CF_WEB_HOSTNAME` del GitHub Environment):
// p. ej. `staging.paipay.org` en staging y `paipay.org` en producción. Su zona debe estar
// activa en la cuenta Cloudflare: Wrangler crea el registro DNS y el certificado del Custom Domain.
const webHostname = (process.env.CF_WEB_HOSTNAME ?? '').trim().toLowerCase();
if (!/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(webHostname)) {
  throw new Error('CF_WEB_HOSTNAME debe ser un hostname válido sin esquema ni ruta (p. ej. staging.paipay.org).');
}
const apiHostname = (process.env.CF_API_HOSTNAME ?? '').trim().toLowerCase();
if (apiHostname && !/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(apiHostname)) {
  throw new Error('CF_API_HOSTNAME debe ser un hostname válido sin esquema ni ruta (p. ej. api.paipay.org).');
}
if (!dryRun && process.env.APP_SESSION_DO_BASE_URL && !apiHostname) {
  throw new Error(
    'CF_API_HOSTNAME es obligatorio al publicar API_SESSION_DO_BASE_URL para exponer el Gateway a SessionDO.'
  );
}
// Valores derivables del hostname si el environment no los fija explícitamente.
process.env.APP_CORS_ORIGIN ||= `https://${webHostname}`;
process.env.TURNSTILE_HOSTNAMES ||= webHostname;
process.env.NEXT_PUBLIC_SITE_URL ||= `https://${webHostname}`;

const required = ['CF_HYPERDRIVE_ID'];
if (environment === 'production') required.push('CF_CONFIG_KV_ID');
if (!dryRun) {
  required.push(
    'CLOUDFLARE_API_TOKEN',
    'CLOUDFLARE_ACCOUNT_ID',
    'APP_DATABASE_URL',
    'APP_JWT_SECRET',
    'APP_CORS_ORIGIN',
    'EDGE_INTERNAL_SECRET',
    'R2_SIGNING_SECRET',
    'TURNSTILE_SECRET',
    'TURNSTILE_HOSTNAMES',
    'NEXT_PUBLIC_TURNSTILE_SITE_KEY'
  );
} else {
  process.env.TURNSTILE_SECRET ||= 'dry-run-only';
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||= '1x00000000000000000000AA';
}
// Redis es opcional cuando las sesiones viven en Durable Objects (APP_SESSION_DO_BASE_URL):
// la API solo lo usaría como caché. Sin Durable Objects, sigue siendo obligatorio.
if (!dryRun && !process.env.APP_SESSION_DO_BASE_URL) required.push('APP_REDIS_URL');
// La consola de Neon copia por defecto el endpoint pooled (-pooler), que la API rechaza al arrancar
// (rompe el aislamiento RLS por sesión). El endpoint directo es el mismo host sin "-pooler".
if (process.env.APP_DATABASE_URL) {
  if (!/^postgres(ql)?:\/\//.test(process.env.APP_DATABASE_URL)) {
    throw new Error('APP_DATABASE_URL debe empezar por postgresql://');
  }
  const direct = process.env.APP_DATABASE_URL.replace(/(@[^/?#]*?)-pooler\./i, '$1.');
  if (direct !== process.env.APP_DATABASE_URL) {
    console.warn('APP_DATABASE_URL usaba el endpoint pooled de Neon: se usa el directo.');
    process.env.APP_DATABASE_URL = direct;
  }
}
// NestJS solo acepta redis:// o rediss://; una URL REST (https://, p. ej. Upstash) tumba el arranque.
if (process.env.APP_REDIS_URL && !/^rediss?:\/\//.test(process.env.APP_REDIS_URL)) {
  throw new Error('APP_REDIS_URL debe empezar por redis:// o rediss:// (no la URL REST https://). Quítela si se usa SessionDO.');
}
const missing = required.filter((key) => !process.env[key]);
if (missing.length) throw new Error(`Faltan variables/secretos del entorno ${environment}: ${missing.join(', ')}`);

const suffix = environment === 'staging' ? 'staging' : 'production';
const configs = [
  'infra/cloudflare/api-container/wrangler.jsonc',
  'infra/cloudflare/edge-gateway/wrangler.jsonc',
  'infra/cloudflare/workers/identity/wrangler.jsonc',
  'infra/cloudflare/workers/assets/wrangler.jsonc',
  'infra/cloudflare/workers/support/wrangler.jsonc',
  'infra/cloudflare/workers/analytics/wrangler.jsonc',
  'infra/cloudflare/workers/academic/wrangler.jsonc',
  'infra/cloudflare/workers/integrity/wrangler.jsonc',
  'infra/cloudflare/workflows/wrangler.jsonc',
  'apps/web/wrangler.jsonc',
  // Workers de apoyo (CHG-0008): `workflows` los enlaza por Service Binding, así que se publican antes.
  'infra/cloudflare/workers/notifications/wrangler.jsonc',
  'infra/cloudflare/workers/evidence-pdf/wrangler.jsonc'
];

const generated = [];
const skippedDryRunChecks = [];
function run(args, cwd = root) {
  const result = spawnSync('pnpm', args, {
    cwd,
    stdio: 'inherit',
    env: process.env,
    shell: process.platform === 'win32'
  });
  if (result.status !== 0) throw new Error(`Falló: pnpm ${args.join(' ')}`);
}

function workerExists(name) {
  const result = spawnSync('pnpm', ['exec', 'wrangler', 'deployments', 'list', '--name', name], {
    cwd: root,
    stdio: 'pipe',
    env: process.env,
    shell: process.platform === 'win32'
  });
  if (result.status === 0) return true;
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  // 10007 = el Worker no existe. Cualquier otro error (token, red) detiene el despliegue
  // para no publicar un Gateway bootstrap sobre un entorno ya en servicio.
  if (output.includes('10007')) return false;
  throw new Error(`No se pudo comprobar si existe ${name}:\n${output}`);
}

function uploadSecrets(config, relativePath, values) {
  const secretsFile = path.join(root, relativePath);
  fs.writeFileSync(secretsFile, JSON.stringify(values), { mode: 0o600 });
  try {
    run(['exec', 'wrangler', 'secret', 'bulk', relativePath, '--config', config]);
  } finally {
    fs.rmSync(secretsFile, { force: true });
  }
}

try {
  for (const relative of configs) {
    const source = path.join(root, relative);
    const config = JSON.parse(fs.readFileSync(source, 'utf8'));
    config.workers_dev = false;
    if (environment === 'production') {
      config.name = config.name.replace(/-staging$/, '-production');
      config.vars = { ...config.vars, APP_ENV: 'production' };
      if (config.hyperdrive)
        config.hyperdrive.forEach((binding) => {
          binding.id = process.env.CF_HYPERDRIVE_ID;
        });
      for (const binding of config.kv_namespaces ?? []) binding.id = process.env.CF_CONFIG_KV_ID;
      for (const binding of config.r2_buckets ?? []) binding.bucket_name = 'sgl-unsch-evidencias-production';
      if (relative === 'infra/cloudflare/workers/notifications/wrangler.jsonc') {
        // Cola propia de notificaciones (no la de eventos de dominio).
        for (const producer of config.queues?.producers ?? []) producer.queue = producer.queue.replace(/-staging$/, '-production');
        for (const consumer of config.queues?.consumers ?? []) {
          consumer.queue = consumer.queue.replace(/-staging$/, '-production');
          consumer.dead_letter_queue = consumer.dead_letter_queue?.replace(/-staging$/, '-production');
        }
      } else {
        for (const producer of config.queues?.producers ?? []) producer.queue = 'sgl-unsch-domain-events-production';
        for (const consumer of config.queues?.consumers ?? []) consumer.queue = 'sgl-unsch-domain-events-production';
      }
      for (const dataset of config.analytics_engine_datasets ?? [])
        dataset.dataset = 'sgl_unsch_edge_metrics_production';
      for (const workflow of config.workflows ?? []) workflow.name = workflow.name.replace(/-staging$/, '-production');
      for (const binding of config.services ?? [])
        binding.service = binding.service.replace(/-staging$/, '-production');
      for (const binding of config.durable_objects?.bindings ?? []) {
        if (binding.script_name) binding.script_name = binding.script_name.replace(/-staging$/, '-production');
      }
      if (relative === 'infra/cloudflare/edge-gateway/wrangler.jsonc') {
        config.vars.ORIGIN_API_URL = undefined;
        config.services = config.services.filter(
          (service) => service.binding !== 'ORIGIN_API_SERVICE' || service.service
        );
      }
    } else if (config.hyperdrive) {
      config.hyperdrive.forEach((binding) => {
        binding.id = process.env.CF_HYPERDRIVE_ID;
      });
    }

    if (relative === 'apps/web/wrangler.jsonc') {
      config.routes = [{ pattern: webHostname, custom_domain: true }];
    }

    if (relative === 'infra/cloudflare/edge-gateway/wrangler.jsonc') {
      if (apiHostname) config.routes = [{ pattern: apiHostname, custom_domain: true }];
      if (process.env.CF_ORIGIN_API_URL) {
        config.vars = { ...config.vars, ORIGIN_API_URL: process.env.CF_ORIGIN_API_URL };
      }
    }

    const output = source.replace(/\.jsonc$/, '.ci.generated.jsonc');
    fs.writeFileSync(output, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
    // Keep Wrangler arguments relative; absolute Windows paths contain spaces and break
    // argument parsing when pnpm.cmd is started through a shell.
    generated.push(path.relative(root, output));
  }

  if (process.env.CF_SKIP_OPENNEXT_BUILD === 'true' && !dryRun) {
    throw new Error('CF_SKIP_OPENNEXT_BUILD solo se permite en modo dry-run.');
  }
  if (process.env.CF_SKIP_API_CONTAINER === 'true' && !dryRun) {
    throw new Error('CF_SKIP_API_CONTAINER solo se permite en modo dry-run.');
  }
  // `@sgl-unsch/contracts` se consume desde `dist/`: en un checkout limpio (CI) hay que
  // compilarlo antes de empaquetar la web y la imagen de la API.
  run(['--filter', '@sgl-unsch/contracts', 'run', 'build']);
  if (process.env.CF_SKIP_OPENNEXT_BUILD !== 'true') run(['--filter', '@sgl-unsch/web', 'run', 'build:cloudflare']);
  else skippedDryRunChecks.push('build/empaquetado OpenNext (web)');
  const deployArgs = dryRun ? ['exec', 'wrangler', 'deploy', '--dry-run'] : ['exec', 'wrangler', 'deploy'];

  // Orden de publicación. Hay una dependencia circular: el Gateway enlaza por Service Binding
  // a los Workers de dominio y estos enlazan el Durable Object `SessionDO` del Gateway
  // (`script_name`). En el primer despliegue de un entorno se publica antes un Gateway
  // "bootstrap" sin los Service Bindings de dominio para que exista la clase Durable Object.
  const [apiConfig, gatewayConfig, ...rest] = generated;
  const domainAndWorkflowConfigs = rest.slice(0, 7);
  const webConfig = rest[7];
  const supportWorkerConfigs = rest.slice(8);

  // T-03: el Container valida la sesión por Service Binding al Gateway (sin internet) cuando el Gateway ya
  // existe. En el primer despliegue de un entorno no existe todavía: se usa la URL pública y el siguiente
  // despliegue añade el binding.
  const gatewayWorker = `sgl-unsch-edge-gateway-${suffix}`;
  if (process.env.APP_SESSION_DO_BASE_URL && (dryRun || workerExists(gatewayWorker))) {
    const api = JSON.parse(fs.readFileSync(apiConfig, 'utf8'));
    api.services = [...(api.services ?? []), { binding: 'EDGE_GATEWAY', service: gatewayWorker }];
    fs.writeFileSync(apiConfig, `${JSON.stringify(api, null, 2)}\n`, { mode: 0o600 });
  }

  if (process.env.CF_SKIP_API_CONTAINER !== 'true') run([...deployArgs, '--config', apiConfig]);
  else skippedDryRunChecks.push('paquete API Container (requiere Docker)');
  if (!dryRun) {
    uploadSecrets(apiConfig, 'infra/cloudflare/api-container/.ci-secrets.json', {
      DATABASE_URL: process.env.APP_DATABASE_URL,
      // Sin Redis se sube vacío (no se omite) para pisar un valor anterior ya cargado en el Worker;
      // el Container y env.schema tratan la cadena vacía como ausente.
      REDIS_URL: process.env.APP_REDIS_URL || '',
      SESSION_DO_BASE_URL: process.env.APP_SESSION_DO_BASE_URL || undefined,
      JWT_SECRET: process.env.APP_JWT_SECRET,
      CORS_ORIGIN: process.env.APP_CORS_ORIGIN,
      EDGE_INTERNAL_SECRET: process.env.EDGE_INTERNAL_SECRET,
      // Opcional (T-04/T-05): habilita GET /api/v1/health/metrics; sin él responde 404.
      METRICS_TOKEN: process.env.APP_METRICS_TOKEN || undefined,
      // Recuperación de contraseña (CHG-0008). Sin ambas, POST /auth/recuperar-contrasena responde 503.
      // Se suben vacías (no se omiten) para que quitar la variable en GitHub también la quite del Worker.
      NOTIFICATIONS_INGEST_URL: process.env.APP_NOTIFICATIONS_INGEST_URL || '',
      PASSWORD_RESET_BASE_URL: process.env.APP_PASSWORD_RESET_BASE_URL || '',
      R2_SIGNING_SECRET: process.env.R2_SIGNING_SECRET,
      // Base pública del edge-gateway con la que el Container firma las URLs de R2 (evidencias e imágenes del landing).
      R2_PUBLIC_EDGE_URL: process.env.R2_PUBLIC_EDGE_URL || `https://${webHostname}`,
      TURNSTILE_SECRET: process.env.TURNSTILE_SECRET,
      TURNSTILE_HOSTNAMES: process.env.TURNSTILE_HOSTNAMES
    });
  }

  const identityWorker = `sgl-unsch-identity-worker-${suffix}`;
  if (dryRun || !workerExists(identityWorker)) {
    console.log(`${identityWorker} no existe: primer despliegue, se publica el Gateway en modo bootstrap.`);
    const gateway = JSON.parse(fs.readFileSync(gatewayConfig, 'utf8'));
    gateway.services = (gateway.services ?? []).filter((service) => service.binding === 'ORIGIN_API_SERVICE');
    const bootstrapConfig = gatewayConfig.replace(/\.ci\.generated\.jsonc$/, '.bootstrap.ci.generated.jsonc');
    fs.writeFileSync(bootstrapConfig, `${JSON.stringify(gateway, null, 2)}\n`, { mode: 0o600 });
    generated.push(bootstrapConfig);
    run([...deployArgs, '--config', bootstrapConfig]);
  }

  // notifications y evidence-pdf primero: `workflows` (en domainAndWorkflowConfigs) los referencia.
  for (const config of supportWorkerConfigs) run([...deployArgs, '--config', config]);

  for (const config of domainAndWorkflowConfigs) {
    run([...deployArgs, '--config', config]);
    if (!dryRun && config === generated[7]) {
      uploadSecrets(config, 'infra/cloudflare/workers/integrity/.ci-secrets.json', {
        EDGE_INTERNAL_SECRET: process.env.EDGE_INTERNAL_SECRET
      });
    }
  }
  run([...deployArgs, '--config', gatewayConfig]);
  if (!dryRun) {
    uploadSecrets(gatewayConfig, 'infra/cloudflare/edge-gateway/.ci-secrets.json', {
      EDGE_INTERNAL_SECRET: process.env.EDGE_INTERNAL_SECRET,
      R2_SIGNING_SECRET: process.env.R2_SIGNING_SECRET
    });
  }
  if (process.env.CF_SKIP_OPENNEXT_BUILD !== 'true') run([...deployArgs, '--config', webConfig]);

  if (dryRun) {
    const detail = skippedDryRunChecks.length ? `; omitido: ${skippedDryRunChecks.join(', ')}` : '';
    console.log(`Dry-run ${environment} completado sin publicar ni cargar secretos${detail}.`);
  }
} finally {
  for (const file of generated) fs.rmSync(file, { force: true });
}

if (!dryRun) console.log(`Despliegue Cloudflare ${environment} completado.`);
