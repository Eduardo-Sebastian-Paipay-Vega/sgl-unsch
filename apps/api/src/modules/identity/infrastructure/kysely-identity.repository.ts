import { Injectable } from '@nestjs/common';
import { sql, type Transaction } from 'kysely';
import { EnvironmentType, UserAccountStatus, UserRole, type TenantType, type UserScope } from '@sgl-unsch/contracts';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import type { Database } from '../../../infrastructure/database/database.types';
import { DEFAULT_TENANT_ID } from '../../../infrastructure/database/tenant-context';

@Injectable()
export class KyselyIdentityRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async findUserByEmail(email: string) {
    return this.dbService.db
      .selectFrom('usuarios')
      .selectAll()
      .where('email', '=', email.toLowerCase())
      .executeTakeFirst();
  }

  async findUserById(id: string) {
    return this.dbService.db
      .selectFrom('usuarios')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
  }

  async findTenantById(tenantId: string) {
    return this.dbService.db
      .selectFrom('tenants')
      .selectAll()
      .where('id', '=', tenantId)
      .where('esta_activo', '=', true)
      .executeTakeFirst();
  }

  async findTenantBySubdomain(subdominio: string) {
    const normalized = subdominio.trim().toLowerCase();
    if (!normalized) return undefined;
    return this.dbService.db
      .selectFrom('tenants')
      .selectAll()
      .where('esta_activo', '=', true)
      .where((eb) => eb.or([eb('subdominio', '=', normalized), eb('slug', '=', normalized)]))
      .executeTakeFirst();
  }

  async getTenantDescendantIds(rootTenantId: string): Promise<string[]> {
    try {
      const res = await sql<{ id: string }>`SELECT t.id FROM public.tenant_descendant_ids(${rootTenantId}::uuid) AS t(id)`.execute(
        this.dbService.db
      );
      const ids = res.rows.map((r) => r.id).filter(Boolean);
      return ids.length > 0 ? ids : [rootTenantId];
    } catch {
      return [rootTenantId];
    }
  }

  async getUserRolesAndScope(
    userId: string,
    userTenantId?: string
  ): Promise<{ roles: UserRole[]; scope: UserScope }> {
    const resolvedTenantId =
      userTenantId ??
      (
        await this.dbService.db
          .selectFrom('usuarios')
          .select('tenant_id')
          .where('id', '=', userId)
          .executeTakeFirst()
      )?.tenant_id ??
      DEFAULT_TENANT_ID;

    const [roleRows, scopeRows, tenantRow, descendantIds] = await Promise.all([
      this.dbService.db
        .selectFrom('usuario_roles as ur')
        .innerJoin('roles as r', 'r.id', 'ur.rol_id')
        .select('r.codigo_rol')
        .where('ur.usuario_id', '=', userId)
        .execute(),
      this.dbService.db
        .selectFrom('ambitos_usuario')
        .select(['facultad_id', 'escuela_id', 'laboratorio_id'])
        .where('usuario_id', '=', userId)
        .execute(),
      this.findTenantById(resolvedTenantId),
      this.getTenantDescendantIds(resolvedTenantId)
    ]);

    const roles = roleRows.map((r) => r.codigo_rol as UserRole);
    const facultadIds = [...new Set(scopeRows.map((s) => s.facultad_id).filter((v): v is string => Boolean(v)))];
    const escuelaIds = [...new Set(scopeRows.map((s) => s.escuela_id).filter((v): v is string => Boolean(v)))];
    if (tenantRow?.facultad_id && roles.includes(UserRole.RESPONSABLE_FACULTAD) && !facultadIds.includes(tenantRow.facultad_id)) {
      facultadIds.push(tenantRow.facultad_id);
    }
    if (tenantRow?.escuela_id && !escuelaIds.includes(tenantRow.escuela_id) && !roles.includes(UserRole.ADMIN)) {
      escuelaIds.push(tenantRow.escuela_id);
    }

    const directLabIds = scopeRows.map((s) => s.laboratorio_id).filter((v): v is string => Boolean(v));
    let laboratorioIds = [...directLabIds];

    if (roles.includes(UserRole.RESPONSABLE_FACULTAD) && facultadIds.length > 0) {
      const facLabs = await this.dbService.db
        .selectFrom('laboratorios as l')
        .innerJoin('escuelas as e', 'e.id', 'l.escuela_id')
        .select('l.id')
        .where('e.facultad_id', 'in', facultadIds)
        .execute();
      laboratorioIds = [...new Set([...laboratorioIds, ...facLabs.map((l) => l.id)])];
    }

    if (escuelaIds.length > 0 && !roles.includes(UserRole.ADMIN)) {
      const escLabs = await this.dbService.db
        .selectFrom('laboratorios')
        .select('id')
        .where('escuela_id', 'in', escuelaIds)
        .execute();
      laboratorioIds = [...new Set([...laboratorioIds, ...escLabs.map((l) => l.id)])];
    }

    const allowedTenantIds =
      descendantIds.length > 0 ? [...new Set([resolvedTenantId, ...descendantIds])] : [resolvedTenantId];

    return {
      roles,
      scope: {
        tenantId: resolvedTenantId,
        tenantSlug: tenantRow?.slug ?? 'unsch',
        tenantNombre: tenantRow?.nombre,
        tenantTipo: (tenantRow?.tipo_tenant ??
          (resolvedTenantId === DEFAULT_TENANT_ID ? 'INSTITUCION' : 'CARRERA')) as TenantType,
        subdominio: tenantRow?.subdominio ?? null,
        allowedTenantIds,
        facultadIds,
        escuelaIds,
        laboratorioIds
      }
    };
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.dbService.db
      .updateTable('usuarios')
      .set({ ultimo_acceso: new Date() })
      .where('id', '=', userId)
      .execute();
  }

  // ---- Facultades ----
  async listFaculties() {
    return this.dbService.db.selectFrom('facultades').selectAll().orderBy('codigo_oficial', 'asc').execute();
  }

  async findFacultyById(id: string) {
    return this.dbService.db.selectFrom('facultades').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async createFaculty(trx: Transaction<Database>, data: { codigoOficial: string; nombre: string }) {
    return trx
      .insertInto('facultades')
      .values({ codigo_oficial: data.codigoOficial, nombre: data.nombre })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async updateFacultyOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    patch: { nombre?: string; estaActiva?: boolean }
  ) {
    return trx
      .updateTable('facultades')
      .set({
        ...(patch.nombre !== undefined ? { nombre: patch.nombre } : {}),
        ...(patch.estaActiva !== undefined ? { esta_activa: patch.estaActiva } : {}),
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  // ---- Escuelas ----
  async listSchools(facultadId?: string) {
    let q = this.dbService.db.selectFrom('escuelas').selectAll();
    if (facultadId) q = q.where('facultad_id', '=', facultadId);
    return q.orderBy('codigo_oficial', 'asc').execute();
  }

  async findSchoolById(id: string) {
    return this.dbService.db.selectFrom('escuelas').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async createSchool(trx: Transaction<Database>, data: { facultadId: string; codigoOficial: string; nombre: string }) {
    return trx
      .insertInto('escuelas')
      .values({ facultad_id: data.facultadId, codigo_oficial: data.codigoOficial, nombre: data.nombre })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async updateSchoolOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    patch: { nombre?: string; estaActiva?: boolean }
  ) {
    return trx
      .updateTable('escuelas')
      .set({
        ...(patch.nombre !== undefined ? { nombre: patch.nombre } : {}),
        ...(patch.estaActiva !== undefined ? { esta_activa: patch.estaActiva } : {}),
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  // ---- Laboratorios ----
  async listLabs(allowedLabIds?: string[]) {
    let q = this.dbService.db.selectFrom('laboratorios').selectAll();
    if (allowedLabIds) {
      if (allowedLabIds.length === 0) return [];
      q = q.where('id', 'in', allowedLabIds);
    }
    return q.orderBy('codigo_sala', 'asc').execute();
  }

  async findLabById(id: string) {
    return this.dbService.db.selectFrom('laboratorios').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async createLab(
    trx: Transaction<Database>,
    data: {
      escuelaId: string;
      codigoSala: string;
      nombreLab: string;
      pabellon: string;
      piso: string;
      tipoAmbiente: EnvironmentType;
      capacidadPuestos: number;
      esMultidisciplinario: boolean;
      tipoLaboratorio?: string | null;
    }
  ) {
    return trx
      .insertInto('laboratorios')
      .values({
        escuela_id: data.escuelaId,
        codigo_sala: data.codigoSala,
        nombre_lab: data.nombreLab,
        pabellon: data.pabellon,
        piso: data.piso,
        tipo_ambiente: data.tipoAmbiente,
        capacidad_puestos: data.capacidadPuestos,
        es_multidisciplinario: data.esMultidisciplinario,
        tipo_laboratorio: data.tipoLaboratorio ?? null
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async updateLabOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    patch: {
      nombreLab?: string;
      pabellon?: string;
      piso?: string;
      capacidadPuestos?: number;
      esMultidisciplinario?: boolean;
      estaActivo?: boolean;
    }
  ) {
    return trx
      .updateTable('laboratorios')
      .set({
        ...(patch.nombreLab !== undefined ? { nombre_lab: patch.nombreLab } : {}),
        ...(patch.pabellon !== undefined ? { pabellon: patch.pabellon } : {}),
        ...(patch.piso !== undefined ? { piso: patch.piso } : {}),
        ...(patch.capacidadPuestos !== undefined ? { capacidad_puestos: patch.capacidadPuestos } : {}),
        ...(patch.esMultidisciplinario !== undefined ? { es_multidisciplinario: patch.esMultidisciplinario } : {}),
        ...(patch.estaActivo !== undefined ? { esta_activo: patch.estaActivo } : {}),
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  // ---- Custodios / Responsables ----
  async listLabCustodians(labId: string) {
    return this.dbService.db
      .selectFrom('laboratorio_responsables as lr')
      .innerJoin('usuarios as u', 'u.id', 'lr.usuario_id')
      .select([
        'lr.id',
        'lr.laboratorio_id',
        'lr.usuario_id',
        'u.nombre_completo',
        'lr.documento_designacion',
        'lr.es_principal',
        'lr.fecha_inicio',
        'lr.fecha_fin'
      ])
      .where('lr.laboratorio_id', '=', labId)
      .orderBy('lr.fecha_inicio', 'desc')
      .execute();
  }

  async countAssetsInLab(trx: Transaction<Database>, labId: string): Promise<number> {
    const row = await trx
      .selectFrom('activos')
      .select((eb) => eb.fn.countAll<string>().as('total'))
      .where('laboratorio_id', '=', labId)
      .where('situacion_patrimonial', '!=', 'DE_BAJA')
      .executeTakeFirst();
    return Number(row?.total ?? 0);
  }

  async countActiveCustodians(trx: Transaction<Database>, labId: string, excludeUserId?: string): Promise<number> {
    let q = trx
      .selectFrom('laboratorio_responsables')
      .select((eb) => eb.fn.countAll<string>().as('total'))
      .where('laboratorio_id', '=', labId)
      .where('fecha_fin', 'is', null);
    if (excludeUserId) q = q.where('usuario_id', '!=', excludeUserId);
    const row = await q.executeTakeFirst();
    return Number(row?.total ?? 0);
  }

  async assignCustodian(
    trx: Transaction<Database>,
    data: { laboratorioId: string; usuarioId: string; documentoDesignacion: string; esPrincipal: boolean }
  ) {
    return trx
      .insertInto('laboratorio_responsables')
      .values({
        laboratorio_id: data.laboratorioId,
        usuario_id: data.usuarioId,
        documento_designacion: data.documentoDesignacion,
        es_principal: data.esPrincipal
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async closeCustodian(trx: Transaction<Database>, labId: string, usuarioId: string) {
    return trx
      .updateTable('laboratorio_responsables')
      .set({ fecha_fin: new Date().toISOString().slice(0, 10) })
      .where('laboratorio_id', '=', labId)
      .where('usuario_id', '=', usuarioId)
      .where('fecha_fin', 'is', null)
      .returningAll()
      .executeTakeFirst();
  }

  // ---- Usuarios ----
  async listUsers(filter: { estadoCuenta?: UserAccountStatus; page: number; pageSize: number }) {
    let base = this.dbService.db.selectFrom('usuarios');
    if (filter.estadoCuenta) base = base.where('estado_cuenta', '=', filter.estadoCuenta);
    const offset = (filter.page - 1) * filter.pageSize;
    const [items, countRow] = await Promise.all([
      base.selectAll().orderBy('nombre_completo', 'asc').limit(filter.pageSize).offset(offset).execute(),
      base.select((eb) => eb.fn.countAll<string>().as('total')).executeTakeFirst()
    ]);
    return { items, total: Number(countRow?.total ?? 0) };
  }

  async createUser(
    trx: Transaction<Database>,
    data: {
      tenantId?: string;
      email: string;
      passwordHash: string;
      nombreCompleto: string;
      dni?: string | null;
      codigoUniversitario?: string | null;
      roles: UserRole[];
      ambitos: { facultadId?: string; escuelaId?: string; laboratorioId?: string }[];
      asignadoPorId: string | null;
    }
  ) {
    const user = await trx
      .insertInto('usuarios')
      .values({
        ...(data.tenantId ? { tenant_id: data.tenantId } : {}),
        email: data.email.toLowerCase(),
        password_hash: data.passwordHash,
        nombre_completo: data.nombreCompleto,
        dni: data.dni ?? null,
        codigo_universitario: data.codigoUniversitario ?? null,
        estado_cuenta: 'ACTIVO'
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    const roleRows = await trx.selectFrom('roles').select(['id', 'codigo_rol']).where('codigo_rol', 'in', data.roles).execute();
    for (const r of roleRows) {
      await trx
        .insertInto('usuario_roles')
        .values({
          ...(data.tenantId ? { tenant_id: data.tenantId } : {}),
          usuario_id: user.id,
          rol_id: r.id,
          asignado_por_id: data.asignadoPorId
        })
        .execute();
    }

    for (const a of data.ambitos) {
      await trx
        .insertInto('ambitos_usuario')
        .values({
          ...(data.tenantId ? { tenant_id: data.tenantId } : {}),
          usuario_id: user.id,
          facultad_id: a.facultadId ?? null,
          escuela_id: a.escuelaId ?? null,
          laboratorio_id: a.laboratorioId ?? null,
          asignado_por_id: data.asignadoPorId
        })
        .execute();
    }
    return user;
  }

  async updateUserOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    patch: { nombreCompleto?: string; dni?: string | null; codigoUniversitario?: string | null }
  ) {
    return trx
      .updateTable('usuarios')
      .set({
        ...(patch.nombreCompleto !== undefined ? { nombre_completo: patch.nombreCompleto } : {}),
        ...(patch.dni !== undefined ? { dni: patch.dni } : {}),
        ...(patch.codigoUniversitario !== undefined ? { codigo_universitario: patch.codigoUniversitario } : {}),
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  async updateUserStatusOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    estadoCuenta: UserAccountStatus
  ) {
    return trx
      .updateTable('usuarios')
      .set({ estado_cuenta: estadoCuenta, version: version + 1 })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }
}
