/** Paridad con la referencia REAL de apps/api: filtro de excepciones y cabeceras de `helmet`. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';
import { bundleImport, root } from './_helpers.mjs';

const apiDir = path.join(root, 'apps', 'api');
const nest = await bundleImport('', {
  format: 'cjs',
  platform: 'node',
  external: [],
  absWorkingDir: apiDir,
  stdin: {
    resolveDir: apiDir,
    loader: 'ts',
    contents: `import 'reflect-metadata';
export { toProblemDetails } from './src/common/filters/http-exception.filter';
export * as common from '@nestjs/common';
export { default as helmet } from 'helmet';`
  }
});
const kernel = await bundleImport('packages/core-kernel/src/index.ts');
const { SECURITY_HEADERS } = await bundleImport('infra/cloudflare/shared/domain-worker.ts');

const strip = (p) => {
  const { timestamp: _t, ...rest } = p;
  return rest;
};
const nestCommon = nest.common ?? nest.default?.common;
const N = nest.toProblemDetails ?? nest.default?.toProblemDetails;
assert.ok(N && nestCommon, 'no se pudo cargar la referencia NestJS');

const cases = [
  ['404 con código', new nestCommon.NotFoundException({ code: 'AUDIT_LOG_NOT_FOUND', message: 'No existe' }), new kernel.NotFoundError('AUDIT_LOG_NOT_FOUND', 'No existe')],
  ['404 sin código', new nestCommon.NotFoundException(), new kernel.NotFoundError()],
  ['403', new nestCommon.ForbiddenException({ code: 'OPERATION_NOT_ALLOWED_FOR_ROLE', message: 'Rol sin permisos' }), new kernel.ForbiddenError('OPERATION_NOT_ALLOWED_FOR_ROLE', 'Rol sin permisos')],
  ['401', new nestCommon.UnauthorizedException({ code: 'AUTH_SESSION_REQUIRED', message: 'Sesión requerida' }), new kernel.UnauthorizedError('AUTH_SESSION_REQUIRED', 'Sesión requerida')],
  ['409', new nestCommon.ConflictException({ code: 'X', message: 'conflicto' }), new kernel.ConflictError('X', 'conflicto')],
  ['412', new nestCommon.PreconditionFailedException({ code: 'VERSION_CONFLICT', message: 'v' }), new kernel.PreconditionFailedError('VERSION_CONFLICT', 'v')],
  ['422', new nestCommon.UnprocessableEntityException({ code: 'ILLEGAL_STATE_TRANSITION', message: 'no' }), new kernel.UnprocessableError('ILLEGAL_STATE_TRANSITION', 'no')],
  ['400 validación', new nestCommon.BadRequestException({ message: ['page debe ser positivo', 'x inválido'], error: 'Bad Request' }), new kernel.ValidationError(['page debe ser positivo', 'x inválido'])]
];

for (const [name, nestEx, ours] of cases) {
  test(`error ${name}: cuerpo idéntico al del filtro de NestJS`, () => {
    assert.deepEqual(strip(kernel.toProblemDetails(ours, '/api/v1/x', 'cid')), strip(N(nestEx, '/api/v1/x', 'cid')));
  });
}

test('error 500: sin filtración y mismo cuerpo que NestJS', () => {
  const a = strip(kernel.toProblemDetails(new Error('password=secreto'), '/i', 'c'));
  const b = strip(N(new Error('password=secreto'), '/i', 'c'));
  assert.deepEqual(a, b);
});

test('cabeceras de seguridad: idénticas a las que emite helmet con la configuración de app.setup.ts', async () => {
  const helmet = nest.helmet ?? nest.default?.helmet;
  const mw = helmet({
    contentSecurityPolicy: {
      directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'", "'unsafe-inline'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], frameAncestors: ["'none'"] }
    },
    crossOriginResourcePolicy: { policy: 'same-site' }
  });
  const headers = {};
  const res = {
    setHeader: (k, v) => { headers[k.toLowerCase()] = String(v); },
    removeHeader: (k) => { delete headers[k.toLowerCase()]; },
    getHeader: (k) => headers[k.toLowerCase()]
  };
  await new Promise((resolve, reject) => mw({ headers: {}, method: 'GET', url: '/' }, res, (e) => (e ? reject(e) : resolve())));
  const expected = Object.fromEntries(Object.entries(SECURITY_HEADERS).map(([k, v]) => [k.toLowerCase(), v]));
  assert.deepEqual(expected, headers);
});

const WORKER_401_PROBES = [
  ['integrity', 'infra/cloudflare/workers/integrity/src/index.ts', '/api/v1/integrity/audit-logs'],
  ['identity', 'infra/cloudflare/workers/identity/src/index.ts', '/api/v1/auth/me'],
  ['assets', 'infra/cloudflare/workers/assets/src/index.ts', '/api/v1/catalogos/categorias'],
  ['support', 'infra/cloudflare/workers/support/src/index.ts', '/api/v1/metrologia/calibraciones'],
  ['analytics', 'infra/cloudflare/workers/analytics/src/index.ts', '/api/v1/auditoria/consistencia'],
  ['academic', 'infra/cloudflare/workers/academic/src/index.ts', '/api/v1/academico/reservas']
];

const fakeSessionDo = {
  idFromName: (n) => n,
  get: () => ({ fetch: async () => Response.json({ active: false }) })
};

for (const [name, entry, routePath] of WORKER_401_PROBES) {
  test(`E0-02 formato de error único en Worker ${name}: 401 idéntico a NestJS (type: about:blank)`, async () => {
    const mod = await bundleImport(entry);
    const res = await mod.default.fetch(
      new Request(`https://api.test${routePath}`, { headers: { 'x-correlation-id': 'cid-e0-02' } }),
      { DEFAULT_TENANT_ID: '00000000-0000-4000-8000-000000000001', SESSION_DO: fakeSessionDo },
      { waitUntil() {} }
    );
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('content-type'), 'application/problem+json');
    const body = await res.json();
    const expected = strip(
      N(
        new nestCommon.UnauthorizedException({ code: 'AUTH_SESSION_REQUIRED', message: 'Sesión institucional requerida' }),
        routePath,
        'cid-e0-02'
      )
    );
    assert.deepEqual(strip(body), expected);
    assert.equal(body.type, 'about:blank');
  });
}
