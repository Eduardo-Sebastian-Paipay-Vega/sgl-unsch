import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const PLACEHOLDER_VALUES = new Set([
  'postgresql://sgl_user:sgl_password_local@localhost:5432/sgl_unsch',
  'sgl_password_local'
]);

export interface LoadEnvFileOptions {
  /** Archivos candidatos en orden de prioridad (por defecto, el del cwd y el de la raíz del monorepo). */
  candidates?: string[];
  /** Variables de entorno de partida (por defecto, `process.env`). */
  env?: NodeJS.ProcessEnv;
  /** Salida de avisos (por defecto, `console.warn`). */
  log?: (message: string) => void;
}

/**
 * Carga el primer .env que exista: el del directorio de trabajo o el de la raíz del monorepo
 * (desde dist/src/config). No pisa variables ya definidas salvo que contengan placeholders locales.
 *
 * Con `NODE_ENV=production` no se carga ningún archivo (en Cloudflare las variables llegan del
 * entorno del Container y un `.env` local haría que las pruebas en "modo producción" heredaran
 * variables que allí no existen). Para forzarlo, defina `SGL_LOAD_ENV_FILE=1`.
 * Siempre que se carga un archivo se avisa de cuál fue. Devuelve la ruta cargada o `undefined`.
 */
export function loadEnvFile(options: LoadEnvFileOptions = {}): string | undefined {
  const env = options.env ?? process.env;
  const log = options.log ?? ((message: string) => console.warn(message));

  if (env.NODE_ENV === 'production' && env.SGL_LOAD_ENV_FILE !== '1') return undefined;

  const candidates = options.candidates ?? [
    resolve(process.cwd(), '.env'),
    resolve(__dirname, '../../../../../.env')
  ];
  const envFile = candidates.find((file) => existsSync(file));
  if (!envFile) return undefined;

  if (env === process.env) process.loadEnvFile(envFile); // respeta comillas, comentarios y `export`
  log(`[config] Variables cargadas desde ${envFile}`);

  const lines = readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    const current = env[key];
    if (current === undefined || current === '' || PLACEHOLDER_VALUES.has(current)) {
      env[key] = val;
    }
  }
  return envFile;
}
