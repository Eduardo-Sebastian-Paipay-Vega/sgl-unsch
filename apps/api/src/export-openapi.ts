import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp } from './app.setup';

/**
 * Escribe el contrato OpenAPI sin levantar el servidor ni conectar a la base:
 *   node dist/src/export-openapi.js [ruta]   (por defecto dist/openapi.json)
 * El CI lo publica como artefacto en cada ejecución.
 */
async function exportOpenApi(): Promise<void> {
  process.env.NODE_ENV ??= 'test';
  const target = resolve(process.argv[2] ?? resolve(__dirname, '../openapi.json'));
  const app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  await app.init();
  const document = buildOpenApiDocument(app);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(document, null, 2) + '\n');
  await app.close();
  process.stdout.write(`OpenAPI escrito en ${target} (${Object.keys(document.paths).length} rutas)\n`);
}

exportOpenApi().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
