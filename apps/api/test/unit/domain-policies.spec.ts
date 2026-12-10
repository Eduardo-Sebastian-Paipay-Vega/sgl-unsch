import { UnprocessableEntityException } from '@nestjs/common';
import {
  AssetAvailability,
  AssetPatrimonialStatus,
  AssetTechnicalCondition,
  IncidentPriority,
  IncidentStatus
} from '@sgl-unsch/contracts';
import { formatEtag, parseIfMatchVersion } from '../../src/common/http/etag';
import { parseCookies } from '../../src/common/http/cookies';
import { hashPassword, verifyPassword } from '../../src/common/security/password-hasher';
import { computeSessionLogbookHash } from '../../src/modules/academic/domain/academic.policies';
import { computeDossierIntegrityHash } from '../../src/modules/analytics/domain/analytics.policies';
import {
  toPublicQrProjection,
  validateAssetStateTransition
} from '../../src/modules/assets/domain/asset-state-machine';
import {
  assertValidIncidentTransition,
  computeTriagePriority
} from '../../src/modules/support/domain/support.policies';

describe('Domain Policies & Security Primitives (P06)', () => {
  describe('M2 Asset 3-axis State Machine & QR Projection', () => {
    const baseSnapshot = {
      condicionTecnica: AssetTechnicalCondition.OPERATIVO,
      disponibilidad: AssetAvailability.DISPONIBLE,
      situacionPatrimonial: AssetPatrimonialStatus.ACTIVO
    };

    it('rechaza cualquier cambio sobre un activo DE_BAJA (INV-ACT-01)', () => {
      const decommissioned = {
        ...baseSnapshot,
        situacionPatrimonial: AssetPatrimonialStatus.DE_BAJA
      };
      expect(() =>
        validateAssetStateTransition(
          decommissioned,
          'condicion_tecnica',
          AssetTechnicalCondition.OPERATIVO
        )
      ).toThrow(UnprocessableEntityException);
    });

    it('exige mantenimiento EXITOSO para pasar de EN_FALLA a OPERATIVO (INV-ACT-03/04)', () => {
      const faulty = {
        ...baseSnapshot,
        condicionTecnica: AssetTechnicalCondition.EN_FALLA
      };
      expect(() =>
        validateAssetStateTransition(faulty, 'condicion_tecnica', AssetTechnicalCondition.OPERATIVO)
      ).toThrow(UnprocessableEntityException);

      const recovered = validateAssetStateTransition(
        faulty,
        'condicion_tecnica',
        AssetTechnicalCondition.OPERATIVO,
        { hasSuccessfulMaintenance: true }
      );
      expect(recovered.condicionTecnica).toBe(AssetTechnicalCondition.OPERATIVO);
    });

    it('prohíbe prestar un activo que no esté OPERATIVO (INV-ACT-02)', () => {
      const inMaintenance = {
        ...baseSnapshot,
        condicionTecnica: AssetTechnicalCondition.EN_MANTENIMIENTO
      };
      expect(() =>
        validateAssetStateTransition(inMaintenance, 'disponibilidad', AssetAvailability.PRESTADO)
      ).toThrow(UnprocessableEntityException);
    });

    it('genera proyección pública QR cerrada sin PII ni costos (RF-047)', () => {
      const projection = toPublicQrProjection({
        codigo_institucional: 'UNSCH-TI-001',
        categoria: 'COMPUTO',
        marca: 'Dell',
        modelo: 'OptiPlex 7010',
        condicion_tecnica: 'OPERATIVO',
        disponibilidad: 'DISPONIBLE',
        nombre_lab: 'Lab Redes',
        pabellon: 'Pabellón H'
      });
      expect(Object.keys(projection).sort()).toEqual([
        'categoria',
        'codigoInstitucional',
        'condicionTecnica',
        'disponibilidad',
        'marca',
        'modelo',
        'nombreLaboratorio',
        'pabellon'
      ]);
    });
  });

  describe('M3 Incident FSM & Triage C-21', () => {
    it('valida transiciones válidas y rechaza saltos ilegales', () => {
      expect(() =>
        assertValidIncidentTransition(IncidentStatus.REGISTRADA, IncidentStatus.ASIGNADA)
      ).not.toThrow();

      expect(() =>
        assertValidIncidentTransition(IncidentStatus.REGISTRADA, IncidentStatus.CERRADA)
      ).toThrow(UnprocessableEntityException);
    });

    it('exige motivo al cancelar y observación al reabrir', () => {
      expect(() =>
        assertValidIncidentTransition(IncidentStatus.REGISTRADA, IncidentStatus.CANCELADA)
      ).toThrow(UnprocessableEntityException);

      expect(() =>
        assertValidIncidentTransition(IncidentStatus.RESUELTA, IncidentStatus.EN_DIAGNOSTICO)
      ).toThrow(UnprocessableEntityException);
    });

    it('aplica regla C-21 de triaje sin inflar cuando no afecta práctica en curso', () => {
      expect(computeTriagePriority(IncidentPriority.BAJA, false)).toBe(IncidentPriority.BAJA);
      expect(computeTriagePriority(IncidentPriority.BAJA, true)).toBe(IncidentPriority.MEDIA);
      expect(computeTriagePriority(IncidentPriority.MEDIA, true)).toBe(IncidentPriority.ALTA);
      expect(computeTriagePriority(IncidentPriority.ALTA, true)).toBe(IncidentPriority.CRITICA);
    });
  });

  describe('Core Security, Cookies, ETag & SHA-256 Integrity', () => {
    it('hashPassword y verifyPassword (scrypt) validan correctamente', async () => {
      const hash = await hashPassword('UnschLab2026!');
      expect(hash.startsWith('scrypt$')).toBe(true);
      await expect(verifyPassword('UnschLab2026!', hash)).resolves.toBe(true);
      await expect(verifyPassword('WrongPass', hash)).resolves.toBe(false);
    });

    it('parseCookies extrae cookies sin dependencias externas', () => {
      expect(parseCookies('sgl_sid=abc123; sgl_csrf=xyz%3D1')).toEqual({
        sgl_sid: 'abc123',
        sgl_csrf: 'xyz=1'
      });
    });

    it('formatEtag y parseIfMatchVersion manejan versiones optimistas', () => {
      const etag = formatEtag(4);
      expect(etag).toBe('"4"');
      expect(parseIfMatchVersion(etag)).toBe(4);
      expect(parseIfMatchVersion('W/"7"')).toBe(7);
    });

    it('hashes SHA-256 de dossier (RF-087) y bitácora (RF-055) son deterministas', () => {
      const h1 = computeDossierIntegrityHash({
        escuelaId: 'esc-1',
        periodoAcademico: '2026-II',
        estandar: 'SUNEDU',
        resumenIndicadores: { totalActivos: 10 }
      });
      const h2 = computeDossierIntegrityHash({
        escuelaId: 'esc-1',
        periodoAcademico: '2026-II',
        estandar: 'SUNEDU',
        resumenIndicadores: { totalActivos: 10 }
      });
      expect(h1).toHaveLength(64);
      expect(h1).toBe(h2);

      const b1 = computeSessionLogbookHash({
        sesionId: 'ses-1',
        grupoId: 'grp-1',
        laboratorioId: 'lab-1',
        temaPractica: 'Redes',
        asistenciasDetalle: { present: 20 },
        incidenciasObservadas: null,
        cerradaPorId: 'usr-1',
        cerradaEnIso: '2026-11-30T12:00:00.000Z'
      });
      expect(b1).toHaveLength(64);
    });
  });
});
