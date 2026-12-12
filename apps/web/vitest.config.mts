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
    restoreMocks: true,
    // Con la corrida completa en paralelo (jsdom + PrimeReact) algunas pantallas pesadas
    // superaban los 5 s por defecto y pasan solas. Se amplía el margen; no se ocultan fallos.
    testTimeout: 20000,
    hookTimeout: 20000
  }
});
