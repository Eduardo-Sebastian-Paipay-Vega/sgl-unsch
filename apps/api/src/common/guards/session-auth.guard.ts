import { createHash } from 'node:crypto';
import { CanActivate, ExecutionContext, Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { SessionStoreService } from '../../infrastructure/session/session-store.service';
import { IS_MACHINE_AUTH_KEY } from '../decorators/machine-auth.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { AuthenticatedSessionUser } from '../decorators/current-user.decorator';
import { getCookie, SESSION_COOKIE_NAME } from '../http/cookies';

export interface StoredRedisSession {
  user: AuthenticatedSessionUser;
  csrfToken: string;
  createdAt: number;
  lastActiveAt: number;
}

const SESSION_IDLE_SECONDS = 1_800; // 30 min inactividad (C-23)
const SESSION_ABS_MS = 3_600_000; // 60 min absoluta (C-23)

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly redis: RedisService,
    private readonly dbService: DatabaseService,
    @Optional() private readonly sessionStore?: SessionStoreService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<
      Request & {
        user?: AuthenticatedSessionUser;
        machineScope?: { laboratorioId: string; tokenId: string; tenantId?: string };
      }
    >();

    const isMachine = this.reflector.getAllAndOverride<boolean>(IS_MACHINE_AUTH_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isMachine) {
      const rawToken = req.header('x-telemetry-token');
      if (!rawToken) {
        throw new UnauthorizedException({
          code: 'MACHINE_TOKEN_REQUIRED',
          message: 'Se requiere la cabecera X-Telemetry-Token'
        });
      }
      const hashToken = createHash('sha256').update(rawToken).digest('hex');
      const queryToken = () =>
        this.dbService.db
          .selectFrom('tokens_ingesta')
          .select(['id', 'tenant_id', 'laboratorio_id', 'revocado_en'])
          .where('hash_token', '=', hashToken)
          .executeTakeFirst();
      const tokenRow =
        typeof this.dbService.withSystemLookup === 'function'
          ? await this.dbService.withSystemLookup(queryToken)
          : await queryToken();

      if (!tokenRow || tokenRow.revocado_en !== null) {
        throw new UnauthorizedException({
          code: 'MACHINE_TOKEN_INVALID',
          message: 'Token de ingesta inválido o revocado'
        });
      }
      req.machineScope = {
        laboratorioId: tokenRow.laboratorio_id,
        tokenId: tokenRow.id,
        tenantId: tokenRow.tenant_id
      };
      return true;
    }

    const sid = getCookie(req, SESSION_COOKIE_NAME);
    if (!sid) {
      throw new UnauthorizedException({
        code: 'AUTH_SESSION_REQUIRED',
        message: 'Sesión institucional requerida'
      });
    }

    if (this.sessionStore) {
      const session = await this.sessionStore.getAndTouchSession(sid);
      if (!session) {
        throw new UnauthorizedException({
          code: 'AUTH_SESSION_EXPIRED',
          message: 'La sesión expiró o fue revocada'
        });
      }
      req.user = {
        ...session.user,
        sessionId: sid,
        csrfToken: session.csrfToken
      };
      return true;
    }

    const session = await this.redis.getJson<StoredRedisSession>(`sess:${sid}`);
    if (!session) {
      throw new UnauthorizedException({
        code: 'AUTH_SESSION_EXPIRED',
        message: 'La sesión expiró o fue revocada'
      });
    }

    const now = Date.now();
    if (now - session.createdAt > SESSION_ABS_MS) {
      await this.redis.del(`sess:${sid}`).catch(() => undefined);
      throw new UnauthorizedException({
        code: 'AUTH_SESSION_EXPIRED',
        message: 'La sesión alcanzó el límite máximo de duración'
      });
    }

    session.lastActiveAt = now;
    await this.redis.expire(`sess:${sid}`, SESSION_IDLE_SECONDS).catch(() => undefined);

    req.user = {
      ...session.user,
      sessionId: sid,
      csrfToken: session.csrfToken
    };
    return true;
  }
}
