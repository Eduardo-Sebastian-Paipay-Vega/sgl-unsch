/**
 * Adaptador HTTP de SCR-037 `/inventario-movil` (RF-065 · CU-INV-65 · R2).
 * La persistencia local offline vive en `offline-db.ts` (IndexedDB).
 */
import type { LaboratoryDto } from '@sgl-unsch/contracts';
import { apiFetch } from '@/shared/api/client';
import { AdapterError, toAdapterError } from './adapter-core';
import type {
  LaboratorioTerminalDTO,
  OfflinePackAssetDTO,
  OfflinePackDTO,
  SincronizarLoteInput,
  SincronizarLoteResultDTO
} from './mobile-inventory.types';

export interface MobileInventoryAdapter {
  /** Salas del ámbito del usuario. GET /api/v1/laboratorios (ámbito JWT). */
  listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioTerminalDTO[]>;
  /** Paquete local de la sala. GET /api/v1/inventario/paquete-offline/:labId */
  descargarPaqueteOffline(laboratorioId: string, signal?: AbortSignal): Promise<OfflinePackDTO>;
  /**
   * Envía un lote (≤ SYNC_BATCH_SIZE lecturas).
   * POST /api/v1/inventario/sincronizar-lote-offline — `Idempotency-Key: <uuid del lote>`.
   */
  sincronizarLote(input: SincronizarLoteInput, idempotencyKey: string, signal?: AbortSignal): Promise<SincronizarLoteResultDTO>;
}

/** Tamaño máximo de lote por petición (413 si se excede). */
export const SYNC_BATCH_SIZE = 50;

type Row = Record<string, unknown>;

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toAdapterError(error);
  }
}

function mapOfflineAsset(row: Row, fallbackLabCode = ''): OfflinePackAssetDTO {
  return {
    codigo_institucional: String(row.codigo_institucional ?? row.codigoInstitucional ?? ''),
    token_publico_qr: String(row.token_publico_qr ?? row.tokenPublicoQr ?? ''),
    categoria: String(row.categoria ?? ''),
    marca: String(row.marca ?? ''),
    modelo: String(row.modelo ?? ''),
    laboratorio_id: String(row.laboratorio_id ?? row.laboratorioId ?? ''),
    codigo_sala: String(row.codigo_sala ?? row.codigoSala ?? fallbackLabCode)
  };
}

class MobileInventoryHttpAdapter implements MobileInventoryAdapter {
  async listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioTerminalDTO[]> {
    return call(async () => {
      const res = await apiFetch<LaboratoryDto[]>('/laboratorios', { signal });
      return (res.data ?? [])
        .filter((l) => l.estaActivo !== false)
        .map((l) => ({
          id: l.id,
          codigo_sala: l.codigoSala,
          nombre_lab: l.nombreLab,
          pabellon: l.pabellon ?? ''
        }));
    });
  }

  async descargarPaqueteOffline(laboratorioId: string, signal?: AbortSignal): Promise<OfflinePackDTO> {
    return call(async () => {
      const res = await apiFetch<{ laboratorio: Row; activos: Row[]; generadoEn?: string }>(
        `/inventario/paquete-offline/${encodeURIComponent(laboratorioId)}`,
        { signal }
      );
      const data = res.data;
      const labCode = String(data.laboratorio?.codigo_sala ?? data.laboratorio?.codigoSala ?? '');
      return {
        laboratorio_id: laboratorioId,
        generado_en: data.generadoEn ?? new Date().toISOString(),
        activos: (data.activos ?? []).map((a) => mapOfflineAsset(a, labCode)),
        indice_otras_salas: []
      };
    });
  }

  async sincronizarLote(input: SincronizarLoteInput, idempotencyKey: string, signal?: AbortSignal): Promise<SincronizarLoteResultDTO> {
    if (input.lecturas.length > SYNC_BATCH_SIZE) {
      throw new AdapterError({ status: 413, code: 'PAYLOAD_TOO_LARGE', message: `Máximo ${SYNC_BATCH_SIZE} lecturas por lote.` });
    }
    return call(async () => {
      const res = await apiFetch<{
        jornadaId?: string;
        aceptadas?: string[];
        duplicadas?: string[];
        sincronizado_en?: string;
      }>('/inventario/sincronizar-lote-offline', {
        method: 'POST',
        body: JSON.stringify({
          jornadaId: input.jornada_id,
          lecturas: input.lecturas
        }),
        idempotencyKey,
        signal
      });
      return {
        aceptadas: res.data.aceptadas ?? input.lecturas.map((l) => l.idempotency_key),
        duplicadas: res.data.duplicadas ?? [],
        conciliacion_id: res.data.jornadaId ?? input.jornada_id,
        procesado_en: res.data.sincronizado_en ?? new Date().toISOString()
      };
    });
  }
}

export const mobileInventoryAdapter: MobileInventoryAdapter = new MobileInventoryHttpAdapter();
