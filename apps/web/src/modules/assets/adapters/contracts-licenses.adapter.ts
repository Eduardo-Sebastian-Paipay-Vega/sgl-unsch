/**
 * Adaptador HTTP de SCR-014 `/contratos-licencias` (RF-066, RF-067 · R2 ·
 * CU-ACT-66, CU-ACT-67 · roles ADMIN, TECNICO).
 *
 * Endpoints (`docs/arquitectura/routes-map.json`):
 *   GET  /api/v1/garantias                       (RF-066 · ADMIN, TECNICO · R2)
 *   POST /api/v1/activos/{id}/garantias          (RF-066 · ADMIN, TECNICO · R2)
 *   GET  /api/v1/software/licencias              (RF-067 · ADMIN, TECNICO · R2)
 *   POST /api/v1/software/licencias/{id}/asignar (RF-067 · ADMIN, TECNICO · R2)
 *   GET  /api/v1/activos                         (RF-016 · MVP)
 */
import type { AssetSummaryDto, LaboratoryDto, PaginatedResult } from '@sgl-unsch/contracts';
import { apiFetch } from '@/shared/api/client';
import {
  AdapterError,
  createIdempotencyKey,
  deferredAdapterError,
  toAdapterError
} from './adapter-core';
import type {
  ActivoElegibleDTO,
  ConteoVencimientosDTO,
  ContratoLicenciaDTO,
  GuardarContratoLicenciaInput,
  ListarContratosParams,
  PaginaContratosDTO,
  PestanaContratos,
  RangoVigencia,
  ResumenVencimientosDTO,
  TipoContratoLicencia
} from './contracts-licenses.types';

export interface ContractsLicensesAdapter {
  listar(params: ListarContratosParams, signal?: AbortSignal): Promise<PaginaContratosDTO>;
  obtenerResumen(signal?: AbortSignal): Promise<ResumenVencimientosDTO>;
  crear(input: GuardarContratoLicenciaInput, signal?: AbortSignal): Promise<ContratoLicenciaDTO>;
  actualizar(
    id: string,
    input: GuardarContratoLicenciaInput,
    version: number,
    signal?: AbortSignal
  ): Promise<ContratoLicenciaDTO>;
  listarActivosElegibles(signal?: AbortSignal): Promise<ActivoElegibleDTO[]>;
  asignarActivos(id: string, activoIds: string[], signal?: AbortSignal): Promise<ContratoLicenciaDTO>;
}

type Row = Record<string, unknown>;

const DAY_MS = 86_400_000;

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function parseIsoDate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y || 2026, ((m ?? 1) - 1), d ?? 1);
}

function diasRestantes(fechaVencimiento: string): number {
  return Math.round((parseIsoDate(fechaVencimiento).getTime() - startOfToday().getTime()) / DAY_MS);
}

export function rangoDeDias(dias: number): RangoVigencia {
  if (dias < 0) return 'VENCIDO';
  if (dias <= 30) return 'D30';
  if (dias <= 60) return 'D60';
  if (dias <= 90) return 'D90';
  return 'VIGENTE';
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function toIsoDateOnly(v: unknown, fallback = '2026-12-31'): string {
  if (!v) return fallback;
  const s = v instanceof Date ? v.toISOString() : String(v);
  return s.slice(0, 10);
}

function mapWarrantyRow(row: Row): ContratoLicenciaDTO {
  const cobertura = String(row.cobertura ?? 'GARANTIA').toUpperCase();
  const tipo: TipoContratoLicencia =
    cobertura.includes('SOPORTE') || cobertura.includes('CONTRATO') ? 'CONTRATO_SOPORTE' : 'GARANTIA';
  const fechaInicio = toIsoDateOnly(row.fecha_inicio ?? row.fechaInicio, '2026-01-01');
  const fechaVenc = toIsoDateOnly(row.fecha_fin ?? row.fechaFin, '2027-01-01');
  const dias = diasRestantes(fechaVenc);
  const activoId = row.activo_id ?? row.activoId;
  const asignados = typeof activoId === 'string' && activoId ? [activoId] : [];
  return {
    id: String(row.id ?? ''),
    tipo,
    nombre: String(row.numero_contrato ?? row.numeroContrato ?? ''),
    proveedor: String(row.proveedor ?? ''),
    cantidad_licencias: 1,
    activos_asignados_ids: asignados,
    asientos_usados: asignados.length,
    fecha_inicio: fechaInicio,
    fecha_vencimiento: fechaVenc,
    dias_restantes: dias,
    vigencia: rangoDeDias(dias),
    creado_en: String(row.creado_en ?? row.creadoEn ?? new Date().toISOString()),
    version: Number(row.version ?? 1)
  };
}

function mapLicenseRow(row: Row): ContratoLicenciaDTO {
  const fechaInicio = toIsoDateOnly(row.creado_en ?? row.creadoEn, new Date().toISOString().slice(0, 10));
  const fechaVenc = toIsoDateOnly(row.fecha_expiracion ?? row.fechaExpiracion, '2099-12-31');
  const dias = diasRestantes(fechaVenc);
  return {
    id: String(row.id ?? ''),
    tipo: 'LICENCIA_SOFTWARE',
    nombre: String(row.nombre_software ?? row.nombreSoftware ?? ''),
    proveedor: String(row.proveedor ?? ''),
    cantidad_licencias: Number(row.cupos_totales ?? row.cuposTotales ?? 1) || 1,
    activos_asignados_ids: [],
    asientos_usados: Number(row.cupos_asignados ?? row.cuposAsignados ?? 0) || 0,
    fecha_inicio: fechaInicio,
    fecha_vencimiento: fechaVenc,
    dias_restantes: dias,
    vigencia: rangoDeDias(dias),
    creado_en: String(row.creado_en ?? row.creadoEn ?? new Date().toISOString()),
    version: Number(row.version ?? 1) || 1
  };
}

function validarInput(input: GuardarContratoLicenciaInput): void {
  const nombre = input.nombre.trim();
  const proveedor = input.proveedor.trim();
  if (nombre.length < 2 || nombre.length > 100) {
    throw new AdapterError({ status: 422, code: 'UNPROCESSABLE', field: 'nombre', message: 'El nombre debe tener entre 2 y 100 caracteres.' });
  }
  if (proveedor.length < 2 || proveedor.length > 100) {
    throw new AdapterError({ status: 422, code: 'UNPROCESSABLE', field: 'proveedor', message: 'El proveedor debe tener entre 2 y 100 caracteres.' });
  }
  if (!Number.isInteger(input.cantidad_licencias) || input.cantidad_licencias <= 0) {
    throw new AdapterError({ status: 422, code: 'UNPROCESSABLE', field: 'cantidad_licencias', message: 'La cantidad debe ser un entero mayor que 0.' });
  }
  if (parseIsoDate(input.fecha_vencimiento) <= parseIsoDate(input.fecha_inicio)) {
    throw new AdapterError({ status: 422, code: 'UNPROCESSABLE', field: 'fecha_vencimiento', message: 'La fecha de vencimiento debe ser posterior a la fecha de inicio.' });
  }
}

function summarize(rows: ContratoLicenciaDTO[]): ConteoVencimientosDTO {
  const c: ConteoVencimientosDTO = { vencidos: 0, d30: 0, d60: 0, d90: 0, total: rows.length };
  for (const r of rows) {
    if (r.vigencia === 'VENCIDO') c.vencidos += 1;
    else if (r.vigencia === 'D30') c.d30 += 1;
    else if (r.vigencia === 'D60') c.d60 += 1;
    else if (r.vigencia === 'D90') c.d90 += 1;
  }
  return c;
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw toAdapterError(err);
  }
}

class ContractsLicensesHttpAdapter implements ContractsLicensesAdapter {
  async listar(params: ListarContratosParams, signal?: AbortSignal): Promise<PaginaContratosDTO> {
    return call(async () => {
      const page = Math.max(0, params.page);
      const pageSize = Math.min(Math.max(1, params.page_size), 100);
      const endpoint = params.pestana === 'licencias' ? '/software/licencias' : '/garantias';
      const res = await apiFetch<Row[]>(endpoint, { signal });
      const mapped = (Array.isArray(res.data) ? res.data : []).map((r) =>
        params.pestana === 'licencias' ? mapLicenseRow(r) : mapWarrantyRow(r)
      );
      const q = normalize(params.q ?? '');
      const filtered = mapped
        .filter((r) => (params.tipo ? r.tipo === params.tipo : true))
        .filter((r) => (params.vigencia ? r.vigencia === params.vigencia : true))
        .filter((r) => (q ? normalize(`${r.nombre} ${r.proveedor}`).includes(q) : true))
        .sort((a, b) => a.dias_restantes - b.dias_restantes);

      return {
        items: filtered.slice(page * pageSize, page * pageSize + pageSize),
        total: filtered.length,
        page,
        page_size: pageSize
      };
    });
  }

  async obtenerResumen(signal?: AbortSignal): Promise<ResumenVencimientosDTO> {
    return call(async () => {
      const [warrantiesRes, licensesRes] = await Promise.all([
        apiFetch<Row[]>('/garantias', { signal }),
        apiFetch<Row[]>('/software/licencias', { signal })
      ]);
      const contratos = (Array.isArray(warrantiesRes.data) ? warrantiesRes.data : []).map(mapWarrantyRow);
      const licencias = (Array.isArray(licensesRes.data) ? licensesRes.data : []).map(mapLicenseRow);
      return {
        contratos: summarize(contratos),
        licencias: summarize(licencias),
        calculado_en: new Date().toISOString()
      };
    });
  }

  async crear(input: GuardarContratoLicenciaInput, signal?: AbortSignal): Promise<ContratoLicenciaDTO> {
    validarInput(input);
    if (input.tipo === 'LICENCIA_SOFTWARE') {
      throw deferredAdapterError('RF-067', 'PENDIENTE_ESPECIFICACION', 'El alta directa de paquetes de licencias');
    }
    return call(async () => {
      const elegibles = await this.listarActivosElegibles(signal);
      if (elegibles.length === 0) {
        throw new AdapterError({
          status: 422,
          code: 'UNPROCESSABLE',
          message: 'No existen activos elegibles para asociar la garantía o contrato.'
        });
      }
      const res = await apiFetch<Row>(`/activos/${encodeURIComponent(elegibles[0].id)}/garantias`, {
        method: 'POST',
        body: JSON.stringify({
          proveedor: input.proveedor.trim(),
          numeroContrato: input.nombre.trim(),
          fechaInicio: input.fecha_inicio,
          fechaFin: input.fecha_vencimiento,
          cobertura: input.tipo
        }),
        idempotencyKey: createIdempotencyKey(),
        signal
      });
      return mapWarrantyRow((res.data ?? {}) as Row);
    });
  }

  async actualizar(
    _id: string,
    _input: GuardarContratoLicenciaInput,
    _version: number,
    _signal?: AbortSignal
  ): Promise<ContratoLicenciaDTO> {
    throw deferredAdapterError('RF-066', 'PENDIENTE_ESPECIFICACION', 'La edición de contratos y licencias');
  }

  async listarActivosElegibles(signal?: AbortSignal): Promise<ActivoElegibleDTO[]> {
    return call(async () => {
      const [assetsRes, labsRes] = await Promise.all([
        apiFetch<PaginatedResult<AssetSummaryDto>>('/activos?page=1&pageSize=100', { signal }),
        apiFetch<LaboratoryDto[]>('/laboratorios', { signal })
      ]);
      const labCodeById = new Map((labsRes.data ?? []).map((l) => [l.id, l.codigoSala]));
      return (assetsRes.data?.items ?? [])
        .filter((a) => a.situacionPatrimonial !== 'DE_BAJA')
        .map((a) => ({
          id: a.id,
          codigo_institucional: a.codigoInstitucional,
          categoria: a.categoria,
          marca: a.marca,
          modelo: a.modelo,
          laboratorio_codigo_sala: labCodeById.get(a.laboratorioId) ?? '',
          situacion_patrimonial: a.situacionPatrimonial as ActivoElegibleDTO['situacion_patrimonial']
        }));
    });
  }

  async asignarActivos(id: string, activoIds: string[], signal?: AbortSignal): Promise<ContratoLicenciaDTO> {
    const unique = Array.from(new Set(activoIds));
    return call(async () => {
      const licRes = await apiFetch<Row[]>('/software/licencias', { signal });
      const lic = (Array.isArray(licRes.data) ? licRes.data : []).find((r) => String(r.id) === id);
      if (lic) {
        for (const activoId of unique) {
          await apiFetch(`/software/licencias/${encodeURIComponent(id)}/asignar`, {
            method: 'POST',
            body: JSON.stringify({ activoId }),
            signal
          });
        }
        const dto = mapLicenseRow(lic);
        return {
          ...dto,
          activos_asignados_ids: unique,
          asientos_usados: dto.asientos_usados + unique.length
        };
      }

      const garRes = await apiFetch<Row[]>('/garantias', { signal });
      const gar = (Array.isArray(garRes.data) ? garRes.data : []).find((r) => String(r.id) === id);
      if (!gar) {
        throw new AdapterError({ status: 404, code: 'ASSET_NOT_FOUND', message: 'El registro ya no existe.' });
      }
      const mapped = mapWarrantyRow(gar);
      for (const activoId of unique) {
        await apiFetch(`/activos/${encodeURIComponent(activoId)}/garantias`, {
          method: 'POST',
          body: JSON.stringify({
            proveedor: mapped.proveedor,
            numeroContrato: mapped.nombre,
            fechaInicio: mapped.fecha_inicio,
            fechaFin: mapped.fecha_vencimiento,
            cobertura: mapped.tipo
          }),
          signal
        });
      }
      return {
        ...mapped,
        activos_asignados_ids: unique,
        asientos_usados: unique.length
      };
    });
  }
}

export const contractsLicensesAdapter: ContractsLicensesAdapter = new ContractsLicensesHttpAdapter();
export type { PestanaContratos };
