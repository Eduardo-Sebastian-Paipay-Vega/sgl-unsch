import {
  CompiledQuery,
  DatabaseConnection,
  Driver,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
  QueryResult
} from 'kysely';
import { hashPassword } from '../../src/common/security/password-hasher';
import type { Database } from '../../src/infrastructure/database/database.types';

export interface InMemorySeedData {
  adminId: string;
  techId: string;
  labRespId: string;
  /** RESPONSABLE_FACULTAD con ámbito de facultad (P06: matriz ruta × rol). */
  facRespId: string;
  docenteId: string;
  estudianteId: string;
  lab1Id: string;
  lab2Id: string;
  escuelaId: string;
  facultadId: string;
  assetId: string;
  assetQrToken: string;
}

export const SEED_IDS: InMemorySeedData = {
  adminId: '10000000-0000-4000-8000-000000000001',
  techId: '10000000-0000-4000-8000-000000000002',
  labRespId: '10000000-0000-4000-8000-000000000003',
  facRespId: '10000000-0000-4000-8000-000000000004',
  docenteId: '10000000-0000-4000-8000-000000000005',
  estudianteId: '10000000-0000-4000-8000-000000000006',
  lab1Id: '20000000-0000-4000-8000-000000000001',
  lab2Id: '20000000-0000-4000-8000-000000000002',
  escuelaId: '30000000-0000-4000-8000-000000000001',
  facultadId: '40000000-0000-4000-8000-000000000001',
  assetId: '50000000-0000-4000-8000-000000000001',
  assetQrToken: 'qr-unsch-demo-token-001'
};

export const DEFAULT_TENANT_SEED_ID = '00000000-0000-4000-8000-000000000001';

export async function createInMemoryDatabaseService() {
  const adminHash = await hashPassword('AdminSgl2026!');
  const techHash = await hashPassword('TechSgl2026!');
  const labHash = await hashPassword('LabSgl2026!');
  const facHash = await hashPassword('FacSgl2026!');
  const docHash = await hashPassword('DocSgl2026!');
  const estHash = await hashPassword('EstSgl2026!');

  const tenants = [
    {
      id: DEFAULT_TENANT_SEED_ID,
      slug: 'unsch',
      nombre: 'Universidad Nacional de San Cristóbal de Huamanga',
      tipo_tenant: 'INSTITUCION',
      parent_tenant_id: null,
      subdominio: 'unsch',
      facultad_id: null,
      escuela_id: null,
      dominio_institucional: 'unsch.edu.pe',
      esta_activo: true,
      configuracion: {},
      creado_en: new Date()
    }
  ];

  const users = [
    {
      id: SEED_IDS.adminId,
      tenant_id: DEFAULT_TENANT_SEED_ID,
      email: 'admin@unsch.edu.pe',
      password_hash: adminHash,
      nombre_completo: 'Administrador SGL',
      dni: '12345678',
      codigo_universitario: 'ADM001',
      estado_cuenta: 'ACTIVO',
      version: 1,
      ultimo_acceso: null,
      creado_en: new Date(),
      actualizado_en: new Date()
    },
    {
      id: SEED_IDS.techId,
      email: 'tecnico@unsch.edu.pe',
      password_hash: techHash,
      nombre_completo: 'Técnico Soporte',
      dni: '87654321',
      codigo_universitario: 'TEC001',
      estado_cuenta: 'ACTIVO',
      version: 1,
      ultimo_acceso: null,
      creado_en: new Date(),
      actualizado_en: new Date()
    },
    {
      id: SEED_IDS.labRespId,
      email: 'resplab@unsch.edu.pe',
      password_hash: labHash,
      nombre_completo: 'Responsable Lab 1',
      dni: '22334455',
      codigo_universitario: 'LAB001',
      estado_cuenta: 'ACTIVO',
      version: 1,
      ultimo_acceso: null,
      creado_en: new Date(),
      actualizado_en: new Date()
    },
    {
      id: SEED_IDS.facRespId,
      email: 'respfac@unsch.edu.pe',
      password_hash: facHash,
      nombre_completo: 'Responsable Facultad 1',
      dni: '33445566',
      codigo_universitario: 'FAC001',
      estado_cuenta: 'ACTIVO',
      version: 1,
      ultimo_acceso: null,
      creado_en: new Date(),
      actualizado_en: new Date()
    },
    {
      id: SEED_IDS.docenteId,
      email: 'docente@unsch.edu.pe',
      password_hash: docHash,
      nombre_completo: 'Docente UNSCH',
      dni: '44556677',
      codigo_universitario: 'DOC001',
      estado_cuenta: 'ACTIVO',
      version: 1,
      ultimo_acceso: null,
      creado_en: new Date(),
      actualizado_en: new Date()
    },
    {
      id: SEED_IDS.estudianteId,
      email: 'estudiante@unsch.edu.pe',
      password_hash: estHash,
      nombre_completo: 'Estudiante UNSCH',
      dni: '55667788',
      codigo_universitario: '20210001',
      estado_cuenta: 'ACTIVO',
      version: 1,
      ultimo_acceso: null,
      creado_en: new Date(),
      actualizado_en: new Date()
    }
  ];

  const rolesMap: Record<string, string[]> = {
    [SEED_IDS.adminId]: ['ADMIN'],
    [SEED_IDS.techId]: ['TECNICO'],
    [SEED_IDS.labRespId]: ['RESPONSABLE_LAB'],
    [SEED_IDS.facRespId]: ['RESPONSABLE_FACULTAD'],
    [SEED_IDS.docenteId]: ['DOCENTE'],
    [SEED_IDS.estudianteId]: ['ESTUDIANTE']
  };

  const scopesMap: Record<string, Array<{ facultad_id: string | null; laboratorio_id: string | null }>> = {
    [SEED_IDS.adminId]: [],
    [SEED_IDS.techId]: [{ facultad_id: null, laboratorio_id: SEED_IDS.lab1Id }],
    [SEED_IDS.labRespId]: [{ facultad_id: null, laboratorio_id: SEED_IDS.lab1Id }],
    [SEED_IDS.facRespId]: [{ facultad_id: SEED_IDS.facultadId, laboratorio_id: null }],
    [SEED_IDS.docenteId]: [{ facultad_id: null, laboratorio_id: SEED_IDS.lab1Id }],
    [SEED_IDS.estudianteId]: [{ facultad_id: null, laboratorio_id: SEED_IDS.lab1Id }]
  };

  const laboratorios = [
    {
      id: SEED_IDS.lab1Id,
      escuela_id: SEED_IDS.escuelaId,
      codigo_sala: 'LAB-IS-01',
      nombre_lab: 'Laboratorio de Redes y Telemática',
      pabellon: 'H',
      piso: '2',
      tipo_ambiente: 'LABORATORIO',
      capacidad_puestos: 30,
      es_multidisciplinario: false,
      tipo_laboratorio: 'COMPUTO',
      esta_activo: true,
      version: 1
    },
    {
      id: SEED_IDS.lab2Id,
      escuela_id: SEED_IDS.escuelaId,
      codigo_sala: 'LAB-IS-02',
      nombre_lab: 'Laboratorio de Sistemas',
      pabellon: 'H',
      piso: '3',
      tipo_ambiente: 'LABORATORIO',
      capacidad_puestos: 25,
      es_multidisciplinario: false,
      tipo_laboratorio: 'COMPUTO',
      esta_activo: true,
      version: 1
    }
  ];

  const activos = [
    {
      id: SEED_IDS.assetId,
      tenant_id: DEFAULT_TENANT_SEED_ID,
      laboratorio_id: SEED_IDS.lab1Id,
      codigo_institucional: 'UNSCH-PAT-001',
      categoria: 'COMPUTO',
      marca: 'Dell',
      modelo: 'OptiPlex 7010',
      numero_serie: 'SN-SECRET-001',
      condicion_tecnica: 'OPERATIVO',
      disponibilidad: 'DISPONIBLE',
      situacion_patrimonial: 'ACTIVO',
      token_publico_qr: SEED_IDS.assetQrToken,
      costo_adquisicion: '4500.00',
      nombre_lab: 'Laboratorio de Redes y Telemática',
      pabellon: 'H',
      version: 1
    }
  ];

  const auditLogs: Array<Record<string, unknown>> = [];

  const connection: DatabaseConnection = {
    async executeQuery<R>(compiledQuery: CompiledQuery): Promise<QueryResult<R>> {
      const sql = compiledQuery.sql.toLowerCase();
      const params = compiledQuery.parameters;

      if (sql.includes('from "tenants"')) {
        return { rows: tenants as R[] };
      }

      if (sql.includes('tenant_descendant_ids')) {
        const rootId = String(params[0] ?? DEFAULT_TENANT_SEED_ID);
        return { rows: [{ id: rootId }] as R[] };
      }

      if (sql.includes('from "usuarios"') && sql.includes('where "email"')) {
        const email = String(params[0] ?? '').toLowerCase();
        const found = users.filter((u) => u.email === email);
        return { rows: found as R[] };
      }

      if (sql.includes('from "usuarios"') && sql.includes('where "id"')) {
        const id = String(params[0] ?? '');
        const found = users.filter((u) => u.id === id);
        return { rows: found as R[] };
      }

      if (sql.includes('from "usuario_roles"')) {
        const userId = String(params[0] ?? '');
        const roles = (rolesMap[userId] ?? []).map((codigo_rol) => ({ codigo_rol }));
        return { rows: roles as R[] };
      }

      if (sql.includes('from "ambitos_usuario"')) {
        const userId = String(params[0] ?? '');
        return { rows: (scopesMap[userId] ?? []) as R[] };
      }

      if (sql.includes('update "usuarios"')) {
        return { rows: [] };
      }

      if (sql.includes('insert into "auditoria_eventos"')) {
        const entry = {
          id: `60000000-0000-4000-8000-${String(auditLogs.length + 1).padStart(12, '0')}`,
          hash_previo: null,
          hash_actual: 'sha256-in-memory',
          creado_en: new Date()
        };
        auditLogs.push(entry);
        return { rows: [entry as R] };
      }

      if (sql.includes('from "auditoria_eventos"')) {
        return { rows: auditLogs as R[] };
      }

      if (sql.includes('from "activos"') && sql.includes('token_publico_qr')) {
        const token = String(params[0] ?? '');
        const found = activos.filter((a) => a.token_publico_qr === token);
        return { rows: found as R[] };
      }

      if (sql.includes('from "activos"')) {
        return { rows: activos as R[] };
      }

      if (sql.includes('from "laboratorios"')) {
        return { rows: laboratorios as R[] };
      }

      if (sql.includes('insert into "eventos_dominio"')) {
        return { rows: [{ id: '70000000-0000-4000-8000-000000000001' } as R] };
      }

      if (sql.includes('insert into "outbox_despacho"') || sql.includes('set_config')) {
        return { rows: [] };
      }

      if (sql.includes('from "tickets_incidencia"') || sql.includes('from "ordenes_mantenimiento_preventivo"')) {
        return { rows: [] };
      }

      if ((sql.startsWith('insert into ') || sql.startsWith('update ')) && sql.includes('returning')) {
        return {
          rows: [
            {
              id: '80000000-0000-4000-8000-000000000001',
              version: 1,
              hallazgos_totales: 0,
              detalle_hallazgos: [],
              creado_en: new Date(),
              actualizado_en: new Date(),
              ejecutado_en: new Date(),
              emitido_en: new Date()
            } as R
          ]
        };
      }

      return { rows: [] };
    },
    // eslint-disable-next-line require-yield
    async *streamQuery() {
      return;
    }
  };

  const driver: Driver = {
    async init() {},
    async acquireConnection() {
      return connection;
    },
    async beginTransaction() {},
    async commitTransaction() {},
    async rollbackTransaction() {},
    async releaseConnection() {},
    async destroy() {}
  };

  const kysely = new Kysely<Database>({
    dialect: {
      createAdapter: () => new PostgresAdapter(),
      createDriver: () => driver,
      createIntrospector: (db) => new PostgresIntrospector(db),
      createQueryCompiler: () => new PostgresQueryCompiler()
    }
  });

  return {
    isConfigured: true,
    db: kysely,
    async ping() {
      return { ok: true, latencyMs: 1 };
    },
    async transaction<T>(
      fn: (trx: Kysely<Database>) => Promise<T>,
      _options?: { tenantId?: string }
    ): Promise<T> {
      return fn(kysely);
    },
    async withTenant<T>(_tenantId: string | undefined, fn: (trx: Kysely<Database>) => Promise<T>): Promise<T> {
      return fn(kysely);
    },
    async withSystemLookup<T>(fn: () => Promise<T>): Promise<T> {
      return fn();
    },
    async runWithTenantContext<T>(_ctx: unknown, fn: () => Promise<T>): Promise<T> {
      return fn();
    }
  };
}

export function createInMemoryRedisService() {
  const kv = new Map<string, string>();
  const sets = new Map<string, Set<string>>();

  return {
    isConfigured: true,
    client: {},
    async ping() {
      return { ok: true, latencyMs: 1 };
    },
    async getJson<T>(key: string): Promise<T | null> {
      const raw = kv.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    },
    async setJson(key: string, value: unknown): Promise<void> {
      kv.set(key, JSON.stringify(value));
    },
    async del(key: string): Promise<void> {
      kv.delete(key);
    },
    async sadd(key: string, ...members: string[]): Promise<void> {
      if (!sets.has(key)) sets.set(key, new Set());
      const s = sets.get(key)!;
      for (const m of members) s.add(m);
    },
    async smembers(key: string): Promise<string[]> {
      return [...(sets.get(key) ?? [])];
    },
    async srem(key: string, ...members: string[]): Promise<void> {
      const s = sets.get(key);
      if (!s) return;
      for (const m of members) s.delete(m);
    },
    async incrWithTtl(key: string): Promise<number> {
      const next = Number(kv.get(key) ?? '0') + 1;
      kv.set(key, String(next));
      return next;
    },
    async expire(): Promise<void> {}
  };
}
