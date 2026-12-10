import { CallHandler, ExecutionContext, Injectable, NestInterceptor, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import type { ApiResponse } from '@sgl-unsch/contracts';

const SKIP_TRANSFORM_KEY = 'skipTransform';

/** Devuelve la respuesta tal cual, sin el sobre `ApiResponse` (sondas de salud, descargas). */
export const SkipTransform = () => SetMetadata(SKIP_TRANSFORM_KEY, true);

/** Envuelve las respuestas correctas en el sobre `ApiResponse` que consume apps/web. */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T> | T> {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<T> | T> {
    const skip = this.reflector.getAllAndOverride<boolean | undefined>(SKIP_TRANSFORM_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (skip) return next.handle();
    return next.handle().pipe(map((data) => ({ success: true, data, timestamp: new Date().toISOString() })));
  }
}
