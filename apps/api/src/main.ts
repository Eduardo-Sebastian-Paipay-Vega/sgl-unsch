import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { AuditLogInterceptor } from './common/interceptors/audit-log.interceptor';
import { DynamicRbacGuard } from './common/guards/dynamic-rbac.guard';

/**
 * Carga el primer .env que exista: el del directorio de trabajo o el de la raíz del monorepo
 * (desde dist/src/main.js). No pisa variables ya definidas; en Docker no hay archivo y mandan
 * las variables del compose.
 */
function loadEnvFile(): void {
  const candidates = [resolve(process.cwd(), '.env'), resolve(__dirname, '../../../../.env')];
  const envFile = candidates.find((file) => existsSync(file));
  if (envFile) process.loadEnvFile(envFile);
}

/** En producción no se arranca con un secreto JWT ausente o corto. */
function assertProductionSecrets(): void {
  if (process.env.NODE_ENV !== 'production') return;
  const secret = process.env.JWT_SECRET ?? '';
  if (secret.length < 32) {
    throw new Error('JWT_SECRET es obligatorio en producción y debe tener al menos 32 caracteres.');
  }
}

async function bootstrap() {
  const logger = new Logger('SGL-UNSCH-Bootstrap');
  loadEnvFile();
  assertProductionSecrets();
  const app = await NestFactory.create(AppModule);

  // Prefijo global de versión de API
  const globalPrefix = process.env.API_PREFIX || 'api/v1';
  app.setGlobalPrefix(globalPrefix);

  // Configuración de CORS institucional
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : ['http://localhost:3000', 'https://laboratorios.unsch.edu.pe'];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    // Cabeceras que envía apiFetch (apps/web/src/shared/api/client.ts) y las de trazabilidad.
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Idempotency-Key',
      'If-Match',
      'X-App-Version',
      'X-Correlation-Id',
      'X-Request-Id',
      // Token CSRF que exigen las peticiones que modifican datos (RF-001, RN-SEG-21).
      'X-CSRF-Token'
    ],
    // Cabeceras de respuesta que el cliente lee entre orígenes (no están en la lista segura de CORS).
    exposedHeaders: [
      'Retry-After',
      'X-Min-App-Version',
      'X-Correlation-Id',
      'X-Request-Id',
      'ETag'
    ]
  });

  // Tubería global de validación de DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true }
    })
  );

  // Filtros e Interceptores Globales
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    new TransformInterceptor(),
    new AuditLogInterceptor()
  );

  // Guard de RBAC dinámico institucional
  const reflector = app.get(Reflector);
  app.useGlobalGuards(new DynamicRbacGuard(reflector));

  // Documentación de Contratos con Swagger / OpenAPI 3.1
  const config = new DocumentBuilder()
    .setTitle('SGL-UNSCH — API Institucional de Gestión de Laboratorios')
    .setDescription(
      'Especificación OpenAPI de los 89 Requisitos Funcionales del Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488).'
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('Integridad y Salud del Sistema')
    .addTag('M1: Identidad y Gobierno UNSCH')
    .addTag('M2: Activos y Patrimonio')
    .addTag('M3: Mesa de Ayuda y SST')
    .addTag('M4: Analítica y Calidad')
    .addTag('M5: Integridad del Núcleo')
    .addTag('M6: Prácticas Académicas UNSCH')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port);
  logger.log(`🚀 SGL-UNSCH API escuchando en http://localhost:${port}/${globalPrefix}`);
  logger.log(`📖 Documentación Swagger OpenAPI disponible en http://localhost:${port}/api/docs`);
}

bootstrap();
