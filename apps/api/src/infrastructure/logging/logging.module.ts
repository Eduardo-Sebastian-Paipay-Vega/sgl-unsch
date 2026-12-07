import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';
import { resolveCorrelationId } from '../../common/http/correlation-id';
import { safeUrl } from '../../common/http/safe-url';

/**
 * Logs estructurados en JSON con pino (RNF de observabilidad, M5).
 * - Cada línea lleva `req.id` = identificador de correlación (X-Correlation-Id).
 * - Nunca se registran credenciales: se ocultan Authorization, Cookie, Set-Cookie y los
 *   campos de contraseña o token del cuerpo.
 * - Las sondas de salud no se registran para no inundar el log.
 * - En desarrollo se imprime legible con pino-pretty; en pruebas, silencio.
 */
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        pinoHttp: {
          level: config.LOG_LEVEL ?? (config.NODE_ENV === 'test' ? 'silent' : config.NODE_ENV === 'production' ? 'info' : 'debug'),
          genReqId: resolveCorrelationId,
          customProps: () => ({ service: 'sgl-api' }),
          // Sin cabeceras, sin IP ni query string: solo lo necesario para trazar la petición.
          serializers: {
            req: (req: { id: unknown; method: string; url: string }) => ({
              id: req.id,
              method: req.method,
              url: safeUrl(req.url)
            }),
            res: (res: { statusCode: number }) => ({ statusCode: res.statusCode })
          },
          autoLogging: { ignore: (req) => (req.url ?? '').startsWith('/health/') },
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'req.headers["x-csrf-token"]',
              'res.headers["set-cookie"]',
              '*.password',
              '*.passwordHash',
              '*.password_hash',
              '*.token',
              '*.refreshToken',
              '*.tokenPublicoQr',
              '*.token_publico_qr',
              '*.dni'
            ],
            censor: '[OCULTO]'
          },
          transport:
            config.NODE_ENV === 'development'
              ? { target: 'pino-pretty', options: { singleLine: true, translateTime: 'SYS:HH:MM:ss' } }
              : undefined
        }
      })
    })
  ]
})
export class LoggingModule {}
