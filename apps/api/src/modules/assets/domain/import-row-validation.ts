import type { ImportRowErrorDto } from '@sgl-unsch/contracts';

/**
 * Validación por fila de un lote de importación de activos (RF-041, VAL-01, EX-01, RN-ACT-56/62).
 * Es una función pura: no consulta la base. Las colisiones contra activos ya registrados las
 * detecta el servicio con `findImportCollisions` y las expresa con los mismos códigos.
 */

export const IMPORT_MAX_ROWS = 1000;

/** Igual que `ck_activos_codigo_formato` (migración 003). */
const CODIGO_FORMATO = /^[A-Z0-9][A-Z0-9-]{2,49}$/;
/** Igual que `codigo_patrimonial_sbn` CHAR(12) (RN-PAT-01). */
const SBN_FORMATO = /^[0-9]{12}$/;
const FECHA_FORMATO = /^\d{4}-\d{2}-\d{2}$/;

export interface ImportRowInput {
  codigoInstitucional?: string | null;
  codigoPatrimonialSbn?: string | null;
  categoria?: string | null;
  marca?: string | null;
  modelo?: string | null;
  numeroSerie?: string | null;
  fechaAdquisicion?: string | null;
}

export const IMPORT_ERROR = {
  CODIGO_VACIO: 'CODIGO_VACIO',
  CODIGO_FORMATO: 'CODIGO_FORMATO',
  CODIGO_DUPLICADO_ARCHIVO: 'CODIGO_DUPLICADO_ARCHIVO',
  CODIGO_DUPLICADO_BD: 'CODIGO_DUPLICADO_BD',
  CATEGORIA_VACIA: 'CATEGORIA_VACIA',
  CATEGORIA_INVALIDA: 'CATEGORIA_INVALIDA',
  MARCA_VACIA: 'MARCA_VACIA',
  MODELO_VACIO: 'MODELO_VACIO',
  SBN_FORMATO: 'SBN_FORMATO',
  SBN_DUPLICADO_ARCHIVO: 'SBN_DUPLICADO_ARCHIVO',
  SBN_DUPLICADO_BD: 'SBN_DUPLICADO_BD',
  SERIE_DUPLICADA_ARCHIVO: 'SERIE_DUPLICADA_ARCHIVO',
  SERIE_DUPLICADA_BD: 'SERIE_DUPLICADA_BD',
  FECHA_INVALIDA: 'FECHA_INVALIDA'
} as const;

/** Espejo de `fn_normalizar_serie` (migración 003, RN-ACT-63): nulo si la serie no identifica al equipo. */
export function normalizeSerial(serie: string | null | undefined): string | null {
  if (serie === null || serie === undefined) return null;
  const sinSeparadores = serie.replace(/[\s/-]/g, '').toUpperCase();
  if (['', 'SN', 'NA', 'SINSERIE'].includes(sinSeparadores)) return null;
  return serie.replace(/[\s-]/g, '').toUpperCase();
}

/** Espejo de `upper(btrim(marca))` del índice `uq_activos_marca_serie`. */
export function brandSerialKey(marca: string, serieNormalizada: string): string {
  return `${marca.trim().toUpperCase()}\u0000${serieNormalizada}`;
}

function fechaValida(valor: string): boolean {
  if (!FECHA_FORMATO.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function error(fila: number, columna: string, codigo: string, mensaje: string): ImportRowErrorDto {
  return { fila, columna, codigo, mensaje };
}

/**
 * Revisa formato, obligatoriedad y duplicados dentro del archivo. `fila` cuenta la cabecera como 1,
 * así la primera fila de datos es la 2 (igual que el CSV que ve el usuario).
 */
export function validateImportRows(
  rows: readonly ImportRowInput[],
  categoriasValidas: ReadonlySet<string>
): ImportRowErrorDto[] {
  const errores: ImportRowErrorDto[] = [];
  const codigos = new Map<string, number>();
  const sbns = new Map<string, number>();
  const series = new Map<string, number>();

  rows.forEach((row, index) => {
    const fila = index + 2;
    const codigo = (row.codigoInstitucional ?? '').trim().toUpperCase();
    const categoria = (row.categoria ?? '').trim().toUpperCase();
    const marca = (row.marca ?? '').trim();
    const modelo = (row.modelo ?? '').trim();
    const sbn = (row.codigoPatrimonialSbn ?? '').trim();
    const fecha = (row.fechaAdquisicion ?? '').trim();

    if (!codigo) {
      errores.push(error(fila, 'codigoInstitucional', IMPORT_ERROR.CODIGO_VACIO, 'El código institucional es obligatorio.'));
    } else if (!CODIGO_FORMATO.test(codigo)) {
      errores.push(
        error(
          fila,
          'codigoInstitucional',
          IMPORT_ERROR.CODIGO_FORMATO,
          `El código «${codigo}» no es válido: usa 3 a 50 letras mayúsculas, números o guiones, sin espacios.`
        )
      );
    } else {
      const previa = codigos.get(codigo);
      if (previa !== undefined) {
        errores.push(
          error(fila, 'codigoInstitucional', IMPORT_ERROR.CODIGO_DUPLICADO_ARCHIVO, `El código «${codigo}» ya aparece en la fila ${previa}.`)
        );
      } else {
        codigos.set(codigo, fila);
      }
    }

    if (!categoria) {
      errores.push(error(fila, 'categoria', IMPORT_ERROR.CATEGORIA_VACIA, 'La categoría es obligatoria.'));
    } else if (!categoriasValidas.has(categoria)) {
      errores.push(
        error(fila, 'categoria', IMPORT_ERROR.CATEGORIA_INVALIDA, `La categoría «${categoria}» no existe o está inactiva.`)
      );
    }

    if (!marca) errores.push(error(fila, 'marca', IMPORT_ERROR.MARCA_VACIA, 'La marca es obligatoria.'));
    if (!modelo) errores.push(error(fila, 'modelo', IMPORT_ERROR.MODELO_VACIO, 'El modelo es obligatorio.'));

    if (sbn) {
      if (!SBN_FORMATO.test(sbn)) {
        errores.push(
          error(fila, 'codigoPatrimonialSbn', IMPORT_ERROR.SBN_FORMATO, 'El código patrimonial SBN debe tener exactamente 12 dígitos.')
        );
      } else {
        const previa = sbns.get(sbn);
        if (previa !== undefined) {
          errores.push(
            error(fila, 'codigoPatrimonialSbn', IMPORT_ERROR.SBN_DUPLICADO_ARCHIVO, `El código SBN «${sbn}» ya aparece en la fila ${previa}.`)
          );
        } else {
          sbns.set(sbn, fila);
        }
      }
    }

    const serie = normalizeSerial(row.numeroSerie);
    if (serie && marca) {
      const clave = brandSerialKey(marca, serie);
      const previa = series.get(clave);
      if (previa !== undefined) {
        errores.push(
          error(fila, 'numeroSerie', IMPORT_ERROR.SERIE_DUPLICADA_ARCHIVO, `La serie «${row.numeroSerie}» de la marca ${marca} ya aparece en la fila ${previa}.`)
        );
      } else {
        series.set(clave, fila);
      }
    }

    if (fecha && !fechaValida(fecha)) {
      errores.push(
        error(fila, 'fechaAdquisicion', IMPORT_ERROR.FECHA_INVALIDA, 'La fecha de adquisición debe tener el formato AAAA-MM-DD y ser una fecha real.')
      );
    }
  });

  return errores;
}

export interface ImportCollisions {
  codigos: ReadonlySet<string>;
  sbns: ReadonlySet<string>;
  /** Claves `brandSerialKey` ya registradas. */
  series: ReadonlySet<string>;
}

/** Convierte las colisiones con activos existentes en errores por fila. */
export function collisionErrors(rows: readonly ImportRowInput[], existing: ImportCollisions): ImportRowErrorDto[] {
  const errores: ImportRowErrorDto[] = [];
  rows.forEach((row, index) => {
    const fila = index + 2;
    const codigo = (row.codigoInstitucional ?? '').trim().toUpperCase();
    if (codigo && existing.codigos.has(codigo)) {
      errores.push(error(fila, 'codigoInstitucional', IMPORT_ERROR.CODIGO_DUPLICADO_BD, `El código «${codigo}» ya está registrado.`));
    }
    const sbn = (row.codigoPatrimonialSbn ?? '').trim();
    if (sbn && existing.sbns.has(sbn)) {
      errores.push(error(fila, 'codigoPatrimonialSbn', IMPORT_ERROR.SBN_DUPLICADO_BD, `El código SBN «${sbn}» ya está registrado.`));
    }
    const serie = normalizeSerial(row.numeroSerie);
    const marca = (row.marca ?? '').trim();
    if (serie && marca && existing.series.has(brandSerialKey(marca, serie))) {
      errores.push(
        error(fila, 'numeroSerie', IMPORT_ERROR.SERIE_DUPLICADA_BD, `La serie «${row.numeroSerie}» de la marca ${marca} ya está registrada.`)
      );
    }
  });
  return errores;
}
