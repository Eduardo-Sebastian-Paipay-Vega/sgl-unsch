import type { RequestContext } from './context.ts';

declare const txBrand: unique symbol;

/** Transacción opaca: solo un adaptador de `DbPort` puede crearla (AR-07). */
export interface TransactionContext {
  readonly [txBrand]: true;
}

export interface TransactionOptions {
  readOnly?: boolean;
  timeoutMs?: number;
}

/**
 * Puerto de persistencia. NO existe `query` fuera de `withTransaction`: toda consulta corre dentro de
 * `BEGIN … COMMIT`, con `set_config(…, true)` de las 4 GUC RLS como primera sentencia.
 */
export interface DbPort {
  withTransaction<T>(ctx: RequestContext, fn: (tx: TransactionContext) => Promise<T>, options?: TransactionOptions): Promise<T>;
}

export interface Clock {
  now(): Date;
}
export interface IdGenerator {
  next(): string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export class InvalidTenantError extends Error {
  readonly status = 400;
  readonly code = 'INVALID_TENANT_ID';
  constructor(message = 'Identificador de tenant inválido') {
    super(message);
  }
}

/** Sentencia única que fija las 4 GUC RLS con alcance de transacción (equivalente a `database.service.ts`). */
export const SET_RLS_CONTEXT_SQL =
  "SELECT set_config('app.tenant_id', $1, true), set_config('app.allowed_tenant_ids', $2, true), set_config('app.tenant_scope_mode', $3, true), set_config('app.tenant_bypass', $4, true)";

export function rlsParams(ctx: RequestContext): [string, string, string, string] {
  if (!isUuid(ctx.tenantId)) throw new InvalidTenantError();
  const allowed = ctx.allowedTenantIds.length > 0 ? ctx.allowedTenantIds.join(',') : ctx.tenantId;
  return [ctx.tenantId, allowed, ctx.scopeMode, ctx.bypass ? '1' : '0'];
}
