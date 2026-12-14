import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ConflictError,
  DomainError,
  ForbiddenError,
  InvalidTenantError,
  NotFoundError,
  PreconditionFailedError,
  SET_RLS_CONTEXT_SQL,
  UnprocessableError,
  ValidationError,
  createRequestContext,
  deriveTenantScope,
  parsePagination,
  resolveCorrelationId,
  rlsParams,
  toProblemDetails
} from '../src/index.ts';
import { FixedClock, SequentialIds } from '../src/testing/index.ts';

const T1 = '11111111-1111-4111-8111-111111111111';
const headers = (o: Record<string, string>) => ({ get: (k: string) => o[k.toLowerCase()] ?? null });

test('jerarquía de errores: status y código', () => {
  assert.equal(new NotFoundError().status, 404);
  assert.equal(new ConflictError().status, 409);
  assert.equal(new ForbiddenError().status, 403);
  assert.equal(new PreconditionFailedError().status, 412);
  assert.equal(new UnprocessableError().status, 422);
  assert.equal(new ValidationError(['a']).status, 400);
  assert.ok(new NotFoundError() instanceof DomainError);
  assert.equal(new NotFoundError('X').name, 'NotFoundError');
});

test('problem: 4xx de dominio conserva code y detail', () => {
  const p = toProblemDetails(new NotFoundError('AUDIT_LOG_NOT_FOUND', 'No existe'), '/api/v1/x', 'cid');
  assert.equal(p.status, 404);
  assert.equal(p.title, 'Not Found');
  assert.equal(p.type, 'about:blank');
  assert.equal(p.code, 'AUDIT_LOG_NOT_FOUND');
  assert.equal(p.detail, 'No existe');
  assert.equal(p.message, 'No existe');
  assert.equal(p.path, '/api/v1/x');
  assert.equal(p.statusCode, 404);
  assert.equal(p.correlationId, 'cid');
});

test('problem: validación expone errors y message como lista', () => {
  const p = toProblemDetails(new ValidationError(['page inválido']), '/i');
  assert.deepEqual(p.errors, ['page inválido']);
  assert.deepEqual(p.message, ['page inválido']);
  assert.equal(p.detail, 'La petición contiene datos inválidos');
  assert.equal('correlationId' in p, false);
});

test('problem: 5xx nunca filtra el mensaje interno', () => {
  const p = toProblemDetails(new Error('password=secreto en la consulta'), '/i', 'c');
  assert.equal(p.status, 500);
  assert.equal(p.detail, 'Error interno del servidor');
  assert.ok(!JSON.stringify(p).includes('secreto'));
  const q = toProblemDetails(new DomainError(503, 'DATABASE_NOT_CONFIGURED', 'cadena interna'), '/i');
  assert.equal(q.detail, 'Error interno del servidor');
  assert.equal(q.code, 'DATABASE_NOT_CONFIGURED');
});

test('correlación: acepta ids seguros y reemplaza los peligrosos', () => {
  assert.equal(resolveCorrelationId(headers({ 'x-correlation-id': 'abc-1.2:3_4' })), 'abc-1.2:3_4');
  assert.equal(resolveCorrelationId(headers({ 'x-request-id': 'req-9' })), 'req-9');
  assert.equal(resolveCorrelationId(headers({ 'x-correlation-id': 'a b\r\nX: y' }), () => 'nuevo'), 'nuevo');
  assert.equal(resolveCorrelationId(headers({ 'x-correlation-id': 'a'.repeat(129) }), () => 'nuevo'), 'nuevo');
  assert.match(resolveCorrelationId(headers({})), /^[0-9a-f-]{36}$/);
});

test('paginación: equivalente a NestJS', () => {
  assert.deepEqual(parsePagination(undefined, undefined), { page: 1, pageSize: 20 });
  assert.deepEqual(parsePagination('3', '500'), { page: 3, pageSize: 100 });
  assert.deepEqual(parsePagination(-1, 0), { page: 1, pageSize: 20 });
  assert.deepEqual(parsePagination(2.9, 10.7), { page: 2, pageSize: 10 });
  assert.deepEqual(parsePagination(Number.NaN, 'x'), { page: 1, pageSize: 20 });
});

test('contexto: valores por defecto de NestJS (TENANT, sin bypass)', () => {
  const ctx = createRequestContext({ correlationId: 'c', tenantId: T1 });
  assert.equal(ctx.scopeMode, 'TENANT');
  assert.equal(ctx.bypass, false);
  assert.deepEqual(ctx.allowedTenantIds, [T1]);
  assert.equal(ctx.authMode, 'anonymous');
  assert.ok(Object.isFrozen(ctx));
  assert.equal(createRequestContext({ correlationId: 'c', tenantId: T1, userId: 'u' }).authMode, 'session');
});

test('RLS: 4 GUC con alcance de transacción y tenant validado', () => {
  assert.match(SET_RLS_CONTEXT_SQL, /set_config\('app\.tenant_id', \$1, true\)/);
  assert.equal((SET_RLS_CONTEXT_SQL.match(/, true\)/g) ?? []).length, 4);
  assert.ok(!/false\)/.test(SET_RLS_CONTEXT_SQL));
  const ctx = createRequestContext({ correlationId: 'c', tenantId: T1, scopeMode: 'HIERARCHY', bypass: true, allowedTenantIds: [T1, T1.replace(/1/g, '2')] });
  const p = rlsParams(ctx);
  assert.equal(p[0], T1);
  assert.equal(p[2], 'HIERARCHY');
  assert.equal(p[3], '1');
  assert.throws(() => rlsParams(createRequestContext({ correlationId: 'c', tenantId: "x'; drop" })), InvalidTenantError);
});

test('testing: reloj e ids deterministas', () => {
  const c = new FixedClock();
  const a = c.now().getTime();
  c.advance(1000);
  assert.equal(c.now().getTime() - a, 1000);
  const ids = new SequentialIds();
  assert.notEqual(ids.next(), ids.next());
});

test('deriveTenantScope: misma regla que NestJS (GLOBAL / HIERARCHY / TENANT)', () => {
  const D = '00000000-0000-4000-8000-000000000001';
  assert.equal(deriveTenantScope({ roles: ['ADMIN'] }, D).scopeMode, 'GLOBAL');
  assert.equal(deriveTenantScope({ roles: ['ADMIN'], tenantId: T1, tenantTipo: 'CARRERA' }, D).scopeMode, 'TENANT');
  assert.equal(deriveTenantScope({ roles: ['DOCENTE'] }, D).scopeMode, 'TENANT');
  assert.equal(deriveTenantScope({ roles: ['RESPONSABLE_FACULTAD'], tenantId: T1, tenantTipo: 'FACULTAD', allowedTenantIds: [T1, D] }, D).scopeMode, 'HIERARCHY');
  assert.deepEqual(deriveTenantScope({ roles: [], tenantId: T1 }, D).allowedTenantIds, [T1]);
  assert.equal(deriveTenantScope({ roles: ['ADMIN'], tenantId: T1 }, D).scopeMode, 'TENANT', 'tenant distinto del default ⇒ CARRERA por omisión');
});
