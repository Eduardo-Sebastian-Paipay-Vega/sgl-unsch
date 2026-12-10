import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp, DOCS_PATH } from './app.setup';
import { loadEnvFile } from './config/load-env-file';
import { parseConfig } from './config/env.schema';

async function bootstrap(): Promise<void> {
  loadEnvFile();
  // Falla antes de crear la aplicación si el entorno es inválido (p. ej. JWT_SECRET corto en producción).
  parseConfig(process.env);

  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = configureApp(app);

  // Swagger UI solo fuera de producción; el contrato se publica como artefacto del CI.
  const docsEnabled = config.NODE_ENV !== 'production';
  if (docsEnabled) SwaggerModule.setup(DOCS_PATH, app, buildOpenApiDocument(app));

  await app.listen(config.PORT);
  const logger = app.get(Logger);
  logger.log(`SGL-UNSCH API escuchando en http://localhost:${config.PORT}/${config.API_PREFIX}`, 'Bootstrap');
  if (docsEnabled) logger.log(`Documentación OpenAPI en http://localhost:${config.PORT}/${DOCS_PATH}`, 'Bootstrap');
}

bootstrap().catch((error: unknown) => {
  // El logger de la aplicación puede no existir todavía: se escribe a stderr y se sale.
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
