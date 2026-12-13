import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiFetch = vi.fn();

vi.mock('@/shared/api/client', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  apiFetch: (...args: unknown[]) => apiFetch(...args)
}));

import { ApiClientError } from '@/shared/api/client';
import { createHttpAssetsAdapter } from './assets.adapter';

const CSV = [
  'codigoInstitucional,categoria,marca,modelo,numeroSerie',
  'UNSCH-LAB-001,COMPUTADORA,Lenovo,M70q,SN1',
  'UNSCH-LAB-002,COMPUTADORA,Lenovo,M70q,SN1'
].join('\n');
/** Cuerpo Problem Details mínimo que exige `ApiErrorResponse`. */
const problema = (status: number, extra: Record<string, unknown>) =>
  ({ statusCode: status, message: 'error', path: '/activos/importar/prevalidar', timestamp: '2026-12-11T00:00:00Z', ...extra }) as never;
const archivo = () => ({ name: 'activos.csv', text: async () => CSV }) as unknown as File;

describe('RF-041 · prevalidación en el adaptador', () => {
  beforeEach(() => {
    apiFetch.mockReset();
  });

  it('un 422 con errores por fila devuelve un lote sin hash y con la fila marcada', async () => {
    apiFetch.mockImplementation(async () => {
      throw new ApiClientError(
        422,
        problema(422, {
          code: 'IMPORT_ROW_ERRORS',
          detail: 'El lote tiene 1 error(es)',
          errores: [{ fila: 3, columna: 'numeroSerie', codigo: 'SERIE_DUPLICADA_ARCHIVO', mensaje: 'La serie ya aparece en la fila 2.' }]
        })
      );
    });
    const lote = await createHttpAssetsAdapter().prevalidarLote({ archivo: archivo(), laboratorio_id: 'lab-1', hash_sha256: 'x' });
    expect(lote.hash_lote).toBe('');
    expect(lote.errores).toEqual([{ fila: 3, columna: 'numeroSerie', mensaje: 'La serie ya aparece en la fila 2.' }]);
    expect(lote.filas.map((f) => f.valida)).toEqual([true, false]);
    expect(lote.filas_validas).toBe(1);
  });

  it('otros errores se propagan como AdapterError', async () => {
    apiFetch.mockImplementation(async () => {
      throw new ApiClientError(500, problema(500, { detail: 'boom' }));
    });
    await expect(
      createHttpAssetsAdapter().prevalidarLote({ archivo: archivo(), laboratorio_id: 'lab-1', hash_sha256: 'x' })
    ).rejects.toMatchObject({ status: 500 });
  });

  it('un lote correcto conserva el hash de la API', async () => {
    apiFetch.mockResolvedValue({ data: { hashLote: 'h'.repeat(64), totalFilas: 2, expiraEn: '2026-12-11T12:00:00Z' } });
    const lote = await createHttpAssetsAdapter().prevalidarLote({ archivo: archivo(), laboratorio_id: 'lab-1', hash_sha256: 'x' });
    expect(lote.hash_lote).toHaveLength(64);
    expect(lote.errores).toEqual([]);
  });

  it('el cuerpo lleva el laboratorio solo arriba: las filas no pueden traer laboratorioId (la API las rechaza con 400)', async () => {
    apiFetch.mockResolvedValue({ data: { hashLote: 'h'.repeat(64), totalFilas: 2, expiraEn: '2026-12-11T12:00:00Z' } });
    await createHttpAssetsAdapter().prevalidarLote({ archivo: archivo(), laboratorio_id: 'lab-1', hash_sha256: 'x' });
    const cuerpo = JSON.parse((apiFetch.mock.calls[0][1] as { body: string }).body);
    expect(cuerpo.laboratorioId).toBe('lab-1');
    for (const fila of cuerpo.filas) expect(fila).not.toHaveProperty('laboratorioId');
  });

  it('confirmar con un lote vencido propaga el código LOTE_EXPIRADO (422)', async () => {
    apiFetch.mockImplementation(async () => {
      throw new ApiClientError(422, problema(422, { code: 'LOTE_EXPIRADO', detail: 'El lote venció' }));
    });
    await expect(
      createHttpAssetsAdapter().confirmarLote('h'.repeat(64), { idempotencyKey: 'k-1' })
    ).rejects.toMatchObject({ status: 422, code: 'LOTE_EXPIRADO' });
  });
});
