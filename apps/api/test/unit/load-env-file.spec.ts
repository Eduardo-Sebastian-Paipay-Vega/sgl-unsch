import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnvFile } from '../../src/config/load-env-file';

describe('loadEnvFile', () => {
  let dir: string;
  let file: string;
  const messages: string[] = [];
  const log = (message: string): void => {
    messages.push(message);
  };

  beforeEach(() => {
    messages.length = 0;
    dir = mkdtempSync(join(tmpdir(), 'sgl-env-'));
    file = join(dir, '.env');
    writeFileSync(file, 'FOO=desde-archivo\nDATABASE_URL="postgresql://x"\nVACIA=valor\n');
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('en producción no carga ningún archivo', () => {
    const env: NodeJS.ProcessEnv = { NODE_ENV: 'production' };
    expect(loadEnvFile({ candidates: [file], env, log })).toBeUndefined();
    expect(env.FOO).toBeUndefined();
    expect(messages).toHaveLength(0);
  });

  it('en producción lo carga solo con SGL_LOAD_ENV_FILE=1', () => {
    const env: NodeJS.ProcessEnv = { NODE_ENV: 'production', SGL_LOAD_ENV_FILE: '1' };
    expect(loadEnvFile({ candidates: [file], env, log })).toBe(file);
    expect(env.FOO).toBe('desde-archivo');
  });

  it('fuera de producción carga el archivo, avisa cuál fue y no pisa variables definidas', () => {
    const env: NodeJS.ProcessEnv = { FOO: 'previa', VACIA: '' };
    expect(loadEnvFile({ candidates: [join(dir, 'no-existe'), file], env, log })).toBe(file);
    expect(env).toMatchObject({ FOO: 'previa', DATABASE_URL: 'postgresql://x', VACIA: 'valor' });
    expect(messages).toEqual([expect.stringContaining(file)]);
  });

  it('sin archivo no hace nada', () => {
    expect(loadEnvFile({ candidates: [join(dir, 'no-existe')], env: {}, log })).toBeUndefined();
  });
});
