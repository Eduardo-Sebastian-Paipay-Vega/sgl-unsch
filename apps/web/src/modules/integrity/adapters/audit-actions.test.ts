import { describe, expect, it } from 'vitest';
import {
  AUDIT_ACTION_CODES,
  AUDIT_ENTITY_OPTIONS,
  getAuditActionFamily,
  normalizeAuditActionFilter
} from './audit-actions';

describe('audit-actions', () => {
  it('incluye los códigos de dominio que escribe la API', () => {
    for (const code of ['ACTUALIZAR_LAYOUT_2D', 'TRANSFER_APPROVE', 'VERIFY_SST_EPP', 'LOGIN_SUCCESS', 'ACCESS_DENIED']) {
      expect(AUDIT_ACTION_CODES).toContain(code);
    }
  });

  it('no ofrece los cinco valores genéricos que la API nunca registra', () => {
    for (const code of ['CREATE', 'UPDATE', 'DELETE', 'LOGIN']) {
      expect(AUDIT_ACTION_CODES).not.toContain(code);
    }
  });

  it('no tiene códigos repetidos', () => {
    expect(new Set(AUDIT_ACTION_CODES).size).toBe(AUDIT_ACTION_CODES.length);
  });

  it.each([
    ['CREATE_ASSET', 'create'],
    ['LANDING_ITEM_CREADO', 'create'],
    ['UPDATE_ASSET_LOCATION', 'update'],
    ['ACTUALIZAR_LAYOUT_2D', 'update'],
    ['LANDING_IMAGEN_REEMPLAZADA', 'update'],
    ['REMOVE_LAB_CUSTODIAN', 'delete'],
    ['DECOMMISSION_REQUEST', 'delete'],
    ['LANDING_ITEM_ELIMINADO', 'delete'],
    ['LOGIN_SUCCESS', 'auth'],
    ['PASSWORD_RESET_REQUESTED', 'auth'],
    ['LOGOUT', 'logout'],
    ['ACCESS_DENIED', 'denied'],
    ['TRANSFER_APPROVE', 'other'],
    ['CODIGO_NUEVO_QUE_NO_EXISTE', 'other'],
    ['', 'other']
  ])('agrupa %s como %s', (code, family) => {
    expect(getAuditActionFamily(code)).toBe(family);
  });

  it('acepta valores nulos sin fallar', () => {
    expect(getAuditActionFamily(null)).toBe('other');
    expect(getAuditActionFamily(undefined)).toBe('other');
  });

  it('normaliza el valor del filtro', () => {
    expect(normalizeAuditActionFilter(' transfer_approve ')).toBe('TRANSFER_APPROVE');
    expect(normalizeAuditActionFilter('')).toBe('TODAS');
    expect(normalizeAuditActionFilter(null)).toBe('TODAS');
  });

  it('el filtro de entidad ofrece los valores que la API guarda, no nombres de tabla inventados', () => {
    const values = AUDIT_ENTITY_OPTIONS.map((o) => o.value);
    for (const v of ['ACTIVO', 'INCIDENCIA', 'USUARIO', 'TRASLADO', 'sesiones_practica', 'dossiers_acreditacion']) {
      expect(values).toContain(v);
    }
    for (const v of ['activos', 'tickets_incidencia', 'sesiones', 'ambitos_usuario']) {
      expect(values).not.toContain(v);
    }
    expect(new Set(values).size).toBe(values.length);
  });
});
