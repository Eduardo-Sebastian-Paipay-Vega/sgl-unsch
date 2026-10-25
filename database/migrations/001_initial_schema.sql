-- ==============================================================================
-- SGL-UNSCH — Migración Canónica Inicial 001: Esquema Estructural Base
-- Base de Datos: PostgreSQL 16
-- Cumplimiento: Ley N.º 29733 (Datos Personales), Directiva MEF N.º 0006-2021
-- ==============================================================================

BEGIN;

-- Extensión para generación de claves UUID v4
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de control de versiones de migraciones
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- ==============================================================================
-- 1. ESTRUCTURA INSTITUCIONAL UNSCH (M1: Identidad y Gobierno)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS facultades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo_oficial VARCHAR(20) UNIQUE NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  esta_activa BOOLEAN DEFAULT true NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS escuelas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  facultad_id UUID NOT NULL REFERENCES facultades(id) ON DELETE RESTRICT,
  codigo_oficial VARCHAR(20) UNIQUE NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  esta_activa BOOLEAN DEFAULT true NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS laboratorios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  escuela_id UUID NOT NULL REFERENCES escuelas(id) ON DELETE RESTRICT,
  codigo_sala VARCHAR(30) UNIQUE NOT NULL,
  nombre_lab VARCHAR(150) NOT NULL,
  pabellon VARCHAR(60) NOT NULL,
  piso VARCHAR(20) NOT NULL,
  capacidad_puestos INTEGER DEFAULT 30 NOT NULL,
  es_multidisciplinario BOOLEAN DEFAULT false NOT NULL,
  esta_activo BOOLEAN DEFAULT true NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS puestos_trabajo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE CASCADE,
  codigo_puesto VARCHAR(20) NOT NULL,
  coordenada_x_2d NUMERIC(6, 2) DEFAULT 0.00 NOT NULL,
  coordenada_y_2d NUMERIC(6, 2) DEFAULT 0.00 NOT NULL,
  condicion VARCHAR(30) DEFAULT 'DISPONIBLE' NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT uq_lab_puesto UNIQUE (laboratorio_id, codigo_puesto)
);

-- ==============================================================================
-- 2. USUARIOS Y CONTROL DE ACCESO (RBAC Institucional)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre_completo VARCHAR(150) NOT NULL,
  dni VARCHAR(15) UNIQUE NOT NULL,
  codigo_universitario VARCHAR(20),
  esta_activo BOOLEAN DEFAULT true NOT NULL,
  ultimo_acceso TIMESTAMP WITH TIME ZONE,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo_rol VARCHAR(50) UNIQUE NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT
);

CREATE TABLE IF NOT EXISTS usuario_roles (
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  rol_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  facultad_id UUID REFERENCES facultades(id),
  laboratorio_id UUID REFERENCES laboratorios(id),
  PRIMARY KEY (usuario_id, rol_id)
);

-- ==============================================================================
-- 3. ACTIVOS Y PATRIMONIO DE LABORATORIO (M2: Activos)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS activos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo_patrimonial_unsch VARCHAR(50) UNIQUE NOT NULL,
  categoria VARCHAR(40) NOT NULL,
  marca VARCHAR(80) NOT NULL,
  modelo VARCHAR(80) NOT NULL,
  numero_serie VARCHAR(100) NOT NULL,
  condicion_tecnica VARCHAR(30) DEFAULT 'OPERATIVO' NOT NULL,
  situacion_patrimonial VARCHAR(30) DEFAULT 'ACTIVO' NOT NULL,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  puesto_id UUID REFERENCES puestos_trabajo(id) ON DELETE SET NULL,
  especificaciones_tecnicas JSONB DEFAULT '{}'::jsonb NOT NULL,
  fecha_adquisicion DATE,
  version_registro INTEGER DEFAULT 1 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_activos_lab ON activos(laboratorio_id);
CREATE INDEX idx_activos_condicion ON activos(condicion_tecnica);
CREATE INDEX idx_activos_specs ON activos USING gin (especificaciones_tecnicas);

-- ==============================================================================
-- 4. MESA DE AYUDA Y SST (M3: Soporte Técnico)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS tickets_incidencia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo_ticket VARCHAR(30) UNIQUE NOT NULL,
  activo_id UUID NOT NULL REFERENCES activos(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  reportado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tecnico_asignado_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  titulo_falla VARCHAR(200) NOT NULL,
  descripcion TEXT NOT NULL,
  prioridad VARCHAR(20) DEFAULT 'MEDIA' NOT NULL,
  estado VARCHAR(30) DEFAULT 'ABIERTO' NOT NULL,
  evidencia_fotografica_url TEXT,
  fecha_creacion TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  fecha_resolucion TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_tickets_estado ON tickets_incidencia(estado);
CREATE INDEX idx_tickets_lab ON tickets_incidencia(laboratorio_id);

-- ==============================================================================
-- 5. AUDITORÍA INMUTABLE TRANSACCIONAL WORM (M5: Integridad del Núcleo)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS auditoria_eventos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID REFERENCES usuarios(id),
  accion VARCHAR(50) NOT NULL,
  entidad VARCHAR(50) NOT NULL,
  entidad_id UUID,
  detalles JSONB NOT NULL,
  direccion_ip VARCHAR(45) NOT NULL,
  agente_usuario TEXT,
  fecha_evento TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_auditoria_fecha ON auditoria_eventos(fecha_evento);
CREATE INDEX idx_auditoria_entidad ON auditoria_eventos(entidad, entidad_id);

-- Registro de la migración en la tabla de control
INSERT INTO schema_migrations (version) VALUES ('001_initial_schema')
ON CONFLICT (version) DO NOTHING;

COMMIT;
