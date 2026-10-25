import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AuditLog');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const method = request.method;

    // Solo se auditan mutaciones de estado
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const url = request.url;
      const ip = request.ip;
      const user = (request as unknown as { user?: { id?: string; email?: string } }).user;
      const startTime = Date.now();

      return next.handle().pipe(
        tap(() => {
          const duration = Date.now() - startTime;
          this.logger.log(
            `AUDIT_EVENT: [${method}] ${url} | Actor: ${user?.email || 'ANONYMOUS'} (${user?.id || 'NO_ID'}) | IP: ${ip} | Duration: ${duration}ms`
          );
        })
      );
    }

    return next.handle();
  }
}
