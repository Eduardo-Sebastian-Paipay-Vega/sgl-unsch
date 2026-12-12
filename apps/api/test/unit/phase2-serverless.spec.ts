import { ForbiddenException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import { SessionStoreService } from '../../src/infrastructure/session/session-store.service';
import { R2StorageService } from '../../src/infrastructure/storage/r2-storage.service';
import { OutboxDispatcherService } from '../../src/modules/integrity/application/outbox-dispatcher.service';
import { EvidenciasController } from '../../src/modules/support/presentation/evidencias.controller';

describe('Fase 2 Serverless: SessionStore, OutboxDispatcher y R2Storage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('SessionStoreService (IMP-08)', () => {
    it('opera en modo redis cuando SESSION_DO_BASE_URL no está definido', async () => {
      const redisMock = {
        isConfigured: true,
        setJson: jest.fn().mockResolvedValue(undefined),
        sadd: jest.fn().mockResolvedValue(undefined),
        expire: jest.fn().mockResolvedValue(undefined),
        del: jest.fn().mockResolvedValue(undefined),
        srem: jest.fn().mockResolvedValue(undefined)
      };
      const store = new SessionStoreService({} as never, redisMock as never);
      expect(store.mode).toBe('redis');

      await store.saveSession('sid-1', {
        user: { id: 'u-1', email: 'a@unsch.edu.pe', nombreCompleto: 'A', roles: [], scope: {} },
        csrfToken: 'csrf-1',
        createdAt: Date.now(),
        lastActiveAt: Date.now()
      });

      expect(redisMock.setJson).toHaveBeenCalledWith('sess:sid-1', expect.anything(), 1800);
      expect(redisMock.sadd).toHaveBeenCalledWith('user_sessions:u-1', 'sid-1');
    });

    it('opera en modo durable-object llamando al Edge interno con X-Edge-Secret', async () => {
      const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), { status: 200 })
      );
      const store = new SessionStoreService(
        {
          SESSION_DO_BASE_URL: 'https://edge.unsch.edu.pe',
          EDGE_INTERNAL_SECRET: 'super-secret-edge-token-2026'
        } as never,
        { isConfigured: false } as never
      );
      expect(store.mode).toBe('durable-object');

      await store.deleteSession('sid-99', 'u-99');
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://edge.unsch.edu.pe/internal/session-do/sess%3Asid-99/session',
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.objectContaining({ 'X-Edge-Secret': 'super-secret-edge-token-2026' })
        })
      );
    });
  });

  describe('SessionStoreService con host interno (T-03)', () => {
    it('acepta el host interno http://session-do.internal y aplica un tiempo máximo de espera', async () => {
      const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ locked: false }), { status: 200 })
      );
      const store = new SessionStoreService(
        { SESSION_DO_BASE_URL: 'http://session-do.internal', EDGE_INTERNAL_SECRET: 'super-secret-edge-token-2026' } as never,
        { isConfigured: false } as never
      );
      await expect(store.isAccountLocked('a@unsch.edu.pe')).resolves.toBe(false);
      expect(fetchSpy).toHaveBeenCalledWith(
        'http://session-do.internal/internal/session-do/lock%3Aa%40unsch.edu.pe/lock',
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      );
    });
  });

  describe('OutboxDispatcherService (IMP-09)', () => {
    const sampleRow = {
      evento_id: 'evt-1',
      tenant_id: '00000000-0000-4000-8000-000000000001',
      topico: 'sgl.incidencia.registro_incidencia',
      intentos: 0,
      entidad: 'INCIDENCIA',
      entidad_id: 'inc-1',
      tipo_evento: 'REGISTRO_INCIDENCIA',
      estado_previo: null,
      estado_nuevo: 'REGISTRADA',
      datos: {},
      ocurrido_en: new Date('2026-12-06T12:00:00Z')
    };

    it('reclama lote pendiente, despacha y marca como PUBLICADO', async () => {
      const repo = {
        claimPendingOutboxBatch: jest.fn().mockResolvedValue([sampleRow]),
        markOutboxPublished: jest.fn().mockResolvedValue(undefined),
        markOutboxFailed: jest.fn()
      };
      const dbService = { transaction: jest.fn(async (fn: (trx: unknown) => Promise<unknown>) => fn({})) };
      const dispatcher = new OutboxDispatcherService({} as never, dbService as never, repo as never);

      const transport = jest.fn().mockResolvedValue(undefined);
      const res = await dispatcher.dispatchPendingBatch(25, transport);

      expect(res).toEqual({ claimed: 1, published: 1, failed: 0 });
      expect(transport).toHaveBeenCalledWith([
        expect.objectContaining({ eventId: 'evt-1', topico: 'sgl.incidencia.registro_incidencia' })
      ]);
      expect(repo.markOutboxPublished).toHaveBeenCalledWith(expect.anything(), ['evt-1']);
      expect(repo.markOutboxFailed).not.toHaveBeenCalled();
    });

    it('registra fallo e incrementa intentos sin perder el evento si falla el transporte', async () => {
      const repo = {
        claimPendingOutboxBatch: jest.fn().mockResolvedValue([{ ...sampleRow, intentos: 4 }]),
        markOutboxPublished: jest.fn(),
        markOutboxFailed: jest.fn().mockResolvedValue(undefined)
      };
      const dbService = { transaction: jest.fn(async (fn: (trx: unknown) => Promise<unknown>) => fn({})) };
      const dispatcher = new OutboxDispatcherService({} as never, dbService as never, repo as never);

      const res = await dispatcher.dispatchPendingBatch(25, async () => {
        throw new Error('Queue timeout');
      });

      expect(res).toEqual({ claimed: 1, published: 0, failed: 1 });
      expect(repo.markOutboxFailed).toHaveBeenCalledWith(expect.anything(), 'evt-1', 5, 'Queue timeout');
    });
  });

  describe('R2StorageService y EvidenciasController (IMP-10)', () => {
    const r2 = new R2StorageService({
      R2_PUBLIC_EDGE_URL: 'https://edge.unsch.edu.pe',
      R2_SIGNING_SECRET: 'test-r2-signing-secret-2026-min32'
    } as never);
    const controller = new EvidenciasController(r2);

    it('rechaza con 415 tipos MIME peligrosos como SVG o ejecutables', () => {
      expect(() =>
        r2.createPresignedUpload('00000000-0000-4000-8000-000000000001', {
          categoria: 'EVIDENCIA_INCIDENCIA',
          fileName: 'xss.svg',
          mimeType: 'image/svg+xml',
          sizeBytes: 1024
        })
      ).toThrow(UnsupportedMediaTypeException);
    });

    it('rechaza con 413 evidencias mayores a 2 MB y PDFs mayores a 15 MB', () => {
      expect(() =>
        r2.createPresignedUpload('00000000-0000-4000-8000-000000000001', {
          categoria: 'EVIDENCIA_INCIDENCIA',
          fileName: 'foto.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 3 * 1024 * 1024
        })
      ).toThrow(PayloadTooLargeException);

      expect(() =>
        r2.createPresignedUpload('00000000-0000-4000-8000-000000000001', {
          categoria: 'HOJA_MSDS',
          fileName: 'msds.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 16 * 1024 * 1024
        })
      ).toThrow(PayloadTooLargeException);
    });

    it('genera clave aislada por tenant y bloquea descarga cross-tenant con 403', () => {
      const actorTenantA = {
        id: 'u-1',
        email: 'lab@unsch.edu.pe',
        nombreCompleto: 'Lab',
        roles: [],
        scope: { tenantId: '10000000-0000-4000-8000-00000000000a' },
        sessionId: 's-1',
        csrfToken: 'c-1'
      };
      const up = controller.presignUpload(actorTenantA as never, {
        categoria: 'EVIDENCIA_INCIDENCIA',
        fileName: 'falla.webp',
        mimeType: 'image/webp',
        sizeBytes: 120_000
      });
      expect(up.objectKey).toMatch(/^tenants\/10000000-0000-4000-8000-00000000000a\/evidencia_incidencia\//);

      expect(() =>
        controller.presignDownload(
          { ...actorTenantA, scope: { tenantId: '20000000-0000-4000-8000-00000000000b' } } as never,
          up.objectKey
        )
      ).toThrow(ForbiddenException);
    });
  });
});
