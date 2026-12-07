-- ==============================================================================
-- SGL-UNSCH — Migración 005: gestión académica, mapa 2D, analítica y dossier (M4 y M6)
-- Diseño: docs/architecture/sdd/SDD-M4-M6-analytics-academic.md
-- RF esenciales: 031 (tabla eventos_dominio en 002), 033, 054, 055, 058, 079, 087
-- Convención: database/README.md (nunca editar una migración aplicada).
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. Puestos de trabajo y layout 2D del laboratorio (RF-053, RF-058)
-- ------------------------------------------------------------------------------

-- Alinear puestos_trabajo de 001 con sdd_rules §2: estado propio de estación y version.
UPDATE puestos_trabajo SET condicion = 'HABILITADO'
  WHERE condicion NOT IN ('HABILITADO', 'INHABILITADO');

ALTER TABLE puestos_trabajo
  ALTER COLUMN condicion SET DEFAULT 'HABILITADO',
  ADD CONSTRAINT ck_puestos_condicion CHECK (condicion IN ('HABILITADO', 'INHABILITADO')),
  ADD COLUMN etiqueta VARCHAR(60),
  ADD COLUMN version INTEGER DEFAULT 1 NOT NULL,
  ADD COLUMN actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL;

CREATE TRIGGER trg_puestos_actualizado BEFORE UPDATE ON puestos_trabajo
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

-- ------------------------------------------------------------------------------
-- 2. Grupos académicos y asignación de estudiantes a puestos (RF-054)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS grupos_practica (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  periodo_academico VARCHAR(20) NOT NULL CHECK (periodo_academico ~ '^[0-9]{4}-(I|II|0)$'),
  codigo_asignatura VARCHAR(30) NOT NULL,
  nombre_asignatura VARCHAR(150) NOT NULL,
  grupo_codigo VARCHAR(20) NOT NULL,
  docente_responsable_nombre VARCHAR(150) NOT NULL,
  registrado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  version INTEGER DEFAULT 1 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT uq_grupo_practica UNIQUE (laboratorio_id, periodo_academico, codigo_asignatura, grupo_codigo)
);
CREATE TRIGGER trg_grupos_practica_actualizado BEFORE UPDATE ON grupos_practica
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

CREATE TABLE IF NOT EXISTS matriculas_puesto_grupo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  grupo_id UUID NOT NULL REFERENCES grupos_practica(id) ON DELETE RESTRICT,
  puesto_id UUID NOT NULL REFERENCES puestos_trabajo(id) ON DELETE RESTRICT,
  codigo_estudiante VARCHAR(20) NOT NULL,
  nombre_estudiante VARCHAR(150) NOT NULL,
  asignado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  asignado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT uq_grupo_puesto UNIQUE (grupo_id, puesto_id),
  CONSTRAINT uq_grupo_estudiante UNIQUE (grupo_id, codigo_estudiante)
);
CREATE INDEX IF NOT EXISTS idx_matriculas_grupo ON matriculas_puesto_grupo(grupo_id);

-- ------------------------------------------------------------------------------
-- 3. Sesiones de práctica, asistencia inmutable y despacho de insumos (RF-055, RF-079)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS sesiones_practica (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  grupo_id UUID NOT NULL REFERENCES grupos_practica(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  tema_practica VARCHAR(200) NOT NULL,
  guia_practica_codigo VARCHAR(60),
  estado VARCHAR(20) DEFAULT 'ABIERTA' NOT NULL CHECK (estado IN ('ABIERTA', 'CERRADA')),
  asistencias_detalle JSONB DEFAULT '[]'::jsonb NOT NULL,
  incidencias_observadas TEXT,
  abierta_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  cerrada_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  abierta_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  cerrada_en TIMESTAMP WITH TIME ZONE,
  hash_bitacora CHAR(64),
  version INTEGER DEFAULT 1 NOT NULL,
  CONSTRAINT ck_sesion_cerrada CHECK (
    estado = 'ABIERTA' OR (cerrada_en IS NOT NULL AND cerrada_por_id IS NOT NULL AND hash_bitacora IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_sesiones_lab_fecha ON sesiones_practica(laboratorio_id, abierta_en DESC);

-- RN-ACA-04 / RNF-INT-04: una sesión CERRADA es inmutable.
CREATE OR REPLACE FUNCTION fn_sesion_cerrada_inmutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.estado = 'CERRADA' THEN
    RAISE EXCEPTION 'La bitácora de sesión cerrada % es inmutable', OLD.id
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
CREATE TRIGGER trg_sesion_cerrada_inmutable BEFORE UPDATE OR DELETE ON sesiones_practica
  FOR EACH ROW EXECUTE FUNCTION fn_sesion_cerrada_inmutable();

-- RF-079: vincula kardex_movimientos con sesiones_practica.
ALTER TABLE kardex_movimientos
  ADD CONSTRAINT fk_kardex_sesion FOREIGN KEY (referencia_sesion_id) REFERENCES sesiones_practica(id) ON DELETE RESTRICT;

-- ------------------------------------------------------------------------------
-- 4. Dossier de evidencias para licenciamiento SUNEDU y acreditación ICACIT (RF-087)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dossiers_acreditacion (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  escuela_id UUID NOT NULL REFERENCES escuelas(id) ON DELETE RESTRICT,
  periodo_academico VARCHAR(20) NOT NULL,
  estandar VARCHAR(20) NOT NULL CHECK (estandar IN ('SUNEDU', 'ICACIT', 'AMBOS')),
  resumen_indicadores JSONB NOT NULL,
  hash_integridad CHAR(64) NOT NULL,
  generado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  generado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_dossiers_escuela_periodo ON dossiers_acreditacion(escuela_id, periodo_academico);
CREATE TRIGGER trg_dossiers_append_only BEFORE UPDATE OR DELETE ON dossiers_acreditacion
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();

INSERT INTO schema_migrations (version) VALUES ('005_academico_analitica')
ON CONFLICT (version) DO NOTHING;

COMMIT;
