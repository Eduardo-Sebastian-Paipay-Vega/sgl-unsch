/**
 * Durable Object de sesiones, índice por usuario y bloqueo por intentos fallidos.
 * Consistencia fuerte por sesión/usuario/email sin usar Workers KV (IMP-08).
 */

export interface StoredSessionUser {
  id: string;
  email: string;
  nombreCompleto: string;
  roles: string[];
  scope: {
    tenantId?: string;
    facultadIds?: string[];
    laboratorioIds?: string[];
  };
}

export interface StoredSession {
  user: StoredSessionUser;
  csrfToken: string;
  createdAt: number;
  lastActiveAt: number;
}

interface LockState {
  attempts: number;
  lockedUntil: number | null;
  expiresAt: number;
}

interface DurableStateLike {
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put<T>(key: string, value: T): Promise<void>;
    delete(key: string): Promise<boolean>;
  };
}

const SESSION_IDLE_MS = 30 * 60 * 1000; // 30 min (C-23)
const SESSION_MAX_MS = 60 * 60 * 1000; // 60 min (C-23)
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 min (RN-SEG-05)

export class SessionDO {
  constructor(private readonly state: DurableStateLike) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const now = Date.now();

    // 1. Sesiones individuales (`sess:{sid}`)
    if (request.method === 'PUT' && url.pathname === '/session') {
      const payload = (await request.json()) as StoredSession;
      await this.state.storage.put('session', payload);
      return Response.json({ ok: true });
    }

    if (request.method === 'GET' && url.pathname === '/session') {
      const session = await this.state.storage.get<StoredSession>('session');
      if (!session) {
        return Response.json({ active: false }, { status: 404 });
      }
      if (now - session.createdAt > SESSION_MAX_MS || now - session.lastActiveAt > SESSION_IDLE_MS) {
        await this.state.storage.delete('session');
        return Response.json({ active: false }, { status: 401 });
      }
      session.lastActiveAt = now;
      await this.state.storage.put('session', session);
      return Response.json({ active: true, session });
    }

    if (request.method === 'DELETE' && url.pathname === '/session') {
      await this.state.storage.delete('session');
      return Response.json({ revoked: true });
    }

    // 2. Bloqueo por intentos fallidos (`auth:lock:{email}`)
    if (request.method === 'GET' && url.pathname === '/lock') {
      const lock = await this.state.storage.get<LockState>('lock');
      if (!lock || now >= lock.expiresAt) {
        if (lock) await this.state.storage.delete('lock');
        return Response.json({ locked: false, attempts: 0, retryAfterSeconds: 0 });
      }
      const locked = lock.lockedUntil !== null && now < lock.lockedUntil;
      const retryAfterSeconds = locked && lock.lockedUntil ? Math.ceil((lock.lockedUntil - now) / 1000) : 0;
      return Response.json({ locked, attempts: lock.attempts, retryAfterSeconds });
    }

    if (request.method === 'POST' && url.pathname === '/attempts/increment') {
      const current = await this.state.storage.get<LockState>('lock');
      const baseAttempts = current && now < current.expiresAt ? current.attempts : 0;
      const attempts = baseAttempts + 1;
      const locked = attempts >= MAX_LOGIN_ATTEMPTS;
      const lockedUntil = locked ? now + LOCKOUT_MS : null;
      await this.state.storage.put('lock', {
        attempts,
        lockedUntil,
        expiresAt: now + LOCKOUT_MS
      });
      return Response.json({
        attempts,
        locked,
        retryAfterSeconds: locked ? Math.ceil(LOCKOUT_MS / 1000) : 0
      });
    }

    if (request.method === 'DELETE' && url.pathname === '/attempts') {
      await this.state.storage.delete('lock');
      return Response.json({ cleared: true });
    }

    // 3. Índice de sesiones activas por usuario (`user_sessions:{userId}`)
    if (request.method === 'POST' && url.pathname === '/user-sessions/add') {
      const { sid } = (await request.json()) as { sid: string };
      const list = (await this.state.storage.get<string[]>('user_sessions')) ?? [];
      if (!list.includes(sid)) {
        list.push(sid);
        await this.state.storage.put('user_sessions', list);
      }
      return Response.json({ ok: true, count: list.length });
    }

    if (request.method === 'POST' && url.pathname === '/user-sessions/remove') {
      const { sid } = (await request.json()) as { sid: string };
      const list = (await this.state.storage.get<string[]>('user_sessions')) ?? [];
      const next = list.filter((s) => s !== sid);
      await this.state.storage.put('user_sessions', next);
      return Response.json({ ok: true, count: next.length });
    }

    if (request.method === 'GET' && url.pathname === '/user-sessions') {
      const sids = (await this.state.storage.get<string[]>('user_sessions')) ?? [];
      return Response.json({ sids });
    }

    if (request.method === 'DELETE' && url.pathname === '/user-sessions') {
      await this.state.storage.delete('user_sessions');
      return Response.json({ cleared: true });
    }

    return new Response('Not Found', { status: 404 });
  }
}
