import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Carga el primer .env que exista: el del directorio de trabajo o el de la raíz del monorepo
 * (desde dist/src/config). No pisa variables ya definidas; en Docker no hay archivo y mandan
 * las variables del compose.
 */
export function loadEnvFile(): void {
  const candidates = [resolve(process.cwd(), '.env'), resolve(__dirname, '../../../../../.env')];
  const envFile = candidates.find((file) => existsSync(file));
  if (envFile) process.loadEnvFile(envFile);
}
