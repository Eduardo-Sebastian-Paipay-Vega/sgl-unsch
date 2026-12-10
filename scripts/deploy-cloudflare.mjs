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
    'APP_REDIS_URL',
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
  'apps/web/wrangler.jsonc'
];

const generated = [];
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
      for (const producer of config.queues?.producers ?? []) producer.queue = 'sgl-unsch-domain-events-production';
      for (const consumer of config.queues?.consumers ?? []) consumer.queue = 'sgl-unsch-domain-events-production';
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
  if (process.env.CF_SKIP_OPENNEXT_BUILD !== 'true') run(['--filter', '@sgl-unsch/web', 'run', 'build:cloudflare']);
  const deployArgs = dryRun ? ['exec', 'wrangler', 'deploy', '--dry-run'] : ['exec', 'wrangler', 'deploy'];

  // Orden de publicación. Hay una dependencia circular: el Gateway enlaza por Service Binding
  // a los Workers de dominio y estos enlazan el Durable Object `SessionDO` del Gateway
  // (`script_name`). En el primer despliegue de un entorno se publica antes un Gateway
  // "bootstrap" sin los Service Bindings de dominio para que exista la clase Durable Object.
  const [apiConfig, gatewayConfig, ...rest] = generated;
  const domainAndWorkflowConfigs = rest.slice(0, 7);
  const webConfig = rest[7];

  if (process.env.CF_SKIP_API_CONTAINER !== 'true') run([...deployArgs, '--config', apiConfig]);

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

  for (const config of domainAndWorkflowConfigs) run([...deployArgs, '--config', config]);
  run([...deployArgs, '--config', gatewayConfig]);
  if (process.env.CF_SKIP_OPENNEXT_BUILD !== 'true') run([...deployArgs, '--config', webConfig]);

  if (!dryRun) {
    const secrets = JSON.stringify({
      DATABASE_URL: process.env.APP_DATABASE_URL,
      REDIS_URL: process.env.APP_REDIS_URL,
      JWT_SECRET: process.env.APP_JWT_SECRET,
      CORS_ORIGIN: process.env.APP_CORS_ORIGIN,
      EDGE_INTERNAL_SECRET: process.env.EDGE_INTERNAL_SECRET,
      R2_SIGNING_SECRET: process.env.R2_SIGNING_SECRET,
      TURNSTILE_SECRET: process.env.TURNSTILE_SECRET,
      TURNSTILE_HOSTNAMES: process.env.TURNSTILE_HOSTNAMES
    });
    const secretsFile = path.join(root, 'infra/cloudflare/api-container/.ci-secrets.json');
    fs.writeFileSync(secretsFile, secrets, { mode: 0o600 });
    try {
      run(['exec', 'wrangler', 'secret', 'bulk', secretsFile, '--config', generated[0]]);
    } finally {
      fs.rmSync(secretsFile, { force: true });
    }

    const edgeSecretsFile = path.join(root, 'infra/cloudflare/edge-gateway/.ci-secrets.json');
    fs.writeFileSync(
      edgeSecretsFile,
      JSON.stringify({
        EDGE_INTERNAL_SECRET: process.env.EDGE_INTERNAL_SECRET,
        R2_SIGNING_SECRET: process.env.R2_SIGNING_SECRET
      }),
      { mode: 0o600 }
    );
    try {
      run(['exec', 'wrangler', 'secret', 'bulk', edgeSecretsFile, '--config', generated[1]]);
    } finally {
      fs.rmSync(edgeSecretsFile, { force: true });
    }

    const integritySecretsFile = path.join(root, 'infra/cloudflare/workers/integrity/.ci-secrets.json');
    fs.writeFileSync(integritySecretsFile, JSON.stringify({ EDGE_INTERNAL_SECRET: process.env.EDGE_INTERNAL_SECRET }), {
      mode: 0o600
    });
    try {
      run(['exec', 'wrangler', 'secret', 'bulk', integritySecretsFile, '--config', generated[7]]);
    } finally {
      fs.rmSync(integritySecretsFile, { force: true });
    }
  } else {
    console.log(`Dry-run ${environment} empaquetado correctamente; no se hizo deploy ni se cargaron secretos.`);
  }
} finally {
  for (const file of generated) fs.rmSync(file, { force: true });
}

console.log(`Despliegue Cloudflare ${environment} completado.`);
