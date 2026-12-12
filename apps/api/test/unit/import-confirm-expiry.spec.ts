import { UnprocessableEntityException } from '@nestjs/common';
import { AssetsService } from '../../src/modules/assets/assets.service';

function build(batch: unknown) {
  const trx = {};
  const db = { transaction: async (fn: (t: unknown) => unknown) => fn(trx) };
  const idempotency = { executeDurable: async (_t: unknown, _o: unknown, fn: () => unknown) => ({ body: await fn() }) };
  const repo = {
    findImportBatchByHash: async () => batch,
    findImportCollisions: async () => ({ codigos: new Set(), sbns: new Set(), series: new Set() })
  };
  return new AssetsService(db as never, repo as never, {} as never, idempotency as never, {} as never);
}
const actor = { id: 'u1' } as never;

describe('RF-041 EX-02 · confirmación de un lote vencido', () => {
  it('un hash inexistente responde 422 LOTE_EXPIRADO', async () => {
    const err = await build(undefined).confirmImport(actor, 'h'.repeat(64), 'k1').catch((e) => e);
    expect(err).toBeInstanceOf(UnprocessableEntityException);
    expect(err.getResponse()).toMatchObject({ code: 'LOTE_EXPIRADO' });
  });

  it('un lote con más de 15 minutos responde 422 LOTE_EXPIRADO', async () => {
    const vencido = { estado: 'PREVALIDADO', expira_en: new Date(Date.now() - 1000), filas_validas: [] };
    const err = await build(vencido).confirmImport(actor, 'h'.repeat(64), 'k1').catch((e) => e);
    expect(err).toBeInstanceOf(UnprocessableEntityException);
    expect(err.getResponse()).toMatchObject({ code: 'LOTE_EXPIRADO' });
  });
});
