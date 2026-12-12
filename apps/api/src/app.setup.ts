import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { APP_CONFIG } from './config/config.module';
import type { AppConfig } from './config/env.schema';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { OperationalMetricsService } from './modules/health/operational-metrics.service';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

export const DOCS_PATH = 'api/docs';

/** Middleware que registra duración y clase de estado; no guarda rutas ni cabeceras. */
export function createRequestMetricsMiddleware(metrics: Pick<OperationalMetricsService, 'record'>) {
  return (req: { originalUrl?: string; url?: string }, res: { statusCode: number; on(event: 'finish', cb: () => void): unknown }, next: () => void): void => {
    const path = req.originalUrl ?? req.url ?? '';
    if (/(^|\/)health(\/|\?|$)/.test(path)) return next();
    const start = process.hrtime.bigint();
    res.on('finish', () => metrics.record(Number(process.hrtime.bigint() - start) / 1e6, res.statusCode));
    next();
  };
}

/**
 * Configuración HTTP común a main.ts, a la exportación de OpenAPI y a las pruebas e2e,
 * para que lo probado sea exactamente lo que se despliega.
 */
export function configureApp(app: INestApplication): AppConfig {
  const config = app.get<AppConfig>(APP_CONFIG);

  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();

  // Las sondas quedan fuera del prefijo versionado: /health/live y /health/ready.
  app.setGlobalPrefix(config.API_PREFIX, {
    exclude: [
      { path: 'health/live', method: RequestMethod.GET },
      { path: 'health/ready', method: RequestMethod.GET }
    ]
  });

  // Latencia por petición para decidir T-04/T-05; las sondas /health no cuentan (las dispara el calentamiento).
  const metrics = app.get(OperationalMetricsService, { strict: false });
  app.use(createRequestMetricsMiddleware(metrics));

  // Cabeceras de seguridad. La CSP admite los estilos y scripts en línea de Swagger UI.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"]
        }
      },
      crossOriginResourcePolicy: { policy: 'same-site' }
    })
  );

  const allowedOrigins = config.CORS_ORIGIN
    ? config.CORS_ORIGIN.split(',').map((origin) => origin.trim())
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
    // Cabeceras de respuesta que el cliente lee entre orígenes.
    exposedHeaders: ['Retry-After', 'X-Min-App-Version', 'X-Correlation-Id', 'X-Request-Id', 'ETag']
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true }
    })
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor(app.get(Reflector)));

  return config;
}

/** Documento OpenAPI de la API. Lo sirven /api/docs y `pnpm --filter @sgl-unsch/api openapi:export`. */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const document = new DocumentBuilder()
    .setTitle('SGL-UNSCH — API Institucional de Gestión de Laboratorios')
    .setDescription(
      'Especificación OpenAPI de la API del Sistema de Gestión Integral de Laboratorios de la UNSCH (IS-488). ' +
        'Los errores siguen Problem Details (RFC 9457) con `application/problem+json`.'
    )
    .setVersion(app.get<AppConfig>(APP_CONFIG).APP_VERSION)
    .addBearerAuth()
    .addTag('Integridad y Salud del Sistema')
    .addTag('M1: Identidad y Gobierno UNSCH')
    .addTag('M2: Activos y Patrimonio')
    .addTag('M3: Mesa de Ayuda y SST')
    .addTag('M4: Analítica y Calidad')
    .addTag('M5: Integridad del Núcleo')
    .addTag('M6: Prácticas Académicas UNSCH')
    .build();
  return SwaggerModule.createDocument(app, document);
}
