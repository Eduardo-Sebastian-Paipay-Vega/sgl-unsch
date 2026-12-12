import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateImportRows, type ImportRowInput } from '../../src/modules/assets/domain/import-row-validation';

/**
 * Los CSV de docs/deployment/ejemplos-importar-lote/ sirven para probar a mano «Importar Lote» (RF-041).
 * Este spec garantiza que el validador del servidor y los errores esperados documentados no se desincronicen
 * (scripts/test-piloto.mjs verifica lo mismo contra el verificador sin base de datos).
 */
const dir = join(__dirname, '..', '..', '..', '..', 'docs', 'deployment', 'ejemplos-importar-lote');
const CATEGORIAS = new Set(['COMPUTADORA', 'LAPTOP', 'SERVIDOR', 'MONITOR', 'PROYECTOR', 'SWITCH', 'ROUTER', 'ACCESS_POINT', 'IMPRESORA', 'UPS', 'IOT', 'PERIFERICO']);

function leer(nombre: string): ImportRowInput[] {
  const [cab = '', ...filas] = readFileSync(join(dir, nombre), 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '');
  const sep = (cab.match(/;/g)?.length ?? 0) > (cab.match(/,/g)?.length ?? 0) ? ';' : ',';
  const claves = cab.split(sep).map((h) => h.toLowerCase().replace(/[_\s]/g, ''));
  const mapa: Record<string, keyof ImportRowInput> = {
    codigoinstitucional: 'codigoInstitucional', codigopatrimonialsbn: 'codigoPatrimonialSbn', categoria: 'categoria',
    marca: 'marca', modelo: 'modelo', numeroserie: 'numeroSerie', fechaadquisicion: 'fechaAdquisicion'
  };
  return filas.map((l) => {
    const celdas = l.split(sep);
    const row: ImportRowInput = {};
    claves.forEach((k, i) => { if (mapa[k]) row[mapa[k]] = celdas[i] ?? ''; });
    return row;
  });
}

describe('RF-041 · CSV de ejemplo de Importar Lote', () => {
  it.each(['activos_validos.csv', 'activos_validos_punto_y_coma.csv'])('%s no produce errores', (nombre) => {
    expect(validateImportRows(leer(nombre), CATEGORIAS)).toEqual([]);
  });

  it('activos_defectuosos.csv produce exactamente los errores documentados', () => {
    const esperado = JSON.parse(readFileSync(join(dir, 'activos_defectuosos.esperado.json'), 'utf8')) as {
      errores: { fila: number; columna: string; codigo: string }[];
    };
    const obtenido = validateImportRows(leer('activos_defectuosos.csv'), CATEGORIAS).map(({ fila, columna, codigo }) => ({ fila, columna, codigo }));
    expect(obtenido).toEqual(esperado.errores);
  });
});
