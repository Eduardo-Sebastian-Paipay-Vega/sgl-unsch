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
  // Fronteras multi-modulares (ADR-006, M1-01): paquetes *-core y core-kernel sin Node/NestJS ni cruces entre dominios.
  {
    files: ['packages/core-kernel/**/*.ts', 'packages/*-core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@nestjs/*', 'apps/*', '**/apps/**'], message: 'Los paquetes portables no pueden depender de NestJS ni de apps/* (ADR-006).' },
            { group: ['../*-core', '../*-core/**'], message: 'Prohibido importar otro dominio *-core por ruta relativa; usar @sgl-unsch/contracts o eventos (ADR-006).' }
          ],
          paths: [
            { name: 'ioredis', message: 'Prohibido ioredis en paquetes portables (ADR-006 / D-MIG-04).' },
            { name: 'sharp', message: 'Prohibido sharp en paquetes portables (no corre en Workers).' },
            { name: 'express', message: 'Prohibido express en paquetes portables.' },
            { name: 'helmet', message: 'Prohibido helmet en paquetes portables.' },
            { name: 'nestjs-pino', message: 'Prohibido nestjs-pino en paquetes portables.' },
            { name: 'pino', message: 'Prohibido pino en paquetes portables.' },
            { name: 'pino-http', message: 'Prohibido pino-http en paquetes portables.' },
            { name: 'class-validator', message: 'Usar Zod desde @sgl-unsch/contracts en paquetes portables (ADR-006).' },
            { name: 'class-transformer', message: 'Prohibido class-transformer en paquetes portables.' },
            { name: 'node:fs', message: 'Prohibido node:fs en paquetes portables.' },
            { name: 'fs', message: 'Prohibido fs en paquetes portables.' },
            { name: 'node:net', message: 'Prohibido node:net en paquetes portables.' },
            { name: 'net', message: 'Prohibido net en paquetes portables.' },
            { name: 'node:child_process', message: 'Prohibido node:child_process en paquetes portables.' },
            { name: 'child_process', message: 'Prohibido child_process en paquetes portables.' },
            { name: 'node:cluster', message: 'Prohibido node:cluster en paquetes portables.' },
            { name: 'cluster', message: 'Prohibido cluster en paquetes portables.' }
          ]
        }
      ]
    }
  },
  ...['identity', 'assets', 'support', 'analytics', 'integrity', 'academic'].map((mod) => ({
    files: [`packages/${mod}-core/**/*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', 'apps/*', '**/apps/**', '../*-core', '../*-core/**'],
              message: `Frontera multi-modular (${mod}-core): prohibido acoplarse a NestJS, apps/* u otro *-core (ADR-006).`
            },
            ...['identity', 'assets', 'support', 'analytics', 'integrity', 'academic']
              .filter((other) => other !== mod)
              .map((other) => ({
                group: [`@sgl-unsch/${other}-core`, `@sgl-unsch/${other}-core/*`],
                message: `Frontera multi-modular (ADR-006): ${mod}-core no puede importar @sgl-unsch/${other}-core; usar @sgl-unsch/contracts o eventos Outbox/Queues.`
              }))
          ]
        }
      ]
    }
  })),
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
