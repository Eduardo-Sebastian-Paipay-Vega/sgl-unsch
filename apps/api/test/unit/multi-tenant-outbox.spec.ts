import { BadRequestException } from '@nestjs/common';
import {
  CompiledQuery,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler
} from 'kysely';
import { DatabaseService } from '../../src/infrastructure/database/database.service';
import type { Database } from '../../src/infrastructure/database/database.types';
import {
  DEFAULT_TENANT_ID,
  extractTenantSubdomain,
  getTenantContext
} from '../../src/infrastructure/database/tenant-context';
import { KyselyIntegrityRepository } from '../../src/modules/integrity/infrastructure/kysely-integrity.repository';

describe('Multi-Tenant RLS (set_config) y Transactional Outbox', () => {
  it('DatabaseService.withTenant rechaza tenantId que no sea UUID válido', async () => {
    const dbService = new DatabaseService({} as never);
    await expect(dbService.withTenant('tenant-invalido', async () => 'ok')).rejects.toThrow(
      BadRequestException
    );
  });

  it('DatabaseService.withTenant propaga app.tenant_id con set_config dentro de la transacción', async () => {
    const queries: Array<{ sql: string; params: readonly unknown[] }> = [];
    const fakeKysely = {
      transaction: () => ({
        execute: async (cb: (trx: unknown) => Promise<unknown>) => {
          const trx = new Kysely<Database>({
            dialect: {
              createAdapter: () => new PostgresAdapter(),
              createDriver: () => ({
                async init() {},
                async acquireConnection() {
                  return {
                    async executeQuery<R>(q: CompiledQuery) {
                      queries.push({ sql: q.sql, params: q.parameters });
                      return { rows: [] as R[] };
                    },
                    async *streamQuery() {}
                  };
                },
                async beginTransaction() {},
                async commitTransaction() {},
                async rollbackTransaction() {},
                async releaseConnection() {},
                async destroy() {}
              }),
              createIntrospector: (db) => new PostgresIntrospector(db),
              createQueryCompiler: () => new PostgresQueryCompiler()
            }
          });
          return cb(trx);
        }
      })
    };

    const dbService = new DatabaseService({} as never);
    (dbService as unknown as { kysely: unknown }).kysely = fakeKysely;

    const tenantId = '00000000-0000-4000-8000-000000000001';
    const res = await dbService.withTenant(tenantId, async () => 'ok');

    expect(res).toBe('ok');
    expect(queries.some((q) => q.sql.includes('set_config') && q.params.includes(tenantId))).toBe(true);
  });

  it('KyselyIntegrityRepository.insertDomainEvent inserta en eventos_dominio y outbox_despacho', async () => {
    const queries: Array<{ sql: string; params: readonly unknown[] }> = [];
    const trx = new Kysely<Database>({
      dialect: {
        createAdapter: () => new PostgresAdapter(),
        createDriver: () => ({
          async init() {},
          async acquireConnection() {
            return {
              async executeQuery<R>(q: CompiledQuery) {
                queries.push({ sql: q.sql, params: q.parameters });
                if (q.sql.toLowerCase().includes('insert into "eventos_dominio"')) {
                  return { rows: [{ id: '80000000-0000-4000-8000-000000000001' } as R] };
                }
                return { rows: [] as R[] };
              },
              async *streamQuery() {}
            };
          },
          async beginTransaction() {},
          async commitTransaction() {},
          async rollbackTransaction() {},
          async releaseConnection() {},
          async destroy() {}
        }),
        createIntrospector: (db) => new PostgresIntrospector(db),
        createQueryCompiler: () => new PostgresQueryCompiler()
      }
    });

    const repo = new KyselyIntegrityRepository({} as DatabaseService);
    await repo.insertDomainEvent(trx as never, {
      entidad: 'INCIDENCIA',
      entidadId: '90000000-0000-4000-8000-000000000001',
      tipoEvento: 'REGISTRO_INCIDENCIA',
      estadoNuevo: 'REGISTRADA',
      actorSistema: 'PUBLIC_QR'
    });

    expect(queries.some((q) => q.sql.toLowerCase().includes('insert into "eventos_dominio"'))).toBe(true);
    const outboxQuery = queries.find((q) => q.sql.toLowerCase().includes('insert into "outbox_despacho"'));
    expect(outboxQuery).toBeDefined();
    expect(outboxQuery?.params).toContain('sgl.incidencia.registro_incidencia');
    expect(outboxQuery?.params).toContain('PENDIENTE');
  });

  it('extractTenantSubdomain resuelve portales por carrera/facultad e ignora hosts raíz', () => {
    expect(extractTenantSubdomain('sistemas.lab.unsch.edu.pe')).toBe('sistemas');
    expect(extractTenantSubdomain('civil.laboratorios.unsch.edu.pe')).toBe('civil');
    expect(extractTenantSubdomain('fimgc.lab.unsch')).toBe('fimgc');
    expect(extractTenantSubdomain('sistemas.localhost:3000')).toBe('sistemas');
    expect(extractTenantSubdomain('localhost:3000')).toBeNull();
    expect(extractTenantSubdomain('127.0.0.1:3000')).toBeNull();
    expect(extractTenantSubdomain('lab.unsch.edu.pe')).toBeNull();
    expect(extractTenantSubdomain('localhost:3000', 'EPIS')).toBe('epis');
  });

  it('DatabaseService.withSystemLookup y runWithTenantContext aíslan AsyncLocalStorage por ejecución', async () => {
    const dbService = new DatabaseService({} as never);
    const careerId = '11111111-1111-4000-8000-000000000001';

    await dbService.runWithTenantContext(
      { tenantId: careerId, allowedTenantIds: [careerId], scopeMode: 'TENANT' },
      async () => {
        expect(getTenantContext()).toMatchObject({
          tenantId: careerId,
          scopeMode: 'TENANT',
          allowedTenantIds: [careerId]
        });

        await dbService.withSystemLookup(async () => {
          expect(getTenantContext()).toMatchObject({
            tenantId: DEFAULT_TENANT_ID,
            bypass: true
          });
        });

        expect(getTenantContext()?.bypass).toBeUndefined();
        expect(getTenantContext()?.tenantId).toBe(careerId);
      }
    );

    expect(getTenantContext()).toBeUndefined();
  });
});
