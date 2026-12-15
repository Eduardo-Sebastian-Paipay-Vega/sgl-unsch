/**
 * Pruebas de contrato del adaptador M1 `identity` contra la API real simulada con `mockApi`
 * (rutas R03–R06, P04-3). Verifican URL, verbo, cabeceras, cuerpo, mapeo y errores RFC 9457.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';
import type { FacultyDto, LabCustodianDto, LaboratoryDto, SchoolDto, UserProfileDto } from '@sgl-unsch/contracts';
import { setCsrfToken } from '@/shared/api/client';
import { mockApi, setCsrfCookie } from '@/shared/api/test-utils';
import { getCurrentRole, getCurrentSession, setCurrentSession, toSessionSnapshot } from '@/shared/session/session-store';
import { IdentityAdapterError, identityAdapter } from './identity.adapter';

/* -------------------- Datos de prueba (DTO de la API) -------------------- */

const FAC: FacultyDto = {
  id: 'F1',
  codigoOficial: 'FIMGC',
  nombre: 'Facultad de Ingeniería de Minas, Geología y Civil',
  estaActiva: true,
  version: 3,
  creadoEn: '2026-01-01T00:00:00Z',
  actualizadoEn: '2026-02-01T00:00:00Z'
};

const ESC: SchoolDto = {
  id: 'E1',
  facultadId: 'F1',
  codigoOficial: 'EPIS',
  nombre: 'Escuela Profesional de Ingeniería de Sistemas',
  estaActiva: true,
  version: 2,
  creadoEn: '2026-01-02T00:00:00Z',
  actualizadoEn: '2026-02-02T00:00:00Z'
};

const LAB: LaboratoryDto = {
  id: 'L1',
  escuelaId: 'E1',
  codigoSala: 'LA-18',
  nombreLab: 'Laboratorio de Cómputo',
  pabellon: 'Pabellón H',
  piso: 'Piso 2',
  tipoAmbiente: 'LABORATORIO' as LaboratoryDto['tipoAmbiente'],
  capacidadPuestos: 30,
  esMultidisciplinario: false,
  estaActivo: true,
  version: 5,
  creadoEn: '2026-01-03T00:00:00Z',
  actualizadoEn: '2026-02-03T00:00:00Z'
};

const CUSTODIO: LabCustodianDto = {
  id: 'D1',
  laboratorioId: 'L1',
  usuarioId: 'U2',
  nombreCompleto: 'Ana Quispe',
  documentoDesignacion: 'RD-142-2026',
  esPrincipal: true,
  fechaInicio: '2026-03-01',
  fechaFin: null
};

function perfil(over: Partial<UserProfileDto> = {}): UserProfileDto {
  return {
    id: 'U1',
    email: 'admin.otic@unsch.edu.pe',
    nombreCompleto: 'Admin OTIC',
    dni: null,
    codigoUniversitario: null,
    roles: ['ADMIN'] as UserProfileDto['roles'],
    scope: {},
    estadoCuenta: 'ACTIVO' as UserProfileDto['estadoCuenta'],
    estaActivo: true,
    version: 1,
    ultimoAcceso: '2026-11-30T10:00:00Z',
    ...over
  };
}

const RESP_LAB = perfil({
  id: 'U2',
  email: 'ana.quispe@unsch.edu.pe',
  nombreCompleto: 'Ana Quispe',
  roles: ['RESPONSABLE_LAB'] as UserProfileDto['roles'],
  scope: { laboratorioIds: ['L1'] },
  version: 4
});

function sesion(p: UserProfileDto): void {
  setCurrentSession(toSessionSnapshot(p));
}

function paginado(items: UserProfileDto[], page = 1, totalPages = 1) {
  return { items, total: items.length, page, pageSize: 100, totalPages };
}

/** Rutas del catálogo ADMIN (más específicas primero). */
const rutasCatalogoAdmin = [
  { path: /\/laboratorios\/L1\/responsables$/, body: [CUSTODIO] },
  { path: /\/facultades$/, body: [FAC] },
  { path: /\/escuelas$/, body: [ESC] },
  { path: /\/laboratorios$/, body: [LAB] }
];

async function capturar(promesa: Promise<unknown>): Promise<IdentityAdapterError> {
  try {
    await promesa;
  } catch (err) {
    expect(err).toBeInstanceOf(IdentityAdapterError);
    return err as IdentityAdapterError;
  }
  throw new Error('Se esperaba un IdentityAdapterError');
}

afterEach(() => {
  document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  setCsrfToken(null);
  setCurrentSession(null);
  vi.unstubAllGlobals();
});

/* ============================== R03 /login ============================== */

describe('TEST-RUTA-R03-FUNC-autenticar-CONTRATO', () => {
  it('POST /auth/login con {email, password}, registra CSRF y sesión, valida returnUrl', async () => {
    const { calls } = mockApi([
      { method: 'POST', path: '/auth/login', body: { usuario: perfil(), csrfToken: 'csrf-body' } },
      { method: 'POST', path: '/auth/logout', body: { ok: true } }
    ]);

    const res = await identityAdapter.autenticar(
      { email: '  Admin.OTIC@unsch.edu.pe ', password: 'Secreta123', remember_me: true },
      { returnUrl: '/activos?x=1' }
    );

    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toMatch(/\/api\/v1\/auth\/login$/);
    expect(calls[0].body).toEqual({ email: 'admin.otic@unsch.edu.pe', password: 'Secreta123' });
    expect(res).toEqual({
      usuario: {
        id: 'U1',
        email: 'admin.otic@unsch.edu.pe',
        nombre_completo: 'Admin OTIC',
        rol: 'ADMIN',
        estado_cuenta: 'ACTIVO'
      },
      cookieHttpOnlyEmitida: true,
      redirectTo: '/activos?x=1'
    });
    expect(getCurrentRole()).toBe('ADMIN');

    // El token CSRF del cuerpo se usa en la siguiente mutación.
    await identityAdapter.cerrarSesion();
    expect(calls[1].headers.get('X-CSRF-Token')).toBe('csrf-body');
  });

  it('rechaza returnUrl externo (open redirect)', async () => {
    mockApi([{ method: 'POST', path: '/auth/login', body: { usuario: perfil(), csrfToken: 'c' } }]);
    for (const returnUrl of ['//evil.example', 'https://evil.example', '/\\evil.example', null]) {
      const res = await identityAdapter.autenticar({ email: 'a@unsch.edu.pe', password: 'Secreta123' }, { returnUrl });
      expect(res.redirectTo).toBe('/laboratorios');
    }
  });

  it('401 RFC 9457 → IdentityAdapterError con status, code y traceId del servidor', async () => {
    mockApi([{ method: 'POST', path: '/auth/login', status: 401, body: { code: 'INVALID_CREDENTIALS', detail: 'Credenciales inválidas' } }]);
    const err = await capturar(identityAdapter.autenticar({ email: 'a@unsch.edu.pe', password: 'mala1234' }));
    expect(err.status).toBe(401);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('INVALID_CREDENTIALS');
    expect(err.traceId).toBe('corr-test');
  });

  it('429 con Retry-After → retryAfterSeconds', async () => {
    mockApi([
      {
        method: 'POST',
        path: '/auth/login',
        status: 429,
        headers: { 'Retry-After': '45' },
        body: { code: 'ACCOUNT_LOCKED', detail: 'Bloqueo temporal' }
      }
    ]);
    const err = await capturar(identityAdapter.autenticar({ email: 'a@unsch.edu.pe', password: 'mala1234' }));
    expect(err.status).toBe(429);
    expect(err.code).toBe('ACCOUNT_LOCKED');
    expect(err.retryAfterSeconds).toBe(45);
    expect(err.traceId).toBe('corr-test');
  });

  it('403 cuenta suspendida', async () => {
    mockApi([{ method: 'POST', path: '/auth/login', status: 403, body: { code: 'ACCOUNT_SUSPENDED', detail: 'Suspendida' } }]);
    const err = await capturar(identityAdapter.autenticar({ email: 'a@unsch.edu.pe', password: 'Secreta123' }));
    expect(err.status).toBe(403);
    expect(err.code).toBe('ACCOUNT_SUSPENDED');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R03-FUNC-obtenerPerfil-CONTRATO', () => {
  it('GET /auth/me y mapea el perfil', async () => {
    const { calls } = mockApi([{ path: '/auth/me', body: RESP_LAB }]);
    const usr = await identityAdapter.obtenerPerfil();
    expect(calls[0].method).toBe('GET');
    expect(calls[0].url).toMatch(/\/api\/v1\/auth\/me$/);
    expect(usr.rol).toBe('RESPONSABLE_LAB');
    expect(usr.nombre_completo).toBe('Ana Quispe');
    expect(usr.ambitos.map((a) => a.entidad_id)).toEqual(['L1']);
  });

  it('error 401 con traceId del servidor', async () => {
    mockApi([{ path: '/auth/me', status: 401, body: { code: 'SESSION_EXPIRED' } }]);
    const err = await capturar(identityAdapter.obtenerPerfil());
    expect(err.status).toBe(401);
    expect(err.code).toBe('SESSION_EXPIRED');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R03-FUNC-cerrarSesion-CONTRATO', () => {
  it('POST /auth/logout con CSRF y limpia la sesión local', async () => {
    sesion(perfil());
    setCsrfCookie();
    const { calls } = mockApi([{ method: 'POST', path: '/auth/logout', body: { ok: true } }]);
    await identityAdapter.cerrarSesion();
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toMatch(/\/api\/v1\/auth\/logout$/);
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(getCurrentSession()).toBeNull();
  });

  it('error del servidor conserva code y traceId y limpia la sesión', async () => {
    sesion(perfil());
    mockApi([{ method: 'POST', path: '/auth/logout', status: 500, body: { code: 'INTERNAL' } }]);
    const err = await capturar(identityAdapter.cerrarSesion());
    expect(err.status).toBe(500);
    expect(err.code).toBe('INTERNAL');
    expect(err.traceId).toBe('corr-test');
    expect(getCurrentSession()).toBeNull();
  });
});

/* ============================== R04 /organizacion ============================== */

describe('TEST-RUTA-R04-FUNC-consultarEstructuraOrganizacional-CONTRATO', () => {
  it('ADMIN: GET /facultades, /escuelas, /laboratorios, /usuarios y responsables; mapea nombres', async () => {
    sesion(perfil());
    const { calls } = mockApi([
      ...rutasCatalogoAdmin,
      { path: '/usuarios', body: paginado([perfil(), RESP_LAB]) }
    ]);

    const res = await identityAdapter.consultarEstructuraOrganizacional({ mode: 'error' });

    const urls = calls.map((c) => `${c.method} ${c.url.replace(/^https?:\/\/[^/]+\/api\/v1/, '')}`);
    expect(urls).toEqual(
      expect.arrayContaining([
        'GET /facultades',
        'GET /escuelas',
        'GET /laboratorios',
        'GET /usuarios?estadoCuenta=ACTIVO&page=1&pageSize=100',
        'GET /laboratorios/L1/responsables'
      ])
    );
    expect(res.facultades[0]).toMatchObject({ id: 'F1', codigo_oficial: 'FIMGC', esta_activa: true, version: 3 });
    expect(res.escuelas[0]).toMatchObject({ id: 'E1', facultad_codigo: 'FIMGC', codigo_oficial: 'EPIS' });
    expect(res.laboratorios[0]).toMatchObject({
      id: 'L1',
      codigo_sala: 'LA-18',
      escuela_nombre: 'Escuela Profesional de Ingeniería de Sistemas',
      facultad_id: 'F1',
      capacidad_puestos: 30,
      custodio_principal_nombre: 'Ana Quispe',
      custodio_principal_email: 'ana.quispe@unsch.edu.pe',
      puestos_operativos: 0,
      activos_registrados: 0
    });
    expect(res.custodios[0]).toMatchObject({
      id: 'D1',
      laboratorio_id: 'L1',
      codigo_sala: 'LA-18',
      usuario_id: 'U2',
      usuario_nombre: 'Ana Quispe',
      documento_designacion: 'RD-142-2026',
      es_principal: true,
      fecha_inicio: '2026-03-01',
      fecha_fin: null
    });
    expect(res.operadoresElegibles.map((u) => u.id)).toEqual(['U1', 'U2']);
  });

  it('comparte la consulta en curso y filtra en cliente por q', async () => {
    sesion(perfil());
    const { calls } = mockApi([...rutasCatalogoAdmin, { path: '/usuarios', body: paginado([]) }]);
    const [todo, filtrado] = await Promise.all([
      identityAdapter.consultarEstructuraOrganizacional(),
      identityAdapter.consultarEstructuraOrganizacional({ q: 'no-existe' })
    ]);
    expect(calls.filter((c) => /\/facultades$/.test(c.url))).toHaveLength(1);
    expect(todo.laboratorios).toHaveLength(1);
    expect(filtrado.laboratorios).toHaveLength(0);
  });

  it('no ADMIN: no llama a /facultades, /escuelas ni /usuarios; escuelas derivadas de laboratorios (PD-R06)', async () => {
    sesion(RESP_LAB);
    const labOtro: LaboratoryDto = { ...LAB, id: 'L9', escuelaId: 'E9', codigoSala: 'LZ-01' };
    const { calls } = mockApi([
      { path: /\/laboratorios\/L9\/responsables$/, body: [] },
      { path: /\/laboratorios$/, body: [labOtro] }
    ]);
    const res = await identityAdapter.consultarEstructuraOrganizacional();
    expect(calls.some((c) => /\/(facultades|escuelas|usuarios)/.test(c.url))).toBe(false);
    expect(res.facultades).toEqual([]);
    expect(res.operadoresElegibles).toEqual([]);
    expect(res.escuelas).toEqual([expect.objectContaining({ id: 'E9', nombre: '', facultad_id: '' })]);
    expect(res.laboratorios[0]).toMatchObject({ id: 'L9', escuela_nombre: '', facultad_nombre: '' });
  });

  it('TECNICO (o sin sesión): no consulta responsables', async () => {
    const { calls } = mockApi([{ path: /\/laboratorios$/, body: [LAB] }]);
    const res = await identityAdapter.consultarEstructuraOrganizacional();
    expect(calls).toHaveLength(1);
    expect(res.custodios).toEqual([]);
  });

  it('error RFC 9457 con traceId del servidor', async () => {
    sesion(perfil());
    mockApi([
      { path: /\/facultades$/, status: 403, body: { code: 'FORBIDDEN_ROLE', detail: 'Sin permiso' } },
      { path: /\/escuelas$/, body: [] },
      { path: /\/laboratorios$/, body: [] },
      { path: '/usuarios', body: paginado([]) }
    ]);
    const err = await capturar(identityAdapter.consultarEstructuraOrganizacional());
    expect(err.status).toBe(403);
    expect(err.code).toBe('FORBIDDEN_ROLE');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R04-FUNC-guardarFacultad-CONTRATO', () => {
  it('alta: POST /facultades con Idempotency-Key y CSRF', async () => {
    setCsrfCookie();
    const { calls } = mockApi([{ method: 'POST', path: /\/facultades$/, status: 201, body: FAC }]);
    const res = await identityAdapter.guardarFacultad({ codigo_oficial: ' fimgc ', nombre: ' Facultad X ', esta_activa: true });
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toMatch(/\/api\/v1\/facultades$/);
    expect(calls[0].body).toEqual({ codigoOficial: 'FIMGC', nombre: 'Facultad X' });
    expect(calls[0].headers.get('Idempotency-Key')).toBeTruthy();
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res).toMatchObject({ id: 'F1', codigo_oficial: 'FIMGC', version: 3 });
  });

  it('edición: PATCH /facultades/{id} con If-Match', async () => {
    setCsrfCookie();
    const { calls } = mockApi([{ method: 'PATCH', path: /\/facultades\/F1$/, body: { ...FAC, version: 4 } }]);
    const res = await identityAdapter.guardarFacultad({
      id: 'F1',
      codigo_oficial: 'FIMGC',
      nombre: 'Nuevo nombre',
      esta_activa: false,
      ifMatchVersion: 3
    });
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].headers.get('If-Match')).toBe('"3"');
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(calls[0].body).toEqual({ nombre: 'Nuevo nombre', estaActiva: false });
    expect(res.version).toBe(4);
  });

  it('409 DUPLICATE_FACULTY_CODE → campo codigo_oficial y traceId', async () => {
    mockApi([{ method: 'POST', path: /\/facultades$/, status: 409, body: { code: 'DUPLICATE_FACULTY_CODE', detail: 'Ya existe' } }]);
    const err = await capturar(identityAdapter.guardarFacultad({ codigo_oficial: 'X', nombre: 'Y', esta_activa: true }));
    expect(err.status).toBe(409);
    expect(err.code).toBe('DUPLICATE_FACULTY_CODE');
    expect(err.field).toBe('codigo_oficial');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R04-FUNC-guardarEscuela-CONTRATO', () => {
  it('alta: POST /escuelas con facultadId e Idempotency-Key', async () => {
    setCsrfCookie();
    const { calls } = mockApi([{ method: 'POST', path: /\/escuelas$/, status: 201, body: ESC }]);
    const res = await identityAdapter.guardarEscuela({ facultad_id: 'F1', codigo_oficial: 'epis', nombre: 'EPIS', esta_activa: true });
    expect(calls[0].url).toMatch(/\/api\/v1\/escuelas$/);
    expect(calls[0].body).toEqual({ facultadId: 'F1', codigoOficial: 'EPIS', nombre: 'EPIS' });
    expect(calls[0].headers.get('Idempotency-Key')).toBeTruthy();
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res).toMatchObject({ id: 'E1', facultad_id: 'F1' });
  });

  it('edición: PATCH /escuelas/{id} con If-Match', async () => {
    const { calls } = mockApi([{ method: 'PATCH', path: /\/escuelas\/E1$/, body: { ...ESC, version: 3 } }]);
    await identityAdapter.guardarEscuela({ id: 'E1', facultad_id: 'F1', codigo_oficial: 'EPIS', nombre: 'EPIS 2', esta_activa: true, ifMatchVersion: 2 });
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].headers.get('If-Match')).toBe('"2"');
    expect(calls[0].body).toEqual({ nombre: 'EPIS 2', estaActiva: true });
  });

  it('error 404 FACULTY_NOT_FOUND → campo facultad_id', async () => {
    mockApi([{ method: 'POST', path: /\/escuelas$/, status: 404, body: { code: 'FACULTY_NOT_FOUND' } }]);
    const err = await capturar(identityAdapter.guardarEscuela({ facultad_id: 'F0', codigo_oficial: 'A', nombre: 'B', esta_activa: true }));
    expect(err.status).toBe(404);
    expect(err.code).toBe('FACULTY_NOT_FOUND');
    expect(err.field).toBe('facultad_id');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R04-FUNC-guardarLaboratorio-CONTRATO', () => {
  it('alta: POST /laboratorios; DEPOSITO fuerza capacidad 0 (RN-ORG-09)', async () => {
    setCsrfCookie();
    const { calls } = mockApi([{ method: 'POST', path: /\/laboratorios$/, status: 201, body: { ...LAB, tipoAmbiente: 'DEPOSITO', capacidadPuestos: 0 } }]);
    const res = await identityAdapter.guardarLaboratorio({
      escuela_id: 'E1',
      codigo_sala: 'dp-01',
      nombre_lab: 'Depósito',
      pabellon: 'H',
      piso: '1',
      tipo_ambiente: 'DEPOSITO',
      capacidad_puestos: 12,
      es_multidisciplinario: false,
      esta_activo: true
    });
    expect(calls[0].body).toEqual({
      escuelaId: 'E1',
      codigoSala: 'DP-01',
      nombreLab: 'Depósito',
      pabellon: 'H',
      piso: '1',
      tipoAmbiente: 'DEPOSITO',
      capacidadPuestos: 0,
      esMultidisciplinario: false
    });
    expect(calls[0].headers.get('Idempotency-Key')).toBeTruthy();
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res).toMatchObject({ tipo_ambiente: 'DEPOSITO', capacidad_puestos: 0 });
  });

  it('edición: PATCH /laboratorios/{id} con If-Match y solo campos editables', async () => {
    const { calls } = mockApi([{ method: 'PATCH', path: /\/laboratorios\/L1$/, body: { ...LAB, version: 6 } }]);
    const res = await identityAdapter.guardarLaboratorio({
      id: 'L1',
      escuela_id: 'E1',
      codigo_sala: 'LA-18',
      nombre_lab: 'Lab',
      pabellon: 'H',
      piso: '2',
      tipo_ambiente: 'LABORATORIO',
      capacidad_puestos: 28,
      es_multidisciplinario: true,
      esta_activo: true,
      ifMatchVersion: 5
    });
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].headers.get('If-Match')).toBe('"5"');
    expect(calls[0].body).toEqual({
      nombreLab: 'Lab',
      pabellon: 'H',
      piso: '2',
      capacidadPuestos: 28,
      esMultidisciplinario: true,
      estaActivo: true
    });
    expect(res.version).toBe(6);
  });

  it('412 PRECONDITION_FAILED (If-Match) con traceId', async () => {
    mockApi([{ method: 'PATCH', path: /\/laboratorios\/L1$/, status: 412, body: { code: 'PRECONDITION_FAILED' } }]);
    const err = await capturar(
      identityAdapter.guardarLaboratorio({
        id: 'L1',
        escuela_id: 'E1',
        codigo_sala: 'LA-18',
        nombre_lab: 'Lab',
        pabellon: 'H',
        piso: '2',
        tipo_ambiente: 'LABORATORIO',
        capacidad_puestos: 28,
        es_multidisciplinario: false,
        esta_activo: true,
        ifMatchVersion: 1
      })
    );
    expect(err.status).toBe(412);
    expect(err.code).toBe('PRECONDITION_FAILED');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R04-FUNC-designarCustodio-CONTRATO', () => {
  it('POST /laboratorios/{id}/responsables con Idempotency-Key', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'POST', path: /\/laboratorios\/L1\/responsables$/, status: 201, body: { ...CUSTODIO, id: 'D2', nombreCompleto: undefined } }
    ]);
    const res = await identityAdapter.designarCustodio({
      laboratorio_id: 'L1',
      usuario_id: 'U2',
      documento_designacion: ' RD-200-2026 ',
      es_principal: true,
      fecha_inicio: '2026-12-01'
    });
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toMatch(/\/api\/v1\/laboratorios\/L1\/responsables$/);
    expect(calls[0].body).toEqual({ usuarioId: 'U2', documentoDesignacion: 'RD-200-2026', esPrincipal: true });
    expect(calls[0].headers.get('Idempotency-Key')).toBeTruthy();
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res).toMatchObject({ id: 'D2', laboratorio_id: 'L1', usuario_id: 'U2', es_principal: true });
  });

  it('422 CUSTODIAN_USER_INACTIVE → campo usuario_id', async () => {
    mockApi([{ method: 'POST', path: /\/responsables$/, status: 422, body: { code: 'CUSTODIAN_USER_INACTIVE' } }]);
    const err = await capturar(
      identityAdapter.designarCustodio({ laboratorio_id: 'L1', usuario_id: 'U9', documento_designacion: 'RD-1', es_principal: true, fecha_inicio: '2026-12-01' })
    );
    expect(err.status).toBe(422);
    expect(err.code).toBe('CUSTODIAN_USER_INACTIVE');
    expect(err.field).toBe('usuario_id');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R04-FUNC-cesarCustodio-CONTRATO', () => {
  it('DELETE /laboratorios/{id}/responsables/{usuarioId} y relee la designación', async () => {
    sesion(perfil());
    mockApi([...rutasCatalogoAdmin, { path: '/usuarios', body: paginado([]) }]);
    await identityAdapter.consultarEstructuraOrganizacional();
    vi.unstubAllGlobals();

    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'DELETE', path: /\/laboratorios\/L1\/responsables\/U2$/, body: { ok: true } },
      { path: /\/laboratorios\/L1\/responsables$/, body: [{ ...CUSTODIO, fechaFin: '2026-12-01' }] }
    ]);
    const res = await identityAdapter.cesarCustodio('D1');
    expect(calls[0].method).toBe('DELETE');
    expect(calls[0].url).toMatch(/\/api\/v1\/laboratorios\/L1\/responsables\/U2$/);
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res).toMatchObject({ id: 'D1', fecha_fin: '2026-12-01' });
  });

  it('422 LAB_REQUIRES_ACTIVE_CUSTODIAN con traceId', async () => {
    mockApi([{ method: 'DELETE', path: /\/responsables\/U2$/, status: 422, body: { code: 'LAB_REQUIRES_ACTIVE_CUSTODIAN' } }]);
    const err = await capturar(identityAdapter.cesarCustodio('D1'));
    expect(err.status).toBe(422);
    expect(err.code).toBe('LAB_REQUIRES_ACTIVE_CUSTODIAN');
    expect(err.traceId).toBe('corr-test');
  });

  it('designación desconocida → 404 sin llamar a la API', async () => {
    const { calls } = mockApi([]);
    const err = await capturar(identityAdapter.cesarCustodio('NO-EXISTE'));
    expect(err.status).toBe(404);
    expect(err.code).toBe('CUSTODIAN_NOT_FOUND');
    expect(calls).toHaveLength(0);
  });
});

/* ============================== R05 /usuarios ============================== */

describe('TEST-RUTA-R05-FUNC-listarUsuariosRbac-CONTRATO', () => {
  it('GET /usuarios paginado (estadoCuenta en servidor; rol y q en cliente) y nombra ámbitos', async () => {
    sesion(perfil());
    const { calls } = mockApi([
      ...rutasCatalogoAdmin,
      { path: /\/usuarios\?.*page=2/, body: paginado([RESP_LAB], 2, 2) },
      { path: '/usuarios', body: paginado([perfil()], 1, 2) }
    ]);
    const res = await identityAdapter.listarUsuariosRbac({ estado_cuenta: 'ACTIVO', rol: 'RESPONSABLE_LAB' });
    const usuariosUrls = calls.filter((c) => c.url.includes('/usuarios')).map((c) => c.url.replace(/^.*\/api\/v1/, ''));
    expect(usuariosUrls).toEqual([
      '/usuarios?estadoCuenta=ACTIVO&page=1&pageSize=100',
      '/usuarios?estadoCuenta=ACTIVO&page=2&pageSize=100'
    ]);
    expect(res.total).toBe(1);
    expect(res.usuarios[0]).toMatchObject({
      id: 'U2',
      rol: 'RESPONSABLE_LAB',
      estado_cuenta: 'ACTIVO',
      version: 4,
      es_sesion_actual: false,
      ambitos: [{ id: 'LABORATORIO:L1', tipo: 'LABORATORIO', entidad_id: 'L1', codigo: 'LA-18', nombre: 'Laboratorio de Cómputo' }]
    });
    expect(res.facultadesCatalogo.map((f) => f.id)).toEqual(['F1']);
    expect(res.laboratoriosCatalogo.map((l) => l.id)).toEqual(['L1']);
  });

  it('error 403 con traceId del servidor', async () => {
    sesion(perfil());
    mockApi([...rutasCatalogoAdmin, { path: '/usuarios', status: 403, body: { code: 'FORBIDDEN' } }]);
    const err = await capturar(identityAdapter.listarUsuariosRbac());
    expect(err.status).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R05-FUNC-guardarUsuarioRbac-CONTRATO', () => {
  it('alta: POST /usuarios con CreateUserBodyDto e Idempotency-Key', async () => {
    setCsrfCookie();
    const { calls } = mockApi([{ method: 'POST', path: /\/usuarios$/, status: 201, body: RESP_LAB }]);
    const res = await identityAdapter.guardarUsuarioRbac({
      nombre_completo: ' Ana Quispe ',
      email: 'Ana.Quispe@unsch.edu.pe',
      dni: ' ',
      codigo_universitario: 'LAB-201',
      rol: 'RESPONSABLE_LAB',
      ambitos_ids: ['L1'],
      password: 'Inicial2026'
    });
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toMatch(/\/api\/v1\/usuarios$/);
    expect(calls[0].body).toEqual({
      email: 'ana.quispe@unsch.edu.pe',
      password: 'Inicial2026',
      nombreCompleto: 'Ana Quispe',
      dni: null,
      codigoUniversitario: 'LAB-201',
      roles: ['RESPONSABLE_LAB'],
      ambitos: [{ laboratorioId: 'L1' }]
    });
    expect(calls[0].headers.get('Idempotency-Key')).toBeTruthy();
    expect(calls[0].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(res).toMatchObject({ id: 'U2', rol: 'RESPONSABLE_LAB' });
  });

  it('alta RESPONSABLE_FACULTAD envía ámbitos de facultad', async () => {
    const { calls } = mockApi([{ method: 'POST', path: /\/usuarios$/, status: 201, body: perfil({ id: 'U5', roles: ['RESPONSABLE_FACULTAD'] as UserProfileDto['roles'], scope: { facultadIds: ['F1'] } }) }]);
    const res = await identityAdapter.guardarUsuarioRbac({ nombre_completo: 'Dec', email: 'd@unsch.edu.pe', rol: 'RESPONSABLE_FACULTAD', ambitos_ids: ['F1'], password: 'Inicial2026' });
    expect((calls[0].body as { ambitos: unknown }).ambitos).toEqual([{ facultadId: 'F1' }]);
    expect(res.ambitos).toEqual([expect.objectContaining({ tipo: 'FACULTAD', entidad_id: 'F1' })]);
  });

  it('alta sin contraseña → 422 PASSWORD_REQUIRED sin llamar a la API', async () => {
    const { calls } = mockApi([]);
    const err = await capturar(
      identityAdapter.guardarUsuarioRbac({ nombre_completo: 'X', email: 'x@unsch.edu.pe', rol: 'ADMIN', ambitos_ids: [] })
    );
    expect(err.status).toBe(422);
    expect(err.code).toBe('PASSWORD_REQUIRED');
    expect(err.field).toBe('password');
    expect(calls).toHaveLength(0);
  });

  it('edición: GET /usuarios/{id} y PATCH con If-Match y solo datos personales', async () => {
    setCsrfCookie();
    const { calls } = mockApi([
      { path: /\/usuarios\/U2$/, body: RESP_LAB, headers: { ETag: '"4"' } },
      { method: 'PATCH', path: /\/usuarios\/U2$/, body: { ...RESP_LAB, nombreCompleto: 'Ana M. Quispe', version: 5 } }
    ]);
    const res = await identityAdapter.guardarUsuarioRbac({
      id: 'U2',
      nombre_completo: 'Ana M. Quispe',
      email: 'ana.quispe@unsch.edu.pe',
      dni: '44512098',
      codigo_universitario: null,
      rol: 'RESPONSABLE_LAB',
      ambitos_ids: ['L1'],
      ifMatchVersion: 4
    });
    expect(calls.map((c) => c.method)).toEqual(['GET', 'PATCH']);
    expect(calls[1].headers.get('If-Match')).toBe('"4"');
    expect(calls[1].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(calls[1].body).toEqual({ nombreCompleto: 'Ana M. Quispe', dni: '44512098', codigoUniversitario: null });
    expect(res).toMatchObject({ nombre_completo: 'Ana M. Quispe', version: 5 });
  });

  it('412 en la edición conserva code y traceId', async () => {
    mockApi([
      { path: /\/usuarios\/U2$/, body: RESP_LAB },
      { method: 'PATCH', path: /\/usuarios\/U2$/, status: 412, body: { code: 'PRECONDITION_FAILED' } }
    ]);
    const err = await capturar(
      identityAdapter.guardarUsuarioRbac({ id: 'U2', nombre_completo: 'A', email: RESP_LAB.email, rol: 'RESPONSABLE_LAB', ambitos_ids: ['L1'], ifMatchVersion: 3 })
    );
    expect(err.status).toBe(412);
    expect(err.code).toBe('PRECONDITION_FAILED');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R05-FUNC-guardarUsuarioRbac-DEFERRED', () => {
  it('cambio de rol/ámbitos de una cuenta existente → 501 FEATURE_DEFERRED sin PATCH', async () => {
    const { calls } = mockApi([{ path: /\/usuarios\/U2$/, body: RESP_LAB }]);
    const err = await capturar(
      identityAdapter.guardarUsuarioRbac({ id: 'U2', nombre_completo: 'Ana Quispe', email: RESP_LAB.email, rol: 'TECNICO', ambitos_ids: ['L1', 'L2'], ifMatchVersion: 4 })
    );
    expect(err.status).toBe(501);
    expect(err.code).toBe('FEATURE_DEFERRED');
    expect(calls.map((c) => c.method)).toEqual(['GET']);
  });
});

describe('TEST-RUTA-R05-FUNC-cambiarEstadoCuentaUsuario-CONTRATO', () => {
  it('sin versión: GET /usuarios/{id} y PATCH /usuarios/{id}/estado con If-Match', async () => {
    sesion(perfil());
    setCsrfCookie();
    const { calls } = mockApi([
      { method: 'PATCH', path: /\/usuarios\/U2\/estado$/, body: { ...RESP_LAB, estadoCuenta: 'SUSPENDIDO', version: 5 } },
      { path: /\/usuarios\/U2$/, body: RESP_LAB }
    ]);
    const res = await identityAdapter.cambiarEstadoCuentaUsuario('U2', 'SUSPENDIDO');
    expect(calls.map((c) => `${c.method} ${c.url.replace(/^.*\/api\/v1/, '')}`)).toEqual([
      'GET /usuarios/U2',
      'PATCH /usuarios/U2/estado'
    ]);
    expect(calls[1].headers.get('If-Match')).toBe('"4"');
    expect(calls[1].headers.get('X-CSRF-Token')).toBe('csrf-test');
    expect(calls[1].body).toEqual({ estadoCuenta: 'SUSPENDIDO' });
    expect(res).toMatchObject({ estado_cuenta: 'SUSPENDIDO', version: 5 });
  });

  it('con versión: solo PATCH', async () => {
    const { calls } = mockApi([{ method: 'PATCH', path: /\/usuarios\/U2\/estado$/, body: RESP_LAB }]);
    await identityAdapter.cambiarEstadoCuentaUsuario('U2', 'ACTIVO', 7);
    expect(calls).toHaveLength(1);
    expect(calls[0].headers.get('If-Match')).toBe('"7"');
  });

  it('bloquea suspender la propia cuenta en sesión', async () => {
    sesion(perfil());
    const { calls } = mockApi([]);
    const err = await capturar(identityAdapter.cambiarEstadoCuentaUsuario('U1', 'INACTIVO', 1));
    expect(err.status).toBe(403);
    expect(err.code).toBe('SELF_STATUS_CHANGE');
    expect(calls).toHaveLength(0);
  });

  it('error RFC 9457 con traceId del servidor', async () => {
    mockApi([{ method: 'PATCH', path: /\/estado$/, status: 404, body: { code: 'USER_NOT_FOUND' } }]);
    const err = await capturar(identityAdapter.cambiarEstadoCuentaUsuario('U9', 'ACTIVO', 1));
    expect(err.status).toBe(404);
    expect(err.code).toBe('USER_NOT_FOUND');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R05-FUNC-resetearCredencialesUsuario-DEFERRED', () => {
  it('501 FEATURE_DEFERRED (RF-051, PD-R05) sin llamar a la API', async () => {
    const { calls } = mockApi([]);
    const err = await capturar(identityAdapter.resetearCredencialesUsuario('U2'));
    expect(err.status).toBe(501);
    expect(err.code).toBe('FEATURE_DEFERRED');
    expect(err.message).toContain('RF-051');
    expect(calls).toHaveLength(0);
  });
});

/* ============================== R06 /laboratorios ============================== */

describe('TEST-RUTA-R06-FUNC-listarDirectorioLaboratorios-CONTRATO', () => {
  it('rol de sesión TECNICO: solo GET /laboratorios (ignora rol_activo) y sin catálogo de facultades', async () => {
    sesion(perfil({ id: 'U7', roles: ['TECNICO'] as UserProfileDto['roles'], scope: { laboratorioIds: ['L1'] } }));
    const { calls } = mockApi([{ path: /\/laboratorios$/, body: [LAB] }]);
    const res = await identityAdapter.listarDirectorioLaboratorios({ rol_activo: 'ADMIN', tipo_ambiente: 'LABORATORIO' });
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('GET');
    expect(calls[0].url).toMatch(/\/api\/v1\/laboratorios$/);
    expect(res.total).toBe(1);
    expect(res.laboratorios[0]).toMatchObject({ id: 'L1', codigo_sala: 'LA-18', custodio_principal_nombre: null });
    expect(res.facultadesDisponibles).toEqual([]);
  });

  it('ADMIN: incluye facultades y filtra por facultad y búsqueda en cliente', async () => {
    sesion(perfil());
    mockApi(rutasCatalogoAdmin);
    const res = await identityAdapter.listarDirectorioLaboratorios({ facultad_id: 'F1', busqueda: 'cómputo' });
    expect(res.facultadesDisponibles.map((f) => f.id)).toEqual(['F1']);
    expect(res.laboratorios.map((l) => l.id)).toEqual(['L1']);
    const vacio = await identityAdapter.listarDirectorioLaboratorios({ tipo_ambiente: 'DEPOSITO' });
    expect(vacio.total).toBe(0);
  });

  it('error RFC 9457 con traceId del servidor', async () => {
    mockApi([{ path: /\/laboratorios$/, status: 500, body: { code: 'INTERNAL' } }]);
    const err = await capturar(identityAdapter.listarDirectorioLaboratorios());
    expect(err.status).toBe(500);
    expect(err.code).toBe('INTERNAL');
    expect(err.traceId).toBe('corr-test');
  });
});

describe('TEST-RUTA-R06-FUNC-obtenerResumenLaboratorio-CONTRATO', () => {
  it('rol ≠ TECNICO: GET /laboratorios/{id} y /responsables; custodio vigente', async () => {
    sesion(RESP_LAB);
    const { calls } = mockApi([
      { path: /\/laboratorios\/L1\/responsables$/, body: [{ ...CUSTODIO, id: 'D0', esPrincipal: true, fechaFin: '2026-01-01' }, CUSTODIO] },
      { path: /\/laboratorios\/L1$/, body: LAB, headers: { ETag: '"5"' } }
    ]);
    const res = await identityAdapter.obtenerResumenLaboratorio('L1');
    expect(calls.map((c) => c.url.replace(/^.*\/api\/v1/, '')).sort()).toEqual(['/laboratorios/L1', '/laboratorios/L1/responsables']);
    expect(res.laboratorio).toMatchObject({ id: 'L1', custodio_principal_nombre: 'Ana Quispe' });
    expect(res.documento_designacion_vigente).toBe('RD-142-2026');
    expect(res.fecha_designacion_vigente).toBe('2026-03-01');
    expect(res).toMatchObject({ puestos_disponibles: 0, puestos_en_mantenimiento: 0, incidencias_abiertas: 0 });
  });

  it('TECNICO: no consulta responsables', async () => {
    sesion(perfil({ id: 'U7', roles: ['TECNICO'] as UserProfileDto['roles'] }));
    const { calls } = mockApi([{ path: /\/laboratorios\/L1$/, body: LAB }]);
    const res = await identityAdapter.obtenerResumenLaboratorio('L1');
    expect(calls).toHaveLength(1);
    expect(res.documento_designacion_vigente).toBeNull();
    expect(res.laboratorio.custodio_principal_nombre).toBeNull();
  });

  it('404 LAB_NOT_FOUND con traceId del servidor', async () => {
    mockApi([{ path: /\/laboratorios\/L0$/, status: 404, body: { code: 'LAB_NOT_FOUND' } }]);
    const err = await capturar(identityAdapter.obtenerResumenLaboratorio('L0'));
    expect(err.status).toBe(404);
    expect(err.code).toBe('LAB_NOT_FOUND');
    expect(err.traceId).toBe('corr-test');
  });

  it('409 DUPLICATE_LAB_CODE mapea field a codigo_sala', async () => {
    mockApi([{ path: /\/laboratorios$/, method: 'POST', status: 409, body: { code: 'DUPLICATE_LAB_CODE', detail: 'El código ya existe' } }]);
    const err = await capturar(
      identityAdapter.guardarLaboratorio({
        escuela_id: 'E1',
        codigo_sala: '201',
        nombre_lab: 'Laboratorio',
        pabellon: 'Pabellón H',
        piso: 'Piso 2',
        tipo_ambiente: 'LABORATORIO',
        capacidad_puestos: 30,
        es_multidisciplinario: true,
        esta_activo: true
      })
    );
    expect(err.status).toBe(409);
    expect(err.code).toBe('DUPLICATE_LAB_CODE');
    expect(err.field).toBe('codigo_sala');
  });
});
