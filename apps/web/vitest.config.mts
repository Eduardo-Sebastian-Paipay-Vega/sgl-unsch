import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const root = dirname(fileURLToPath(import.meta.url));
const here = (path: string) => resolve(root, path).replace(/\\/g, '/');

/** Pruebas del frontend (F2-04): componentes con Testing Library sobre jsdom. */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${here('src')}/` },
      // Los contratos se prueban desde el código fuente, sin exigir compilarlos antes.
      { find: /^@sgl-unsch\/contracts$/, replacement: here('../../packages/contracts/src/index.ts') }
    ]
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    restoreMocks: true
  }
});
