// Configuración única de ESLint 9 (flat config) para el monorepo (F2-03).
// Cada paquete ejecuta `eslint .` desde su carpeta; esta configuración se encuentra subiendo directorios.
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const root = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: `${root}/apps/web` });

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.open-next/**',
      '**/.wrangler/**',
      '**/coverage/**',
      '**/next-env.d.ts',
      '**/*.tsbuildinfo',
      '.agents/**',
      '.claude/**',
      '.codex/**',
      '.cursor/**',
      'scr/**'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': ['warn', { fixStyle: 'inline-type-imports' }],
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }]
    }
  },
  // Scripts de Node (migrador, verificadores de requisitos, configuraciones).
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-console': 'off', '@typescript-eslint/no-require-imports': 'off' }
  },
  // API NestJS: los decoradores necesitan importaciones de valor para emitir metadatos.
  {
    files: ['apps/api/**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: { '@typescript-eslint/consistent-type-imports': 'off' }
  },
  {
    files: ['apps/api/src/main.ts', 'apps/api/src/export-openapi.ts'],
    rules: { 'no-console': 'off' }
  },
  {
    files: ['apps/api/test/**/*.ts'],
    languageOptions: { globals: { ...globals.jest } }
  },
  {
    files: ['infra/cloudflare/**/*.ts'],
    languageOptions: { globals: { ...globals.serviceworker, ...globals.browser } }
  },
  {
    files: ['tests/load/**/*.js'],
    languageOptions: { globals: { __ENV: 'readonly', open: 'readonly', console: 'readonly' } }
  },
  // Web Next.js: reglas de Next (core web vitals) y hooks de React.
  ...compat.extends('next/core-web-vitals').map((config) => ({ ...config, files: ['apps/web/**/*.{ts,tsx,js,mjs}'] })),
  {
    files: ['apps/web/**/*.{ts,tsx,js,mjs}'],
    settings: { next: { rootDir: `${root}/apps/web/` } },
    languageOptions: { globals: { ...globals.browser, ...globals.node } }
  },
  // Siempre al final: desactiva las reglas de estilo que decide Prettier.
  prettier
);
