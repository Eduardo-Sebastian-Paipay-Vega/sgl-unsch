import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@sgl-unsch/contracts';
import type { Transaction } from 'kysely';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { DatabaseService } from '../../infrastructure/database/database.service';
import type { Database } from '../../infrastructure/database/database.types';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuditWriterService } from '../integrity/application/audit-writer.service';
import { IdempotencyService } from '../integrity/application/idempotency.service';
import {
  computeDossierIntegrityHash,
  sanitizePublicLabProjection
} from './domain/analytics.policies';
import {
  type AnalyticsScopeFilter,
  KyselyAnalyticsRepository
} from './infrastructure/kysely-analytics.repository';
import {
  CreateDossierBodyDto,
  DashboardResumenQueryDto,
  DossiersQueryDto,
  UpdateLabLayoutDto
} from './presentation/analytics.dtos';

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly repository: KyselyAnalyticsRepository,
    private readonly database: DatabaseService,
    private readonly redis: RedisService,
    private readonly auditWriter: AuditWriterService,
    private readonly idempotency: IdempotencyService
  ) {}

  private buildScope(
    user: AuthenticatedSessionUser,
    query?: DashboardResumenQueryDto
  ): AnalyticsScopeFilter {
    const scope: AnalyticsScopeFilter = {};
    const isAdmin = user.roles.includes(UserRole.ADMIN);
    const labIds = user.scope.laboratorioIds ?? [];
    const facultyIds = user.scope.facultadIds ?? [];

    if (!isAdmin) {
      if (facultyIds.length > 0) {
        scope.facultadIds = facultyIds;
      }
      if (labIds.length > 0) {
        scope.laboratorioIds = labIds;
      }
    }
    if (query?.laboratorioId) {
      if (!isAdmin && labIds.length > 0 && !labIds.includes(query.laboratorioId)) {
        throw new ForbiddenException('Laboratorio fuera del alcance del usuario');
      }
      scope.laboratorioIds = [query.laboratorioId];
    }
    return scope;
  }

  private assertLabScope(user: AuthenticatedSessionUser, laboratorioId: string): void {
    if (user.roles.includes(UserRole.ADMIN)) {
      return;
    }
    const labIds = user.scope.laboratorioIds ?? [];
    if (labIds.length > 0 && !labIds.includes(laboratorioId)) {
      throw new ForbiddenException('Laboratorio fuera del alcance del usuario');
    }
  }

  async getDashboardSummary(user: AuthenticatedSessionUser, query: DashboardResumenQueryDto) {
    const scope = this.buildScope(user, query);
    const cacheKey = `analytics:dashboard:${user.roles.join(',')}:${user.id}:${query.facultadId ?? 'all'}:${query.laboratorioId ?? 'all'}`;

    if (this.redis.isConfigured) {
      const cached = await this.redis.getJson<Record<string, unknown>>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const summary = await this.repository.getDashboardSummary(scope);
    if (this.redis.isConfigured) {
      await this.redis.setJson(cacheKey, summary, 60);
    }
    return summary;
  }

  async getAssetTimeline(user: AuthenticatedSessionUser, activoId: string) {
    const asset = await this.repository.findAssetScope(activoId);
    if (!asset) {
      throw new NotFoundException(`Activo ${activoId} no encontrado`);
    }
    this.assertLabScope(user, asset.laboratorioId);
    const eventos = await this.repository.getAssetTimeline(activoId);
    return {
      activoId,
      eventos
    };
  }

  async getLabLayout(user: AuthenticatedSessionUser, laboratorioId: string) {
    this.assertLabScope(user, laboratorioId);
    const puestos = await this.repository.getLabLayout2D(laboratorioId);
    return {
      laboratorioId,
      puestos
    };
  }

  async updateLabLayout(
    user: AuthenticatedSessionUser,
    laboratorioId: string,
    dto: UpdateLabLayoutDto
  ) {
    this.assertLabScope(user, laboratorioId);
    await this.repository.findLabOrThrow(laboratorioId);

    const puestos = await this.database.transaction(async (trx: Transaction<Database>) => {
      const updated = await this.repository.upsertLabLayout2D(trx, laboratorioId, dto.puestos);
      await this.auditWriter.record(trx, {
        usuarioId: user.id,
        entidad: 'laboratorios',
        entidadId: laboratorioId,
        accion: 'ACTUALIZAR_LAYOUT_2D',
        detalles: { totalPuestos: updated.length }
      });
      return updated;
    });

    return {
      laboratorioId,
      puestos
    };
  }

  async listDossiers(query: DossiersQueryDto) {
    return this.repository.listDossiers({
      escuelaId: query.escuelaId,
      estandar: query.estandar
    });
  }

  async generateDossier(
    user: AuthenticatedSessionUser,
    dto: CreateDossierBodyDto,
    idempotencyKey?: string
  ) {
    const resumenIndicadores = await this.repository.computeSchoolIndicators(dto.escuelaId);
    const hashIntegridad = computeDossierIntegrityHash({
      escuelaId: dto.escuelaId,
      periodoAcademico: dto.periodoAcademico,
      estandar: dto.estandar,
      resumenIndicadores
    });

    return this.database.transaction(async (trx: Transaction<Database>) => {
      const { body } = await this.idempotency.executeDurable(
        trx,
        {
          key: idempotencyKey,
          usuarioId: user.id,
          operacion: 'POST /calidad/acreditacion/dossier',
          payload: dto,
          statusOnCreate: 201
        },
        async () => {
          const dossier = await this.repository.insertDossier(trx, {
            escuela_id: dto.escuelaId,
            periodo_academico: dto.periodoAcademico,
            estandar: dto.estandar,
            resumen_indicadores: resumenIndicadores,
            hash_integridad: hashIntegridad,
            generado_por_id: user.id
          });

          await this.auditWriter.record(trx, {
            usuarioId: user.id,
            entidad: 'dossiers_acreditacion',
            entidadId: dossier.id,
            accion: 'GENERAR_DOSSIER_ACREDITACION',
            detalles: {
              escuelaId: dto.escuelaId,
              periodoAcademico: dto.periodoAcademico,
              estandar: dto.estandar,
              hashIntegridad
            }
          });

          return {
            id: dossier.id,
            escuelaId: dossier.escuela_id,
            periodoAcademico: dossier.periodo_academico,
            estandar: dossier.estandar,
            resumenIndicadores: dossier.resumen_indicadores,
            hashIntegridad: dossier.hash_integridad,
            generadoEn: dossier.generado_en
          };
        }
      );

      return body;
    });
  }

  async getPublicStats() {
    const cacheKey = 'analytics:public:stats';
    if (this.redis.isConfigured) {
      const cached = await this.redis.getJson<Record<string, unknown>>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const stats = await this.repository.getPublicStatistics();
    if (this.redis.isConfigured) {
      await this.redis.setJson(cacheKey, stats, 120);
    }
    return stats;
  }

  async getPublicLaboratories() {
    const rows = await this.repository.getPublicLaboratories();
    return rows.map(sanitizePublicLabProjection);
  }
}
