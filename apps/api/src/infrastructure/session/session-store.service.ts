import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';
import { RedisService } from '../redis/redis.service';

export interface StoredSessionRecord {
  user: AuthenticatedSessionUser;
  csrfToken: string;
  createdAt: number;
  lastActiveAt: number;
}

const SESSION_IDLE_SECONDS = 1_800; // 30 min
const SESSION_MAX_AGE_SECONDS = 3_600; // 60 min
const LOCKOUT_SECONDS = 900; // 15 min
const MAX_LOGIN_ATTEMPTS = 5;
const SESSION_DO_TIMEOUT_MS = 5_000;

/**
 * Puerto unificado de sesiones y bloqueos por fuerza bruta (IMP-08).
 * - Si `SESSION_DO_BASE_URL` y `EDGE_INTERNAL_SECRET` están configurados, opera contra Cloudflare `SessionDO`.
 * - En Cloudflare Containers, `SESSION_DO_BASE_URL` apunta a un host interno (`http://session-do.internal`) que el
 *   Worker del Container enruta al Gateway por Service Binding, sin salir a internet (T-03). En local sigue
 *   siendo una URL normal.
 * - De lo contrario, delega en `RedisService`.
 */
@Injectable()
export class SessionStoreService {
  private readonly logger = new Logger(SessionStoreService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly redis: RedisService
  ) {}

  get mode(): 'durable-object' | 'redis' {
    return this.config.SESSION_DO_BASE_URL && this.config.EDGE_INTERNAL_SECRET ? 'durable-object' : 'redis';
  }

  get isAvailable(): boolean {
    return this.mode === 'durable-object' || this.redis.isConfigured;
  }

  async saveSession(sid: string, record: StoredSessionRecord): Promise<void> {
    if (this.mode === 'durable-object') {
      await this.callDo(`sess:${sid}`, 'PUT', '/session', record);
      await this.callDo(`user:${record.user.id}`, 'POST', '/user-sessions/add', { sid });
      return;
    }
    if (!this.redis.isConfigured) return;
    await this.redis.setJson(`sess:${sid}`, record, SESSION_IDLE_SECONDS);
    await this.redis.sadd(`user_sessions:${record.user.id}`, sid);
    await this.redis.expire(`user_sessions:${record.user.id}`, SESSION_MAX_AGE_SECONDS);
  }

  async getAndTouchSession(sid: string): Promise<StoredSessionRecord | null> {
    if (this.mode === 'durable-object') {
      const res = await this.callDoRaw(`sess:${sid}`, 'GET', '/session');
      if (!res.ok) return null;
      const body = (await res.json()) as { active: boolean; session?: StoredSessionRecord };
      return body.active && body.session ? body.session : null;
    }
    if (!this.redis.isConfigured) return null;
    const session = await this.redis.getJson<StoredSessionRecord>(`sess:${sid}`);
    if (!session) return null;
    const now = Date.now();
    if (now - session.createdAt > SESSION_MAX_AGE_SECONDS * 1000) {
      await this.redis.del(`sess:${sid}`).catch(() => undefined);
      return null;
    }
    session.lastActiveAt = now;
    await this.redis.expire(`sess:${sid}`, SESSION_IDLE_SECONDS).catch(() => undefined);
    return session;
  }

  async deleteSession(sid: string, userId?: string): Promise<void> {
    if (this.mode === 'durable-object') {
      await this.callDo(`sess:${sid}`, 'DELETE', '/session').catch(() => undefined);
      if (userId) {
        await this.callDo(`user:${userId}`, 'POST', '/user-sessions/remove', { sid }).catch(() => undefined);
      }
      return;
    }
    if (!this.redis.isConfigured) return;
    await this.redis.del(`sess:${sid}`).catch(() => undefined);
    if (userId) {
      await this.redis.srem(`user_sessions:${userId}`, sid).catch(() => undefined);
    }
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    if (this.mode === 'durable-object') {
      const res = await this.callDoRaw(`user:${userId}`, 'GET', '/user-sessions');
      if (res.ok) {
        const { sids } = (await res.json()) as { sids: string[] };
        await Promise.all(sids.map((sid) => this.callDo(`sess:${sid}`, 'DELETE', '/session').catch(() => undefined)));
      }
      await this.callDo(`user:${userId}`, 'DELETE', '/user-sessions').catch(() => undefined);
      return;
    }
    if (!this.redis.isConfigured) return;
    const sids = await this.redis.smembers(`user_sessions:${userId}`);
    if (sids.length > 0) {
      await this.redis.del(...sids.map((s) => `sess:${s}`));
    }
    await this.redis.del(`user_sessions:${userId}`);
  }

  async isAccountLocked(email: string): Promise<boolean> {
    if (this.mode === 'durable-object') {
      const res = await this.callDoRaw(`lock:${email}`, 'GET', '/lock');
      if (!res.ok) return false;
      const body = (await res.json()) as { locked: boolean };
      return body.locked;
    }
    if (!this.redis.isConfigured) return false;
    const locked = await this.redis.getJson<{ lockedAt: number }>(`auth:lock:${email}`);
    return Boolean(locked);
  }

  async recordFailedAttempt(email: string): Promise<{ locked: boolean; attempts: number }> {
    if (this.mode === 'durable-object') {
      const res = await this.callDoRaw(`lock:${email}`, 'POST', '/attempts/increment');
      if (!res.ok) return { locked: false, attempts: 0 };
      const body = (await res.json()) as { locked: boolean; attempts: number };
      return { locked: body.locked, attempts: body.attempts };
    }
    if (!this.redis.isConfigured) return { locked: false, attempts: 0 };
    const attempts = await this.redis.incrWithTtl(`auth:attempts:${email}`, LOCKOUT_SECONDS).catch(() => 0);
    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      await this.redis.setJson(`auth:lock:${email}`, { lockedAt: Date.now() }, LOCKOUT_SECONDS).catch(() => undefined);
      return { locked: true, attempts };
    }
    return { locked: false, attempts };
  }

  async clearAttempts(email: string): Promise<void> {
    if (this.mode === 'durable-object') {
      await this.callDo(`lock:${email}`, 'DELETE', '/attempts').catch(() => undefined);
      return;
    }
    if (!this.redis.isConfigured) return;
    await this.redis.del(`auth:attempts:${email}`, `auth:lock:${email}`).catch(() => undefined);
  }

  private async callDo(name: string, method: string, path: string, body?: unknown): Promise<void> {
    const res = await this.callDoRaw(name, method, path, body);
    if (!res.ok) {
      this.logger.warn(`SessionDO ${method} ${path} respondió ${res.status}`);
    }
  }

  private async callDoRaw(name: string, method: string, path: string, body?: unknown): Promise<Response> {
    const base = this.config.SESSION_DO_BASE_URL!.replace(/\/+$/, '');
    const url = `${base}/internal/session-do/${encodeURIComponent(name)}${path}`;
    return fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Edge-Secret': this.config.EDGE_INTERNAL_SECRET!
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(SESSION_DO_TIMEOUT_MS)
    });
  }
}
