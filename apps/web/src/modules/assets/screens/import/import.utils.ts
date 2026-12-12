/**
 * SCR-011 · `/activos/importar` · RF-041 — utilidades locales del wizard.
 *  - `validarArchivoImportacion`: formato (.xlsx/.csv por extensión y MIME) y peso ≤ 15 MB
 *    antes de enviar nada al servidor (CMP-002).
 *  - `erroresACsv`: reporte de errores de prevalidación generado en cliente (CMP-004).
 *  - `formatMmSs`: cuenta regresiva de vigencia del lote (CMP-003, RN-ACT-58).
 */
import type { ErrorFilaDTO, FilaPrevalidadaDTO } from '../../adapters/assets.adapter';
import { formatBytes } from '../../lib/files';

export const MAX_IMPORT_BYTES = 15 * 1024 * 1024;
export const ACCEPT_IMPORT = '.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const MIME_POR_EXTENSION: Record<'xlsx' | 'csv', string[]> = {
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/octet-stream', ''],
  // Windows suele reportar los CSV como `application/vnd.ms-excel`; algunos navegadores, vacío.
  csv: ['text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel', 'text/x-csv', '']
};

export function validarArchivoImportacion(file: File): string | null {
  const ext = file.name.toLowerCase().split('.').pop();
  if (ext !== 'xlsx' && ext !== 'csv') {
    return `Formato no admitido (.${ext ?? '?'}): usa la plantilla oficial en .xlsx o .csv (UTF-8).`;
  }
  if (!MIME_POR_EXTENSION[ext].includes(file.type)) {
    return `El tipo del archivo (${file.type}) no corresponde a un .${ext} válido.`;
  }
  if (file.size === 0) return 'El archivo está vacío.';
  if (file.size > MAX_IMPORT_BYTES) {
    return `El archivo pesa ${formatBytes(file.size)} y supera el máximo de 15 MB.`;
  }
  return null;
}

function csvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function erroresACsv(errores: ErrorFilaDTO[], filas: FilaPrevalidadaDTO[]): Blob {
  const porFila = new Map(filas.map((f) => [f.fila, f]));
  const lines = [
    ['fila', 'codigo_institucional', 'columna', 'mensaje'].join(','),
    ...errores.map((e) =>
      [e.fila, porFila.get(e.fila)?.codigo_institucional ?? '', e.columna, e.mensaje].map(csvCell).join(',')
    )
  ];
  return new Blob([String.fromCharCode(0xfeff), lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

export function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface ImportErrorInfo {
  status: number;
  message: string;
  traceId?: string;
  /** Código de negocio de la API (por ejemplo `LOTE_EXPIRADO`). */
  code?: string;
}
