/**
 * Adaptador HTTP de SCR-015 `/insumos` (R15) — Kardex PEPS (RF-078, MVP), RESPEL/RAEE
 * (RF-081, R2) y cadena de custodia de muestras (RF-086, R2).
 *
 * Endpoints reales (prefijo /api/v1):
 *   GET  /laboratorios                         → listarLaboratorios
 *   GET  /materiales/insumos?laboratorioId=    → listarInsumos (saldos PEPS por insumo)
 *   GET  /materiales/kardex?laboratorioId=     → listarKardex y lotes derivados de listarInsumos
 *   POST /materiales/kardex/movimiento         → registrarMovimiento (Idempotency-Key)
 *   GET  /sst/hojas-seguridad                  → listarHojasMsds
 * Diferidos (501 `FEATURE_DEFERRED`): residuos RESPEL/RAEE (RF-081, R2) y custodia (RF-086, R2).
 *
 * La API no expone un listado de lotes (`insumo_lotes`): los lotes se reconstruyen con el último
 * movimiento de kárdex de cada `lote_id` (máx. 100 movimientos recientes). Sin el código ni la
 * fecha de vencimiento del lote (la API no los devuelve), `lote_codigo` queda `''` y
 * `fecha_vencimiento` `null`; los lotes sin movimientos recientes no aparecen.
 */
import type { LaboratoryDto, SupplyDto } from '@sgl-unsch/contracts';
import { apiFetch, toQuery } from '@/shared/api/client';
import { AdapterError, deferredAdapterError, toAdapterError } from './adapter-core';
import {
  TIPOS_CON_MOTIVO,
  type CustodiaEventoDTO,
  type HojaSeguridadMsdsDTO,
  type InsumoConLotesDTO,
  type InsumoLoteDTO,
  type KardexFiltro,
  type KardexListadoDTO,
  type KardexMovimientoDTO,
  type LaboratorioInsumosDTO,
  type RegistrarCustodiaInput,
  type RegistrarMovimientoInput,
  type RegistrarMovimientoResultDTO,
  type RegistrarResiduoInput,
  type ResiduoRegistroDTO,
  type TipoMovimientoKardex
} from './supplies-kardex.types';

export interface SuppliesKardexAdapter {
  /** Laboratorios del ámbito del usuario. GET /api/v1/laboratorios (ámbito de la sesión). */
  listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioInsumosDTO[]>;
  /** Insumos con lotes y saldos. GET /api/v1/materiales/insumos?laboratorioId= */
  listarInsumos(laboratorioId: string, signal?: AbortSignal): Promise<InsumoConLotesDTO[]>;
  /** Movimientos append-only (más recientes primero). GET /api/v1/materiales/kardex?laboratorioId= */
  listarKardex(filtro: KardexFiltro, signal?: AbortSignal): Promise<KardexListadoDTO>;
  /**
   * Registra un movimiento (INGRESO | SALIDA | DEVOLUCION | AJUSTE | MERMA).
   * POST /api/v1/materiales/kardex/movimiento — header `Idempotency-Key`.
   */
  registrarMovimiento(input: RegistrarMovimientoInput, idempotencyKey: string, signal?: AbortSignal): Promise<RegistrarMovimientoResultDTO>;
  /** Hojas MSDS vigentes. GET /api/v1/sst/hojas-seguridad */
  listarHojasMsds(signal?: AbortSignal): Promise<HojaSeguridadMsdsDTO[]>;
  /** RF-081 (R2). */
  listarResiduos(laboratorioId: string, signal?: AbortSignal): Promise<ResiduoRegistroDTO[]>;
  /** RF-081 (R2). */
  registrarResiduo(input: RegistrarResiduoInput, idempotencyKey: string, signal?: AbortSignal): Promise<ResiduoRegistroDTO>;
  /** RF-086 (R2). */
  listarCustodias(laboratorioId: string, signal?: AbortSignal): Promise<CustodiaEventoDTO[]>;
  /** RF-086 (R2). */
  registrarCustodia(input: RegistrarCustodiaInput, idempotencyKey: string, signal?: AbortSignal): Promise<CustodiaEventoDTO>;
}

/** Límite fijo de `GET /materiales/kardex` en la API. */
const KARDEX_LIMITE = 100;

type Row = Record<string, unknown>;

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toAdapterError(error);
  }
}

function str(v: unknown): string {
  return v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v);
}

function strOrNull(v: unknown): string | null {
  const s = str(v);
  return s === '' ? null : s;
}

/** NUMERIC llega como string decimal desde PostgreSQL. */
function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0;
}

function toStringList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => (typeof x === 'string' ? x : str((x as Row)?.nombre ?? (x as Row)?.codigo ?? JSON.stringify(x))));
  if (typeof v === 'string' && v) return [v];
  return [];
}

/**
 * Fila de `GET /materiales/kardex` → DTO. La API no devuelve `insumo_id`, `lote_codigo`,
 * `unidad_medida` ni el nombre del usuario: `insumo_id`/`unidad_medida` se completan con el
 * catálogo de insumos si está disponible y el resto queda `''`. `sentido_ajuste` queda `null`.
 */
function mapMovimiento(row: Row, insumos: Map<string, SupplyDto>): KardexMovimientoDTO {
  const insumo = insumos.get(str(row.insumo_codigo));
  return {
    id: str(row.id),
    lote_id: str(row.lote_id),
    tipo_movimiento: str(row.tipo_movimiento) as TipoMovimientoKardex,
    cantidad: num(row.cantidad),
    saldo_resultante: num(row.saldo_resultante),
    referencia_sesion_id: strOrNull(row.referencia_sesion_id),
    motivo: strOrNull(row.motivo),
    usuario_id: str(row.usuario_id),
    registrado_en: str(row.registrado_en),
    lote_codigo: '',
    insumo_id: insumo?.id ?? '',
    insumo_codigo: str(row.insumo_codigo),
    insumo_nombre: str(row.insumo_nombre),
    unidad_medida: insumo?.unidadMedida ?? '',
    usuario_nombre: '',
    sentido_ajuste: null
  };
}

class SuppliesKardexHttpAdapter implements SuppliesKardexAdapter {
  /** `total_insumos` no lo devuelve `GET /laboratorios`: queda 0. */
  async listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioInsumosDTO[]> {
    return call(async () => {
      const res = await apiFetch<LaboratoryDto[]>('/laboratorios', { signal });
      return (res.data ?? [])
        .filter((l) => l.estaActivo !== false)
        .map((l) => ({ id: l.id, codigo_sala: l.codigoSala, nombre_lab: l.nombreLab, total_insumos: 0 }));
    });
  }

  private async insumosYKardex(laboratorioId: string, signal?: AbortSignal): Promise<{ insumos: SupplyDto[]; kardex: Row[] }> {
    const q = toQuery({ laboratorioId });
    const [insumos, kardex] = await Promise.all([
      apiFetch<SupplyDto[]>(`/materiales/insumos${q}`, { signal }),
      apiFetch<Row[]>(`/materiales/kardex${q}`, { signal })
    ]);
    return { insumos: insumos.data ?? [], kardex: kardex.data ?? [] };
  }

  async listarInsumos(laboratorioId: string, signal?: AbortSignal): Promise<InsumoConLotesDTO[]> {
    return call(async () => {
      const { insumos, kardex } = await this.insumosYKardex(laboratorioId, signal);
      const porCodigo = new Map(insumos.map((i) => [i.codigo, i]));
      // Movimientos ordenados del más reciente al más antiguo: el primero de cada lote da su saldo.
      const lotes = new Map<string, InsumoLoteDTO>();
      for (const m of kardex) {
        const loteId = str(m.lote_id);
        const insumo = porCodigo.get(str(m.insumo_codigo));
        if (!insumo || !loteId) continue;
        const previo = lotes.get(loteId);
        if (!previo) {
          lotes.set(loteId, {
            id: loteId,
            insumo_id: insumo.id,
            lote_codigo: '',
            fecha_vencimiento: null,
            saldo: num(m.saldo_resultante),
            version: 0,
            creado_en: str(m.registrado_en)
          });
        } else {
          previo.creado_en = str(m.registrado_en);
        }
      }
      return insumos.map((i) => ({
        id: i.id,
        laboratorio_id: i.laboratorioId,
        codigo: i.codigo,
        nombre: i.nombre,
        unidad_medida: i.unidadMedida,
        stock_minimo: num(i.stockMinimo),
        version: i.version,
        lotes: [...lotes.values()].filter((l) => l.insumo_id === i.id)
      }));
    });
  }

  /** La API no filtra por texto ni tipo: se filtra en el cliente; `truncado` si llegó al límite de 100. */
  async listarKardex(filtro: KardexFiltro, signal?: AbortSignal): Promise<KardexListadoDTO> {
    return call(async () => {
      const { insumos, kardex } = await this.insumosYKardex(filtro.laboratorio_id, signal);
      const porCodigo = new Map(insumos.map((i) => [i.codigo, i]));
      const texto = filtro.texto?.trim().toLowerCase() ?? '';
      const items = kardex
        .map((r) => mapMovimiento(r, porCodigo))
        .filter((m) => !filtro.tipo_movimiento || m.tipo_movimiento === filtro.tipo_movimiento)
        .filter(
          (m) =>
            !texto ||
            [m.insumo_codigo, m.insumo_nombre, m.motivo ?? ''].some((v) => v.toLowerCase().includes(texto))
        );
      return { items, total: items.length, truncado: kardex.length >= KARDEX_LIMITE, limite: KARDEX_LIMITE };
    });
  }

  /**
   * `POST /materiales/kardex/movimiento` `{ insumoId, tipoMovimiento, cantidad, loteCodigo?,
   * fechaVencimiento?, motivo? }`. La API descuenta AJUSTE/MERMA/SALIDA por PEPS y suma solo
   * INGRESO/DEVOLUCION identificando el lote por código: un AJUSTE de incremento o un ingreso a
   * un lote existente (cuyo código la API no expone) no tienen contrato → diferidos.
   * En la respuesta, `insumo_codigo`, `insumo_nombre`, `unidad_medida` y `lote_codigo` de un
   * lote existente quedan `''`, y `lote.version` 0.
   */
  async registrarMovimiento(
    input: RegistrarMovimientoInput,
    idempotencyKey: string,
    signal?: AbortSignal
  ): Promise<RegistrarMovimientoResultDTO> {
    if (input.tipo_movimiento === 'AJUSTE' && input.sentido_ajuste === 'INCREMENTO') {
      throw deferredAdapterError('RF-078', 'PENDIENTE_ESPECIFICACION', 'El ajuste de incremento de stock');
    }
    const sumaALote = input.tipo_movimiento === 'INGRESO' || input.tipo_movimiento === 'DEVOLUCION';
    if (sumaALote && !input.nuevo_lote) {
      throw deferredAdapterError('RF-078', 'PENDIENTE_ESPECIFICACION', 'El ingreso a un lote existente');
    }
    if (TIPOS_CON_MOTIVO.includes(input.tipo_movimiento) && !input.motivo?.trim()) {
      throw new AdapterError({ status: 422, code: 'UNPROCESSABLE', field: 'motivo', message: 'El motivo es obligatorio en AJUSTE y MERMA.' });
    }
    return call(async () => {
      const res = await apiFetch<Row>('/materiales/kardex/movimiento', {
        method: 'POST',
        body: JSON.stringify({
          insumoId: input.insumo_id,
          tipoMovimiento: input.tipo_movimiento,
          cantidad: input.cantidad,
          loteCodigo: input.nuevo_lote?.lote_codigo,
          fechaVencimiento: input.nuevo_lote?.fecha_vencimiento ?? null,
          motivo: input.motivo
        }),
        idempotencyKey,
        signal
      });
      const m = res.data ?? {};
      const movimiento: KardexMovimientoDTO = {
        ...mapMovimiento(m, new Map()),
        insumo_id: input.insumo_id
      };
      const lote: InsumoLoteDTO = {
        id: movimiento.lote_id,
        insumo_id: input.insumo_id,
        lote_codigo: input.nuevo_lote?.lote_codigo ?? '',
        fecha_vencimiento: input.nuevo_lote?.fecha_vencimiento ?? null,
        saldo: movimiento.saldo_resultante,
        version: 0,
        creado_en: movimiento.registrado_en
      };
      if (input.nuevo_lote) movimiento.lote_codigo = input.nuevo_lote.lote_codigo;
      return { movimiento, lote };
    });
  }

  async listarHojasMsds(signal?: AbortSignal): Promise<HojaSeguridadMsdsDTO[]> {
    return call(async () => {
      const res = await apiFetch<Row[]>('/sst/hojas-seguridad', { signal });
      return (res.data ?? []).map((h) => ({
        id: str(h.id),
        codigo_sustancia: str(h.codigo_sustancia),
        nombre_sustancia: str(h.nombre_sustancia),
        pictogramas_sga: toStringList(h.pictogramas_sga),
        epp_obligatorio: toStringList(h.epp_obligatorio),
        instrucciones_emergencia: str(h.instrucciones_emergencia),
        documento_url: str(h.documento_url),
        vigente: h.vigente !== false,
        version: Number(h.version ?? 0)
      }));
    });
  }

  async listarResiduos(laboratorioId: string, signal?: AbortSignal): Promise<ResiduoRegistroDTO[]> {
    return call(async () => {
      const res = await apiFetch<Row[]>('/gestion-ambiental/residuos', { signal });
      return (res.data ?? [])
        .filter((r) => !laboratorioId || String(r.laboratorio_id ?? '') === laboratorioId)
        .map((r) => ({
          id: str(r.id),
          laboratorio_id: str(r.laboratorio_id),
          tipo_residuo: (r.tipo_residuo === 'RAEE' ? 'RAEE' : 'RESPEL') as ResiduoRegistroDTO['tipo_residuo'],
          descripcion: str(r.descripcion),
          hoja_msds_id: null,
          hoja_msds_codigo: (r.manifiesto_codigo as string | null) ?? null,
          codigo_activo: null,
          cantidad: Number(r.cantidad_kg ?? 0),
          unidad_medida: 'kg',
          fecha_generacion: str(r.creado_en),
          observaciones: (r.operador_disposicion as string | null) ?? null,
          registrado_por: str(r.registrado_por_id),
          registrado_en: str(r.creado_en)
        }));
    });
  }

  async registrarResiduo(input: RegistrarResiduoInput, idempotencyKey: string, signal?: AbortSignal): Promise<ResiduoRegistroDTO> {
    return call(async () => {
      const res = await apiFetch<Row>('/gestion-ambiental/residuos/registro', {
        method: 'POST',
        body: JSON.stringify({
          laboratorioId: input.laboratorio_id,
          tipoResiduo: input.tipo_residuo,
          descripcion: input.descripcion,
          cantidadKg: Number(input.cantidad),
          manifiestoCodigo: input.hoja_msds_id ?? input.codigo_activo ?? undefined,
          operadorDisposicion: input.observaciones ?? undefined
        }),
        idempotencyKey,
        signal
      });
      const r = res.data;
      return {
        id: str(r.id),
        laboratorio_id: str(r.laboratorio_id),
        tipo_residuo: input.tipo_residuo,
        descripcion: str(r.descripcion),
        hoja_msds_id: input.hoja_msds_id,
        hoja_msds_codigo: null,
        codigo_activo: input.codigo_activo,
        cantidad: Number(r.cantidad_kg ?? input.cantidad),
        unidad_medida: input.unidad_medida,
        fecha_generacion: str(r.creado_en),
        observaciones: input.observaciones,
        registrado_por: str(r.registrado_por_id),
        registrado_en: str(r.creado_en)
      };
    });
  }

  async listarCustodias(laboratorioId: string, signal?: AbortSignal): Promise<CustodiaEventoDTO[]> {
    return call(async () => {
      const res = await apiFetch<Row[]>('/muestras/custodia', { signal });
      return (res.data ?? [])
        .filter((r) => !laboratorioId || String(r.laboratorio_id ?? '') === laboratorioId)
        .map((r) => ({
          id: str(r.id),
          laboratorio_id: str(r.laboratorio_id),
          codigo_muestra: str(r.codigo_muestra),
          tipo_evento: 'RECEPCION',
          entregado_por: '',
          recibido_por: str(r.custodio_actual_id),
          fecha_evento: str(r.creado_en),
          precinto: null,
          observaciones: str(r.descripcion) || null,
          registrado_en: str(r.creado_en)
        }));
    });
  }

  async registrarCustodia(input: RegistrarCustodiaInput, idempotencyKey: string, signal?: AbortSignal): Promise<CustodiaEventoDTO> {
    return call(async () => {
      const res = await apiFetch<Row>('/laboratorios/muestras/custodia', {
        method: 'POST',
        body: JSON.stringify({
          codigoMuestra: input.codigo_muestra,
          laboratorioId: input.laboratorio_id,
          descripcion: input.observaciones || `${input.tipo_evento}: ${input.entregado_por} -> ${input.recibido_por}`
        }),
        idempotencyKey,
        signal
      });
      const r = res.data;
      return {
        id: str(r.id),
        laboratorio_id: str(r.laboratorio_id),
        codigo_muestra: str(r.codigo_muestra),
        tipo_evento: input.tipo_evento,
        entregado_por: input.entregado_por,
        recibido_por: input.recibido_por,
        fecha_evento: input.fecha_evento,
        precinto: input.precinto,
        observaciones: input.observaciones,
        registrado_en: str(r.creado_en)
      };
    });
  }
}

export const suppliesKardexAdapter: SuppliesKardexAdapter = new SuppliesKardexHttpAdapter();
