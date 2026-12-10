-- ==============================================================================
-- SGL-UNSCH — Migración 007: Tablas Release 2 & Release 3 (Cobertura 89 RF)
-- Base de Datos: PostgreSQL 16 (Multi-Tenant RLS)
-- ==============================================================================

BEGIN;

-- 1. M2: Catálogos maestros de marcas y modelos (RF-046)
CREATE TABLE IF NOT EXISTS catalogo_marcas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  codigo VARCHAR(40) NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  esta_activo BOOLEAN DEFAULT true NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  UNIQUE (tenant_id, codigo)
);

CREATE TABLE IF NOT EXISTS catalogo_modelos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  marca_id UUID NOT NULL REFERENCES catalogo_marcas(id) ON DELETE RESTRICT,
  categoria VARCHAR(64) NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  especificaciones_base JSONB DEFAULT '{}'::jsonb NOT NULL,
  esta_activo BOOLEAN DEFAULT true NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 2. M2: Traslados de activos con transferencia de custodia (RF-042, INV-TRA-01..07)
CREATE TABLE IF NOT EXISTS traslados_activos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  codigo_papeleta VARCHAR(32) UNIQUE NOT NULL,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  laboratorio_origen_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  laboratorio_destino_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  solicitado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  aprobado_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  recibido_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  requiere_aprobacion_patrimonial BOOLEAN DEFAULT false NOT NULL,
  documento_aprobacion VARCHAR(120),
  motivo TEXT NOT NULL,
  estado VARCHAR(32) NOT NULL CHECK (estado IN ('PENDIENTE_APROBACION', 'PENDIENTE_RECEPCION', 'APLICADO', 'RECHAZADO', 'CANCELADO')),
  version INTEGER NOT NULL DEFAULT 1,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 3. M2: Bajas patrimoniales en 3 etapas (RF-043)
CREATE TABLE IF NOT EXISTS bajas_patrimoniales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  codigo_expediente VARCHAR(32) UNIQUE NOT NULL,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  solicitado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  motivo_solicitud TEXT NOT NULL,
  dictamen_tecnico_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  dictamen_resultado VARCHAR(24) CHECK (dictamen_resultado IN ('IRREPARABLE', 'OBSOLETO', 'REPARABLE')),
  dictamen_observacion TEXT,
  autorizado_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  resolucion_numero VARCHAR(120),
  estado VARCHAR(24) NOT NULL CHECK (estado IN ('SOLICITADA', 'DICTAMINADA', 'AUTORIZADA', 'DENEGADA')),
  version INTEGER NOT NULL DEFAULT 1,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 4. M2: Préstamos temporales de equipamiento (RF-048)
CREATE TABLE IF NOT EXISTS prestamos_activos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  responsable_entrega_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  solicitante_nombre VARCHAR(160) NOT NULL,
  solicitante_documento VARCHAR(40) NOT NULL,
  fecha_devolucion_estimada TIMESTAMP WITH TIME ZONE NOT NULL,
  fecha_devolucion_real TIMESTAMP WITH TIME ZONE,
  observaciones_devolucion TEXT,
  estado VARCHAR(24) NOT NULL CHECK (estado IN ('VIGENTE', 'DEVUELTO', 'VENCIDO')),
  version INTEGER NOT NULL DEFAULT 1,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 5. M2: Componentes granulares (RF-057), Topología (RF-074), Garantías (RF-066), Licencias (RF-067)
CREATE TABLE IF NOT EXISTS componentes_activo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  tipo_componente VARCHAR(64) NOT NULL,
  marca VARCHAR(80) NOT NULL,
  modelo VARCHAR(120) NOT NULL,
  numero_serie VARCHAR(120),
  capacidad VARCHAR(64),
  estado VARCHAR(24) DEFAULT 'ACTIVO' NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS topologia_dependencias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  activo_origen_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  activo_destino_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  tipo_dependencia VARCHAR(48) NOT NULL,
  descripcion TEXT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CHECK (activo_origen_id <> activo_destino_id)
);

CREATE TABLE IF NOT EXISTS garantias_contratos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  proveedor VARCHAR(160) NOT NULL,
  numero_contrato VARCHAR(80) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  cobertura TEXT NOT NULL,
  estado VARCHAR(24) DEFAULT 'VIGENTE' NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS licencias_software (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  nombre_software VARCHAR(160) NOT NULL,
  fabricante VARCHAR(120) NOT NULL,
  tipo_licencia VARCHAR(40) NOT NULL,
  clave_referencia VARCHAR(120),
  cupos_totales INTEGER NOT NULL CHECK (cupos_totales > 0),
  cupos_asignados INTEGER DEFAULT 0 NOT NULL,
  fecha_vencimiento DATE,
  version INTEGER NOT NULL DEFAULT 1,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS asignaciones_licencia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  licencia_id UUID NOT NULL REFERENCES licencias_software(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  asignado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  asignado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  UNIQUE (licencia_id, activo_id)
);

-- 6. M2: Jornadas de inventario físico y offline (RF-049, RF-065), Residuos (RF-081), Muestras (RF-086)
CREATE TABLE IF NOT EXISTS jornadas_inventario (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  responsable_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  titulo VARCHAR(160) NOT NULL,
  estado VARCHAR(24) NOT NULL CHECK (estado IN ('ABIERTA', 'CERRADA')),
  total_esperados INTEGER DEFAULT 0 NOT NULL,
  total_escaneados INTEGER DEFAULT 0 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  cerrado_en TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS escaneos_inventario (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  jornada_id UUID NOT NULL REFERENCES jornadas_inventario(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  escaneado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  estado_hallazgo VARCHAR(32) NOT NULL,
  observacion TEXT,
  escaneado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  UNIQUE (jornada_id, activo_id)
);

CREATE TABLE IF NOT EXISTS residuos_peligrosos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  tipo_residuo VARCHAR(32) NOT NULL CHECK (tipo_residuo IN ('RESPEL', 'RAEE', 'BIOPELIGROSO')),
  descripcion TEXT NOT NULL,
  cantidad_kg NUMERIC(10,3) NOT NULL CHECK (cantidad_kg > 0),
  manifiesto_codigo VARCHAR(80),
  operador_disposicion VARCHAR(160),
  estado VARCHAR(32) DEFAULT 'ALMACENADO' NOT NULL,
  registrado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS muestras_custodia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  codigo_muestra VARCHAR(48) UNIQUE NOT NULL,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  descripcion TEXT NOT NULL,
  custodio_actual_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  estado VARCHAR(32) DEFAULT 'EN_CUSTODIA' NOT NULL,
  historial_cadena JSONB DEFAULT '[]'::jsonb NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 7. M3: Metrología ISO/IEC 17025 (RF-061, RF-075), Repuestos (RF-029, RF-068), Conocimiento (RF-073)
CREATE TABLE IF NOT EXISTS calibraciones_metrologia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  laboratorio_calibrador VARCHAR(160) NOT NULL,
  patron_referencia VARCHAR(160) NOT NULL,
  incertidumbre VARCHAR(80) NOT NULL,
  fecha_calibracion DATE NOT NULL,
  proxima_calibracion DATE NOT NULL,
  resultado VARCHAR(24) NOT NULL CHECK (resultado IN ('CONFORME', 'NO_CONFORME')),
  registrado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS certificados_metrologia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  calibracion_id UUID NOT NULL REFERENCES calibraciones_metrologia(id) ON DELETE RESTRICT,
  numero_certificado VARCHAR(80) UNIQUE NOT NULL,
  norma_aplicada VARCHAR(64) DEFAULT 'ISO/IEC 17025' NOT NULL,
  archivo_object_key VARCHAR(255),
  emitido_en DATE NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS repuestos_almacen (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  codigo VARCHAR(48) NOT NULL,
  nombre VARCHAR(160) NOT NULL,
  stock_actual INTEGER DEFAULT 0 NOT NULL CHECK (stock_actual >= 0),
  stock_minimo INTEGER DEFAULT 1 NOT NULL CHECK (stock_minimo >= 0),
  unidad VARCHAR(32) DEFAULT 'UNIDAD' NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS despachos_repuestos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  repuesto_id UUID NOT NULL REFERENCES repuestos_almacen(id) ON DELETE RESTRICT,
  mantenimiento_id UUID REFERENCES mantenimientos_correctivos(id) ON DELETE RESTRICT,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  despachado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  motivo TEXT,
  despachado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS articulos_conocimiento (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  titulo VARCHAR(200) NOT NULL,
  categoria_falla VARCHAR(64) NOT NULL,
  sintomas TEXT NOT NULL,
  solucion_pasos TEXT NOT NULL,
  autor_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 8. M4 & M6: Reservas (RF-062), Open Lab (RF-083), Investigación (RF-085), Encuestas (RF-088), IoT (RF-089), Consistencia (RF-052)
CREATE TABLE IF NOT EXISTS reservas_laboratorio (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  puesto_id UUID REFERENCES puestos_trabajo(id) ON DELETE RESTRICT,
  solicitante_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tipo_reserva VARCHAR(24) NOT NULL CHECK (tipo_reserva IN ('DOCENCIA', 'INVESTIGACION', 'OPEN_LAB')),
  fecha_inicio TIMESTAMP WITH TIME ZONE NOT NULL,
  fecha_fin TIMESTAMP WITH TIME ZONE NOT NULL,
  motivo TEXT NOT NULL,
  estado VARCHAR(24) DEFAULT 'CONFIRMADA' NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CHECK (fecha_fin > fecha_inicio)
);

CREATE TABLE IF NOT EXISTS corridas_experimentales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  investigador_nombre VARCHAR(160) NOT NULL,
  proyecto_codigo VARCHAR(64) NOT NULL,
  parametros_corrida JSONB DEFAULT '{}'::jsonb NOT NULL,
  duracion_minutos INTEGER NOT NULL CHECK (duracion_minutos > 0),
  registrado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  ejecutado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS encuestas_post_practica (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  sesion_id UUID REFERENCES sesiones_practica(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  calificacion_orden SMALLINT NOT NULL CHECK (calificacion_orden BETWEEN 1 AND 5),
  calificacion_equipos SMALLINT NOT NULL CHECK (calificacion_equipos BETWEEN 1 AND 5),
  comentario TEXT,
  registrado_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS lecturas_iot_ambiental (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  sensor_codigo VARCHAR(64) NOT NULL,
  temperatura_c NUMERIC(5,2),
  humedad_relativa NUMERIC(5,2),
  co2_ppm INTEGER,
  alerta_umbral BOOLEAN DEFAULT false NOT NULL,
  capturado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS auditorias_consistencia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  ejecutado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  hallazgos_totales INTEGER DEFAULT 0 NOT NULL,
  detalle_hallazgos JSONB DEFAULT '[]'::jsonb NOT NULL,
  ejecutado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 9. Activar RLS multi-tenant en todas las tablas nuevas de Migración 007
DO $$
DECLARE
  tbl TEXT;
  new_tables TEXT[] := ARRAY[
    'catalogo_marcas',
    'catalogo_modelos',
    'traslados_activos',
    'bajas_patrimoniales',
    'prestamos_activos',
    'componentes_activo',
    'topologia_dependencias',
    'garantias_contratos',
    'licencias_software',
    'asignaciones_licencia',
    'jornadas_inventario',
    'escaneos_inventario',
    'residuos_peligrosos',
    'muestras_custodia',
    'calibraciones_metrologia',
    'certificados_metrologia',
    'repuestos_almacen',
    'despachos_repuestos',
    'articulos_conocimiento',
    'reservas_laboratorio',
    'corridas_experimentales',
    'encuestas_post_practica',
    'lecturas_iot_ambiental',
    'auditorias_consistencia'
  ];
BEGIN
  FOREACH tbl IN ARRAY new_tables LOOP
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I (tenant_id)', 'idx_' || tbl || '_tenant_id', tbl);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', tbl || '_tenant_isolation', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON %I USING (tenant_id = COALESCE(NULLIF(current_setting(%L, true), %L), %L)::uuid) WITH CHECK (tenant_id = COALESCE(NULLIF(current_setting(%L, true), %L), %L)::uuid)',
      tbl || '_tenant_isolation',
      tbl,
      'app.tenant_id',
      '',
      '00000000-0000-4000-8000-000000000001',
      'app.tenant_id',
      '',
      '00000000-0000-4000-8000-000000000001'
    );
  END LOOP;
END $$;

INSERT INTO schema_migrations (version)
VALUES ('007_release2_release3_89rf')
ON CONFLICT (version) DO NOTHING;

COMMIT;
