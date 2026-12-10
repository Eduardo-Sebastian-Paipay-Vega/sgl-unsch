import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { UserRole } from '@sgl-unsch/contracts';
import type { AuthenticatedSessionUser } from '../../src/common/decorators/current-user.decorator';
import { AcademicR2Service } from '../../src/modules/academic/academic-r2.service';
import { AnalyticsR2Service } from '../../src/modules/analytics/analytics-r2.service';
import { AssetsR2Service } from '../../src/modules/assets/assets-r2.service';
import { AuditWriterService } from '../../src/modules/integrity/application/audit-writer.service';
import { KyselyIntegrityRepository } from '../../src/modules/integrity/infrastructure/kysely-integrity.repository';
import { SupportR2Service } from '../../src/modules/support/support-r2.service';
import { createInMemoryDatabaseService, SEED_IDS } from '../helpers/in-memory-backend.harness';

describe('Release 2 & Release 3 (89 RF completos)', () => {
  const adminActor: AuthenticatedSessionUser = {
    id: SEED_IDS.adminId,
    email: 'admin@unsch.edu.pe',
    nombreCompleto: 'Administrador SGL',
    roles: [UserRole.ADMIN],
    scope: { facultadIds: [], laboratorioIds: [], tenantId: '00000000-0000-4000-8000-000000000001' }
  };

  let assetsR2: AssetsR2Service;
  let supportR2: SupportR2Service;
  let analyticsR2: AnalyticsR2Service;
  let academicR2: AcademicR2Service;

  beforeAll(async () => {
    const db = (await createInMemoryDatabaseService()) as never;
    const integrityRepo = new KyselyIntegrityRepository(db);
    const auditWriter = new AuditWriterService(integrityRepo);
    assetsR2 = new AssetsR2Service(db, auditWriter);
    supportR2 = new SupportR2Service(db, auditWriter);
    analyticsR2 = new AnalyticsR2Service(db);
    academicR2 = new AcademicR2Service(db);
  });

  it('M2: consulta marcas, modelos, traslados, bajas, préstamos, garantías y licencias sin error', async () => {
    const tenant = '00000000-0000-4000-8000-000000000001';
    expect(await assetsR2.listBrands(tenant)).toEqual([]);
    expect(await assetsR2.listModels(tenant)).toEqual([]);
    expect(await assetsR2.listTransfers(tenant)).toEqual([]);
    expect(await assetsR2.listDecommissions(tenant)).toEqual([]);
    expect(await assetsR2.listLoans(tenant)).toEqual([]);
    expect(await assetsR2.listWarranties(tenant)).toEqual([]);
    expect(await assetsR2.listLicenses(tenant)).toEqual([]);
    expect(await assetsR2.listTopology(tenant)).toEqual([]);
    expect(await assetsR2.listHazardousWaste(tenant)).toEqual([]);
    expect(await assetsR2.listSampleCustody(tenant)).toEqual([]);
  });

  it('M2: construye pasaporte digital (RF-064) y paquete offline (RF-065) para activo semilla', async () => {
    const tenant = '00000000-0000-4000-8000-000000000001';
    const passport = await assetsR2.getDigitalPassport(tenant, SEED_IDS.assetId);
    expect(passport.activo.id).toBe(SEED_IDS.assetId);

    const offline = await assetsR2.getOfflinePackage(tenant, SEED_IDS.lab1Id);
    expect(offline.laboratorio.id).toBe(SEED_IDS.lab1Id);
    expect(offline.activos.length).toBeGreaterThanOrEqual(1);
  });

  it('M3: lista alertas, calibraciones, repuestos y base de conocimientos', async () => {
    const tenant = '00000000-0000-4000-8000-000000000001';
    const alerts = await supportR2.listMaintenanceAlerts(tenant);
    expect(alerts).toHaveProperty('preventivosVencidos');
    expect(await supportR2.listCalibrations(tenant)).toEqual([]);
    expect(await supportR2.listSpareParts(tenant)).toEqual([]);
    expect(await supportR2.listKnowledgeArticles(tenant)).toEqual([]);
  });

  it('M4: calcula fallas recurrentes, reportes, exportación CSV, TCO, riesgos e IoT', async () => {
    const tenant = '00000000-0000-4000-8000-000000000001';
    expect(await analyticsR2.getRecurrentFailures(tenant)).toEqual([]);
    const rep = await analyticsR2.generateReport(tenant, 'inventario');
    expect(rep.resumen.totalActivos).toBeGreaterThanOrEqual(1);
    const csv = await analyticsR2.exportTabular(tenant, 'activos');
    expect(csv.mime).toBe('text/csv');
    const tco = await analyticsR2.getAssetTco(tenant, SEED_IDS.assetId);
    expect(tco.activoId).toBe(SEED_IDS.assetId);
    const risk = await analyticsR2.evaluateRiskImpact(tenant, {});
    expect(risk.nivelRiesgo).toBe('BAJO');
    expect(await analyticsR2.listIotAlerts(tenant)).toEqual([]);
  });

  it('M6: consulta reservas, alternativas de contingencia (RF-076) y Open Lab (RF-083)', async () => {
    const tenant = '00000000-0000-4000-8000-000000000001';
    expect(await academicR2.listReservations(tenant)).toEqual([]);
    const alts = await academicR2.findAlternativeLabs(tenant, { capacidadMinima: 1 });
    expect(Array.isArray(alts)).toBe(true);
    const openLab = await academicR2.getOpenLabAvailability(tenant);
    expect(Array.isArray(openLab.puestosDisponibles)).toBe(true);
    expect(adminActor.roles).toContain(UserRole.ADMIN);
  });

  it('M2/M6: invariantes INV-ACT-06, 409 duplicados, idempotencia offline y RN-STU-02', async () => {
    const makeTrx = (tableRows: Record<string, unknown[]>) => {
      const chain = (table: string) => ({
        select: () => chain(table),
        selectAll: () => chain(table),
        set: () => chain(table),
        values: () => chain(table),
        where: () => chain(table),
        returningAll: () => chain(table),
        executeTakeFirst: async () => (tableRows[table]?.[0] ?? undefined),
        executeTakeFirstOrThrow: async () => (tableRows[table]?.[0] ?? { id: 'mock-1' }),
        execute: async () => tableRows[table] ?? []
      });
      return {
        selectFrom: chain,
        insertInto: chain,
        updateTable: chain
      };
    };

    const makeMockDb = (tableRows: Record<string, unknown[]>) =>
      ({
        withTenant: async (_t: string, fn: (trx: unknown) => Promise<unknown>) => fn(makeTrx(tableRows)),
        db: makeTrx(tableRows)
      }) as never;

    const noopAudit = { record: async () => undefined, recordDomainEvent: async () => undefined } as never;

    // 1. INV-ACT-06: ticket EN_ATENCION bloquea traslado y préstamo (422 ASSET_UNDER_MAINTENANCE)
    const assetsBusy = new AssetsR2Service(
      makeMockDb({
        activos: [{ id: SEED_IDS.assetId, laboratorio_id: SEED_IDS.lab1Id, disponibilidad: 'DISPONIBLE', situacion_patrimonial: 'ACTIVO' }],
        tickets_incidencia: [{ id: 't-1', estado: 'EN_ATENCION' }]
      }),
      noopAudit
    );
    await expect(
      assetsBusy.requestTransfer(adminActor, { activoId: SEED_IDS.assetId, laboratorioDestinoId: SEED_IDS.lab2Id, motivo: 'Traslado' }, {})
    ).rejects.toThrow(UnprocessableEntityException);
    await expect(
      assetsBusy.createLoan(
        adminActor,
        { activoId: SEED_IDS.assetId, laboratorioId: SEED_IDS.lab1Id, solicitanteNombre: 'Ana', solicitanteDocumento: '12345678', fechaDevolucionEstimada: '2026-12-10' },
        {}
      )
    ).rejects.toThrow(UnprocessableEntityException);

    // 2. 409 DECOMMISSION_ALREADY_OPEN
    const assetsBajaOpen = new AssetsR2Service(
      makeMockDb({ activos: [{ id: SEED_IDS.assetId, situacion_patrimonial: 'BAJA_EN_TRAMITE' }] }),
      noopAudit
    );
    await expect(
      assetsBajaOpen.requestDecommission(adminActor, SEED_IDS.assetId, { motivoSolicitud: 'Obsolescencia' }, {})
    ).rejects.toThrow(ConflictException);

    // 3. 409 LICENSE_ALREADY_ASSIGNED
    const assetsLicDup = new AssetsR2Service(
      makeMockDb({
        licencias_software: [{ id: 'lic-1', cupos_totales: 10, cupos_asignados: 1, version: 1 }],
        asignaciones_licencia: [{ id: 'asg-1' }]
      }),
      noopAudit
    );
    await expect(assetsLicDup.assignLicense(adminActor, 'lic-1', { activoId: SEED_IDS.assetId })).rejects.toThrow(ConflictException);

    // 4. Idempotencia en syncOfflineBatch ({ aceptadas, duplicadas })
    let scanCalls = 0;
    const assetsOffline = new AssetsR2Service(
      {
        withTenant: async (_t: string, fn: (trx: unknown) => Promise<unknown>) =>
          fn({
            selectFrom: () => ({
              select: () => ({
                where: () => ({
                  where: () => ({
                    executeTakeFirst: async () => (scanCalls++ === 0 ? { id: 'dup-1' } : undefined)
                  })
                })
              })
            }),
            insertInto: () => ({ values: () => ({ execute: async () => [] }) }),
            updateTable: () => ({ set: () => ({ where: () => ({ execute: async () => [] }) }) })
          })
      } as never,
      noopAudit
    );
    const syncRes = await assetsOffline.syncOfflineBatch(adminActor, {
      jornada_id: 'jor-1',
      lecturas: [
        { activo_id: 'a-1', codigo_escaneado: 'C1', idempotency_key: 'k-1' },
        { activo_id: 'a-2', codigo_escaneado: 'C2', idempotency_key: 'k-2' }
      ]
    });
    expect(syncRes.duplicadas).toEqual(['k-1']);
    expect(syncRes.aceptadas).toEqual(['k-2']);

    // 5. RN-STU-02: 409 CURRICULAR_SESSION_CONFLICT en reserveOpenLab
    const academicConflict = new AcademicR2Service(
      makeMockDb({
        reservas_laboratorio: [],
        sesiones_practica: [{ id: 'ses-open' }]
      })
    );
    await expect(
      academicConflict.reserveOpenLab(adminActor, {
        laboratorioId: SEED_IDS.lab1Id,
        fechaInicio: '2026-12-10T10:00:00Z',
        fechaFin: '2026-12-10T12:00:00Z'
      })
    ).rejects.toThrow(ConflictException);
  });
});
