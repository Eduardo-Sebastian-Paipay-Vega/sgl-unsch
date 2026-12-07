/**
 * Reglas puras de SCR-015 (RF-078): PEPS, alertas de stock y vencimiento.
 * Sin dependencias de fixtures ni de React (se prueban de forma aislada).
 */
import type {
  InsumoConLotesDTO,
  InsumoLoteDTO,
  SentidoAjuste,
  TipoMovimientoKardex
} from '../adapters/supplies-kardex.types';

/** Ventana de alerta de vencimiento (días). */
export const DIAS_POR_VENCER = 30;

export type EstadoVencimiento = 'VENCIDO' | 'POR_VENCER' | 'VIGENTE' | 'SIN_VENCIMIENTO';

const DAY = 86_400_000;

function startOfToday(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** Días hasta el vencimiento (negativo si ya venció). `null` si el lote no vence. */
export function diasParaVencer(fecha: string | null, now = new Date()): number | null {
  if (!fecha) return null;
  const [y, m, d] = fecha.split('-').map(Number);
  const venc = new Date(y, (m ?? 1) - 1, d ?? 1).getTime();
  return Math.round((venc - startOfToday(now)) / DAY);
}

export function clasificarVencimiento(fecha: string | null, now = new Date()): EstadoVencimiento {
  const dias = diasParaVencer(fecha, now);
  if (dias === null) return 'SIN_VENCIMIENTO';
  if (dias < 0) return 'VENCIDO';
  if (dias <= DIAS_POR_VENCER) return 'POR_VENCER';
  return 'VIGENTE';
}

/**
 * Orden PEPS (RN-MAT-01, idx_lotes_peps): fecha_vencimiento ASC NULLS LAST;
 * desempate por fecha de creación del lote y luego por código.
 */
export function ordenarPeps(lotes: readonly InsumoLoteDTO[]): InsumoLoteDTO[] {
  return [...lotes].sort((a, b) => {
    if (a.fecha_vencimiento !== b.fecha_vencimiento) {
      if (a.fecha_vencimiento === null) return 1;
      if (b.fecha_vencimiento === null) return -1;
      return a.fecha_vencimiento.localeCompare(b.fecha_vencimiento);
    }
    return a.creado_en.localeCompare(b.creado_en) || a.lote_codigo.localeCompare(b.lote_codigo);
  });
}

/** Lote PEPS sugerido: el primero en orden PEPS con saldo > 0. */
export function sugerirLotePeps(lotes: readonly InsumoLoteDTO[]): InsumoLoteDTO | null {
  return ordenarPeps(lotes).find((l) => l.saldo > 0) ?? null;
}

export function saldoTotal(insumo: InsumoConLotesDTO): number {
  return Math.round(insumo.lotes.reduce((acc, l) => acc + l.saldo, 0) * 1000) / 1000;
}

/** Alerta de reposición: saldo total < stock_minimo. */
export function esBajoStock(insumo: InsumoConLotesDTO): boolean {
  return saldoTotal(insumo) < insumo.stock_minimo;
}

export function faltanteStock(insumo: InsumoConLotesDTO): number {
  return Math.max(0, Math.round((insumo.stock_minimo - saldoTotal(insumo)) * 1000) / 1000);
}

/** Peor estado de vencimiento entre los lotes con saldo. */
export function estadoVencimientoInsumo(insumo: InsumoConLotesDTO, now = new Date()): EstadoVencimiento | null {
  const estados = insumo.lotes.filter((l) => l.saldo > 0).map((l) => clasificarVencimiento(l.fecha_vencimiento, now));
  if (estados.includes('VENCIDO')) return 'VENCIDO';
  if (estados.includes('POR_VENCER')) return 'POR_VENCER';
  return estados.length ? 'VIGENTE' : null;
}

export interface ResumenAlertas {
  bajoStock: InsumoConLotesDTO[];
  lotesPorVencer: number;
  lotesVencidos: number;
}

export function resumirAlertas(insumos: readonly InsumoConLotesDTO[], now = new Date()): ResumenAlertas {
  let porVencer = 0;
  let vencidos = 0;
  for (const i of insumos) {
    for (const l of i.lotes) {
      if (l.saldo <= 0) continue;
      const e = clasificarVencimiento(l.fecha_vencimiento, now);
      if (e === 'POR_VENCER') porVencer++;
      else if (e === 'VENCIDO') vencidos++;
    }
  }
  return { bajoStock: insumos.filter(esBajoStock), lotesPorVencer: porVencer, lotesVencidos: vencidos };
}

/** ¿El movimiento descuenta saldo del lote? */
export function restaSaldo(tipo: TipoMovimientoKardex | null, sentido: SentidoAjuste | null): boolean {
  return tipo === 'SALIDA' || tipo === 'MERMA' || (tipo === 'AJUSTE' && sentido === 'DISMINUCION');
}

/** Tipos que consumen lotes según PEPS (sugerencia automática). */
export function usaPeps(tipo: TipoMovimientoKardex | null): boolean {
  return tipo === 'SALIDA' || tipo === 'MERMA';
}
