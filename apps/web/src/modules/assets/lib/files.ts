/**
 * Utilidades de archivo en cliente: huella SHA-256 con progreso real de lectura
 * (RF-041) y descarga de Blobs.
 */

const CHUNK = 1024 * 1024; // 1 MiB

/**
 * Lee el archivo por bloques (progreso real de bytes leídos, 0–95 %) y calcula
 * el SHA-256 con Web Crypto (95–100 %). Devuelve el hash en hexadecimal (64 caracteres).
 */
export async function sha256File(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<string> {
  const buffer = new Uint8Array(file.size);
  let offset = 0;
  onProgress?.(0);
  while (offset < file.size) {
    if (signal?.aborted) throw new DOMException('Abortado', 'AbortError');
    const slice = file.slice(offset, Math.min(offset + CHUNK, file.size));
    const chunk = new Uint8Array(await slice.arrayBuffer());
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
    onProgress?.(Math.round((offset / file.size) * 95));
    // Cede el hilo para que la ProgressBar se repinte en archivos grandes.
    await new Promise((r) => setTimeout(r, 0));
  }
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  onProgress?.(100);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium' });
const dateTimeFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
const moneyFmt = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateFmt.format(d);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateTimeFmt.format(d);
}

export function formatMoney(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : moneyFmt.format(value);
}
