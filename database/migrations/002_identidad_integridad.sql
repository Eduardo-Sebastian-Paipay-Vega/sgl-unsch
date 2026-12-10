-- ==============================================================================
-- SGL-UNSCH — Migración 002: identidad, estructura organizacional e integridad
-- Módulos M1 y M5. Diseño: docs/architecture/sdd/SDD-M1-M5-identity-integrity.md
-- RF: 001, 002, 003, 004, 005, 006, 037, 038, 039, 051
-- Convención: database/README.md (nunca editar una migración aplicada).
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 0. Utilidades comunes
-- ------------------------------------------------------------------------------

-- Mantiene actualizado_en en cada UPDATE (sdd_rules §2.4).
CREATE OR REPLACE FUNCTION fn_set_actualizado_en() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.actualizado_en := CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;

-- Impide UPDATE y DELETE en tablas append-only (RN-SEG-01, RN-ANL-01).
CREATE OR REPLACE FUNCTION fn_bloquear_mutacion() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La tabla % es de solo inserción (append-only)', TG_TABLE_NAME
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. Estructura organizacional (RF-003, RF-004, RF-005)
-- ------------------------------------------------------------------------------

-- RN-ORG-01: la sigla de la facultad (codigo_oficial) es única y en mayúsculas.
UPDATE facultades SET codigo_oficial = upper(codigo_oficial) WHERE codigo_oficial <> upper(codigo_oficial);
ALTER TABLE facultades
  ADD COLUMN actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  ADD COLUMN version INTEGER DEFAULT 1 NOT NULL,
  ADD CONSTRAINT ck_facultades_codigo_mayusculas CHECK (codigo_oficial = upper(codigo_oficial));

-- RN-ORG-04: el código de escuela es único y en mayúsculas.
UPDATE escuelas SET codigo_oficial = upper(codigo_oficial) WHERE codigo_oficial <> upper(codigo_oficial);
ALTER TABLE escuelas
  ADD COLUMN actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  ADD COLUMN version INTEGER DEFAULT 1 NOT NULL,
  ADD CONSTRAINT ck_escuelas_codigo_mayusculas CHECK (codigo_oficial = upper(codigo_oficial));
CREATE INDEX IF NOT EXISTS idx_escuelas_facultad ON escuelas(facultad_id);

-- RN-ORG-05, RN-ORG-06, RN-ORG-09: código de ambiente inmutable; los depósitos admiten capacidad 0.
ALTER TABLE laboratorios
  ADD COLUMN tipo_ambiente VARCHAR(20) DEFAULT 'LABORATORIO' NOT NULL
    CHECK (tipo_ambiente IN ('LABORATORIO', 'DEPOSITO')),
  ADD COLUMN actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  ADD COLUMN version INTEGER DEFAULT 1 NOT NULL,
  ADD CONSTRAINT ck_laboratorios_capacidad CHECK (
    capacidad_puestos > 0 OR (tipo_ambiente = 'DEPOSITO' AND capacidad_puestos = 0)
  );
CREATE INDEX IF NOT EXISTS idx_laboratorios_escuela ON laboratorios(escuela_id);

-- RN-ORG-05: el código de sala no cambia una vez creado.
CREATE OR REPLACE FUNCTION fn_laboratorio_codigo_inmutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.codigo_sala IS DISTINCT FROM OLD.codigo_sala THEN
    RAISE EXCEPTION 'El código de ambiente % es inmutable (RN-ORG-05)', OLD.codigo_sala
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_laboratorios_codigo_inmutable BEFORE UPDATE OF codigo_sala ON laboratorios
  FOR EACH ROW EXECUTE FUNCTION fn_laboratorio_codigo_inmutable();

CREATE TRIGGER trg_facultades_actualizado BEFORE UPDATE ON facultades
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();
CREATE TRIGGER trg_escuelas_actualizado BEFORE UPDATE ON escuelas
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();
CREATE TRIGGER trg_laboratorios_actualizado BEFORE UPDATE ON laboratorios
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

-- ------------------------------------------------------------------------------
-- 2. Usuarios, roles y ámbitos (RF-001, RF-002, RF-051)
-- ------------------------------------------------------------------------------

-- RF-051 EN-05: estado de la cuenta. RN-SEG-13: sin cuenta activa sin persona identificada.
-- PM-04: el DNI pasa a opcional (minimización, Ley 29733) hasta que se decida si el MVP lo necesita.
ALTER TABLE usuarios
  ADD COLUMN estado_cuenta VARCHAR(20) DEFAULT 'ACTIVO' NOT NULL
    CHECK (estado_cuenta IN ('ACTIVO', 'SUSPENDIDO', 'INACTIVO')),
  ADD COLUMN version INTEGER DEFAULT 1 NOT NULL,
  ALTER COLUMN dni DROP NOT NULL,
  ADD CONSTRAINT ck_usuarios_email_minusculas CHECK (email = lower(email));
UPDATE usuarios SET estado_cuenta = CASE WHEN esta_activo THEN 'ACTIVO' ELSE 'INACTIVO' END;
ALTER TABLE usuarios DROP COLUMN esta_activo;
CREATE TRIGGER trg_usuarios_actualizado BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

-- RN-SEG-24 (decisión P-03, provisional): catálogo cerrado de 4 roles. Los roles heredados
-- del esquema inicial se retiran si ningún usuario los tiene; si alguno los tiene, la
-- migración se detiene para que se reasignen a mano (no se adivina la equivalencia).
DO $$
DECLARE
  en_uso INTEGER;
BEGIN
  SELECT count(*) INTO en_uso
  FROM usuario_roles ur JOIN roles r ON r.id = ur.rol_id
  WHERE r.codigo_rol NOT IN ('ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO');
  IF en_uso > 0 THEN
    RAISE EXCEPTION 'Hay % asignaciones de roles fuera del catálogo de 4 roles: reasígnelas antes de migrar', en_uso;
  END IF;
END;
$$;
DELETE FROM roles WHERE codigo_rol NOT IN ('ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO');
INSERT INTO roles (codigo_rol, nombre, descripcion) VALUES
  ('ADMIN', 'Administrador del sistema (OTIC)', 'Ámbito global: usuarios, estructura organizacional, catálogos y autorización de bajas'),
  ('RESPONSABLE_FACULTAD', 'Responsable de Facultad', 'Consulta de indicadores, reportes y evidencias de las facultades a su cargo'),
  ('RESPONSABLE_LAB', 'Responsable de Laboratorio', 'Custodia de bienes, incidencias, préstamos y prácticas de los laboratorios a su cargo'),
  ('TECNICO', 'Técnico de Soporte', 'Diagnóstico, mantenimiento correctivo y preventivo, y dictamen técnico de bajas')
ON CONFLICT (codigo_rol) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion;
ALTER TABLE roles ADD CONSTRAINT ck_roles_catalogo
  CHECK (codigo_rol IN ('ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO'));

-- El ámbito deja de vivir en usuario_roles (su clave primaria impedía varios laboratorios
-- por rol) y pasa a ambitos_usuario: una fila por facultad o laboratorio asignado.
ALTER TABLE usuario_roles
  DROP COLUMN facultad_id,
  DROP COLUMN laboratorio_id,
  ADD COLUMN asignado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  ADD COLUMN asignado_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT;

-- RN-SEG-06, RN-SEG-07: ámbito de cada usuario. ADMIN no lleva filas (ámbito global).
-- RESPONSABLE_FACULTAD recibe facultades; RESPONSABLE_LAB y TECNICO, laboratorios.
CREATE TABLE IF NOT EXISTS ambitos_usuario (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  facultad_id UUID REFERENCES facultades(id) ON DELETE RESTRICT,
  laboratorio_id UUID REFERENCES laboratorios(id) ON DELETE RESTRICT,
  asignado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  asignado_por_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT ck_ambito_un_nivel CHECK ((facultad_id IS NULL) <> (laboratorio_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ambito_facultad ON ambitos_usuario(usuario_id, facultad_id) WHERE facultad_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_ambito_laboratorio ON ambitos_usuario(usuario_id, laboratorio_id) WHERE laboratorio_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ambitos_laboratorio ON ambitos_usuario(laboratorio_id);

-- RF-006: designación formal de responsables (custodios) de laboratorio, con historial.
CREATE TABLE IF NOT EXISTS laboratorio_responsables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  documento_designacion VARCHAR(120) NOT NULL,
  es_principal BOOLEAN DEFAULT false NOT NULL,
  fecha_inicio DATE DEFAULT CURRENT_DATE NOT NULL,
  fecha_fin DATE,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT ck_responsable_fechas CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio)
);
-- RF-006 EX-02: una sola designación vigente por persona y sala.
CREATE UNIQUE INDEX IF NOT EXISTS uq_responsable_vigente
  ON laboratorio_responsables(laboratorio_id, usuario_id) WHERE fecha_fin IS NULL;
-- Un único responsable principal vigente por laboratorio (RN-ORG-07 exige al menos uno con activos).
CREATE UNIQUE INDEX IF NOT EXISTS uq_responsable_principal_vigente
  ON laboratorio_responsables(laboratorio_id) WHERE fecha_fin IS NULL AND es_principal;

-- ------------------------------------------------------------------------------
-- 3. Auditoría técnica inmutable (RF-037)
-- ------------------------------------------------------------------------------

-- RN-SEG-20: la escribe el servicio de dominio en su transacción, también en procesos sin
-- HTTP: por eso la IP es opcional y el actor puede ser un proceso del sistema
-- (por ejemplo 'SISTEMA:cierre-tacito', RN-INC-20).
ALTER TABLE auditoria_eventos
  ALTER COLUMN direccion_ip DROP NOT NULL,
  ADD COLUMN actor_sistema VARCHAR(60),
  ADD COLUMN correlation_id VARCHAR(128),
  ADD CONSTRAINT ck_auditoria_actor CHECK (usuario_id IS NOT NULL OR actor_sistema IS NOT NULL),
  ADD CONSTRAINT ck_auditoria_actor_sistema CHECK (actor_sistema IS NULL OR actor_sistema LIKE 'SISTEMA:%');
CREATE INDEX IF NOT EXISTS idx_auditoria_usuario ON auditoria_eventos(usuario_id, fecha_evento);

-- RN-SEG-01: append-only. RN-SEG-25: no se depura.
CREATE TRIGGER trg_auditoria_append_only BEFORE UPDATE OR DELETE ON auditoria_eventos
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();
CREATE TRIGGER trg_auditoria_sin_truncate BEFORE TRUNCATE ON auditoria_eventos
  FOR EACH STATEMENT EXECUTE FUNCTION fn_bloquear_mutacion();

-- ------------------------------------------------------------------------------
-- 4. Historial de dominio (RF-031, RN-ANL-22; separa historial y auditoría, C-13)
-- ------------------------------------------------------------------------------

-- Eventos de negocio legibles (cambios de estado, ubicación, custodia, especificaciones,
-- transiciones de incidencia). Lo escribe el servicio de dominio en la misma transacción
-- que el cambio. La auditoría técnica (quién, desde dónde, qué petición) va aparte.
CREATE TABLE IF NOT EXISTS eventos_dominio (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entidad VARCHAR(30) NOT NULL CHECK (entidad IN ('ACTIVO', 'INCIDENCIA', 'ORDEN_PREVENTIVA', 'LABORATORIO')),
  entidad_id UUID NOT NULL,
  tipo_evento VARCHAR(50) NOT NULL,
  estado_previo VARCHAR(30),
  estado_nuevo VARCHAR(30),
  motivo TEXT,
  datos JSONB DEFAULT '{}'::jsonb NOT NULL,
  usuario_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  actor_sistema VARCHAR(60),
  ocurrido_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT ck_evento_actor CHECK (usuario_id IS NOT NULL OR actor_sistema IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_eventos_entidad ON eventos_dominio(entidad, entidad_id, ocurrido_en DESC);
CREATE TRIGGER trg_eventos_append_only BEFORE UPDATE OR DELETE ON eventos_dominio
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();

-- ------------------------------------------------------------------------------
-- 5. Idempotencia durable de operaciones patrimoniales críticas (RF-038, RN-SEG-23)
-- ------------------------------------------------------------------------------

-- Las demás operaciones guardan la clave en Redis (idempotency:*, 24 h, RN-SEG-16).
CREATE TABLE IF NOT EXISTS idempotencia_operaciones (
  clave UUID PRIMARY KEY,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  operacion VARCHAR(80) NOT NULL,
  hash_peticion CHAR(64) NOT NULL,
  estado VARCHAR(20) DEFAULT 'EN_PROCESO' NOT NULL CHECK (estado IN ('EN_PROCESO', 'COMPLETADA')),
  codigo_respuesta SMALLINT,
  cuerpo_respuesta JSONB,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  expira_en TIMESTAMP WITH TIME ZONE NOT NULL,
  CONSTRAINT ck_idempotencia_completa CHECK (
    estado = 'EN_PROCESO' OR (codigo_respuesta IS NOT NULL AND cuerpo_respuesta IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_idempotencia_expira ON idempotencia_operaciones(expira_en);

INSERT INTO schema_migrations (version) VALUES ('002_identidad_integridad')
ON CONFLICT (version) DO NOTHING;

COMMIT;
