/**
 * Adaptador DTO tipado para:
 *   - SCR-020 (`/sst`, R21): RF-080 (MSDS + verificación EPP), RF-082 (dispositivos e inspecciones SST)
 *   - SCR-021 (`/prestamos-instrumental`, R22): RF-084 (préstamo de kits con checklist y firma táctil)
 *
 * Endpoints reales (`apps/api/src/modules/support/presentation/sst-kits.controller.ts`):
 *   - GET   /api/v1/sst/hojas-seguridad
 *   - GET   /api/v1/sst/verificaciones-epp
 *   - POST  /api/v1/sst/verificaciones-epp
 *   - GET   /api/v1/sst/dispositivos-emergencia
 *   - POST  /api/v1/sst/inspecciones-dispositivos
 *   - GET   /api/v1/prestamos/kits
 *   - POST  /api/v1/prestamos/kits/despacho-checklist
 *   - PATCH /api/v1/prestamos/kits/:id/devolucion      (If-Match)
 *
 * Varias respuestas son filas de BD (snake_case); se leen con `readField`.
 */

import type { LoanKitDto } from '@sgl-unsch/contracts';
import { apiFetch, toQuery } from '@/shared/api/client';
import {
  type LabRef,
  type SupportRole,
  SupportAdapterError,
  createIdempotencyKey,
  fetchLabIndex,
  readField,
  readNumber,
  readOptionalString,
  readString,
  resolveUserName,
  supportCall
} from './support-core';

/* ============================== SCR-020: SST ============================== */

export type SgaCodigo = 'GHS02' | 'GHS05' | 'GHS06' | 'GHS07' | 'GHS08' | 'GHS09';

export interface SgaPictogramaDTO {
  codigo: SgaCodigo;
  etiqueta: string;
  descripcionRiesgo: string;
}

export interface HojaMsdsDTO {
  id: string;
  codigoSustancia: string;
  nombreSustancia: string;
  formulaQuimica: string;
  pictogramasSga: SgaPictogramaDTO[];
  eppObligatorio: string[];
  instruccionesEmergencia: string;
  documentoUrl: string;
  vigente: boolean;
  version: number;
}

export interface VerificacionEppDTO {
  id: string;
  laboratorioId: string;
  laboratorioCodigo: string;
  laboratorioNombre: string;
  sesionReferencia: string;
  responsableId: string;
  responsableNombre: string;
  eppExigido: string[];
  conformidadTotal: boolean;
  observaciones?: string;
  registradoEn: string;
}

export type TipoDispositivoSst =
  | 'EXTINTOR'
  | 'DUCHA_EMERGENCIA'
  | 'LAVAOJOS'
  | 'BOTIQUIN'
  | 'DETECTOR_HUMO'
  | 'ALARMA';

export type EstadoOperativoSst = 'VIGENTE' | 'OBSERVADO' | 'VENCIDO';

export interface DispositivoSstDTO {
  id: string;
  laboratorioId: string;
  laboratorioCodigo: string;
  laboratorioNombre: string;
  codigoDispositivo: string;
  tipoDispositivo: TipoDispositivoSst;
  ubicacionDetalle: string;
  fechaVencimientoCarga?: string;
  estadoOperativo: EstadoOperativoSst;
  ultimaInspeccionEn?: string;
  version: number;
}

export interface RegistrarVerificacionEppPayload {
  laboratorioId: string;
  sesionReferencia: string;
  eppExigido: string[];
  conformidadTotal: boolean;
  observaciones?: string;
}

export interface RegistrarInspeccionSstPayload {
  dispositivoId: string;
  checklistResultado: Array<{ item: string; conforme: boolean }>;
  resultado: 'CONFORME' | 'NO_CONFORME';
  observaciones?: string;
  version: number;
}

export const EPP_CATALOGO: string[] = [
  'Mandil / Bata de laboratorio ignífuga',
  'Lentes de seguridad sellados antisalpicaduras',
  'Guantes de nitrilo / neopreno',
  'Mascarilla con filtro para vapores ácidos',
  'Calzado cerrado de seguridad'
];

/* ============================== SCR-021: Préstamos de Kits ============================== */

export type PrestamoKitEstado = 'ABIERTO' | 'DEVUELTO' | 'DEVUELTO_CON_OBSERVACION';

export interface KitPlantillaDTO {
  id: string;
  nombre: string;
  laboratorioId: string;
  items: string[];
}

export interface KitChecklistItemDTO {
  nombre: string;
  entregado: boolean;
}

export interface PrestamoKitDTO {
  id: string;
  codigoPrestamo: string;
  laboratorioId: string;
  laboratorioCodigo: string;
  laboratorioNombre: string;
  responsableEntregaId: string;
  responsableEntregaNombre: string;
  receptorIdentificacion: string;
  receptorNombre: string;
  kitNombre: string;
  itemsChecklist: KitChecklistItemDTO[];
  trazoAceptacionHash: string;
  estado: PrestamoKitEstado;
  entregadoEn: string;
  devueltoEn?: string;
  observacionesDevolucion?: string;
  version: number;
}

export interface DespacharKitPayload {
  laboratorioId: string;
  receptorIdentificacion: string;
  receptorNombre: string;
  kitNombre: string;
  itemsChecklist: KitChecklistItemDTO[];
  /** Huella SHA-256 calculada en el cliente (validación local de la firma). */
  trazoAceptacionHash: string;
  /**
   * Trazo de la firma en base64 (sin prefijo `data:`), que exige `DispatchKitLoanBodyDto`;
   * el servidor calcula y guarda su SHA-256. Obligatorio para despachar contra la API.
   */
  trazoAceptacionBase64?: string;
  idempotencyKey?: string;
}

export interface DevolverKitPayload {
  estado: 'DEVUELTO' | 'DEVUELTO_CON_OBSERVACION';
  observacionesDevolucion?: string;
  version: number;
}

export const KIT_PLANTILLAS: KitPlantillaDTO[] = [
  {
    id: 'kit-redes',
    nombre: 'Kit de Cableado Estructurado y Certificación',
    laboratorioId: 'lab-sis-01',
    items: [
      'Crimpadora RJ45/RJ11 profesional',
      'Tester probador de continuidad LAN',
      'Pelacables coaxial/UTP',
      '2 conectores RJ45 Cat6 de práctica'
    ]
  },
  {
    id: 'kit-electro',
    nombre: 'Kit de Medición Eléctrica y Electrónica',
    laboratorioId: 'lab-red-02',
    items: [
      'Multímetro digital Fluke 115',
      'Juego de puntas de prueba rojo/negro',
      'Pinza amperimétrica AC/DC',
      'Estuche rígido de transporte'
    ]
  },
  {
    id: 'kit-quimica',
    nombre: 'Kit de Material Volumétrico de Precisión',
    laboratorioId: 'lab-qui-01',
    items: [
      'Probeta graduada clase A 100 mL',
      'Pipeta graduada 10 mL + propipeta',
      '2 matraces Erlenmeyer 250 mL',
      'Espátula metálica inoxidable'
    ]
  }
];

/* ============================== Mapeo API → DTO de pantalla ============================== */

type Row = Record<string, unknown>;

/** Lista JSON de la API como textos (acepta `["…"]` o `[{ nombre | etiqueta | item }]`). */
function toStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === 'string' ? v : readString(v, 'nombre', 'etiqueta', 'item', 'descripcion')))
    .filter(Boolean);
}

const SGA_CODES: readonly SgaCodigo[] = ['GHS02', 'GHS05', 'GHS06', 'GHS07', 'GHS08', 'GHS09'];

function toPictogramas(value: unknown): SgaPictogramaDTO[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => {
      const codigo = (typeof v === 'string' ? v : readString(v, 'codigo')).toUpperCase() as SgaCodigo;
      return {
        codigo,
        etiqueta: typeof v === 'string' ? '' : readString(v, 'etiqueta'),
        descripcionRiesgo: typeof v === 'string' ? '' : readString(v, 'descripcionRiesgo', 'descripcion_riesgo')
      };
    })
    .filter((p) => SGA_CODES.includes(p.codigo));
}

/** `formulaQuimica` no existe en `hojas_seguridad_msds`: queda `''`. */
function toMsds(row: Row): HojaMsdsDTO {
  return {
    id: readString(row, 'id'),
    codigoSustancia: readString(row, 'codigoSustancia', 'codigo_sustancia'),
    nombreSustancia: readString(row, 'nombreSustancia', 'nombre_sustancia'),
    formulaQuimica: '',
    pictogramasSga: toPictogramas(readField(row, 'pictogramasSga', 'pictogramas_sga')),
    eppObligatorio: toStringList(readField(row, 'eppObligatorio', 'epp_obligatorio')),
    instruccionesEmergencia: readString(row, 'instruccionesEmergencia', 'instrucciones_emergencia'),
    documentoUrl: readString(row, 'documentoUrl', 'documento_url'),
    vigente: Boolean(readField(row, 'vigente') ?? true),
    version: readNumber(row, 'version')
  };
}

/** `responsableNombre` solo se conoce si es el usuario de la sesión (`''` en otro caso). */
function toVerificacion(row: Row, labs: Map<string, LabRef>, responsableNombre?: string): VerificacionEppDTO {
  const laboratorioId = readString(row, 'laboratorioId', 'laboratorio_id');
  const responsableId = readString(row, 'responsableId', 'responsable_id');
  const lab = labs.get(laboratorioId);
  return {
    id: readString(row, 'id'),
    laboratorioId,
    laboratorioCodigo: lab?.codigoSala ?? '',
    laboratorioNombre: lab?.nombre ?? '',
    sesionReferencia: readString(row, 'sesionReferencia', 'sesion_referencia'),
    responsableId,
    responsableNombre: responsableNombre ?? resolveUserName(responsableId),
    eppExigido: toStringList(readField(row, 'eppExigido', 'epp_exigido')),
    conformidadTotal: Boolean(readField(row, 'conformidadTotal', 'conformidad_total')),
    observaciones: readOptionalString(row, 'observaciones'),
    registradoEn: readString(row, 'registradoEn', 'registrado_en')
  };
}

/** `ultimaInspeccionEn` no lo expone el listado: queda `undefined`. */
function toDispositivo(row: Row, labs: Map<string, LabRef>): DispositivoSstDTO {
  const laboratorioId = readString(row, 'laboratorioId', 'laboratorio_id');
  const lab = labs.get(laboratorioId);
  return {
    id: readString(row, 'id'),
    laboratorioId,
    laboratorioCodigo: lab?.codigoSala ?? '',
    laboratorioNombre: lab?.nombre ?? '',
    codigoDispositivo: readString(row, 'codigoDispositivo', 'codigo_dispositivo'),
    tipoDispositivo: readString(row, 'tipoDispositivo', 'tipo_dispositivo') as TipoDispositivoSst,
    ubicacionDetalle: readString(row, 'ubicacionDetalle', 'ubicacion_detalle'),
    fechaVencimientoCarga: readOptionalString(row, 'fechaVencimientoCarga', 'fecha_vencimiento_carga')?.slice(0, 10),
    estadoOperativo: readString(row, 'estadoOperativo', 'estado_operativo') as EstadoOperativoSst,
    ultimaInspeccionEn: undefined,
    version: readNumber(row, 'version')
  };
}

function toChecklistItems(value: unknown): KitChecklistItemDTO[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) =>
    typeof v === 'string'
      ? { nombre: v, entregado: true }
      : { nombre: readString(v, 'nombre', 'item'), entregado: Boolean(readField(v, 'entregado')) }
  );
}

/**
 * Acepta `LoanKitDto` (camelCase) y la fila de BD (snake_case) de la devolución.
 * Campos que la API no expone y quedan vacíos: `codigoPrestamo` y `kitNombre` (`''`),
 * `responsableEntregaNombre` (`''` salvo el usuario de la sesión), y
 * `observacionesDevolucion` en el listado.
 */
function toPrestamo(row: LoanKitDto | Row, labs: Map<string, LabRef>): PrestamoKitDTO {
  const laboratorioId = readString(row, 'laboratorioId', 'laboratorio_id');
  const responsableEntregaId = readString(row, 'responsableEntregaId', 'responsable_entrega_id');
  const lab = labs.get(laboratorioId);
  return {
    id: readString(row, 'id'),
    codigoPrestamo: '',
    laboratorioId,
    laboratorioCodigo: lab?.codigoSala ?? '',
    laboratorioNombre: lab?.nombre ?? '',
    responsableEntregaId,
    responsableEntregaNombre: resolveUserName(responsableEntregaId),
    receptorIdentificacion: readString(row, 'receptorIdentificacion', 'receptor_identificacion'),
    receptorNombre: readString(row, 'receptorNombre', 'receptor_nombre'),
    kitNombre: '',
    itemsChecklist: toChecklistItems(readField(row, 'itemsChecklist', 'items_checklist')),
    trazoAceptacionHash: readString(row, 'trazoAceptacionHash', 'trazo_aceptacion_hash'),
    estado: readString(row, 'estado') as PrestamoKitEstado,
    entregadoEn: readString(row, 'entregadoEn', 'entregado_en'),
    devueltoEn: readOptionalString(row, 'devueltoEn', 'devuelto_en'),
    observacionesDevolucion: readOptionalString(row, 'observacionesDevolucion', 'observaciones_devolucion'),
    version: readNumber(row, 'version')
  };
}

async function listarDispositivosApi(laboratorioId?: string | null, signal?: AbortSignal): Promise<Row[]> {
  const res = await apiFetch<Row[]>(`/sst/dispositivos-emergencia${toQuery({ laboratorioId })}`, { signal });
  return res.data ?? [];
}

export const supportSstLoansAdapter = {
  /* --- SCR-020 SST --- */

  /** `GET /sst/hojas-seguridad` (solo vigentes). La búsqueda `q` se aplica sobre la respuesta. */
  async listarMsds(q?: string, signal?: AbortSignal): Promise<HojaMsdsDTO[]> {
    return supportCall(async () => {
      const res = await apiFetch<Row[]>('/sst/hojas-seguridad', { signal });
      const query = (q ?? '').trim().toLowerCase();
      return (res.data ?? []).map(toMsds).filter((m) => {
        if (!query) return true;
        return `${m.codigoSustancia} ${m.nombreSustancia}`.toLowerCase().includes(query);
      });
    });
  },

  /** `GET /sst/verificaciones-epp` (últimas 50) + códigos de laboratorio. */
  async listarVerificacionesEpp(signal?: AbortSignal): Promise<VerificacionEppDTO[]> {
    return supportCall(async () => {
      const [res, labs] = await Promise.all([
        apiFetch<Row[]>('/sst/verificaciones-epp', { signal }),
        fetchLabIndex(signal)
      ]);
      return (res.data ?? []).map((r) => toVerificacion(r, labs));
    });
  },

  /** `POST /sst/verificaciones-epp` (VerifyEppBodyDto; `eppExigido` como `[{ nombre }]`). */
  async registrarVerificacionEpp(
    payload: RegistrarVerificacionEppPayload,
    actor: { id: string; nombre: string; rol: SupportRole }
  ): Promise<VerificacionEppDTO> {
    return supportCall(async () => {
      const res = await apiFetch<Row>('/sst/verificaciones-epp', {
        method: 'POST',
        body: JSON.stringify({
          laboratorioId: payload.laboratorioId,
          sesionReferencia: payload.sesionReferencia.trim(),
          eppExigido: payload.eppExigido.map((nombre) => ({ nombre })),
          conformidadTotal: payload.conformidadTotal,
          ...(payload.observaciones?.trim() ? { observaciones: payload.observaciones.trim() } : {})
        })
      });
      const labs = await fetchLabIndex();
      const created = toVerificacion(res.data, labs);
      return { ...created, responsableNombre: created.responsableId === actor.id ? actor.nombre : created.responsableNombre };
    });
  },

  /** `GET /sst/dispositivos-emergencia?laboratorioId=…`; `tipo` y `estado` se filtran sobre la respuesta. */
  async listarDispositivosSst(
    filters: { laboratorioId?: string | null; tipo?: TipoDispositivoSst | null; estado?: EstadoOperativoSst | null },
    signal?: AbortSignal
  ): Promise<DispositivoSstDTO[]> {
    return supportCall(async () => {
      const [rows, labs] = await Promise.all([listarDispositivosApi(filters.laboratorioId, signal), fetchLabIndex(signal)]);
      return rows
        .map((r) => toDispositivo(r, labs))
        .filter((d) => {
          if (filters.tipo && d.tipoDispositivo !== filters.tipo) return false;
          if (filters.estado && d.estadoOperativo !== filters.estado) return false;
          return true;
        });
    });
  },

  /**
   * `POST /sst/inspecciones-dispositivos` (InspectSstDeviceBodyDto; `checklistResultado` exige
   * objeto: se envía `{ items: [...] }`). La API devuelve la inspección, no el dispositivo: se
   * relee el dispositivo y se completa `ultimaInspeccionEn` con la fecha de la inspección.
   * El endpoint no usa `If-Match` (`payload.version` no se envía) y no cambia
   * `estadoOperativo` del dispositivo.
   */
  async registrarInspeccionDispositivo(
    payload: RegistrarInspeccionSstPayload,
    _actor: { rol: SupportRole }
  ): Promise<DispositivoSstDTO> {
    return supportCall(async () => {
      const res = await apiFetch<Row>('/sst/inspecciones-dispositivos', {
        method: 'POST',
        body: JSON.stringify({
          dispositivoId: payload.dispositivoId,
          checklistResultado: { items: payload.checklistResultado },
          resultado: payload.resultado,
          ...(payload.observaciones?.trim() ? { observaciones: payload.observaciones.trim() } : {})
        })
      });
      const [rows, labs] = await Promise.all([listarDispositivosApi(), fetchLabIndex()]);
      const row = rows.find((r) => readString(r, 'id') === payload.dispositivoId);
      if (!row) {
        throw new SupportAdapterError({ status: 404, code: 'NOT_FOUND', message: 'Dispositivo no encontrado.' });
      }
      return {
        ...toDispositivo(row, labs),
        ultimaInspeccionEn: readOptionalString(res.data, 'inspeccionadoEn', 'inspeccionado_en')
      };
    });
  },

  /* --- SCR-021 Préstamos Kits --- */

  /** `GET /prestamos/kits`; `estado` se filtra sobre la respuesta. */
  async listarPrestamosKits(estado?: PrestamoKitEstado | null, signal?: AbortSignal): Promise<PrestamoKitDTO[]> {
    return supportCall(async () => {
      const [res, labs] = await Promise.all([
        apiFetch<LoanKitDto[]>('/prestamos/kits', { signal }),
        fetchLabIndex(signal)
      ]);
      return (res.data ?? []).filter((p) => !estado || p.estado === estado).map((p) => toPrestamo(p, labs));
    });
  },

  /**
   * `POST /prestamos/kits/despacho-checklist` (DispatchKitLoanBodyDto). Requiere
   * `trazoAceptacionBase64`: el servidor calcula el SHA-256 del trazo. Sin él se rechaza
   * localmente (422) en lugar de enviar la huella como si fuera el trazo.
   */
  async despacharKit(
    payload: DespacharKitPayload,
    actor: { id: string; nombre: string; rol: SupportRole }
  ): Promise<PrestamoKitDTO> {
    if (!payload.trazoAceptacionBase64) {
      throw new SupportAdapterError({
        status: 422,
        code: 'UNPROCESSABLE',
        field: 'trazoAceptacionHash',
        message: 'Falta el trazo de la firma táctil del receptor.'
      });
    }
    const base64 = payload.trazoAceptacionBase64;
    return supportCall(async () => {
      const res = await apiFetch<LoanKitDto>('/prestamos/kits/despacho-checklist', {
        method: 'POST',
        idempotencyKey: payload.idempotencyKey ?? createIdempotencyKey(),
        body: JSON.stringify({
          laboratorioId: payload.laboratorioId,
          receptorIdentificacion: payload.receptorIdentificacion.trim(),
          receptorNombre: payload.receptorNombre.trim(),
          itemsChecklist: payload.itemsChecklist,
          trazoAceptacionBase64: base64
        })
      });
      const labs = await fetchLabIndex();
      const created = toPrestamo(res.data, labs);
      return {
        ...created,
        kitNombre: payload.kitNombre,
        responsableEntregaNombre:
          created.responsableEntregaId === actor.id ? actor.nombre : created.responsableEntregaNombre
      };
    });
  },

  /** `PATCH /prestamos/kits/:id/devolucion` (ReturnKitLoanBodyDto) + `If-Match`. */
  async registrarDevolucionKit(id: string, payload: DevolverKitPayload, _rol: SupportRole): Promise<PrestamoKitDTO> {
    return supportCall(async () => {
      const res = await apiFetch<Row>(`/prestamos/kits/${encodeURIComponent(id)}/devolucion`, {
        method: 'PATCH',
        ifMatch: payload.version,
        body: JSON.stringify({
          estado: payload.estado,
          ...(payload.observacionesDevolucion?.trim()
            ? { observacionesDevolucion: payload.observacionesDevolucion.trim() }
            : {})
        })
      });
      const labs = await fetchLabIndex();
      return toPrestamo(res.data, labs);
    });
  }
};
