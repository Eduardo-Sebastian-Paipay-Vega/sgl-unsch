import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const PLACEHOLDER_VALUES = new Set([
  'postgresql://sgl_user:sgl_password_local@localhost:5432/sgl_unsch',
  'sgl_password_local'
]);

/**
 * Carga el primer .env que exista: el del directorio de trabajo o el de la raíz del monorepo
 * (desde dist/src/config). No pisa variables ya definidas salvo que contengan placeholders locales.
 */
export function loadEnvFile(): void {
  const candidates = [resolve(process.cwd(), '.env'), resolve(__dirname, '../../../../../.env')];
  const envFile = candidates.find((file) => existsSync(file));
  if (!envFile) return;

  process.loadEnvFile(envFile);

  const lines = readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    const current = process.env[key];
    if (!current || PLACEHOLDER_VALUES.has(current)) {
      process.env[key] = val;
    }
  }
}
