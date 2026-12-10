-- ==============================================================================
-- SGL-UNSCH — Migración 004: soporte, mantenimiento, metrología y SST (M3)
-- Diseño: docs/architecture/sdd/SDD-M3-support.md
-- RF esenciales: 018, 019, 021, 022, 023, 024, 025, 026, 030, 050, 059, 080, 082, 084
-- Estados: docs/requirements/modelos-estado.md §2 (máquina de estados de incidencias)
-- Convención: database/README.md (nunca editar una migración aplicada).
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. Incidencias: máquina de estados canónica, código correlativo y triaje (RF-018 a RF-023, RF-030, RF-059)
-- ------------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS seq_ticket_incidencia START WITH 1 INCREMENT BY 1;

-- Normalizar estados heredados de 001 ('ABIERTO' -> 'REGISTRADA') según modelos-estado.md §2.
UPDATE tickets_incidencia SET estado = 'REGISTRADA'
  WHERE estado NOT IN ('REGISTRADA', 'ASIGNADA', 'EN_DIAGNOSTICO', 'EN_ATENCION', 'RESUELTA', 'CERRADA', 'CANCELADA');

UPDATE tickets_incidencia SET prioridad = 'MEDIA'
  WHERE prioridad NOT IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA');

ALTER TABLE tickets_incidencia
  ALTER COLUMN estado SET DEFAULT 'REGISTRADA',
  ADD CONSTRAINT ck_tickets_estado CHECK (
    estado IN ('REGISTRADA', 'ASIGNADA', 'EN_DIAGNOSTICO', 'EN_ATENCION', 'RESUELTA', 'CERRADA', 'CANCELADA')
  ),
  ADD CONSTRAINT ck_tickets_prioridad CHECK (
    prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')
  ),
  ADD COLUMN categoria_falla VARCHAR(30) DEFAULT 'HARDWARE' NOT NULL
    CHECK (categoria_falla IN ('HARDWARE', 'SOFTWARE', 'RED', 'ELECTRICA', 'INSTRUMENTAL', 'OTRA')),
  ADD COLUMN severidad_reportada VARCHAR(20) DEFAULT 'MEDIA' NOT NULL
    CHECK (severidad_reportada IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')),
  ADD COLUMN afecta_practica_en_curso BOOLEAN DEFAULT false NOT NULL,
  ADD COLUMN informante_externo VARCHAR(150),
  ADD COLUMN respuestas_arbol_qr JSONB,
  ADD COLUMN motivo_cancelacion TEXT,
  ADD COLUMN observacion_reapertura TEXT,
  ADD COLUMN fecha_cierre TIMESTAMP WITH TIME ZONE,
  ADD COLUMN depurado_pii_en TIMESTAMP WITH TIME ZONE,
  ADD COLUMN version INTEGER DEFAULT 1 NOT NULL,
  ADD COLUMN actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  ADD CONSTRAINT ck_tickets_cancelacion_motivo CHECK (estado <> 'CANCELADA' OR motivo_cancelacion IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_tickets_activo_abiertos
  ON tickets_incidencia(activo_id, prioridad)
  WHERE estado NOT IN ('RESUELTA', 'CERRADA', 'CANCELADA');

CREATE INDEX IF NOT EXISTS idx_tickets_resueltas_cierre_tacito
  ON tickets_incidencia(fecha_resolucion)
  WHERE estado = 'RESUELTA';

CREATE TRIGGER trg_tickets_actualizado BEFORE UPDATE ON tickets_incidencia
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

-- ------------------------------------------------------------------------------
-- 2. Diagnóstico técnico preliminar (RF-024, DEC-01)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS diagnosticos_incidencia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incidencia_id UUID NOT NULL REFERENCES tickets_incidencia(id) ON DELETE RESTRICT,
  tecnico_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  causa_raiz TEXT NOT NULL,
  accion_propuesta TEXT NOT NULL,
  tiempo_estimado_minutos INTEGER NOT NULL CHECK (tiempo_estimado_minutos > 0),
  requiere_repuestos BOOLEAN DEFAULT false NOT NULL,
  detalle_repuestos TEXT,
  registrado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_diagnosticos_incidencia ON diagnosticos_incidencia(incidencia_id, registrado_en DESC);
CREATE TRIGGER trg_diagnosticos_append_only BEFORE UPDATE OR DELETE ON diagnosticos_incidencia
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();

-- ------------------------------------------------------------------------------
-- 3. Mantenimiento correctivo (RF-025, INV-ACT-03, INV-ACT-04, INV-INC-03)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS mantenimientos_correctivos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incidencia_id UUID NOT NULL REFERENCES tickets_incidencia(id) ON DELETE RESTRICT,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  tecnico_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  acciones_realizadas TEXT NOT NULL,
  resultado VARCHAR(20) NOT NULL CHECK (resultado IN ('EXITOSO', 'FALLIDO')),
  observaciones TEXT,
  duracion_minutos INTEGER NOT NULL CHECK (duracion_minutos > 0),
  ejecutado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mantenimientos_corr_incidencia ON mantenimientos_correctivos(incidencia_id);
CREATE INDEX IF NOT EXISTS idx_mantenimientos_corr_activo ON mantenimientos_correctivos(activo_id, ejecutado_en DESC);
CREATE TRIGGER trg_mantenimientos_corr_append_only BEFORE UPDATE OR DELETE ON mantenimientos_correctivos
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();

-- ------------------------------------------------------------------------------
-- 4. Programación y ejecución de mantenimiento preventivo (RF-026, RF-050, P-05)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ordenes_mantenimiento_preventivo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  programado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tecnico_asignado_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  fecha_programada DATE NOT NULL,
  checklist_plantilla JSONB NOT NULL,
  estado VARCHAR(20) DEFAULT 'PROGRAMADO' NOT NULL
    CHECK (estado IN ('PROGRAMADO', 'EN_EJECUCION', 'COMPLETADO', 'CANCELADO')),
  resultado VARCHAR(20) CHECK (resultado IN ('EXITOSO', 'FALLIDO')),
  checklist_ejecutado JSONB,
  observaciones TEXT,
  iniciado_en TIMESTAMP WITH TIME ZONE,
  completado_en TIMESTAMP WITH TIME ZONE,
  version INTEGER DEFAULT 1 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT ck_preventivo_completado CHECK (
    estado <> 'COMPLETADO' OR (resultado IS NOT NULL AND checklist_ejecutado IS NOT NULL AND completado_en IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_preventivos_activo_fecha ON ordenes_mantenimiento_preventivo(activo_id, fecha_programada);
CREATE INDEX IF NOT EXISTS idx_preventivos_lab_estado ON ordenes_mantenimiento_preventivo(laboratorio_id, estado, fecha_programada);
CREATE TRIGGER trg_preventivos_actualizado BEFORE UPDATE ON ordenes_mantenimiento_preventivo
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

-- ------------------------------------------------------------------------------
-- 5. Seguridad y Salud en el Trabajo - SST: Hojas MSDS, EPP e Inspecciones (RF-080, RF-082)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hojas_seguridad_msds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo_sustancia VARCHAR(40) UNIQUE NOT NULL CHECK (codigo_sustancia = upper(codigo_sustancia)),
  nombre_sustancia VARCHAR(150) NOT NULL,
  pictogramas_sga JSONB DEFAULT '[]'::jsonb NOT NULL,
  epp_obligatorio JSONB NOT NULL,
  instrucciones_emergencia TEXT NOT NULL,
  documento_url TEXT NOT NULL,
  vigente BOOLEAN DEFAULT true NOT NULL,
  version INTEGER DEFAULT 1 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TRIGGER trg_msds_actualizado BEFORE UPDATE ON hojas_seguridad_msds
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

CREATE TABLE IF NOT EXISTS verificaciones_epp_practica (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  sesion_referencia VARCHAR(80) NOT NULL,
  responsable_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  epp_exigido JSONB NOT NULL,
  conformidad_total BOOLEAN NOT NULL,
  observaciones TEXT,
  registrado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TRIGGER trg_verificaciones_epp_append_only BEFORE UPDATE OR DELETE ON verificaciones_epp_practica
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();

CREATE TABLE IF NOT EXISTS dispositivos_emergencia_sst (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  codigo_dispositivo VARCHAR(40) UNIQUE NOT NULL,
  tipo_dispositivo VARCHAR(30) NOT NULL
    CHECK (tipo_dispositivo IN ('EXTINTOR', 'DUCHA_EMERGENCIA', 'LAVAOJOS', 'BOTIQUIN', 'DETECTOR_HUMO', 'ALARMA')),
  ubicacion_detalle VARCHAR(120) NOT NULL,
  fecha_vencimiento_carga DATE,
  estado_operativo VARCHAR(20) DEFAULT 'VIGENTE' NOT NULL
    CHECK (estado_operativo IN ('VIGENTE', 'OBSERVADO', 'VENCIDO')),
  version INTEGER DEFAULT 1 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TRIGGER trg_dispositivos_sst_actualizado BEFORE UPDATE ON dispositivos_emergencia_sst
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

CREATE TABLE IF NOT EXISTS inspecciones_dispositivos_sst (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dispositivo_id UUID NOT NULL REFERENCES dispositivos_emergencia_sst(id) ON DELETE RESTRICT,
  inspector_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  checklist_resultado JSONB NOT NULL,
  resultado VARCHAR(20) NOT NULL CHECK (resultado IN ('CONFORME', 'NO_CONFORME')),
  observaciones TEXT,
  inspeccionado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_inspecciones_sst_dispositivo ON inspecciones_dispositivos_sst(dispositivo_id, inspeccionado_en DESC);
CREATE TRIGGER trg_inspecciones_sst_append_only BEFORE UPDATE OR DELETE ON inspecciones_dispositivos_sst
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();

-- ------------------------------------------------------------------------------
-- 6. Préstamo de kits de instrumental menor con checklist y aceptación digital (RF-084, C-19)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS prestamos_kits_instrumental (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  responsable_entrega_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  receptor_identificacion VARCHAR(120) NOT NULL,
  receptor_nombre VARCHAR(150) NOT NULL,
  items_checklist JSONB NOT NULL,
  trazo_aceptacion_hash CHAR(64) NOT NULL,
  estado VARCHAR(20) DEFAULT 'ABIERTO' NOT NULL CHECK (estado IN ('ABIERTO', 'DEVUELTO', 'DEVUELTO_CON_OBSERVACION')),
  entregado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  devuelto_en TIMESTAMP WITH TIME ZONE,
  observaciones_devolucion TEXT,
  version INTEGER DEFAULT 1 NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_prestamos_kits_lab ON prestamos_kits_instrumental(laboratorio_id, estado);

INSERT INTO schema_migrations (version) VALUES ('004_soporte_mantenimiento_sst')
ON CONFLICT (version) DO NOTHING;

COMMIT;
