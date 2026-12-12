import { UnprocessableEntityException } from '@nestjs/common';
import {
  collisionErrors,
  normalizeSerial,
  validateImportRows,
  type ImportRowInput
} from '../../src/modules/assets/domain/import-row-validation';
import { toProblemDetails } from '../../src/common/filters/http-exception.filter';

const CATEGORIAS = new Set(['COMPUTADORA', 'MICROSCOPIO']);
const fila = (extra: Partial<ImportRowInput> = {}): ImportRowInput => ({
  codigoInstitucional: 'UNSCH-LAB-001',
  categoria: 'COMPUTADORA',
  marca: 'Lenovo',
  modelo: 'M70q',
  numeroSerie: 'SN123456',
  ...extra
});

describe('RF-041 · validación por fila del lote', () => {
  it('acepta un lote correcto', () => {
    expect(validateImportRows([fila(), fila({ codigoInstitucional: 'UNSCH-LAB-002', numeroSerie: 'SN123457' })], CATEGORIAS)).toEqual([]);
  });

  it('informa la fila real (cabecera = 1) y la columna de cada error', () => {
    const errores = validateImportRows(
      [fila(), fila({ codigoInstitucional: 'UNSCH-LAB-002', numeroSerie: 'SN999', categoria: 'NAVE', codigoPatrimonialSbn: '123', fechaAdquisicion: '2026-02-30' })],
      CATEGORIAS
    );
    expect(errores.map((e) => [e.fila, e.columna, e.codigo])).toEqual([
      [3, 'categoria', 'CATEGORIA_INVALIDA'],
      [3, 'codigoPatrimonialSbn', 'SBN_FORMATO'],
      [3, 'fechaAdquisicion', 'FECHA_INVALIDA']
    ]);
  });

  it('detecta código y serie duplicados dentro del archivo, citando la primera fila', () => {
    const errores = validateImportRows(
      [fila(), fila({ numeroSerie: 'sn-123456', marca: ' LENOVO ' })],
      CATEGORIAS
    );
    expect(errores).toEqual([
      expect.objectContaining({ fila: 3, columna: 'codigoInstitucional', codigo: 'CODIGO_DUPLICADO_ARCHIVO', mensaje: expect.stringContaining('fila 2') }),
      expect.objectContaining({ fila: 3, columna: 'numeroSerie', codigo: 'SERIE_DUPLICADA_ARCHIVO' })
    ]);
  });

  it('rechaza código con formato inválido y campos obligatorios vacíos', () => {
    const errores = validateImportRows([fila({ codigoInstitucional: 'ab c', marca: '', modelo: ' ', categoria: '' })], CATEGORIAS);
    expect(errores.map((e) => e.codigo).sort()).toEqual(['CATEGORIA_VACIA', 'CODIGO_FORMATO', 'MARCA_VACIA', 'MODELO_VACIO']);
  });

  it('las series «S/N», «N/A» y vacías no cuentan como duplicadas (RN-ACT-63)', () => {
    expect(normalizeSerial('S/N')).toBeNull();
    expect(normalizeSerial('sin serie')).toBeNull();
    expect(normalizeSerial(' ab-12 ')).toBe('AB12');
    const lote = [fila({ numeroSerie: 'S/N' }), fila({ codigoInstitucional: 'UNSCH-LAB-002', numeroSerie: 'N/A' })];
    expect(validateImportRows(lote, CATEGORIAS)).toEqual([]);
  });

  it('colisiones con activos ya registrados (RN-ACT-62)', () => {
    const errores = collisionErrors(
      [fila({ codigoPatrimonialSbn: '123456789012' })],
      { codigos: new Set(['UNSCH-LAB-001']), sbns: new Set(['123456789012']), series: new Set(['LENOVO\u0000SN123456']) }
    );
    expect(errores.map((e) => e.codigo)).toEqual(['CODIGO_DUPLICADO_BD', 'SBN_DUPLICADO_BD', 'SERIE_DUPLICADA_BD']);
  });

  it('el 422 viaja como Problem Details con el detalle por fila', () => {
    const exc = new UnprocessableEntityException({
      code: 'IMPORT_ROW_ERRORS',
      message: 'El lote tiene 1 error(es)',
      totalFilas: 30,
      errores: [{ fila: 18, columna: 'numeroSerie', codigo: 'SERIE_DUPLICADA_BD', mensaje: 'duplicada' }]
    });
    const problem = toProblemDetails(exc, '/api/v1/activos/importar/prevalidar');
    expect(problem.status).toBe(422);
    expect(problem.code).toBe('IMPORT_ROW_ERRORS');
    expect(problem.totalFilas).toBe(30);
    expect(problem.errores?.[0]).toMatchObject({ fila: 18, columna: 'numeroSerie' });
  });
});
