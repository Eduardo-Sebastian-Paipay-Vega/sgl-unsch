import { BadRequestException, PreconditionFailedException } from '@nestjs/common';

/**
 * Extrae el entero de versión desde la cabecera `If-Match` (ej. `"3"`, `W/"3"` o `3`).
 * Si `required` es true y no se envía, lanza 400; si el formato es inválido, lanza 412.
 */
export function parseIfMatchVersion(ifMatchHeader: string | undefined, required = true): number | undefined {
  if (!ifMatchHeader || ifMatchHeader.trim() === '') {
    if (required) {
      throw new BadRequestException({
        code: 'MISSING_IF_MATCH',
        message: 'La cabecera If-Match con la versión del recurso es obligatoria (RF-039)'
      });
    }
    return undefined;
  }

  const normalized = ifMatchHeader.trim().replace(/^W\//i, '').replace(/^"|"$/g, '');
  if (!/^\d+$/.test(normalized)) {
    throw new PreconditionFailedException({
      code: 'INVALID_IF_MATCH',
      message: 'El valor de If-Match no corresponde a una versión entera válida'
    });
  }
  const version = Number.parseInt(normalized, 10);
  if (!Number.isSafeInteger(version) || version < 1) {
    throw new PreconditionFailedException({
      code: 'INVALID_IF_MATCH',
      message: 'El valor de If-Match es inválido'
    });
  }
  return version;
}

export function formatEtag(version: number): string {
  return `"${version}"`;
}

/**
 * Como `parseIfMatchVersion`, pero admite 0: recursos cuyo contador de revisión empieza en 0 (manifiesto de imágenes
 * del portal). Sin cabecera lanza 400; con un valor que no es un entero ≥ 0, 412.
 */
export function parseIfMatchRevision(ifMatchHeader: string | undefined): number {
  if (!ifMatchHeader || ifMatchHeader.trim() === '') {
    throw new BadRequestException({
      code: 'MISSING_IF_MATCH',
      message: 'La cabecera If-Match con la revisión vigente es obligatoria'
    });
  }
  const normalized = ifMatchHeader.trim().replace(/^W\//i, '').replace(/^"|"$/g, '');
  const revision = /^\d{1,9}$/.test(normalized) ? Number.parseInt(normalized, 10) : Number.NaN;
  if (!Number.isSafeInteger(revision)) {
    throw new PreconditionFailedException({
      code: 'INVALID_IF_MATCH',
      message: 'El valor de If-Match no corresponde a una revisión entera válida'
    });
  }
  return revision;
}
