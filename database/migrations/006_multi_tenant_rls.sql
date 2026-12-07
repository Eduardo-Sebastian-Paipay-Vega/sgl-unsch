-- ==============================================================================
-- SGL-UNSCH — Migración 006: Multi-Tenant (RLS), Roles JIT y Transactional Outbox
-- Base de Datos: PostgreSQL 16
-- ==============================================================================

BEGIN;

-- 1. Catálogo de tenants (instituciones / clientes; UNSCH por defecto)
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(64) UNIQUE NOT NULL,
  nombre VARCHAR(180) NOT NULL,
  dominio_institucional VARCHAR(120),
  esta_activo BOOLEAN DEFAULT true NOT NULL,
  configuracion JSONB DEFAULT '{}'::jsonb NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

INSERT INTO tenants (id, slug, nombre, dominio_institucional)
VALUES (
  '00000000-0000-4000-8000-000000000001',
  'unsch',
  'Universidad Nacional de San Cristóbal de Huamanga',
  'unsch.edu.pe'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Roles DOCENTE y ESTUDIANTE para auto-registro JIT (P-03 aprobada el 06-dic-2026)
ALTER TABLE roles DROP CONSTRAINT IF EXISTS ck_roles_catalogo;
ALTER TABLE roles ADD CONSTRAINT ck_roles_catalogo
  CHECK (codigo_rol IN ('ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO', 'DOCENTE', 'ESTUDIANTE'));

INSERT INTO roles (codigo_rol, nombre, descripcion)
VALUES
  ('DOCENTE', 'Docente Universitario', 'Auto-registro @unsch.edu.pe: reservas, prácticas e incidencias'),
  ('ESTUDIANTE', 'Estudiante Universitario', 'Auto-registro @unsch.edu.pe: Open Lab y consulta de disponibilidad')
ON CONFLICT (codigo_rol) DO NOTHING;

-- 3. Columna tenant_id, índices y Row-Level Security (RLS) en tablas de negocio
DO $$
DECLARE
  tbl TEXT;
  target_tables TEXT[] := ARRAY[
    'facultades',
    'escuelas',
    'laboratorios',
    'puestos_trabajo',
    'usuarios',
    'activos',
    'tickets_incidencia',
    'auditoria_eventos',
    'eventos_dominio',
    'insumos',
    'grupos_practica',
    'sesiones_practica',
    'dossiers_acreditacion'
  ];
BEGIN
  FOREACH tbl IN ARRAY target_tables LOOP
    EXECUTE format(
      'ALTER TABLE %I ADD COLUMN IF NOT EXISTS tenant_id UUID NOT NULL DEFAULT %L REFERENCES tenants(id) ON DELETE RESTRICT',
      tbl,
      '00000000-0000-4000-8000-000000000001'
    );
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

-- 4. Tabla auxiliar Transactional Outbox -> Cloudflare Queues
-- Mantiene inmutable la tabla eventos_dominio (trg_eventos_append_only).
CREATE TABLE IF NOT EXISTS outbox_despacho (
  evento_id UUID PRIMARY KEY REFERENCES eventos_dominio(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001' REFERENCES tenants(id) ON DELETE RESTRICT,
  topico VARCHAR(64) NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'PUBLICADO', 'FALLIDO')),
  intentos INTEGER NOT NULL DEFAULT 0,
  ultimo_error TEXT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  publicado_en TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_outbox_pendientes
  ON outbox_despacho (estado, creado_en)
  WHERE estado = 'PENDIENTE';

-- 5. Soporte para reportes anónimos vía QR público (P-02 opción b aprobada el 06-dic-2026)
ALTER TABLE tickets_incidencia ALTER COLUMN reportado_por_id DROP NOT NULL;

INSERT INTO schema_migrations (version)
VALUES ('006_multi_tenant_rls')
ON CONFLICT (version) DO NOTHING;

COMMIT;
