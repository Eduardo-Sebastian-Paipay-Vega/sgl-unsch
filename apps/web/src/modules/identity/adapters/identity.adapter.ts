/**
 * Adaptador del Módulo M1 (`identity`) conectado a la API real (`/api/v1`, P04-3):
 * - R03 / SCR-003 (`/login`)         — Autenticación institucional (RF-001, CU-AUT-01)
 * - R04 / SCR-004 (`/organizacion`)  — Facultades, Escuelas, Laboratorios y Custodios (RF-003..006)
 * - R05 / SCR-005 (`/usuarios`)      — Usuarios, roles cerrados y ámbitos (RF-051, RF-002)
 * - R06 / SCR-006 (`/laboratorios`)  — Directorio de laboratorios y salas (RF-005, CU-ORG-05)
 *
 * Endpoints consumidos (controladores `apps/api/src/modules/identity/presentation/*.controller.ts`):
 * - `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
 * - `GET|POST /facultades`, `PATCH /facultades/{id}` (+ If-Match)            — solo ADMIN
 * - `GET|POST /escuelas`, `PATCH /escuelas/{id}` (+ If-Match)                — solo ADMIN
 * - `GET|POST /laboratorios`, `GET|PATCH /laboratorios/{id}` (+ If-Match)
 * - `GET|POST /laboratorios/{id}/responsables`, `DELETE /laboratorios/{id}/responsables/{usuarioId}`
 * - `GET|POST /usuarios`, `GET|PATCH /usuarios/{id}` (+ If-Match), `PATCH /usuarios/{id}/estado` (+ If-Match)
 *
 * Diferidos (PD-R05, sin endpoint aprobado): `resetearCredencialesUsuario` (RF-051) y el cambio de
 * rol / ámbitos / correo de un usuario existente (RF-002).
 *
 * El rol activo sale de la sesión real (`getCurrentRole()`, llenado con `GET /auth/me`); si aún no
 * hay sesión se asume `TECNICO` (mínimo privilegio). La autorización real la decide la API.
 */
import type {
  FacultyDto,
  LabCustodianDto,
  LaboratoryDto,
  LoginResponseDto,
  PaginatedResult,
  SchoolDto,
  UserProfileDto
} from '@sgl-unsch/contracts';
import {
  apiFetch,
  apiFetchWithMeta,
  createCorrelationId,
  setCsrfToken,
  toQuery
} from '@/shared/api/client';
import {
  DeferredFeatureError,
  isAbortError,
  normalizeApiError,
  type DeferredRelease
} from '@/shared/api/errors';
import {
  getCurrentRole,
  getCurrentSession,
  pickActiveRole,
  setCurrentSession,
  toSessionSnapshot
} from '@/shared/session/session-store';

export type IdentityUiSimulationMode = 'ideal' | 'loading' | 'empty-first-use' | 'error';

/**
 * Catálogo cerrado de 4 roles en el MVP (RN-SEG-24, decisión P-03 en PLAN_MAESTRO.md §VI).
 * Prohibido agregar roles nuevos o sinónimos.
 */
export type CanonicalRoleCode =
  | 'ADMIN'
  | 'RESPONSABLE_FACULTAD'
  | 'RESPONSABLE_LAB'
  | 'TECNICO';

export interface RoleCatalogItemDTO {
  codigo_rol: CanonicalRoleCode;
  nombre: string;
  descripcion: string;
  nivel_ambito: 'GLOBAL' | 'FACULTAD' | 'LABORATORIO';
}

export const CANONICAL_ROLES_CATALOG: ReadonlyArray<RoleCatalogItemDTO> = [
  {
    codigo_rol: 'ADMIN',
    nombre: 'Administrador del sistema (OTIC)',
    descripcion: 'Ámbito global: usuarios, estructura organizacional, catálogos y autorización de bajas',
    nivel_ambito: 'GLOBAL'
  },
  {
    codigo_rol: 'RESPONSABLE_FACULTAD',
    nombre: 'Responsable de Facultad',
    descripcion: 'Consulta de indicadores, reportes y evidencias de las facultades a su cargo',
    nivel_ambito: 'FACULTAD'
  },
  {
    codigo_rol: 'RESPONSABLE_LAB',
    nombre: 'Responsable de Laboratorio',
    descripcion: 'Custodia de bienes, incidencias, préstamos y prácticas de los laboratorios a su cargo',
    nivel_ambito: 'LABORATORIO'
  },
  {
    codigo_rol: 'TECNICO',
    nombre: 'Técnico de Soporte',
    descripcion: 'Diagnóstico, mantenimiento correctivo y preventivo, y dictamen técnico de bajas',
    nivel_ambito: 'LABORATORIO'
  }
];

export type TipoAmbienteCode = 'LABORATORIO' | 'DEPOSITO';
export type EstadoCuentaCode = 'ACTIVO' | 'SUSPENDIDO' | 'INACTIVO';

export interface FacultadDTO {
  id: string;
  codigo_oficial: string;
  nombre: string;
  esta_activa: boolean;
  version: number;
  creado_en: string;
  actualizado_en: string;
}

export interface EscuelaDTO {
  id: string;
  facultad_id: string;
  facultad_codigo: string;
  facultad_nombre: string;
  codigo_oficial: string;
  nombre: string;
  esta_activa: boolean;
  version: number;
  creado_en: string;
  actualizado_en: string;
}

export interface LaboratorioDTO {
  id: string;
  escuela_id: string;
  escuela_codigo: string;
  escuela_nombre: string;
  facultad_id: string;
  facultad_codigo: string;
  facultad_nombre: string;
  codigo_sala: string;
  nombre_lab: string;
  pabellon: string;
  piso: string;
  capacidad_puestos: number;
  puestos_operativos: number;
  activos_registrados: number;
  tipo_ambiente: TipoAmbienteCode;
  es_multidisciplinario: boolean;
  esta_activo: boolean;
  custodio_principal_nombre: string | null;
  custodio_principal_email: string | null;
  version: number;
  creado_en: string;
  actualizado_en: string;
}

export interface LaboratorioSummaryDTO {
  laboratorio: LaboratorioDTO;
  puestos_disponibles: number;
  puestos_en_mantenimiento: number;
  incidencias_abiertas: number;
  documento_designacion_vigente: string | null;
  fecha_designacion_vigente: string | null;
}

export interface CustodioDesignacionDTO {
  id: string;
  laboratorio_id: string;
  codigo_sala: string;
  nombre_lab: string;
  facultad_id: string;
  facultad_codigo: string;
  escuela_id: string;
  escuela_nombre: string;
  usuario_id: string;
  usuario_nombre: string;
  usuario_email: string;
  documento_designacion: string;
  es_principal: boolean;
  fecha_inicio: string;
  fecha_fin: string | null;
  version: number;
}

export interface AmbitoAsignadoDTO {
  id: string;
  tipo: 'FACULTAD' | 'LABORATORIO';
  entidad_id: string;
  codigo: string;
  nombre: string;
}

export interface UsuarioRbacDTO {
  id: string;
  email: string;
  nombre_completo: string;
  dni: string | null;
  codigo_universitario: string | null;
  rol: CanonicalRoleCode;
  estado_cuenta: EstadoCuentaCode;
  ambitos: AmbitoAsignadoDTO[];
  ultimo_acceso: string | null;
  es_sesion_actual?: boolean;
  version: number;
  creado_en: string;
  actualizado_en: string;
}

export interface LoginCredentialsInput {
  email: string;
  password: string;
  turnstileToken?: string;
  remember_me?: boolean;
}

export interface AuthSessionResultDTO {
  usuario: {
    id: string;
    email: string;
    nombre_completo: string;
    rol: CanonicalRoleCode;
    estado_cuenta: EstadoCuentaCode;
  };
  cookieHttpOnlyEmitida: boolean;
  redirectTo: string;
}


export class IdentityAdapterError extends Error {
  public readonly statusCode: number;
  public readonly traceId: string;
  public readonly field?: string;
  public readonly retryAfterSeconds?: number;
  /** Código estable de negocio (RFC 9457 `code`) o `FEATURE_DEFERRED` en métodos diferidos. */
  public readonly code: string;

  constructor(
    message: string,
    statusCode = 500,
    traceId = 'TRC-IDN-500-UNSCH',
    options?: { field?: string; retryAfterSeconds?: number; code?: string }
  ) {
    super(message);
    this.name = 'IdentityAdapterError';
    this.statusCode = statusCode;
    this.traceId = traceId;
    this.field = options?.field;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.code = options?.code ?? (statusCode >= 500 ? 'INTERNAL' : 'ERROR');
  }

  /** Alias de `statusCode` (forma común de los adaptadores). */
  get status(): number {
    return this.statusCode;
  }
}

/* -------------------- Traducción de errores -------------------- */

/** Campos que la API nombra en camelCase y la pantalla en snake_case. */
const FIELD_BY_API_FIELD: Record<string, string> = {
  codigoOficial: 'codigo_oficial',
  facultadId: 'facultad_id',
  escuelaId: 'escuela_id',
  codigoSala: 'codigo_sala',
  nombreLab: 'nombre_lab',
  capacidadPuestos: 'capacidad_puestos',
  tipoAmbiente: 'tipo_ambiente',
  nombreCompleto: 'nombre_completo',
  codigoUniversitario: 'codigo_universitario',
  documentoDesignacion: 'documento_designacion',
  usuarioId: 'usuario_id',
  ambitos: 'ambitos_ids',
  roles: 'rol'
};

/** Campo de la pantalla asociado a códigos de negocio conocidos de la API. */
const FIELD_BY_CODE: Record<string, string> = {
  DUPLICATE_FACULTY_CODE: 'codigo_oficial',
  DUPLICATE_SCHOOL_CODE: 'codigo_oficial',
  DUPLICATE_LAB_CODE: 'codigo_sala',
  INVALID_LAB_CAPACITY: 'capacidad_puestos',
  DUPLICATE_EMAIL: 'email',
  SCHOOL_NOT_FOUND: 'escuela_id',
  FACULTY_NOT_FOUND: 'facultad_id',
  CUSTODIAN_USER_INACTIVE: 'usuario_id'
};

function toIdentityError(err: unknown): unknown {
  if (isAbortError(err)) return err;
  if (err instanceof IdentityAdapterError) return err;
  if (err instanceof DeferredFeatureError) {
    return new IdentityAdapterError(err.message, err.status, err.traceId, { code: err.code });
  }
  const n = normalizeApiError(err);
  const field =
    FIELD_BY_CODE[n.code] ?? (n.field ? FIELD_BY_API_FIELD[n.field] ?? n.field : undefined);
  return new IdentityAdapterError(n.message, n.status, n.traceId, {
    code: n.code,
    field,
    retryAfterSeconds: n.retryAfterSeconds
  });
}

async function guarded<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw toIdentityError(err);
  }
}

/** Error controlado para funcionalidades R2/R3 o sin endpoint aprobado (PD-R05). */
function deferredIdentityError(
  rf: string,
  release: DeferredRelease | 'PENDIENTE_ESPECIFICACION',
  feature: string
): IdentityAdapterError {
  const d = new DeferredFeatureError(rf, release, feature);
  return new IdentityAdapterError(d.message, d.status, d.traceId, { code: d.code });
}

/* -------------------- Contratos del Adaptador Identity -------------------- */

export interface SaveFacultadInput {
  id?: string;
  codigo_oficial: string;
  nombre: string;
  esta_activa: boolean;
  ifMatchVersion?: number;
}

export interface SaveEscuelaInput {
  id?: string;
  facultad_id: string;
  codigo_oficial: string;
  nombre: string;
  esta_activa: boolean;
  ifMatchVersion?: number;
}

export interface SaveLaboratorioInput {
  id?: string;
  escuela_id: string;
  codigo_sala: string;
  nombre_lab: string;
  pabellon: string;
  piso: string;
  tipo_ambiente: TipoAmbienteCode;
  capacidad_puestos: number;
  es_multidisciplinario: boolean;
  esta_activo: boolean;
  ifMatchVersion?: number;
}

export interface DesignarCustodioInput {
  laboratorio_id: string;
  usuario_id: string;
  documento_designacion: string;
  es_principal: boolean;
  fecha_inicio: string;
}

export interface SaveUsuarioRbacInput {
  id?: string;
  nombre_completo: string;
  email: string;
  dni?: string | null;
  codigo_universitario?: string | null;
  rol: CanonicalRoleCode;
  ambitos_ids: string[];
  /** Contraseña inicial (solo alta; la API exige mínimo 8 caracteres). */
  password?: string;
  ifMatchVersion?: number;
}


/* -------------------- Sesión, caché de datos reales y utilidades -------------------- */

/** Rol activo de la sesión real (`GET /auth/me`); `TECNICO` si aún no hay sesión (mínimo privilegio). */
function rolActivoSesion(): CanonicalRoleCode {
  return getCurrentRole() ?? 'TECNICO';
}

/**
 * Índices de las últimas respuestas reales de la API. Solo sirven para completar nombres que un
 * DTO no trae (p. ej. la escuela de un laboratorio) y para resolver el par laboratorio/usuario de
 * una designación; nunca contienen datos inventados.
 */
const cache = {
  facultades: new Map<string, FacultadDTO>(),
  escuelas: new Map<string, EscuelaDTO>(),
  laboratorios: new Map<string, LaboratorioDTO>(),
  usuarios: new Map<string, { nombre: string; email: string }>(),
  designaciones: new Map<string, CustodioDesignacionDTO>()
};

/** Comparte la promesa de una consulta idéntica en curso (las pantallas piden catálogos en paralelo). */
const consultasEnCurso = new Map<string, Promise<unknown>>();
function compartida<T>(clave: string, fn: () => Promise<T>): Promise<T> {
  const existente = consultasEnCurso.get(clave) as Promise<T> | undefined;
  if (existente) return existente;
  const promesa = fn();
  consultasEnCurso.set(clave, promesa);
  const limpiar = () => {
    if (consultasEnCurso.get(clave) === promesa) consultasEnCurso.delete(clave);
  };
  promesa.then(limpiar, limpiar);
  return promesa;
}

function contiene(valor: string | null | undefined, q: string): boolean {
  return (valor ?? '').toLowerCase().includes(q);
}

function soloFecha(valor: string | null | undefined): string | null {
  if (!valor) return null;
  return valor.length > 10 ? valor.slice(0, 10) : valor;
}

/* -------------------- Mapeo API (camelCase) → DTO de pantalla (snake_case) -------------------- */

function mapFacultad(f: FacultyDto): FacultadDTO {
  const dto: FacultadDTO = {
    id: f.id,
    codigo_oficial: f.codigoOficial,
    nombre: f.nombre,
    esta_activa: f.estaActiva,
    version: f.version,
    creado_en: f.creadoEn,
    actualizado_en: f.actualizadoEn
  };
  cache.facultades.set(dto.id, dto);
  return dto;
}

/** `facultad_codigo` / `facultad_nombre` se completan con `GET /facultades` (vacíos si no se consultó). */
function mapEscuela(s: SchoolDto): EscuelaDTO {
  const fac = cache.facultades.get(s.facultadId);
  const dto: EscuelaDTO = {
    id: s.id,
    facultad_id: s.facultadId,
    facultad_codigo: fac?.codigo_oficial ?? '',
    facultad_nombre: fac?.nombre ?? '',
    codigo_oficial: s.codigoOficial,
    nombre: s.nombre,
    esta_activa: s.estaActiva,
    version: s.version,
    creado_en: s.creadoEn,
    actualizado_en: s.actualizadoEn
  };
  cache.escuelas.set(dto.id, dto);
  return dto;
}

/**
 * `LaboratoryDto` no trae escuela/facultad por nombre, conteos ni custodio:
 * - `escuela_*` / `facultad_*`: se completan con `GET /escuelas` y `GET /facultades` (solo ADMIN);
 *   para otros roles quedan en `''` (decisión PD-R06: la API no devuelve esos nombres).
 * - `puestos_operativos` y `activos_registrados`: `0` — la API de M1 no expone esos conteos.
 * - `custodio_principal_nombre`: se completa con `GET /laboratorios/{id}/responsables` cuando se
 *   consulta; `custodio_principal_email` queda `null` (el DTO de custodio no trae correo).
 */
function mapLaboratorio(
  l: LaboratoryDto,
  custodio?: { nombre: string | null; email: string | null } | null
): LaboratorioDTO {
  const esc = cache.escuelas.get(l.escuelaId);
  const dto: LaboratorioDTO = {
    id: l.id,
    escuela_id: l.escuelaId,
    escuela_codigo: esc?.codigo_oficial ?? '',
    escuela_nombre: esc?.nombre ?? '',
    facultad_id: esc?.facultad_id ?? '',
    facultad_codigo: esc?.facultad_codigo ?? '',
    facultad_nombre: esc?.facultad_nombre ?? '',
    codigo_sala: l.codigoSala,
    nombre_lab: l.nombreLab,
    pabellon: l.pabellon,
    piso: l.piso,
    capacidad_puestos: l.capacidadPuestos,
    puestos_operativos: 0,
    activos_registrados: 0,
    tipo_ambiente: l.tipoAmbiente as TipoAmbienteCode,
    es_multidisciplinario: l.esMultidisciplinario,
    esta_activo: l.estaActivo,
    custodio_principal_nombre: custodio?.nombre ?? null,
    custodio_principal_email: custodio?.email ?? null,
    version: l.version,
    creado_en: l.creadoEn,
    actualizado_en: l.actualizadoEn
  };
  cache.laboratorios.set(dto.id, dto);
  return dto;
}

/**
 * `LabCustodianDto` no trae correo, versión ni datos de la sala: los datos de sala salen del
 * laboratorio consultado; `usuario_email` queda `''` si el usuario no figura en `GET /usuarios`
 * (solo ADMIN) y `version` queda `0` (la designación no es versionada en la API).
 */
function mapCustodio(c: LabCustodianDto): CustodioDesignacionDTO {
  const lab = cache.laboratorios.get(c.laboratorioId);
  const usr = cache.usuarios.get(c.usuarioId);
  const dto: CustodioDesignacionDTO = {
    id: c.id,
    laboratorio_id: c.laboratorioId,
    codigo_sala: lab?.codigo_sala ?? '',
    nombre_lab: lab?.nombre_lab ?? '',
    facultad_id: lab?.facultad_id ?? '',
    facultad_codigo: lab?.facultad_codigo ?? '',
    escuela_id: lab?.escuela_id ?? '',
    escuela_nombre: lab?.escuela_nombre ?? '',
    usuario_id: c.usuarioId,
    usuario_nombre: c.nombreCompleto ?? usr?.nombre ?? '',
    usuario_email: usr?.email ?? '',
    documento_designacion: c.documentoDesignacion,
    es_principal: c.esPrincipal,
    fecha_inicio: soloFecha(c.fechaInicio) ?? '',
    fecha_fin: soloFecha(c.fechaFin ?? null),
    version: 0
  };
  cache.designaciones.set(dto.id, dto);
  return dto;
}

/**
 * `UserProfileDto` → `UsuarioRbacDTO`. El rol mostrado es el de mayor prioridad de `roles`.
 * Ámbitos: `RESPONSABLE_FACULTAD` usa `scope.facultadIds` (la API expande además sus laboratorios,
 * que no se muestran como ámbito asignado); `RESPONSABLE_LAB`/`TECNICO` usan `scope.laboratorioIds`.
 * `codigo`/`nombre` del ámbito quedan `''` si la entidad no está en el catálogo consultado.
 * `creado_en` / `actualizado_en` quedan `''`: la API no los devuelve.
 */
function mapUsuario(p: UserProfileDto): UsuarioRbacDTO {
  const rol = (pickActiveRole(p.roles as string[]) ?? 'TECNICO') as CanonicalRoleCode;
  let ambitos: AmbitoAsignadoDTO[] = [];
  if (rol === 'RESPONSABLE_FACULTAD') {
    ambitos = (p.scope?.facultadIds ?? []).map((id) => {
      const f = cache.facultades.get(id);
      return { id: `FACULTAD:${id}`, tipo: 'FACULTAD', entidad_id: id, codigo: f?.codigo_oficial ?? '', nombre: f?.nombre ?? '' };
    });
  } else if (rol !== 'ADMIN') {
    ambitos = (p.scope?.laboratorioIds ?? []).map((id) => {
      const l = cache.laboratorios.get(id);
      return { id: `LABORATORIO:${id}`, tipo: 'LABORATORIO', entidad_id: id, codigo: l?.codigo_sala ?? '', nombre: l?.nombre_lab ?? '' };
    });
  }
  cache.usuarios.set(p.id, { nombre: p.nombreCompleto, email: p.email });
  return {
    id: p.id,
    email: p.email,
    nombre_completo: p.nombreCompleto,
    dni: p.dni ?? null,
    codigo_universitario: p.codigoUniversitario ?? null,
    rol,
    estado_cuenta: p.estadoCuenta as EstadoCuentaCode,
    ambitos,
    ultimo_acceso: p.ultimoAcceso ?? null,
    es_sesion_actual: getCurrentSession()?.usuario.id === p.id,
    version: p.version,
    creado_en: '',
    actualizado_en: ''
  };
}

/* -------------------- Consultas compartidas -------------------- */

interface CatalogoOrganizacional {
  facultades: FacultadDTO[];
  escuelas: EscuelaDTO[];
  laboratorios: LaboratorioDTO[];
}

/**
 * `GET /laboratorios` (todos los roles; la API filtra por ámbito) y, solo para ADMIN,
 * `GET /facultades` y `GET /escuelas`. Para otros roles el catálogo de escuelas se deriva de los
 * laboratorios (PD-R06): solo se conoce `id` (=`escuelaId`); nombre, código y facultad quedan `''`,
 * `esta_activa` = true (contiene laboratorios vigentes en el ámbito) y `version` = 0.
 */
function obtenerCatalogo(rol: CanonicalRoleCode): Promise<CatalogoOrganizacional> {
  return compartida(`catalogo:${rol}`, async () => {
    const esAdmin = rol === 'ADMIN';
    const [facRes, escRes, labRes] = await Promise.all([
      esAdmin ? apiFetch<FacultyDto[]>('/facultades') : Promise.resolve(null),
      esAdmin ? apiFetch<SchoolDto[]>('/escuelas') : Promise.resolve(null),
      apiFetch<LaboratoryDto[]>('/laboratorios')
    ]);
    const facultades = (facRes?.data ?? []).map(mapFacultad);
    const labsApi = labRes.data ?? [];
    let escuelas: EscuelaDTO[];
    if (escRes) {
      escuelas = (escRes.data ?? []).map(mapEscuela);
    } else {
      const ids = Array.from(new Set(labsApi.map((l) => l.escuelaId)));
      escuelas = ids.map(
        (id) =>
          cache.escuelas.get(id) ?? {
            id,
            facultad_id: '',
            facultad_codigo: '',
            facultad_nombre: '',
            codigo_oficial: '',
            nombre: '',
            esta_activa: true,
            version: 0,
            creado_en: '',
            actualizado_en: ''
          }
      );
    }
    const laboratorios = labsApi.map((l) => mapLaboratorio(l));
    return { facultades, escuelas, laboratorios };
  });
}

/** `GET /usuarios` recorriendo todas las páginas (`pageSize` 100, máx. 50 páginas). */
async function listarTodosLosUsuarios(estadoCuenta?: EstadoCuentaCode | null): Promise<UserProfileDto[]> {
  const pageSize = 100;
  const primera = await apiFetch<PaginatedResult<UserProfileDto>>(
    `/usuarios${toQuery({ estadoCuenta, page: 1, pageSize })}`
  );
  const items = [...(primera.data?.items ?? [])];
  const totalPages = Math.min(primera.data?.totalPages ?? 1, 50);
  if (totalPages > 1) {
    const resto = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        apiFetch<PaginatedResult<UserProfileDto>>(
          `/usuarios${toQuery({ estadoCuenta, page: i + 2, pageSize })}`
        )
      )
    );
    for (const r of resto) items.push(...(r.data?.items ?? []));
  }
  return items;
}

function custodioPrincipalVigente(lista: LabCustodianDto[]): LabCustodianDto | undefined {
  return lista.find((c) => c.esPrincipal && !c.fechaFin);
}

function ambitosApi(rol: CanonicalRoleCode, ids: string[]): { facultadId?: string; laboratorioId?: string }[] {
  if (rol === 'ADMIN') return [];
  if (rol === 'RESPONSABLE_FACULTAD') return ids.map((facultadId) => ({ facultadId }));
  return ids.map((laboratorioId) => ({ laboratorioId }));
}

function mismoConjunto(a: string[], b: string[]): boolean {
  const sa = new Set(a);
  const sb = new Set(b);
  return sa.size === sb.size && Array.from(sa).every((x) => sb.has(x));
}

function trimONull(valor: string | null | undefined): string | null {
  const t = valor?.trim();
  return t ? t : null;
}

/** Valida un `returnUrl` interno (evita Open Redirect). */
function redireccionSegura(rawReturn: string | null | undefined): string {
  return rawReturn &&
    rawReturn.startsWith('/') &&
    !rawReturn.startsWith('//') &&
    !rawReturn.startsWith('/\\')
    ? rawReturn
    : '/laboratorios';
}

export const identityAdapter = {
  /**
   * R03 / SCR-003 (`/login`): `POST /api/v1/auth/login` con `{ email, password }` (RF-001, CU-AUT-01).
   * - La sesión viaja en la cookie HttpOnly `sgl_sid`; el token CSRF del cuerpo se registra con
   *   `setCsrfToken` y el perfil se publica en el almacén de sesión.
   * - `remember_me` no se envía (la API no lo acepta). `options.simulateStatus` se ignora.
   * - 401/403/429 (con `Retry-After` → `retryAfterSeconds`) → `IdentityAdapterError` con el `traceId`
   *   del servidor. La pantalla muestra sus propios estados (sin redirección automática).
   */
  async autenticar(
    input: LoginCredentialsInput,
    options?: { returnUrl?: string | null; simulateStatus?: 200 | 401 | 403 | 429 | 500 }
  ): Promise<AuthSessionResultDTO> {
    const email = input.email.trim().toLowerCase();
    const redirectTo = redireccionSegura(options?.returnUrl ?? null);
    return guarded(async () => {
      const res = await apiFetch<LoginResponseDto>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: input.password, ...(input.turnstileToken ? { turnstileToken: input.turnstileToken } : {}) }),
        skipAuthRedirect: true,
        skipSystemRedirect: true
      });
      setCsrfToken(res.data.csrfToken);
      setCurrentSession(toSessionSnapshot(res.data.usuario));
      const usuario = res.data.usuario;
      return {
        usuario: {
          id: usuario.id,
          email: usuario.email,
          nombre_completo: usuario.nombreCompleto,
          rol: (pickActiveRole(usuario.roles as string[]) ?? 'TECNICO') as CanonicalRoleCode,
          estado_cuenta: usuario.estadoCuenta as EstadoCuentaCode
        },
        cookieHttpOnlyEmitida: true,
        redirectTo
      };
    });
  },

  /**
   * `POST /api/v1/auth/recuperar-contrasena` (RF-001, CHG-0008). Responde 202 igual exista o no la cuenta;
   * 429 si se supera el límite, 503 si el correo no está configurado en el servidor.
   */
  async solicitarRecuperacion(input: { email: string; turnstileToken?: string }): Promise<void> {
    return guarded(async () => {
      await apiFetch('/auth/recuperar-contrasena', {
        method: 'POST',
        body: JSON.stringify({
          email: input.email.trim().toLowerCase(),
          ...(input.turnstileToken ? { turnstileToken: input.turnstileToken } : {})
        }),
        skipAuthRedirect: true,
        skipSystemRedirect: true
      });
    });
  },

  /**
   * `POST /api/v1/auth/restablecer-contrasena` (RF-001, CHG-0008). 204 al cambiar la contraseña y cerrar las
   * sesiones; 400 `RESET_TOKEN_INVALID` si el enlace no existe, venció o ya se usó.
   */
  async restablecerContrasena(input: { token: string; newPassword: string }): Promise<void> {
    return guarded(async () => {
      await apiFetch('/auth/restablecer-contrasena', {
        method: 'POST',
        body: JSON.stringify({ token: input.token, newPassword: input.newPassword }),
        skipAuthRedirect: true,
        skipSystemRedirect: true
      });
    });
  },

  /** R03: `GET /api/v1/auth/me` — perfil de la sesión activa (RF-001, RF-002). */
  async obtenerPerfil(options?: { signal?: AbortSignal }): Promise<UsuarioRbacDTO> {
    return guarded(async () => {
      const res = await apiFetch<UserProfileDto>('/auth/me', {
        signal: options?.signal,
        skipAuthRedirect: true
      });
      return mapUsuario(res.data);
    });
  },

  /** R03: `POST /api/v1/auth/logout` — revoca la sesión y limpia el estado local (RF-001). */
  async cerrarSesion(): Promise<void> {
    try {
      await guarded(() => apiFetch<{ ok: true }>('/auth/logout', { method: 'POST' }));
    } finally {
      setCsrfToken(null);
      setCurrentSession(null);
    }
  },

  /**
   * R04 / SCR-004 (`/organizacion`): `GET /facultades`, `GET /escuelas` y `GET /laboratorios` en
   * paralelo (facultades y escuelas solo si el rol de sesión es ADMIN), más
   * `GET /laboratorios/{id}/responsables` por laboratorio (si el rol ≠ TECNICO) y los operadores
   * activos de `GET /usuarios?estadoCuenta=ACTIVO` (solo ADMIN; `[]` para otros roles).
   * Los filtros `facultad_id`, `escuela_id` y `q` se aplican en cliente sobre la respuesta real.
   * `params.mode` se ignora (ya no hay simulación).
   */
  async consultarEstructuraOrganizacional(params?: {
    mode?: IdentityUiSimulationMode;
    facultad_id?: string | null;
    escuela_id?: string | null;
    q?: string;
  }): Promise<{
    facultades: FacultadDTO[];
    escuelas: EscuelaDTO[];
    laboratorios: LaboratorioDTO[];
    custodios: CustodioDesignacionDTO[];
    operadoresElegibles: UsuarioRbacDTO[];
  }> {
    const rol = rolActivoSesion();
    const estructura = await guarded(() =>
      compartida(`estructura:${rol}`, async () => {
        const [catalogo, operadoresApi] = await Promise.all([
          obtenerCatalogo(rol),
          rol === 'ADMIN' ? listarTodosLosUsuarios('ACTIVO') : Promise.resolve([] as UserProfileDto[])
        ]);
        const operadores = operadoresApi.map(mapUsuario);
        let custodiosApi: LabCustodianDto[] = [];
        let laboratorios = catalogo.laboratorios;
        if (rol !== 'TECNICO' && catalogo.laboratorios.length > 0) {
          const porLab = await Promise.all(
            catalogo.laboratorios.map((l) =>
              apiFetch<LabCustodianDto[]>(`/laboratorios/${encodeURIComponent(l.id)}/responsables`)
            )
          );
          custodiosApi = porLab.flatMap((r) => r.data ?? []);
          laboratorios = catalogo.laboratorios.map((l, i) => {
            const principal = custodioPrincipalVigente(porLab[i].data ?? []);
            if (!principal) return l;
            const usr = cache.usuarios.get(principal.usuarioId);
            const conCustodio: LaboratorioDTO = {
              ...l,
              custodio_principal_nombre: principal.nombreCompleto ?? usr?.nombre ?? null,
              custodio_principal_email: usr?.email ?? null
            };
            cache.laboratorios.set(l.id, conCustodio);
            return conCustodio;
          });
        }
        return {
          facultades: catalogo.facultades,
          escuelas: catalogo.escuelas,
          laboratorios,
          custodios: custodiosApi.map(mapCustodio),
          operadores
        };
      })
    );

    const q = (params?.q ?? '').trim().toLowerCase();
    const facId = params?.facultad_id ?? null;
    const escId = params?.escuela_id ?? null;

    return {
      facultades: estructura.facultades.filter(
        (f) => (!facId || f.id === facId) && (!q || contiene(f.codigo_oficial, q) || contiene(f.nombre, q))
      ),
      escuelas: estructura.escuelas.filter(
        (e) =>
          (!facId || e.facultad_id === facId) &&
          (!escId || e.id === escId) &&
          (!q || contiene(e.codigo_oficial, q) || contiene(e.nombre, q) || contiene(e.facultad_codigo, q))
      ),
      laboratorios: estructura.laboratorios.filter(
        (l) =>
          (!facId || l.facultad_id === facId) &&
          (!escId || l.escuela_id === escId) &&
          (!q ||
            contiene(l.codigo_sala, q) ||
            contiene(l.nombre_lab, q) ||
            contiene(l.pabellon, q) ||
            contiene(l.escuela_nombre, q))
      ),
      custodios: estructura.custodios.filter(
        (c) =>
          (!facId || c.facultad_id === facId) &&
          (!escId || c.escuela_id === escId) &&
          (!q ||
            contiene(c.codigo_sala, q) ||
            contiene(c.nombre_lab, q) ||
            contiene(c.usuario_nombre, q) ||
            contiene(c.documento_designacion, q))
      ),
      operadoresElegibles: estructura.operadores.filter((u) => u.estado_cuenta === 'ACTIVO')
    };
  },

  /**
   * R04: alta `POST /api/v1/facultades` (`{ codigoOficial, nombre }` + `Idempotency-Key`) o edición
   * `PATCH /api/v1/facultades/{id}` (`{ nombre, estaActiva }` + `If-Match: ifMatchVersion`). Solo ADMIN.
   * El código oficial es inmutable en la API (no se envía en la edición); en el alta la facultad nace activa.
   */
  async guardarFacultad(input: SaveFacultadInput): Promise<FacultadDTO> {
    return guarded(async () => {
      if (input.id) {
        const res = await apiFetch<FacultyDto>(`/facultades/${encodeURIComponent(input.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ nombre: input.nombre.trim(), estaActiva: input.esta_activa }),
          ifMatch: input.ifMatchVersion
        });
        return mapFacultad(res.data);
      }
      const res = await apiFetch<FacultyDto>('/facultades', {
        method: 'POST',
        body: JSON.stringify({
          codigoOficial: input.codigo_oficial.trim().toUpperCase(),
          nombre: input.nombre.trim()
        }),
        idempotencyKey: createCorrelationId()
      });
      return mapFacultad(res.data);
    });
  },

  /**
   * R04: alta `POST /api/v1/escuelas` (`{ facultadId, codigoOficial, nombre }`) o edición
   * `PATCH /api/v1/escuelas/{id}` (`{ nombre, estaActiva }` + `If-Match`). Solo ADMIN.
   * La API no permite cambiar código ni facultad de una escuela existente (no se envían).
   */
  async guardarEscuela(input: SaveEscuelaInput): Promise<EscuelaDTO> {
    return guarded(async () => {
      if (input.id) {
        const res = await apiFetch<SchoolDto>(`/escuelas/${encodeURIComponent(input.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ nombre: input.nombre.trim(), estaActiva: input.esta_activa }),
          ifMatch: input.ifMatchVersion
        });
        return mapEscuela(res.data);
      }
      const res = await apiFetch<SchoolDto>('/escuelas', {
        method: 'POST',
        body: JSON.stringify({
          facultadId: input.facultad_id,
          codigoOficial: input.codigo_oficial.trim().toUpperCase(),
          nombre: input.nombre.trim()
        }),
        idempotencyKey: createCorrelationId()
      });
      return mapEscuela(res.data);
    });
  },

  /**
   * R04: alta `POST /api/v1/laboratorios` o edición `PATCH /api/v1/laboratorios/{id}` (+ `If-Match`).
   * RN-ORG-09 (DEPOSITO ⇒ capacidad 0) también la aplica la API. En la edición la API no admite
   * cambiar escuela, código de sala (RN-ORG-05) ni tipo de ambiente: no se envían.
   */
  async guardarLaboratorio(input: SaveLaboratorioInput): Promise<LaboratorioDTO> {
    const capacidad =
      input.tipo_ambiente === 'DEPOSITO' ? 0 : Math.max(0, Math.trunc(input.capacidad_puestos));
    return guarded(async () => {
      if (input.id) {
        const res = await apiFetch<LaboratoryDto>(`/laboratorios/${encodeURIComponent(input.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            nombreLab: input.nombre_lab.trim(),
            pabellon: input.pabellon.trim(),
            piso: input.piso.trim(),
            capacidadPuestos: capacidad,
            esMultidisciplinario: input.es_multidisciplinario,
            estaActivo: input.esta_activo
          }),
          ifMatch: input.ifMatchVersion
        });
        return mapLaboratorio(res.data);
      }
      const res = await apiFetch<LaboratoryDto>('/laboratorios', {
        method: 'POST',
        body: JSON.stringify({
          escuelaId: input.escuela_id,
          codigoSala: input.codigo_sala.trim().toUpperCase(),
          nombreLab: input.nombre_lab.trim(),
          pabellon: input.pabellon.trim(),
          piso: input.piso.trim(),
          tipoAmbiente: input.tipo_ambiente,
          capacidadPuestos: capacidad,
          esMultidisciplinario: input.es_multidisciplinario
        }),
        idempotencyKey: createCorrelationId()
      });
      return mapLaboratorio(res.data);
    });
  },

  /**
   * R04: `POST /api/v1/laboratorios/{id}/responsables` (`{ usuarioId, documentoDesignacion, esPrincipal }`).
   * La fecha de inicio la fija el servidor: `fecha_inicio` del input no se envía.
   */
  async designarCustodio(input: DesignarCustodioInput): Promise<CustodioDesignacionDTO> {
    return guarded(async () => {
      const res = await apiFetch<LabCustodianDto>(
        `/laboratorios/${encodeURIComponent(input.laboratorio_id)}/responsables`,
        {
          method: 'POST',
          body: JSON.stringify({
            usuarioId: input.usuario_id,
            documentoDesignacion: input.documento_designacion.trim(),
            esPrincipal: input.es_principal
          }),
          idempotencyKey: createCorrelationId()
        }
      );
      return mapCustodio(res.data);
    });
  },

  /**
   * R04: `DELETE /api/v1/laboratorios/{id}/responsables/{usuarioId}` (RF-006). El par
   * laboratorio/usuario se resuelve con la designación obtenida en la última consulta real; tras el
   * cese se relee `GET /laboratorios/{id}/responsables` para devolver la fecha de término del servidor.
   */
  async cesarCustodio(designacionId: string): Promise<CustodioDesignacionDTO> {
    const designacion = cache.designaciones.get(designacionId);
    if (!designacion) {
      throw new IdentityAdapterError(
        'La designación no figura en la última consulta de la estructura organizacional. Recarga la vista e inténtalo de nuevo.',
        404,
        createCorrelationId(),
        { code: 'CUSTODIAN_NOT_FOUND' }
      );
    }
    return guarded(async () => {
      const labId = encodeURIComponent(designacion.laboratorio_id);
      await apiFetch<{ ok: true }>(
        `/laboratorios/${labId}/responsables/${encodeURIComponent(designacion.usuario_id)}`,
        { method: 'DELETE' }
      );
      const res = await apiFetch<LabCustodianDto[]>(`/laboratorios/${labId}/responsables`);
      const actualizada = (res.data ?? []).find((c) => c.id === designacionId);
      return actualizada ? mapCustodio(actualizada) : designacion;
    });
  },

  /**
   * R06 / SCR-006 (`/laboratorios`): `GET /api/v1/laboratorios` (la API filtra por el ámbito de la
   * sesión). El rol sale de la sesión real; `params.rol_activo` y `params.mode` se ignoran.
   * Filtros `facultad_id`, `tipo_ambiente` y `busqueda` en cliente.
   * `facultadesDisponibles`: `GET /facultades` solo para ADMIN; para otros roles `[]` (la API no
   * expone la facultad de un laboratorio a esos roles, PD-R06). `custodio_principal_*` queda `null`
   * en el listado (se completa en `obtenerResumenLaboratorio`).
   */
  async listarDirectorioLaboratorios(params?: {
    mode?: IdentityUiSimulationMode;
    rol_activo?: CanonicalRoleCode;
    facultad_id?: string | null;
    tipo_ambiente?: 'TODOS' | TipoAmbienteCode;
    busqueda?: string;
  }): Promise<{
    laboratorios: LaboratorioDTO[];
    facultadesDisponibles: FacultadDTO[];
    total: number;
  }> {
    const rol = rolActivoSesion();
    const catalogo = await guarded(() => obtenerCatalogo(rol));
    const facId = params?.facultad_id ?? null;
    const tipo = params?.tipo_ambiente ?? 'TODOS';
    const q = (params?.busqueda ?? '').trim().toLowerCase();

    const laboratorios = catalogo.laboratorios.filter((lab) => {
      if (facId && lab.facultad_id !== facId) return false;
      if (tipo !== 'TODOS' && lab.tipo_ambiente !== tipo) return false;
      if (!q) return true;
      return (
        contiene(lab.codigo_sala, q) ||
        contiene(lab.nombre_lab, q) ||
        contiene(lab.pabellon, q) ||
        contiene(lab.escuela_nombre, q) ||
        contiene(lab.custodio_principal_nombre, q)
      );
    });

    return {
      laboratorios,
      facultadesDisponibles: rol === 'ADMIN' ? catalogo.facultades : [],
      total: laboratorios.length
    };
  },

  /**
   * R06: `GET /api/v1/laboratorios/{id}` y, si el rol de sesión ≠ TECNICO,
   * `GET /api/v1/laboratorios/{id}/responsables` (custodio principal vigente y su documento).
   * `puestos_disponibles`, `puestos_en_mantenimiento` e `incidencias_abiertas` quedan en `0`:
   * la API de M1 no expone esos conteos.
   */
  async obtenerResumenLaboratorio(laboratorioId: string): Promise<LaboratorioSummaryDTO> {
    const rol = rolActivoSesion();
    return guarded(async () => {
      const id = encodeURIComponent(laboratorioId);
      const [labRes, custRes] = await Promise.all([
        apiFetchWithMeta<LaboratoryDto>(`/laboratorios/${id}`),
        rol !== 'TECNICO'
          ? apiFetch<LabCustodianDto[]>(`/laboratorios/${id}/responsables`)
          : Promise.resolve(null)
      ]);
      const principal = custRes ? custodioPrincipalVigente(custRes.data ?? []) : undefined;
      const usr = principal ? cache.usuarios.get(principal.usuarioId) : undefined;
      const laboratorio = mapLaboratorio(
        labRes.data,
        principal ? { nombre: principal.nombreCompleto ?? usr?.nombre ?? null, email: usr?.email ?? null } : null
      );
      return {
        laboratorio,
        puestos_disponibles: 0,
        puestos_en_mantenimiento: 0,
        incidencias_abiertas: 0,
        documento_designacion_vigente: principal?.documentoDesignacion ?? null,
        fecha_designacion_vigente: soloFecha(principal?.fechaInicio ?? null)
      };
    });
  },

  /**
   * R05 / SCR-005 (`/usuarios`): `GET /api/v1/usuarios` (paginado; se recorren todas las páginas,
   * `estadoCuenta` como filtro de servidor) + catálogos `GET /facultades` y `GET /laboratorios`
   * para nombrar los ámbitos. Los filtros `rol` y `q` se aplican en cliente. Solo ADMIN.
   */
  async listarUsuariosRbac(params?: {
    mode?: IdentityUiSimulationMode;
    rol?: CanonicalRoleCode | null;
    estado_cuenta?: EstadoCuentaCode | null;
    q?: string;
  }): Promise<{
    usuarios: UsuarioRbacDTO[];
    facultadesCatalogo: FacultadDTO[];
    laboratoriosCatalogo: LaboratorioDTO[];
    total: number;
  }> {
    const rolSesion = rolActivoSesion();
    const [catalogo, perfiles] = await guarded(() =>
      Promise.all([obtenerCatalogo(rolSesion), listarTodosLosUsuarios(params?.estado_cuenta ?? null)])
    );
    const rol = params?.rol ?? null;
    const q = (params?.q ?? '').trim().toLowerCase();
    const usuarios = perfiles.map(mapUsuario).filter((u) => {
      if (rol && u.rol !== rol) return false;
      if (!q) return true;
      return (
        contiene(u.nombre_completo, q) ||
        contiene(u.email, q) ||
        contiene(u.dni, q) ||
        contiene(u.codigo_universitario, q)
      );
    });
    return {
      usuarios,
      facultadesCatalogo: catalogo.facultades,
      laboratoriosCatalogo: catalogo.laboratorios,
      total: usuarios.length
    };
  },

  /**
   * R05: alta `POST /api/v1/usuarios` (CreateUserBodyDto: `email`, `password`, `nombreCompleto`,
   * `dni`, `codigoUniversitario`, `roles: [rol]`, `ambitos[{facultadId|laboratorioId}]`) o edición
   * `PATCH /api/v1/usuarios/{id}` (`nombreCompleto`, `dni`, `codigoUniversitario` + `If-Match`).
   * - El alta exige `password` (mín. 8, la API no admite alta sin contraseña inicial): si falta,
   *   se rechaza con 422 `PASSWORD_REQUIRED` sin llamar a la API.
   * - En edición se lee `GET /usuarios/{id}`: si cambian rol, ámbitos o correo se lanza
   *   `FEATURE_DEFERRED` (RF-002, PD-R05: no hay endpoint para modificarlos).
   */
  async guardarUsuarioRbac(input: SaveUsuarioRbacInput): Promise<UsuarioRbacDTO> {
    const email = input.email.trim().toLowerCase();
    return guarded(async () => {
      if (input.id) {
        const id = encodeURIComponent(input.id);
        const actualRes = await apiFetchWithMeta<UserProfileDto>(`/usuarios/${id}`);
        const actual = mapUsuario(actualRes.data);
        const ambitosSolicitados = input.rol === 'ADMIN' ? [] : input.ambitos_ids;
        const cambiaGobierno =
          actual.rol !== input.rol ||
          actual.email.toLowerCase() !== email ||
          !mismoConjunto(
            actual.ambitos.map((a) => a.entidad_id),
            ambitosSolicitados
          );
        if (cambiaGobierno) {
          throw deferredIdentityError(
            'RF-002',
            'PENDIENTE_ESPECIFICACION',
            'El cambio de rol, ámbitos o correo de una cuenta existente'
          );
        }
        const res = await apiFetch<UserProfileDto>(`/usuarios/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            nombreCompleto: input.nombre_completo.trim(),
            dni: trimONull(input.dni),
            codigoUniversitario: trimONull(input.codigo_universitario)
          }),
          ifMatch: input.ifMatchVersion ?? actualRes.data.version
        });
        return mapUsuario(res.data);
      }

      if (!input.password) {
        throw new IdentityAdapterError(
          'La API exige una contraseña inicial (mínimo 8 caracteres) para crear la cuenta.',
          422,
          createCorrelationId(),
          { code: 'PASSWORD_REQUIRED', field: 'password' }
        );
      }
      const res = await apiFetch<UserProfileDto>('/usuarios', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password: input.password,
          nombreCompleto: input.nombre_completo.trim(),
          dni: trimONull(input.dni),
          codigoUniversitario: trimONull(input.codigo_universitario),
          roles: [input.rol],
          ambitos: ambitosApi(input.rol, input.ambitos_ids)
        }),
        idempotencyKey: createCorrelationId()
      });
      return mapUsuario(res.data);
    });
  },

  /**
   * R05: `PATCH /api/v1/usuarios/{id}/estado` con `{ estadoCuenta }` + `If-Match` (el controlador
   * lo exige). Si no se recibe `ifMatchVersion`, se lee la versión vigente con `GET /usuarios/{id}`.
   * Impide en cliente suspender o inactivar la propia cuenta en sesión.
   */
  async cambiarEstadoCuentaUsuario(
    usuarioId: string,
    nuevoEstado: EstadoCuentaCode,
    ifMatchVersion?: number
  ): Promise<UsuarioRbacDTO> {
    if (getCurrentSession()?.usuario.id === usuarioId && nuevoEstado !== 'ACTIVO') {
      throw new IdentityAdapterError(
        'Operación bloqueada: no puedes suspender ni desactivar tu propia cuenta en sesión.',
        403,
        createCorrelationId(),
        { code: 'SELF_STATUS_CHANGE' }
      );
    }
    return guarded(async () => {
      const id = encodeURIComponent(usuarioId);
      const version =
        ifMatchVersion ?? (await apiFetchWithMeta<UserProfileDto>(`/usuarios/${id}`)).data.version;
      const res = await apiFetch<UserProfileDto>(`/usuarios/${id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estadoCuenta: nuevoEstado }),
        ifMatch: version
      });
      return mapUsuario(res.data);
    });
  },

  /**
   * R05: restablecimiento de credenciales. Sin endpoint aprobado → `FEATURE_DEFERRED`
   * (RF-051, PENDIENTE_ESPECIFICACION, decisión PD-R05).
   */
  async resetearCredencialesUsuario(
    usuarioId: string
  ): Promise<{ emailDestino: string; correlationId: string }> {
    void usuarioId;
    throw deferredIdentityError(
      'RF-051',
      'PENDIENTE_ESPECIFICACION',
      'El restablecimiento de credenciales de un usuario'
    );
  }
};
