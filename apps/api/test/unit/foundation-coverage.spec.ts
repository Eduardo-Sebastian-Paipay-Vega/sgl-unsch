import { createHash } from 'node:crypto';
import { BadRequestException, type CallHandler, type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@sgl-unsch/contracts';
import { firstValueFrom, of, throwError } from 'rxjs';
import { SessionAuthGuard } from '../../src/common/guards/session-auth.guard';
import {
  TenantContextInterceptor,
  resolveRequestTenantContext,
  type RequestWithTenant
} from '../../src/common/interceptors/tenant-context.interceptor';
import { DatabaseService } from '../../src/infrastructure/database/database.service';
import { DEFAULT_TENANT_ID, getTenantContext } from '../../src/infrastructure/database/tenant-context';
import { RedisService } from '../../src/infrastructure/redis/redis.service';
import { SessionStoreService, type StoredSessionRecord } from '../../src/infrastructure/session/session-store.service';
import { parseConfig } from '../../src/config/env.schema';

const makeHttpContext = (req: Record<string, unknown>, type: 'http' | 'rpc' = 'http'): ExecutionContext =>
  ({
    getType: () => type,
    getHandler: () => (() => undefined),
    getClass: () => class Dummy {},
    switchToHttp: () => ({
      getRequest: () => req
    })
  }) as unknown as ExecutionContext;

describe('Cobertura de fundación técnica (Guards, SessionStore, Redis, Database & TenantContext)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('SessionAuthGuard', () => {
    const makeReflector = (opts: { isPublic?: boolean; isMachine?: boolean }) =>
      ({
        getAllAndOverride: jest.fn((key: string) => {
          if (key === 'isPublic') return Boolean(opts.isPublic);
          if (key === 'isMachineAuth') return Boolean(opts.isMachine);
          return false;
        })
      }) as unknown as Reflector;

    it('permite rutas @Public() sin sesión', async () => {
      const guard = new SessionAuthGuard(makeReflector({ isPublic: true }), {} as never, {} as never);
      await expect(guard.canActivate(makeHttpContext({}))).resolves.toBe(true);
    });

    it('valida @MachineAuth() con y sin header, token inválido/revocado y token válido', async () => {
      const guardNoHeader = new SessionAuthGuard(makeReflector({ isMachine: true }), {} as never, {} as never);
      await expect(
        guardNoHeader.canActivate(makeHttpContext({ header: () => undefined }))
      ).rejects.toThrow(UnauthorizedException);

      const rawToken = 'machine-secret-2026';
      const expectedHash = createHash('sha256').update(rawToken).digest('hex');

      const executeTakeFirstRevoked = jest.fn().mockResolvedValue({
        id: 'tok-1',
        tenant_id: DEFAULT_TENANT_ID,
        laboratorio_id: 'lab-1',
        revocado_en: new Date()
      });
      const dbMockRevoked = {
        db: {
          selectFrom: () => ({
            select: () => ({
              where: (_col: string, _op: string, val: string) => {
                expect(val).toBe(expectedHash);
                return { executeTakeFirst: executeTakeFirstRevoked };
              }
            })
          })
        },
        withSystemLookup: async <T>(fn: () => Promise<T>) => fn()
      };
      const guardRevoked = new SessionAuthGuard(makeReflector({ isMachine: true }), {} as never, dbMockRevoked as never);
      await expect(
        guardRevoked.canActivate(makeHttpContext({ header: () => rawToken }))
      ).rejects.toThrow(UnauthorizedException);

      const reqValid: Record<string, unknown> = { header: () => rawToken };
      const dbMockValid = {
        db: {
          selectFrom: () => ({
            select: () => ({
              where: () => ({
                executeTakeFirst: jest.fn().mockResolvedValue({
                  id: 'tok-2',
                  tenant_id: DEFAULT_TENANT_ID,
                  laboratorio_id: 'lab-2',
                  revocado_en: null
                })
              })
            })
          })
        }
      };
      const guardValid = new SessionAuthGuard(makeReflector({ isMachine: true }), {} as never, dbMockValid as never);
      await expect(guardValid.canActivate(makeHttpContext(reqValid))).resolves.toBe(true);
      expect(reqValid.machineScope).toEqual({
        laboratorioId: 'lab-2',
        tokenId: 'tok-2',
        tenantId: DEFAULT_TENANT_ID
      });
    });

    it('rechaza peticiones sin cookie sgl_session y maneja SessionStoreService', async () => {
      const storeMock = {
        getAndTouchSession: jest.fn()
      };
      const guard = new SessionAuthGuard(makeReflector({}), {} as never, {} as never, storeMock as never);

      await expect(guard.canActivate(makeHttpContext({ headers: {} }))).rejects.toThrow(UnauthorizedException);

      storeMock.getAndTouchSession.mockResolvedValueOnce(null);
      await expect(
        guard.canActivate(makeHttpContext({ headers: { cookie: 'sgl_sid=sid-expired' } }))
      ).rejects.toThrow(UnauthorizedException);

      const reqActive: Record<string, unknown> = { headers: { cookie: 'sgl_sid=sid-ok' } };
      storeMock.getAndTouchSession.mockResolvedValueOnce({
        user: { id: 'u-1', email: 'a@unsch.edu.pe', nombreCompleto: 'Admin', roles: [UserRole.ADMIN], scope: {} },
        csrfToken: 'csrf-ok',
        createdAt: Date.now(),
        lastActiveAt: Date.now()
      });
      await expect(guard.canActivate(makeHttpContext(reqActive))).resolves.toBe(true);
      expect(reqActive.user).toMatchObject({ id: 'u-1', sessionId: 'sid-ok', csrfToken: 'csrf-ok' });
    });

    it('soporta fallback directo a RedisService cuando SessionStoreService no está inyectado', async () => {
      const redisMock = {
        getJson: jest.fn(),
        del: jest.fn().mockResolvedValue(undefined),
        expire: jest.fn().mockResolvedValue(undefined)
      };
      const guard = new SessionAuthGuard(makeReflector({}), redisMock as never, {} as never);

      redisMock.getJson.mockResolvedValueOnce(null);
      await expect(
        guard.canActivate(makeHttpContext({ headers: { cookie: 'sgl_sid=sid-missing' } }))
      ).rejects.toThrow(UnauthorizedException);

      redisMock.getJson.mockResolvedValueOnce({
        user: { id: 'u-2', email: 'b@unsch.edu.pe', nombreCompleto: 'User', roles: [], scope: {} },
        csrfToken: 'csrf-2',
        createdAt: Date.now() - 4_000_000,
        lastActiveAt: Date.now() - 4_000_000
      });
      await expect(
        guard.canActivate(makeHttpContext({ headers: { cookie: 'sgl_sid=sid-old' } }))
      ).rejects.toThrow(UnauthorizedException);
      expect(redisMock.del).toHaveBeenCalledWith('sess:sid-old');

      const reqOk: Record<string, unknown> = { headers: { cookie: 'sgl_sid=sid-live' } };
      redisMock.getJson.mockResolvedValueOnce({
        user: { id: 'u-3', email: 'c@unsch.edu.pe', nombreCompleto: 'User 3', roles: [], scope: {} },
        csrfToken: 'csrf-3',
        createdAt: Date.now(),
        lastActiveAt: Date.now()
      });
      await expect(guard.canActivate(makeHttpContext(reqOk))).resolves.toBe(true);
      expect(redisMock.expire).toHaveBeenCalledWith('sess:sid-live', 1800);
      expect(reqOk.user).toMatchObject({ id: 'u-3', sessionId: 'sid-live', csrfToken: 'csrf-3' });
    });
  });

  describe('SessionStoreService', () => {
    const sampleSession: StoredSessionRecord = {
      user: { id: 'u-1', email: 'u@unsch.edu.pe', nombreCompleto: 'Usuario', roles: [], scope: {} },
      csrfToken: 'csrf-1',
      createdAt: Date.now(),
      lastActiveAt: Date.now()
    };

    it('retorna temprano en modo redis cuando isConfigured es false', async () => {
      const store = new SessionStoreService({} as never, { isConfigured: false } as never);
      expect(store.isAvailable).toBe(false);
      await expect(store.saveSession('s1', sampleSession)).resolves.toBeUndefined();
      await expect(store.getAndTouchSession('s1')).resolves.toBeNull();
      await expect(store.deleteSession('s1', 'u-1')).resolves.toBeUndefined();
      await expect(store.revokeAllUserSessions('u-1')).resolves.toBeUndefined();
      await expect(store.isAccountLocked('u@unsch.edu.pe')).resolves.toBe(false);
      await expect(store.recordFailedAttempt('u@unsch.edu.pe')).resolves.toEqual({ locked: false, attempts: 0 });
      await expect(store.clearAttempts('u@unsch.edu.pe')).resolves.toBeUndefined();
    });

    it('ejecuta operaciones completas en modo redis cuando isConfigured es true', async () => {
      const redisMock = {
        isConfigured: true,
        setJson: jest.fn().mockResolvedValue(undefined),
        getJson: jest.fn(),
        sadd: jest.fn().mockResolvedValue(undefined),
        smembers: jest.fn(),
        srem: jest.fn().mockResolvedValue(undefined),
        expire: jest.fn().mockResolvedValue(undefined),
        del: jest.fn().mockResolvedValue(undefined),
        incrWithTtl: jest.fn()
      };
      const store = new SessionStoreService({} as never, redisMock as never);
      expect(store.isAvailable).toBe(true);

      redisMock.getJson.mockResolvedValueOnce(null);
      await expect(store.getAndTouchSession('s-null')).resolves.toBeNull();

      redisMock.getJson.mockResolvedValueOnce({
        ...sampleSession,
        createdAt: Date.now() - 4_000_000
      });
      await expect(store.getAndTouchSession('s-old')).resolves.toBeNull();
      expect(redisMock.del).toHaveBeenCalledWith('sess:s-old');

      redisMock.getJson.mockResolvedValueOnce({ ...sampleSession, createdAt: Date.now() });
      await expect(store.getAndTouchSession('s-ok')).resolves.toMatchObject({ csrfToken: 'csrf-1' });
      expect(redisMock.expire).toHaveBeenCalledWith('sess:s-ok', 1800);

      await store.deleteSession('s-1');
      await store.deleteSession('s-2', 'u-2');
      expect(redisMock.srem).toHaveBeenCalledWith('user_sessions:u-2', 's-2');

      redisMock.smembers.mockResolvedValueOnce([]);
      await store.revokeAllUserSessions('u-empty');
      redisMock.smembers.mockResolvedValueOnce(['s-a', 's-b']);
      await store.revokeAllUserSessions('u-full');
      expect(redisMock.del).toHaveBeenCalledWith('sess:s-a', 'sess:s-b');

      redisMock.getJson.mockResolvedValueOnce({ lockedAt: Date.now() });
      await expect(store.isAccountLocked('a@unsch.edu.pe')).resolves.toBe(true);

      redisMock.incrWithTtl.mockResolvedValueOnce(2);
      await expect(store.recordFailedAttempt('a@unsch.edu.pe')).resolves.toEqual({ locked: false, attempts: 2 });

      redisMock.incrWithTtl.mockResolvedValueOnce(5);
      await expect(store.recordFailedAttempt('a@unsch.edu.pe')).resolves.toEqual({ locked: true, attempts: 5 });
      expect(redisMock.setJson).toHaveBeenCalledWith(
        'auth:lock:a@unsch.edu.pe',
        expect.objectContaining({ lockedAt: expect.any(Number) }),
        900
      );

      await store.clearAttempts('a@unsch.edu.pe');
      expect(redisMock.del).toHaveBeenCalledWith('auth:attempts:a@unsch.edu.pe', 'auth:lock:a@unsch.edu.pe');
    });

    it('ejecuta operaciones completas en modo durable-object', async () => {
      const store = new SessionStoreService(
        {
          SESSION_DO_BASE_URL: 'https://edge.unsch.edu.pe/',
          EDGE_INTERNAL_SECRET: 'super-secret-edge-token-2026'
        } as never,
        { isConfigured: false } as never
      );
      expect(store.isAvailable).toBe(true);

      const fetchSpy = jest.spyOn(globalThis, 'fetch');
      fetchSpy.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      await store.saveSession('s1', sampleSession);
      await store.clearAttempts('u@unsch.edu.pe');

      fetchSpy.mockResolvedValueOnce(new Response('err', { status: 500 }));
      await expect(store.getAndTouchSession('s-err')).resolves.toBeNull();

      fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ active: false }), { status: 200 }));
      await expect(store.getAndTouchSession('s-inactive')).resolves.toBeNull();

      fetchSpy.mockResolvedValueOnce(
        new Response(JSON.stringify({ active: true, session: sampleSession }), { status: 200 })
      );
      await expect(store.getAndTouchSession('s-active')).resolves.toMatchObject({ csrfToken: 'csrf-1' });

      fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ sids: ['s-1'] }), { status: 200 }));
      fetchSpy.mockResolvedValue(new Response('ok', { status: 200 }));
      await store.revokeAllUserSessions('u-1');

      fetchSpy.mockResolvedValueOnce(new Response('err', { status: 500 }));
      await expect(store.isAccountLocked('a@unsch.edu.pe')).resolves.toBe(false);

      fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ locked: true }), { status: 200 }));
      await expect(store.isAccountLocked('a@unsch.edu.pe')).resolves.toBe(true);

      fetchSpy.mockResolvedValueOnce(new Response('err', { status: 500 }));
      await expect(store.recordFailedAttempt('a@unsch.edu.pe')).resolves.toEqual({ locked: false, attempts: 0 });

      fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ locked: true, attempts: 5 }), { status: 200 }));
      await expect(store.recordFailedAttempt('a@unsch.edu.pe')).resolves.toEqual({ locked: true, attempts: 5 });

      fetchSpy.mockResolvedValueOnce(new Response('fail', { status: 502 }));
      await store.deleteSession('s-warn');
    });
  });

  describe('RedisService', () => {
    it('maneja métodos de ayuda sin REDIS_URL', async () => {
      const redis = new RedisService(parseConfig({ NODE_ENV: 'test' }));
      await expect(redis.getJson('k')).resolves.toBeNull();
      await expect(redis.del('k')).resolves.toBeUndefined();
      await expect(redis.smembers('k')).resolves.toEqual([]);
      await expect(redis.srem('k', 'm')).resolves.toBeUndefined();
      await expect(redis.expire('k', 60)).resolves.toBeUndefined();
      redis.onModuleDestroy();
    });

    it('cubre operaciones del cliente conectado y manejo de errores en getJson', async () => {
      const redis = new RedisService(parseConfig({ NODE_ENV: 'test', REDIS_URL: 'redis://127.0.0.1:6379/0' }));
      const clientMock = {
        status: 'wait',
        connect: jest.fn().mockImplementation(async () => {
          clientMock.status = 'ready';
        }),
        get: jest.fn(),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1),
        sadd: jest.fn().mockResolvedValue(1),
        smembers: jest.fn().mockResolvedValue(['s1']),
        srem: jest.fn().mockResolvedValue(1),
        incr: jest.fn(),
        expire: jest.fn().mockResolvedValue(1),
        ping: jest.fn().mockResolvedValue('PONG'),
        disconnect: jest.fn()
      };
      (redis as unknown as { redis: typeof clientMock }).redis = clientMock;

      clientMock.get.mockResolvedValueOnce(JSON.stringify({ ok: true }));
      await expect(redis.getJson<{ ok: boolean }>('k1')).resolves.toEqual({ ok: true });
      expect(clientMock.connect).toHaveBeenCalledTimes(1);

      clientMock.get.mockResolvedValueOnce(null);
      await expect(redis.getJson('k2')).resolves.toBeNull();

      clientMock.get.mockRejectedValueOnce(new Error('boom'));
      await expect(redis.getJson('k3')).resolves.toBeNull();

      await redis.setJson('k1', { v: 1 }, 60);
      await redis.del();
      await redis.del('k1');
      await redis.sadd('set');
      await redis.sadd('set', 'm1');
      await expect(redis.smembers('set')).resolves.toEqual(['s1']);
      await redis.srem('set');
      await redis.srem('set', 'm1');

      clientMock.incr.mockResolvedValueOnce(1);
      await expect(redis.incrWithTtl('cnt', 900)).resolves.toBe(1);
      expect(clientMock.expire).toHaveBeenCalledWith('cnt', 900);

      clientMock.incr.mockResolvedValueOnce(2);
      await expect(redis.incrWithTtl('cnt', 900)).resolves.toBe(2);

      await redis.expire('k1', 30);
      clientMock.status = 'wait';
      await expect(redis.ping()).resolves.toBe('up');
      redis.onModuleDestroy();
    });
  });

  describe('DatabaseService y TenantContextInterceptor', () => {
    it('valida UUIDs y propaga AsyncLocalStorage en runWithTenantContext / withSystemLookup', async () => {
      const dbService = new DatabaseService(parseConfig({ NODE_ENV: 'test' }));

      expect(() =>
        dbService.runWithTenantContext({ tenantId: 'not-a-uuid', scopeMode: 'TENANT' }, async () => 'x')
      ).toThrow(BadRequestException);

      await expect(dbService.transaction(async () => 'x', { tenantId: 'bad-id' })).rejects.toThrow(BadRequestException);

      const ok = await dbService.runWithTenantContext(
        { tenantId: DEFAULT_TENANT_ID, scopeMode: 'GLOBAL', subdomain: 'sistemas' },
        async () => getTenantContext()
      );
      expect(ok).toEqual({ tenantId: DEFAULT_TENANT_ID, scopeMode: 'GLOBAL', subdomain: 'sistemas' });

      const sys = await dbService.withSystemLookup(async () => getTenantContext());
      expect(sys?.bypass).toBe(true);
      await dbService.onModuleDestroy();
    });

    it('resuelve scopeMode (GLOBAL, HIERARCHY, TENANT), machineScope y anónimo con subdominio', () => {
      const makeReq = (overrides: Partial<RequestWithTenant> & { headersMap?: Record<string, string> }) =>
        ({
          header: (name: string) => overrides.headersMap?.[name.toLowerCase()],
          ...overrides
        }) as unknown as RequestWithTenant;

      expect(
        resolveRequestTenantContext(
          makeReq({
            headersMap: { host: 'sistemas.lab.unsch.edu.pe' },
            user: {
              id: 'u1',
              email: 'admin@unsch.edu.pe',
              nombreCompleto: 'Admin',
              roles: [UserRole.ADMIN],
              scope: { tenantId: DEFAULT_TENANT_ID, tenantTipo: 'INSTITUCION' }
            }
          })
        )
      ).toMatchObject({ scopeMode: 'GLOBAL', subdomain: 'sistemas', tenantId: DEFAULT_TENANT_ID });

      expect(
        resolveRequestTenantContext(
          makeReq({
            headersMap: { 'x-forwarded-host': 'fiei.lab.unsch.edu.pe' },
            user: {
              id: 'u2',
              email: 'decano@unsch.edu.pe',
              nombreCompleto: 'Decano',
              roles: [UserRole.RESPONSABLE_FACULTAD],
              scope: {
                tenantId: '11111111-1111-4111-8111-111111111111',
                tenantTipo: 'FACULTAD',
                allowedTenantIds: [
                  '11111111-1111-4111-8111-111111111111',
                  '22222222-2222-4222-8222-222222222222'
                ]
              }
            }
          })
        )
      ).toMatchObject({ scopeMode: 'HIERARCHY', subdomain: 'fiei' });

      expect(
        resolveRequestTenantContext(
          makeReq({
            machineScope: {
              laboratorioId: 'lab-1',
              tokenId: 'tok-1',
              tenantId: '22222222-2222-4222-8222-222222222222'
            }
          })
        )
      ).toMatchObject({ scopeMode: 'TENANT', tenantId: '22222222-2222-4222-8222-222222222222' });

      expect(resolveRequestTenantContext(makeReq({ headersMap: { host: 'localhost:3000' } }))).toMatchObject({
        scopeMode: 'TENANT',
        tenantId: DEFAULT_TENANT_ID,
        subdomain: null
      });
    });

    it('TenantContextInterceptor delega contextos no-HTTP y propaga resultados y errores en HTTP', async () => {
      const interceptor = new TenantContextInterceptor();
      const nonHttpNext: CallHandler = { handle: () => of('rpc-ok') };
      await expect(firstValueFrom(interceptor.intercept(makeHttpContext({}, 'rpc'), nonHttpNext))).resolves.toBe(
        'rpc-ok'
      );

      const req = { header: () => 'sistemas.lab.unsch.edu.pe' };
      const okNext: CallHandler = { handle: () => of(getTenantContext()?.subdomain ?? 'missing') };
      await expect(firstValueFrom(interceptor.intercept(makeHttpContext(req, 'http'), okNext))).resolves.toBe(
        'sistemas'
      );

      const errNext: CallHandler = { handle: () => throwError(() => new Error('http-boom')) };
      await expect(firstValueFrom(interceptor.intercept(makeHttpContext(req, 'http'), errNext))).rejects.toThrow(
        'http-boom'
      );
    });
  });
});
