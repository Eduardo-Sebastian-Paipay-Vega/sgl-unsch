import { describe, expect, it } from 'vitest';
import { toConsistencyModule, toConsistencySeverity } from './integrity-audit.adapter';

describe('normalización de hallazgos de consistencia', () => {
  it('acepta severidades conocidas y usa ALTA si falta o no se reconoce', () => {
    expect(toConsistencySeverity('media')).toBe('MEDIA');
    expect(toConsistencySeverity('BAJA')).toBe('BAJA');
    expect(toConsistencySeverity(undefined)).toBe('ALTA');
    expect(toConsistencySeverity('GRAVISIMA')).toBe('ALTA');
  });

  it('usa el módulo enviado o lo deduce de la regla', () => {
    expect(toConsistencyModule('soporte')).toBe('SOPORTE');
    expect(toConsistencyModule(undefined, 'INV-ACT-01')).toBe('ACTIVOS');
    expect(toConsistencyModule(undefined, 'INV-ID-02')).toBe('IDENTIDAD');
    expect(toConsistencyModule(null, 'INV-SOP-01')).toBe('SOPORTE');
    expect(toConsistencyModule(undefined, 'INV-ACA-03')).toBe('ACADEMICO');
    expect(toConsistencyModule(undefined, undefined)).toBe('ACTIVOS');
  });
});
