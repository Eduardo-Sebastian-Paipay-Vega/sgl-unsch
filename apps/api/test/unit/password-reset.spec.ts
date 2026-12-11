import { BadRequestException, HttpException } from '@nestjs/common';
import { hashResetToken, PasswordResetService } from '../../src/modules/identity/application/password-reset.service';

/** Trx falso que registra el orden de operaciones y devuelve lo configurado. */
function makeTrx(opts: { user?: unknown; active?: number; consumed?: unknown; updatedUser?: unknown }) {
  const calls: Array<{ op: string; table: string; values?: unknown }> = [];
  const builder = (table: string, op: string) => {
    const b: Record<string, unknown> = {};
    const chain = () => b;
    b.select = chain;
    b.where = chain;
    b.set = (values: unknown) => {
      calls.push({ op, table, values });
      return b;
    };
    b.values = (values: unknown) => {
      calls.push({ op, table, values });
      return b;
    };
    b.returning = chain;
    b.execute = async () => undefined;
    b.executeTakeFirstOrThrow = async () => (table === 'recuperacion_contrasena' && op === 'select' ? { n: opts.active ?? 0 } : { id: 'tok-1' });
    b.executeTakeFirst = async () => {
      if (table === 'usuarios' && op === 'select') return opts.user;
      if (table === 'recuperacion_contrasena' && op === 'update') return opts.consumed;
      if (table === 'usuarios' && op === 'update') return opts.updatedUser;
      return undefined;
    };
    return b;
  };
  return {
    calls,
    selectFrom: (t: string) => builder(t, 'select'),
    insertInto: (t: string) => builder(t, 'insert'),
    updateTable: (t: string) => builder(t, 'update')
  };
}

function make(trx: ReturnType<typeof makeTrx>, config: Record<string, unknown> = {}) {
  const record = jest.fn().mockResolvedValue(undefined);
  const revoke = jest.fn().mockResolvedValue(undefined);
  const db = {
    withSystemLookup: (fn: () => Promise<unknown>) => fn(),
    transaction: (fn: (t: unknown) => Promise<unknown>) => fn(trx)
  };
  const cfg = {
    NOTIFICATIONS_INGEST_URL: 'https://api.example.org/internal/notifications/ingest',
    EDGE_INTERNAL_SECRET: 'secret-secret-secret',
    PASSWORD_RESET_BASE_URL: 'https://portal.example.org/restablecer-contrasena',
    ...config
  };
  const service = new PasswordResetService(cfg as never, db as never, { record } as never, { revokeAllUserSessions: revoke } as never);
  return { service, record, revoke };
}

const USER = { id: 'u-1', tenant_id: '00000000-0000-4000-8000-000000000001', nombre_completo: 'Ana Pérez', estado_cuenta: 'ACTIVO' };

describe('PasswordResetService (CHG-0008)', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });

  it('responde 503 sin tocar la base cuando falta la configuración', async () => {
    const trx = makeTrx({});
    const { service } = make(trx, { NOTIFICATIONS_INGEST_URL: undefined });
    await expect(service.requestReset('ana@unsch.edu.pe')).rejects.toBeInstanceOf(HttpException);
    expect(trx.calls).toHaveLength(0);
  });

  it('no emite token ni correo si la cuenta no existe (anti-enumeración)', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as never;
    const trx = makeTrx({ user: undefined });
    const { service } = make(trx);
    await expect(service.requestReset('nadie@unsch.edu.pe')).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(trx.calls.filter((c) => c.op === 'insert')).toHaveLength(0);
  });

  it('no emite token si la cuenta no está ACTIVA o ya tiene 3 vigentes', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as never;
    await make(makeTrx({ user: { ...USER, estado_cuenta: 'SUSPENDIDO' } })).service.requestReset('ana@unsch.edu.pe');
    await make(makeTrx({ user: USER, active: 3 })).service.requestReset('ana@unsch.edu.pe');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('guarda solo el hash y encola un correo con el token en el fragmento del enlace', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 202 });
    global.fetch = fetchMock as never;
    const trx = makeTrx({ user: USER });
    const { service, record } = make(trx);
    await service.requestReset('ANA@unsch.edu.pe', { ip: '10.0.0.1' });

    const insert = trx.calls.find((c) => c.op === 'insert')!;
    const stored = (insert.values as { token_hash: string }).token_hash;
    expect(stored).toMatch(/^[0-9a-f]{64}$/);

    const [url, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string>; body: string }];
    expect(url).toBe('https://api.example.org/internal/notifications/ingest');
    expect(init.headers['X-Edge-Secret']).toBe('secret-secret-secret');
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ kind: 'PASSWORD_RESET', to: ['ana@unsch.edu.pe'], data: { minutosVigencia: 30 } });
    const token = new URL(body.data.enlace).hash.replace('#token=', '');
    expect(hashResetToken(token)).toBe(stored);
    expect(init.body).not.toContain(stored);
    expect(record).toHaveBeenCalledWith(trx, expect.objectContaining({ accion: 'PASSWORD_RESET_REQUESTED' }));
  });

  it('no revela fallos de la cola al solicitante', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('boom')) as never;
    await expect(make(makeTrx({ user: USER })).service.requestReset('ana@unsch.edu.pe')).resolves.toBeUndefined();
  });

  it('restablece con un token vigente, invalida los demás y revoca las sesiones', async () => {
    const trx = makeTrx({ consumed: { usuario_id: 'u-1' }, updatedUser: { id: 'u-1' } });
    const { service, record, revoke } = make(trx);
    await service.resetPassword('a'.repeat(43), 'ClaveNueva-2026!');
    const pw = trx.calls.find((c) => c.table === 'usuarios')!;
    expect((pw.values as { password_hash: string }).password_hash).toMatch(/^scrypt\$/);
    expect(record).toHaveBeenCalledWith(trx, expect.objectContaining({ accion: 'PASSWORD_RESET_COMPLETED' }));
    expect(revoke).toHaveBeenCalledWith('u-1');
  });

  it('rechaza token vencido, usado o inexistente con RESET_TOKEN_INVALID', async () => {
    const { service, revoke } = make(makeTrx({ consumed: undefined }));
    await expect(service.resetPassword('a'.repeat(43), 'ClaveNueva-2026!')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.resetPassword('corto', 'ClaveNueva-2026!')).rejects.toBeInstanceOf(BadRequestException);
    expect(revoke).not.toHaveBeenCalled();
  });
});
