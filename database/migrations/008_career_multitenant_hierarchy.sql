-- ==============================================================================
-- SGL-UNSCH — Migración 008: Multi-Tenant Jerárquico (UNSCH -> Facultad -> Carrera),
-- Subdominios por portal, FORCE ROW LEVEL SECURITY en 57 tablas operativas
-- y unicidades compuestas por tenant para mini-ecosistemas independientes.
-- Base de Datos: PostgreSQL 16+
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. Jerarquía 3 niveles y subdominio en catálogo de tenants
-- ------------------------------------------------------------------------------
ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS tipo_tenant VARCHAR(20) NOT NULL DEFAULT 'INSTITUCION',
  ADD COLUMN IF NOT EXISTS parent_tenant_id UUID REFERENCES tenants(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS subdominio VARCHAR(63),
  ADD COLUMN IF NOT EXISTS facultad_id UUID REFERENCES facultades(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS escuela_id UUID REFERENCES escuelas(id) ON DELETE SET NULL;

ALTER TABLE tenants DROP CONSTRAINT IF EXISTS ck_tenants_tipo;
ALTER TABLE tenants ADD CONSTRAINT ck_tenants_tipo
  CHECK (tipo_tenant IN ('INSTITUCION', 'FACULTAD', 'CARRERA'));

ALTER TABLE tenants DROP CONSTRAINT IF EXISTS ck_tenants_subdominio;
ALTER TABLE tenants ADD CONSTRAINT ck_tenants_subdominio
  CHECK (subdominio IS NULL OR subdominio ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$');

ALTER TABLE tenants DROP CONSTRAINT IF EXISTS ck_tenants_jerarquia;
ALTER TABLE tenants ADD CONSTRAINT ck_tenants_jerarquia
  CHECK (
    (tipo_tenant = 'INSTITUCION' AND parent_tenant_id IS NULL)
    OR (tipo_tenant IN ('FACULTAD', 'CARRERA') AND parent_tenant_id IS NOT NULL)
  );

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenants_subdominio
  ON tenants (lower(subdominio))
  WHERE subdominio IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tenants_parent_tenant_id
  ON tenants (parent_tenant_id);

UPDATE tenants
SET
  tipo_tenant = 'INSTITUCION',
  parent_tenant_id = NULL,
  subdominio = COALESCE(subdominio, 'unsch')
WHERE id = '00000000-0000-4000-8000-000000000001';

CREATE OR REPLACE FUNCTION public.fn_validate_tenant_hierarchy()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  parent_tipo VARCHAR(20);
BEGIN
  IF NEW.subdominio IS NOT NULL THEN
    NEW.subdominio := lower(btrim(NEW.subdominio));
  END IF;

  IF NEW.parent_tenant_id IS NOT NULL AND NEW.parent_tenant_id = NEW.id THEN
    RAISE EXCEPTION 'Un tenant no puede ser padre de sí mismo (%).', NEW.id;
  END IF;

  IF NEW.tipo_tenant = 'INSTITUCION' THEN
    IF NEW.parent_tenant_id IS NOT NULL THEN
      RAISE EXCEPTION 'Un tenant INSTITUCION no puede tener parent_tenant_id.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.parent_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Todo tenant de tipo % requiere parent_tenant_id.', NEW.tipo_tenant;
  END IF;

  SELECT tipo_tenant INTO parent_tipo FROM public.tenants WHERE id = NEW.parent_tenant_id;
  IF parent_tipo IS NULL THEN
    RAISE EXCEPTION 'El parent_tenant_id (%) no existe.', NEW.parent_tenant_id;
  END IF;

  IF NEW.tipo_tenant = 'FACULTAD' AND parent_tipo <> 'INSTITUCION' THEN
    RAISE EXCEPTION 'Un tenant FACULTAD solo puede colgar de un tenant INSTITUCION (padre actual: %).', parent_tipo;
  END IF;

  IF NEW.tipo_tenant = 'CARRERA' AND parent_tipo NOT IN ('FACULTAD', 'INSTITUCION') THEN
    RAISE EXCEPTION 'Un tenant CARRERA solo puede colgar de FACULTAD o INSTITUCION (padre actual: %).', parent_tipo;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenants_parent_hierarchy ON tenants;
CREATE TRIGGER trg_tenants_parent_hierarchy
  BEFORE INSERT OR UPDATE ON tenants
  FOR EACH ROW EXECUTE FUNCTION public.fn_validate_tenant_hierarchy();

-- ------------------------------------------------------------------------------
-- 2. Ámbitos de usuario: agregar soporte explícito por escuela/carrera
-- ------------------------------------------------------------------------------
ALTER TABLE ambitos_usuario
  ADD COLUMN IF NOT EXISTS escuela_id UUID REFERENCES escuelas(id) ON DELETE RESTRICT;

ALTER TABLE ambitos_usuario DROP CONSTRAINT IF EXISTS ck_ambito_un_nivel;
ALTER TABLE ambitos_usuario ADD CONSTRAINT ck_ambito_un_nivel
  CHECK (((facultad_id IS NOT NULL)::int + (escuela_id IS NOT NULL)::int + (laboratorio_id IS NOT NULL)::int) = 1);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ambito_escuela
  ON ambitos_usuario (usuario_id, escuela_id)
  WHERE escuela_id IS NOT NULL;

-- Permitir también actores de sistema públicos/JIT históricos y prefijo SISTEMA:*
ALTER TABLE auditoria_eventos DROP CONSTRAINT IF EXISTS ck_auditoria_actor_sistema;
ALTER TABLE auditoria_eventos ADD CONSTRAINT ck_auditoria_actor_sistema
  CHECK (actor_sistema IS NULL OR actor_sistema LIKE 'SISTEMA:%' OR actor_sistema IN ('PUBLIC_QR', 'JIT_PROVISIONER'));

-- ------------------------------------------------------------------------------
-- 3. Funciones SQL de contexto RLS y resolución recursiva de subárbol
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_app_tenant_id()
RETURNS UUID
LANGUAGE SQL
STABLE
AS $$
  SELECT COALESCE(
    NULLIF(current_setting('app.tenant_id', true), '')::uuid,
    '00000000-0000-4000-8000-000000000001'::uuid
  );
$$;

CREATE OR REPLACE FUNCTION public.tenant_descendant_ids(root_tenant_id UUID)
RETURNS SETOF UUID
LANGUAGE SQL
STABLE
AS $$
  WITH RECURSIVE tree AS (
    SELECT id
    FROM public.tenants
    WHERE id = root_tenant_id AND esta_activo = TRUE
    UNION ALL
    SELECT t.id
    FROM public.tenants t
    INNER JOIN tree tr ON t.parent_tenant_id = tr.id
    WHERE t.esta_activo = TRUE
  )
  SELECT id FROM tree;
$$;

CREATE OR REPLACE FUNCTION public.tenant_access_allowed(row_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT
    COALESCE(current_setting('app.tenant_bypass', true), '') = '1'
    OR COALESCE(current_setting('app.tenant_scope_mode', true), '') = 'GLOBAL'
    OR (
      NULLIF(current_setting('app.allowed_tenant_ids', true), '') IS NOT NULL
      AND row_tenant_id = ANY(string_to_array(current_setting('app.allowed_tenant_ids', true), ',')::uuid[])
    )
    OR row_tenant_id = public.current_app_tenant_id();
$$;

CREATE OR REPLACE FUNCTION public.tenant_write_allowed(row_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT
    COALESCE(current_setting('app.tenant_bypass', true), '') = '1'
    OR COALESCE(current_setting('app.tenant_scope_mode', true), '') = 'GLOBAL'
    OR (
      NULLIF(current_setting('app.allowed_tenant_ids', true), '') IS NOT NULL
      AND row_tenant_id = ANY(string_to_array(current_setting('app.allowed_tenant_ids', true), ',')::uuid[])
    )
    OR row_tenant_id = public.current_app_tenant_id();
$$;

-- ------------------------------------------------------------------------------
-- 4. FORCE ROW LEVEL SECURITY + tenant_id uniforme en TODAS las tablas de negocio
--    (Excluye solo catálogos globales/sistema: schema_migrations, tenants, roles,
--    categorias_activo, tipos_laboratorio y esquemas_atributos)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  rec RECORD;
  pol RECORD;
BEGIN
  FOR rec IN
    SELECT c.relname AS tbl
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relname NOT IN (
        'schema_migrations',
        'tenants',
        'roles',
        'categorias_activo',
        'tipos_laboratorio',
        'esquemas_atributos'
      )
    ORDER BY c.relname
  LOOP
    EXECUTE format(
      'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS tenant_id UUID NOT NULL DEFAULT public.current_app_tenant_id() REFERENCES public.tenants(id) ON DELETE RESTRICT',
      rec.tbl
    );
    EXECUTE format(
      'ALTER TABLE public.%I ALTER COLUMN tenant_id SET DEFAULT public.current_app_tenant_id()',
      rec.tbl
    );
    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS %I ON public.%I (tenant_id)',
      'idx_' || rec.tbl || '_tenant_id',
      rec.tbl
    );

    -- Limpiar políticas heredadas para reemplazarlas por la política jerárquica única
    FOR pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = rec.tbl
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, rec.tbl);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', rec.tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', rec.tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (public.tenant_access_allowed(tenant_id)) WITH CHECK (public.tenant_write_allowed(tenant_id))',
      'tenant_hierarchy_rls_policy',
      rec.tbl
    );
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 5. Unicidades compuestas por tenant para operación independiente entre carreras
-- ------------------------------------------------------------------------------
ALTER TABLE facultades DROP CONSTRAINT IF EXISTS facultades_codigo_oficial_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_facultades_tenant_codigo') THEN
    ALTER TABLE facultades ADD CONSTRAINT uq_facultades_tenant_codigo UNIQUE (tenant_id, codigo_oficial);
  END IF;
END $$;

ALTER TABLE escuelas DROP CONSTRAINT IF EXISTS escuelas_codigo_oficial_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_escuelas_tenant_codigo') THEN
    ALTER TABLE escuelas ADD CONSTRAINT uq_escuelas_tenant_codigo UNIQUE (tenant_id, codigo_oficial);
  END IF;
END $$;

ALTER TABLE laboratorios DROP CONSTRAINT IF EXISTS laboratorios_codigo_sala_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_laboratorios_tenant_codigo') THEN
    ALTER TABLE laboratorios ADD CONSTRAINT uq_laboratorios_tenant_codigo UNIQUE (tenant_id, codigo_sala);
  END IF;
END $$;

ALTER TABLE activos DROP CONSTRAINT IF EXISTS activos_codigo_patrimonial_unsch_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_activos_tenant_codigo') THEN
    ALTER TABLE activos ADD CONSTRAINT uq_activos_tenant_codigo UNIQUE (tenant_id, codigo_institucional);
  END IF;
END $$;

DROP INDEX IF EXISTS uq_activos_marca_serie;
CREATE UNIQUE INDEX IF NOT EXISTS uq_activos_tenant_marca_serie
  ON public.activos (tenant_id, upper(btrim(marca)), serie_normalizada)
  WHERE serie_normalizada IS NOT NULL;

ALTER TABLE tickets_incidencia DROP CONSTRAINT IF EXISTS tickets_incidencia_codigo_ticket_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_tickets_tenant_codigo') THEN
    ALTER TABLE tickets_incidencia ADD CONSTRAINT uq_tickets_tenant_codigo UNIQUE (tenant_id, codigo_ticket);
  END IF;
END $$;

ALTER TABLE bajas_patrimoniales DROP CONSTRAINT IF EXISTS bajas_patrimoniales_codigo_expediente_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_bajas_tenant_expediente') THEN
    ALTER TABLE bajas_patrimoniales ADD CONSTRAINT uq_bajas_tenant_expediente UNIQUE (tenant_id, codigo_expediente);
  END IF;
END $$;

ALTER TABLE traslados_activos DROP CONSTRAINT IF EXISTS traslados_activos_codigo_papeleta_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_traslados_tenant_papeleta') THEN
    ALTER TABLE traslados_activos ADD CONSTRAINT uq_traslados_tenant_papeleta UNIQUE (tenant_id, codigo_papeleta);
  END IF;
END $$;

ALTER TABLE certificados_metrologia DROP CONSTRAINT IF EXISTS certificados_metrologia_numero_certificado_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_certificados_tenant_numero') THEN
    ALTER TABLE certificados_metrologia ADD CONSTRAINT uq_certificados_tenant_numero UNIQUE (tenant_id, numero_certificado);
  END IF;
END $$;

ALTER TABLE dispositivos_emergencia_sst DROP CONSTRAINT IF EXISTS dispositivos_emergencia_sst_codigo_dispositivo_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_dispositivos_sst_tenant_codigo') THEN
    ALTER TABLE dispositivos_emergencia_sst ADD CONSTRAINT uq_dispositivos_sst_tenant_codigo UNIQUE (tenant_id, codigo_dispositivo);
  END IF;
END $$;

ALTER TABLE hojas_seguridad_msds DROP CONSTRAINT IF EXISTS hojas_seguridad_msds_codigo_sustancia_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_msds_tenant_codigo') THEN
    ALTER TABLE hojas_seguridad_msds ADD CONSTRAINT uq_msds_tenant_codigo UNIQUE (tenant_id, codigo_sustancia);
  END IF;
END $$;

ALTER TABLE lotes_importacion DROP CONSTRAINT IF EXISTS lotes_importacion_hash_lote_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_lotes_tenant_hash') THEN
    ALTER TABLE lotes_importacion ADD CONSTRAINT uq_lotes_tenant_hash UNIQUE (tenant_id, hash_lote);
  END IF;
END $$;

ALTER TABLE muestras_custodia DROP CONSTRAINT IF EXISTS muestras_custodia_codigo_muestra_key;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_muestras_tenant_codigo') THEN
    ALTER TABLE muestras_custodia ADD CONSTRAINT uq_muestras_tenant_codigo UNIQUE (tenant_id, codigo_muestra);
  END IF;
END $$;

DROP INDEX IF EXISTS uq_conciliacion_suscrita;
CREATE UNIQUE INDEX IF NOT EXISTS uq_conciliacion_tenant_suscrita
  ON public.conciliaciones_patrimoniales (tenant_id, ejercicio_fiscal, COALESCE(laboratorio_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE (estado)::text = 'SUSCRITA'::text;

-- ------------------------------------------------------------------------------
-- 6. Registro de migración
-- ------------------------------------------------------------------------------
INSERT INTO schema_migrations (version)
VALUES ('008_career_multitenant_hierarchy')
ON CONFLICT (version) DO NOTHING;

COMMIT;
