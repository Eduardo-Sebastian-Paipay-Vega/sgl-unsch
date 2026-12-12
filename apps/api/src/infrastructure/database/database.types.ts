import type { ColumnType, Generated } from 'kysely';

/**
 * Tipos de las 37 tablas confirmadas en database/migrations/001..005 para Kysely (ADR-003).
 * Las migraciones SQL siguen siendo la única fuente de verdad del esquema.
 */
export type TimestampCol = ColumnType<Date, Date | string | undefined, Date | string>;
export type OptionalTimestampCol = ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
export type JsonObject = Record<string, unknown>;
export type JsonArray = JsonObject[];
export type JsonValue = JsonObject | JsonArray | unknown[];

export interface SchemaMigrationsTable {
  version: string;
  applied_at: Generated<Date>;
}

export interface FacultadesTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  codigo_oficial: string;
  nombre: string;
  esta_activa: Generated<boolean>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface EscuelasTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  facultad_id: string;
  codigo_oficial: string;
  nombre: string;
  esta_activa: Generated<boolean>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface LaboratoriosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  escuela_id: string;
  codigo_sala: string;
  nombre_lab: string;
  pabellon: string;
  piso: string;
  tipo_ambiente: Generated<'LABORATORIO' | 'DEPOSITO'>;
  capacidad_puestos: Generated<number>;
  es_multidisciplinario: Generated<boolean>;
  tipo_laboratorio: string | null;
  esta_activo: Generated<boolean>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface PuestosTrabajoTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  codigo_puesto: string;
  etiqueta: string | null;
  coordenada_x_2d: ColumnType<string | number, number | string | undefined, number | string>;
  coordenada_y_2d: ColumnType<string | number, number | string | undefined, number | string>;
  condicion: Generated<'HABILITADO' | 'INHABILITADO'>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface UsuariosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  email: string;
  password_hash: string;
  nombre_completo: string;
  dni: string | null;
  codigo_universitario: string | null;
  estado_cuenta: Generated<'ACTIVO' | 'SUSPENDIDO' | 'INACTIVO'>;
  version: Generated<number>;
  ultimo_acceso: OptionalTimestampCol;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface RolesTable {
  id: Generated<string>;
  codigo_rol: 'ADMIN' | 'RESPONSABLE_FACULTAD' | 'RESPONSABLE_LAB' | 'TECNICO' | 'DOCENTE' | 'ESTUDIANTE';
  nombre: string;
  descripcion: string | null;
}

export interface UsuarioRolesTable {
  tenant_id: Generated<string>;
  usuario_id: string;
  rol_id: string;
  asignado_en: Generated<Date>;
  asignado_por_id: string | null;
}

export interface AmbitosUsuarioTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  usuario_id: string;
  facultad_id: string | null;
  escuela_id: string | null;
  laboratorio_id: string | null;
  asignado_en: Generated<Date>;
  asignado_por_id: string | null;
}

export interface LaboratorioResponsablesTable {
  id: Generated<string>;
  laboratorio_id: string;
  usuario_id: string;
  documento_designacion: string;
  es_principal: Generated<boolean>;
  fecha_inicio: ColumnType<string | Date, string | Date | undefined, string | Date>;
  fecha_fin: ColumnType<string | Date | null, string | Date | null | undefined, string | Date | null>;
  creado_en: Generated<Date>;
}

export interface AuditoriaEventosTable {
  id: Generated<string>;
  usuario_id: string | null;
  actor_sistema: string | null;
  accion: string;
  entidad: string;
  entidad_id: string | null;
  detalles: JsonObject;
  direccion_ip: string | null;
  agente_usuario: string | null;
  correlation_id: string | null;
  fecha_evento: Generated<Date>;
}

export interface EventosDominioTable {
  id: Generated<string>;
  entidad: 'ACTIVO' | 'INCIDENCIA' | 'ORDEN_PREVENTIVA' | 'LABORATORIO';
  entidad_id: string;
  tipo_evento: string;
  estado_previo: string | null;
  estado_nuevo: string | null;
  motivo: string | null;
  datos: Generated<JsonObject>;
  usuario_id: string | null;
  actor_sistema: string | null;
  ocurrido_en: Generated<Date>;
}

export interface IdempotenciaOperacionesTable {
  clave: string;
  usuario_id: string;
  operacion: string;
  hash_peticion: string;
  estado: Generated<'EN_PROCESO' | 'COMPLETADA'>;
  codigo_respuesta: number | null;
  cuerpo_respuesta: JsonObject | null;
  creado_en: Generated<Date>;
  expira_en: TimestampCol;
}

export interface CategoriasActivoTable {
  codigo: string;
  nombre: string;
  requiere_serie: Generated<boolean>;
  periodicidad_dias: number | null;
  esta_activa: Generated<boolean>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface TiposLaboratorioTable {
  codigo: 'COMPUTO' | 'BIOMEDICO' | 'QUIMICA' | 'FISICA' | 'CIVIL';
  nombre: string;
  creado_en: Generated<Date>;
}

export interface EsquemasAtributosTable {
  id: Generated<string>;
  tipo_laboratorio: 'COMPUTO' | 'BIOMEDICO' | 'QUIMICA' | 'FISICA' | 'CIVIL';
  version_esquema: number;
  esquema: JsonObject;
  creado_por_id: string;
  creado_en: Generated<Date>;
}

export interface ActivosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  codigo_institucional: string;
  codigo_patrimonial_sbn: string | null;
  categoria: string;
  marca: string;
  modelo: string;
  numero_serie: string | null;
  serie_normalizada: Generated<string | null>;
  condicion_tecnica: Generated<'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO'>;
  disponibilidad: Generated<'DISPONIBLE' | 'PRESTADO' | 'EN_TRASLADO'>;
  situacion_patrimonial: Generated<'ACTIVO' | 'BAJA_EN_TRAMITE' | 'DE_BAJA'>;
  laboratorio_id: string;
  puesto_id: string | null;
  responsable_custodio_id: string | null;
  posicion_fisica: string | null;
  token_publico_qr: Generated<string>;
  esquema_atributos_id: string | null;
  especificaciones_tecnicas: Generated<JsonObject>;
  lote_importacion_id: string | null;
  fecha_adquisicion: ColumnType<string | Date | null, string | Date | null | undefined, string | Date | null>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface LotesImportacionTable {
  id: Generated<string>;
  hash_lote: string;
  laboratorio_id: string;
  usuario_id: string;
  nombre_archivo: string;
  total_filas: number;
  filas_validadas: JsonValue;
  estado: Generated<'PREVALIDADO' | 'CONFIRMADO'>;
  expira_en: TimestampCol;
  confirmado_en: OptionalTimestampCol;
  resultado: JsonObject | null;
  creado_en: Generated<Date>;
}

export interface TokensIngestaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  hash_token: string;
  descripcion: string;
  creado_por_id: string;
  creado_en: Generated<Date>;
  revocado_en: OptionalTimestampCol;
}

export interface TelemetriaLecturasTable {
  id: Generated<string>;
  activo_id: string | null;
  laboratorio_id: string;
  bios_serial: string;
  hardware_specs: JsonObject;
  red_specs: JsonObject;
  sistema_operativo: string;
  recibido_en: Generated<Date>;
}

export interface ConciliacionesPatrimonialesTable {
  id: Generated<string>;
  ejercicio_fiscal: number;
  laboratorio_id: string | null;
  estado: Generated<'BORRADOR' | 'SUSCRITA'>;
  resultado: JsonObject;
  hash_acta: string | null;
  creado_por_id: string;
  creado_en: Generated<Date>;
  suscrita_en: OptionalTimestampCol;
}

export interface InsumosTable {
  id: Generated<string>;
  laboratorio_id: string;
  codigo: string;
  nombre: string;
  unidad_medida: string;
  stock_minimo: ColumnType<string | number, number | string | undefined, number | string>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface InsumoLotesTable {
  id: Generated<string>;
  insumo_id: string;
  lote_codigo: string;
  fecha_vencimiento: ColumnType<string | Date | null, string | Date | null | undefined, string | Date | null>;
  saldo: ColumnType<string | number, number | string | undefined, number | string>;
  version: Generated<number>;
  creado_en: Generated<Date>;
}

export interface KardexMovimientosTable {
  id: Generated<string>;
  lote_id: string;
  tipo_movimiento: 'INGRESO' | 'SALIDA' | 'DEVOLUCION' | 'AJUSTE' | 'MERMA';
  cantidad: ColumnType<string | number, number | string, number | string>;
  saldo_resultante: ColumnType<string | number, number | string, number | string>;
  referencia_sesion_id: string | null;
  motivo: string | null;
  usuario_id: string;
  registrado_en: Generated<Date>;
}

export interface TicketsIncidenciaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  codigo_ticket: string;
  activo_id: string;
  laboratorio_id: string;
  reportado_por_id: string | null;
  tecnico_asignado_id: string | null;
  titulo_falla: string;
  descripcion: string;
  categoria_falla: Generated<'HARDWARE' | 'SOFTWARE' | 'RED' | 'ELECTRICA' | 'INSTRUMENTAL' | 'OTRA'>;
  severidad_reportada: Generated<'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA'>;
  prioridad: Generated<'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA'>;
  estado: Generated<'REGISTRADA' | 'ASIGNADA' | 'EN_DIAGNOSTICO' | 'EN_ATENCION' | 'RESUELTA' | 'CERRADA' | 'CANCELADA'>;
  afecta_practica_en_curso: Generated<boolean>;
  informante_externo: string | null;
  respuestas_arbol_qr: JsonObject | null;
  evidencia_fotografica_url: string | null;
  motivo_cancelacion: string | null;
  observacion_reapertura: string | null;
  fecha_creacion: Generated<Date>;
  fecha_resolucion: OptionalTimestampCol;
  fecha_cierre: OptionalTimestampCol;
  depurado_pii_en: OptionalTimestampCol;
  version: Generated<number>;
  actualizado_en: Generated<Date>;
}

export interface DiagnosticosIncidenciaTable {
  id: Generated<string>;
  incidencia_id: string;
  tecnico_id: string;
  causa_raiz: string;
  accion_propuesta: string;
  tiempo_estimado_minutos: number;
  requiere_repuestos: Generated<boolean>;
  detalle_repuestos: string | null;
  registrado_en: Generated<Date>;
}

export interface MantenimientosCorrectivosTable {
  id: Generated<string>;
  incidencia_id: string;
  activo_id: string;
  tecnico_id: string;
  acciones_realizadas: string;
  resultado: 'EXITOSO' | 'FALLIDO';
  observaciones: string | null;
  duracion_minutos: number;
  ejecutado_en: Generated<Date>;
}

export interface OrdenesMantenimientoPreventivoTable {
  id: Generated<string>;
  activo_id: string;
  laboratorio_id: string;
  programado_por_id: string;
  tecnico_asignado_id: string | null;
  fecha_programada: ColumnType<string | Date, string | Date, string | Date>;
  checklist_plantilla: JsonValue;
  estado: Generated<'PROGRAMADO' | 'EN_EJECUCION' | 'COMPLETADO' | 'CANCELADO'>;
  resultado: 'EXITOSO' | 'FALLIDO' | null;
  checklist_ejecutado: JsonValue | null;
  observaciones: string | null;
  iniciado_en: OptionalTimestampCol;
  completado_en: OptionalTimestampCol;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface HojasSeguridadMsdsTable {
  id: Generated<string>;
  codigo_sustancia: string;
  nombre_sustancia: string;
  pictogramas_sga: Generated<JsonValue>;
  epp_obligatorio: JsonValue;
  instrucciones_emergencia: string;
  documento_url: string;
  vigente: Generated<boolean>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface VerificacionesEppPracticaTable {
  id: Generated<string>;
  laboratorio_id: string;
  sesion_referencia: string;
  responsable_id: string;
  epp_exigido: JsonValue;
  conformidad_total: boolean;
  observaciones: string | null;
  registrado_en: Generated<Date>;
}

export interface DispositivosEmergenciaSstTable {
  id: Generated<string>;
  laboratorio_id: string;
  codigo_dispositivo: string;
  tipo_dispositivo: 'EXTINTOR' | 'DUCHA_EMERGENCIA' | 'LAVAOJOS' | 'BOTIQUIN' | 'DETECTOR_HUMO' | 'ALARMA';
  ubicacion_detalle: string;
  fecha_vencimiento_carga: ColumnType<string | Date | null, string | Date | null | undefined, string | Date | null>;
  estado_operativo: Generated<'VIGENTE' | 'OBSERVADO' | 'VENCIDO'>;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface InspeccionesDispositivosSstTable {
  id: Generated<string>;
  dispositivo_id: string;
  inspector_id: string;
  checklist_resultado: JsonObject;
  resultado: 'CONFORME' | 'NO_CONFORME';
  observaciones: string | null;
  inspeccionado_en: Generated<Date>;
}

export interface PrestamosKitsInstrumentalTable {
  id: Generated<string>;
  laboratorio_id: string;
  responsable_entrega_id: string;
  receptor_identificacion: string;
  receptor_nombre: string;
  items_checklist: JsonValue;
  trazo_aceptacion_hash: string;
  estado: Generated<'ABIERTO' | 'DEVUELTO' | 'DEVUELTO_CON_OBSERVACION'>;
  entregado_en: Generated<Date>;
  devuelto_en: OptionalTimestampCol;
  observaciones_devolucion: string | null;
  version: Generated<number>;
}

export interface GruposPracticaTable {
  id: Generated<string>;
  laboratorio_id: string;
  periodo_academico: string;
  codigo_asignatura: string;
  nombre_asignatura: string;
  grupo_codigo: string;
  docente_responsable_nombre: string;
  registrado_por_id: string;
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface MatriculasPuestoGrupoTable {
  id: Generated<string>;
  grupo_id: string;
  puesto_id: string;
  codigo_estudiante: string;
  nombre_estudiante: string;
  asignado_por_id: string;
  asignado_en: Generated<Date>;
}

export interface SesionesPracticaTable {
  id: Generated<string>;
  grupo_id: string;
  laboratorio_id: string;
  tema_practica: string;
  guia_practica_codigo: string | null;
  estado: Generated<'ABIERTA' | 'CERRADA'>;
  asistencias_detalle: Generated<JsonValue>;
  incidencias_observadas: string | null;
  abierta_por_id: string;
  cerrada_por_id: string | null;
  abierta_en: Generated<Date>;
  cerrada_en: OptionalTimestampCol;
  hash_bitacora: string | null;
  version: Generated<number>;
}

export interface DossiersAcreditacionTable {
  id: Generated<string>;
  escuela_id: string;
  periodo_academico: string;
  estandar: 'SUNEDU' | 'ICACIT' | 'AMBOS';
  resumen_indicadores: JsonObject;
  hash_integridad: string;
  generado_por_id: string;
  generado_en: Generated<Date>;
}

export interface TenantsTable {
  id: Generated<string>;
  slug: string;
  nombre: string;
  tipo_tenant: Generated<'INSTITUCION' | 'FACULTAD' | 'CARRERA'>;
  parent_tenant_id: string | null;
  subdominio: string | null;
  facultad_id: string | null;
  escuela_id: string | null;
  dominio_institucional: string | null;
  esta_activo: Generated<boolean>;
  configuracion: Generated<JsonObject>;
  creado_en: Generated<Date>;
}

export interface OutboxDespachoTable {
  evento_id: string;
  tenant_id: Generated<string>;
  topico: string;
  estado: Generated<'PENDIENTE' | 'PUBLICADO' | 'FALLIDO'>;
  intentos: Generated<number>;
  ultimo_error: string | null;
  creado_en: Generated<Date>;
  publicado_en: OptionalTimestampCol;
}

export interface RecuperacionContrasenaTable {
  id: Generated<string>;
  usuario_id: string;
  token_hash: string;
  expira_en: TimestampCol;
  usado_en: OptionalTimestampCol;
  direccion_ip: string | null;
  creado_en: Generated<Date>;
}

export interface CatalogoMarcasTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  codigo: string;
  nombre: string;
  esta_activo: Generated<boolean>;
  creado_en: Generated<Date>;
}

export interface CatalogoModelosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  marca_id: string;
  categoria: string;
  nombre: string;
  especificaciones_base: Generated<JsonObject>;
  esta_activo: Generated<boolean>;
  creado_en: Generated<Date>;
}

export interface TrasladosActivosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  codigo_papeleta: string;
  activo_id: string;
  laboratorio_origen_id: string;
  laboratorio_destino_id: string;
  solicitado_por_id: string;
  aprobado_por_id: string | null;
  recibido_por_id: string | null;
  requiere_aprobacion_patrimonial: Generated<boolean>;
  documento_aprobacion: string | null;
  motivo: string;
  estado: 'PENDIENTE_APROBACION' | 'PENDIENTE_RECEPCION' | 'APLICADO' | 'RECHAZADO' | 'CANCELADO';
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface BajasPatrimonialesTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  codigo_expediente: string;
  activo_id: string;
  solicitado_por_id: string;
  motivo_solicitud: string;
  dictamen_tecnico_por_id: string | null;
  dictamen_resultado: 'IRREPARABLE' | 'OBSOLETO' | 'REPARABLE' | null;
  dictamen_observacion: string | null;
  autorizado_por_id: string | null;
  resolucion_numero: string | null;
  estado: 'SOLICITADA' | 'DICTAMINADA' | 'AUTORIZADA' | 'DENEGADA';
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface PrestamosActivosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  activo_id: string;
  laboratorio_id: string;
  responsable_entrega_id: string;
  solicitante_nombre: string;
  solicitante_documento: string;
  fecha_devolucion_estimada: Date;
  fecha_devolucion_real: OptionalTimestampCol;
  observaciones_devolucion: string | null;
  estado: 'VIGENTE' | 'DEVUELTO' | 'VENCIDO';
  version: Generated<number>;
  creado_en: Generated<Date>;
  actualizado_en: Generated<Date>;
}

export interface ComponentesActivoTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  activo_id: string;
  tipo_componente: string;
  marca: string;
  modelo: string;
  numero_serie: string | null;
  capacidad: string | null;
  estado: Generated<string>;
  creado_en: Generated<Date>;
}

export interface TopologiaDependenciasTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  activo_origen_id: string;
  activo_destino_id: string;
  tipo_dependencia: string;
  descripcion: string | null;
  creado_en: Generated<Date>;
}

export interface GarantiasContratosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  activo_id: string;
  proveedor: string;
  numero_contrato: string;
  fecha_inicio: Date | string;
  fecha_fin: Date | string;
  cobertura: string;
  estado: Generated<string>;
  creado_en: Generated<Date>;
}

export interface LicenciasSoftwareTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  nombre_software: string;
  fabricante: string;
  tipo_licencia: string;
  clave_referencia: string | null;
  cupos_totales: number;
  cupos_asignados: Generated<number>;
  fecha_vencimiento: Date | string | null;
  version: Generated<number>;
  creado_en: Generated<Date>;
}

export interface AsignacionesLicenciaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  licencia_id: string;
  activo_id: string;
  asignado_por_id: string;
  asignado_en: Generated<Date>;
}

export interface JornadasInventarioTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  responsable_id: string;
  titulo: string;
  estado: 'ABIERTA' | 'CERRADA';
  total_esperados: Generated<number>;
  total_escaneados: Generated<number>;
  creado_en: Generated<Date>;
  cerrado_en: OptionalTimestampCol;
}

export interface EscaneosInventarioTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  jornada_id: string;
  activo_id: string;
  escaneado_por_id: string;
  estado_hallazgo: string;
  observacion: string | null;
  escaneado_en: Generated<Date>;
}

export interface ResiduosPeligrososTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  tipo_residuo: 'RESPEL' | 'RAEE' | 'BIOPELIGROSO';
  descripcion: string;
  cantidad_kg: string | number;
  manifiesto_codigo: string | null;
  operador_disposicion: string | null;
  estado: Generated<string>;
  registrado_por_id: string;
  creado_en: Generated<Date>;
}

export interface MuestrasCustodiaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  codigo_muestra: string;
  laboratorio_id: string;
  descripcion: string;
  custodio_actual_id: string;
  estado: Generated<string>;
  historial_cadena: Generated<JsonArray>;
  creado_en: Generated<Date>;
}

export interface CalibracionesMetrologiaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  activo_id: string;
  laboratorio_calibrador: string;
  patron_referencia: string;
  incertidumbre: string;
  fecha_calibracion: Date | string;
  proxima_calibracion: Date | string;
  resultado: 'CONFORME' | 'NO_CONFORME';
  registrado_por_id: string;
  creado_en: Generated<Date>;
}

export interface CertificadosMetrologiaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  calibracion_id: string;
  numero_certificado: string;
  norma_aplicada: Generated<string>;
  archivo_object_key: string | null;
  emitido_en: Date | string;
  creado_en: Generated<Date>;
}

export interface RepuestosAlmacenTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  codigo: string;
  nombre: string;
  stock_actual: Generated<number>;
  stock_minimo: Generated<number>;
  unidad: Generated<string>;
  version: Generated<number>;
  creado_en: Generated<Date>;
}

export interface DespachosRepuestosTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  repuesto_id: string;
  mantenimiento_id: string | null;
  cantidad: number;
  despachado_por_id: string;
  motivo: string | null;
  despachado_en: Generated<Date>;
}

export interface ArticulosConocimientoTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  titulo: string;
  categoria_falla: string;
  sintomas: string;
  solucion_pasos: string;
  autor_id: string;
  creado_en: Generated<Date>;
}

export interface ReservasLaboratorioTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  puesto_id: string | null;
  solicitante_id: string;
  tipo_reserva: 'DOCENCIA' | 'INVESTIGACION' | 'OPEN_LAB';
  fecha_inicio: Date | string;
  fecha_fin: Date | string;
  motivo: string;
  estado: Generated<string>;
  creado_en: Generated<Date>;
}

export interface CorridasExperimentalesTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  activo_id: string;
  investigador_nombre: string;
  proyecto_codigo: string;
  parametros_corrida: Generated<JsonObject>;
  duracion_minutos: number;
  registrado_por_id: string;
  ejecutado_en: Generated<Date>;
}

export interface EncuestasPostPracticaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  sesion_id: string | null;
  laboratorio_id: string;
  calificacion_orden: number;
  calificacion_equipos: number;
  comentario: string | null;
  registrado_por_id: string | null;
  creado_en: Generated<Date>;
}

export interface LecturasIotAmbientalTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  laboratorio_id: string;
  sensor_codigo: string;
  temperatura_c: string | number | null;
  humedad_relativa: string | number | null;
  co2_ppm: number | null;
  alerta_umbral: Generated<boolean>;
  capturado_en: Generated<Date>;
}

export interface AuditoriasConsistenciaTable {
  id: Generated<string>;
  tenant_id: Generated<string>;
  ejecutado_por_id: string;
  hallazgos_totales: Generated<number>;
  detalle_hallazgos: Generated<JsonArray>;
  ejecutado_en: Generated<Date>;
}

export interface Database {
  schema_migrations: SchemaMigrationsTable;
  tenants: TenantsTable;
  outbox_despacho: OutboxDespachoTable;
  recuperacion_contrasena: RecuperacionContrasenaTable;
  catalogo_marcas: CatalogoMarcasTable;
  catalogo_modelos: CatalogoModelosTable;
  traslados_activos: TrasladosActivosTable;
  bajas_patrimoniales: BajasPatrimonialesTable;
  prestamos_activos: PrestamosActivosTable;
  componentes_activo: ComponentesActivoTable;
  topologia_dependencias: TopologiaDependenciasTable;
  garantias_contratos: GarantiasContratosTable;
  licencias_software: LicenciasSoftwareTable;
  asignaciones_licencia: AsignacionesLicenciaTable;
  jornadas_inventario: JornadasInventarioTable;
  escaneos_inventario: EscaneosInventarioTable;
  residuos_peligrosos: ResiduosPeligrososTable;
  muestras_custodia: MuestrasCustodiaTable;
  calibraciones_metrologia: CalibracionesMetrologiaTable;
  certificados_metrologia: CertificadosMetrologiaTable;
  repuestos_almacen: RepuestosAlmacenTable;
  despachos_repuestos: DespachosRepuestosTable;
  articulos_conocimiento: ArticulosConocimientoTable;
  reservas_laboratorio: ReservasLaboratorioTable;
  corridas_experimentales: CorridasExperimentalesTable;
  encuestas_post_practica: EncuestasPostPracticaTable;
  lecturas_iot_ambiental: LecturasIotAmbientalTable;
  auditorias_consistencia: AuditoriasConsistenciaTable;
  facultades: FacultadesTable;
  escuelas: EscuelasTable;
  laboratorios: LaboratoriosTable;
  puestos_trabajo: PuestosTrabajoTable;
  usuarios: UsuariosTable;
  roles: RolesTable;
  usuario_roles: UsuarioRolesTable;
  ambitos_usuario: AmbitosUsuarioTable;
  laboratorio_responsables: LaboratorioResponsablesTable;
  auditoria_eventos: AuditoriaEventosTable;
  eventos_dominio: EventosDominioTable;
  idempotencia_operaciones: IdempotenciaOperacionesTable;
  categorias_activo: CategoriasActivoTable;
  tipos_laboratorio: TiposLaboratorioTable;
  esquemas_atributos: EsquemasAtributosTable;
  activos: ActivosTable;
  lotes_importacion: LotesImportacionTable;
  tokens_ingesta: TokensIngestaTable;
  telemetria_lecturas: TelemetriaLecturasTable;
  conciliaciones_patrimoniales: ConciliacionesPatrimonialesTable;
  insumos: InsumosTable;
  insumo_lotes: InsumoLotesTable;
  kardex_movimientos: KardexMovimientosTable;
  tickets_incidencia: TicketsIncidenciaTable;
  diagnosticos_incidencia: DiagnosticosIncidenciaTable;
  mantenimientos_correctivos: MantenimientosCorrectivosTable;
  ordenes_mantenimiento_preventivo: OrdenesMantenimientoPreventivoTable;
  hojas_seguridad_msds: HojasSeguridadMsdsTable;
  verificaciones_epp_practica: VerificacionesEppPracticaTable;
  dispositivos_emergencia_sst: DispositivosEmergenciaSstTable;
  inspecciones_dispositivos_sst: InspeccionesDispositivosSstTable;
  prestamos_kits_instrumental: PrestamosKitsInstrumentalTable;
  grupos_practica: GruposPracticaTable;
  matriculas_puesto_grupo: MatriculasPuestoGrupoTable;
  sesiones_practica: SesionesPracticaTable;
  dossiers_acreditacion: DossiersAcreditacionTable;
}
