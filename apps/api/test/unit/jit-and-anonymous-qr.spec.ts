import { ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { AssetTechnicalCondition, FailureCategory, IncidentStatus, UserRole } from '@sgl-unsch/contracts';
import { AuthService } from '../../src/modules/identity/application/auth.service';
import { SupportService } from '../../src/modules/support/support.service';

describe('P-02 Reporte QR anónimo y P-03 Auto-registro JIT @unsch.edu.pe', () => {
  describe('AuthService.provisionJitAccount', () => {
    const makeAuthService = (existingUser: unknown = null) => {
      const createUser = jest.fn().mockResolvedValue({ id: '10000000-0000-4000-8000-000000000099' });
      const record = jest.fn().mockResolvedValue(undefined);
      const dbService = {
        transaction: jest.fn(async (fn: (trx: unknown) => Promise<unknown>) => fn({}))
      };
      const repo = {
        findUserByEmail: jest.fn().mockResolvedValue(existingUser),
        createUser
      };
      const service = new AuthService(
        { NODE_ENV: 'test' } as never,
        dbService as never,
        repo as never,
        { isConfigured: false } as never,
        { record } as never
      );
      return { service, createUser, record };
    };

    it('rechaza con 403 JIT_DOMAIN_NOT_ALLOWED correos fuera de @unsch.edu.pe', async () => {
      const { service } = makeAuthService();
      await expect(
        service.provisionJitAccount({
          email: 'usuario@gmail.com',
          nombreCompleto: 'Usuario Externo',
          rolSolicitado: UserRole.ESTUDIANTE
        })
      ).rejects.toThrow(ForbiddenException);
    });

    it('aprovisiona automáticamente DOCENTE o ESTUDIANTE con correo @unsch.edu.pe', async () => {
      const { service, createUser, record } = makeAuthService(null);
      const res = await service.provisionJitAccount({
        email: '  Docente.Test@UNSCH.EDU.PE ',
        nombreCompleto: 'Docente Prueba',
        rolSolicitado: UserRole.DOCENTE,
        codigoUniversitario: 'DOC-2026'
      });

      expect(res).toEqual({
        email: 'docente.test@unsch.edu.pe',
        rol: UserRole.DOCENTE,
        provisioned: true,
        verificationRequired: true
      });
      expect(createUser).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          email: 'docente.test@unsch.edu.pe',
          roles: [UserRole.DOCENTE],
          asignadoPorId: null
        })
      );
      expect(record).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          accion: 'JIT_PROVISION_USER',
          actorSistema: 'JIT_PROVISIONER'
        })
      );
    });

    it('no duplica ni sobreescribe roles si el usuario ya existe', async () => {
      const { service, createUser } = makeAuthService({ id: 'existing-id' });
      const res = await service.provisionJitAccount({
        email: 'alumno@unsch.edu.pe',
        nombreCompleto: 'Alumno Existente',
        rolSolicitado: UserRole.ESTUDIANTE
      });

      expect(res.provisioned).toBe(false);
      expect(createUser).not.toHaveBeenCalled();
    });
  });

  describe('SupportService.createAnonymousQrIncident', () => {
    const makeSupportService = (assetRow: Record<string, unknown> | null) => {
      const insertIncident = jest.fn().mockResolvedValue({
        id: '90000000-0000-4000-8000-000000000010',
        codigo_ticket: 'INC-2026-000001',
        activo_id: '50000000-0000-4000-8000-000000000001',
        laboratorio_id: '20000000-0000-4000-8000-000000000001',
        titulo_falla: 'Sin video',
        descripcion: 'Monitor no da imagen',
        categoria_falla: 'HARDWARE',
        severidad_reportada: 'MEDIA',
        prioridad: 'MEDIA',
        estado: 'REGISTRADA',
        afecta_practica_en_curso: false,
        reportado_por_id: null,
        tecnico_asignado_id: null,
        informante_externo: 'ANÓNIMO (QR PÚBLICO)',
        version: 1,
        fecha_creacion: new Date('2026-12-06T12:00:00Z'),
        fecha_resolucion: null,
        fecha_cierre: null
      });
      const transitionTechnicalConditionInTrx = jest.fn().mockResolvedValue(undefined);
      const record = jest.fn().mockResolvedValue(undefined);
      const recordDomainEvent = jest.fn().mockResolvedValue(undefined);

      const assetsService = {
        resolveAssetByQrToken: jest.fn(async () => {
          if (!assetRow) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'No encontrado' });
          return assetRow;
        }),
        transitionTechnicalConditionInTrx
      };

      const service = new SupportService(
        { transaction: jest.fn(async (fn: (trx: unknown) => Promise<unknown>) => fn({})) } as never,
        { nextTicketCode: jest.fn().mockResolvedValue('INC-2026-000001'), insertIncident } as never,
        assetsService as never,
        { record, recordDomainEvent } as never,
        {} as never
      );

      return { service, insertIncident, transitionTechnicalConditionInTrx, record, recordDomainEvent };
    };

    it('rechaza con 404 si el token QR no existe', async () => {
      const { service } = makeSupportService(null);
      await expect(
        service.createAnonymousQrIncident('token-invalido', {
          tituloFalla: 'Sin video',
          descripcion: 'Monitor no enciende'
        })
      ).rejects.toThrow(NotFoundException);
    });

    it('rechaza con 422 si el activo está DE_BAJA', async () => {
      const { service } = makeSupportService({
        id: '50000000-0000-4000-8000-000000000001',
        laboratorio_id: '20000000-0000-4000-8000-000000000001',
        situacion_patrimonial: 'DE_BAJA'
      });
      await expect(
        service.createAnonymousQrIncident('qr-baja', {
          tituloFalla: 'Sin video',
          descripcion: 'Monitor no enciende'
        })
      ).rejects.toThrow(UnprocessableEntityException);
    });

    it('crea incidencia anónima con reportadoPorId null y actorSistema PUBLIC_QR', async () => {
      const { service, insertIncident, transitionTechnicalConditionInTrx, recordDomainEvent } = makeSupportService({
        id: '50000000-0000-4000-8000-000000000001',
        laboratorio_id: '20000000-0000-4000-8000-000000000001',
        situacion_patrimonial: 'ACTIVO'
      });

      const res = await service.createAnonymousQrIncident('qr-unsch-001', {
        tituloFalla: 'Sin video',
        descripcion: 'Monitor no da imagen',
        categoriaFalla: FailureCategory.HARDWARE
      });

      expect(res.reportadoPorId).toBeNull();
      expect(res.estado).toBe(IncidentStatus.REGISTRADA);
      expect(insertIncident).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ reportadoPorId: null, informanteExterno: 'ANÓNIMO (QR PÚBLICO)' })
      );
      expect(transitionTechnicalConditionInTrx).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          nextCondition: AssetTechnicalCondition.EN_FALLA,
          usuarioId: null,
          actorSistema: 'PUBLIC_QR'
        })
      );
      expect(recordDomainEvent).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          tipoEvento: 'REGISTRO_INCIDENCIA_ANONIMA',
          actorSistema: 'PUBLIC_QR'
        })
      );
    });
  });
});
