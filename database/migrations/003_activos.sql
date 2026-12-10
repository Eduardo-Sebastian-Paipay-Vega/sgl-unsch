-- ==============================================================================
-- SGL-UNSCH — Migración 003: inventario y activos TI (M2)
-- Diseño: docs/architecture/sdd/SDD-M2-assets.md
-- RF esenciales: 007, 008, 009, 010, 011, 012, 013, 014, 015, 016, 017, 041, 047, 056, 060, 069, 078
-- Estados: docs/requirements/modelos-estado.md §1 (tres ejes)
-- ==============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Catálogos (RF-011, RF-060)
-- ------------------------------------------------------------------------------

-- RN-ACT-12, RN-ACT-13: la categoría fija si la serie es obligatoria y el periodo nominal
-- del preventivo. Los valores de requiere_serie y periodicidad_dias los configura ADMIN
-- (la ficha no los fija): quedan en false y NULL hasta entonces.
CREATE TABLE IF NOT EXISTS categorias_activo (
  codigo VARCHAR(30) PRIMARY KEY CHECK (codigo = upper(codigo)),
  nombre VARCHAR(80) NOT NULL,
  requiere_serie BOOLEAN DEFAULT false NOT NULL,
  periodicidad_dias INTEGER CHECK (periodicidad_dias IS NULL OR periodicidad_dias > 0),
  esta_activa BOOLEAN DEFAULT true NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TRIGGER trg_categorias_actualizado BEFORE UPDATE ON categorias_activo
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

-- Las 12 categorías oficiales del enunciado de RF-011.
INSERT INTO categorias_activo (codigo, nombre) VALUES
  ('COMPUTADORA', 'Computadoras'),
  ('LAPTOP', 'Laptops'),
  ('SERVIDOR', 'Servidores'),
  ('MONITOR', 'Monitores'),
  ('PROYECTOR', 'Proyectores'),
  ('SWITCH', 'Switches'),
  ('ROUTER', 'Routers'),
  ('ACCESS_POINT', 'Access Points'),
  ('IMPRESORA', 'Impresoras'),
  ('UPS', 'Sistemas UPS'),
  ('IOT', 'Dispositivos IoT'),
  ('PERIFERICO', 'Periféricos')
ON CONFLICT (codigo) DO NOTHING;

-- RF-060: tipología de laboratorio con su esquema de atributos técnicos (JSON Schema).
-- RN-ACT-46: un esquema nuevo no invalida registros previos, por eso cada versión es una fila.
CREATE TABLE IF NOT EXISTS tipos_laboratorio (
  codigo VARCHAR(20) PRIMARY KEY CHECK (codigo IN ('COMPUTO', 'BIOMEDICO', 'QUIMICA', 'FISICA', 'CIVIL')),
  nombre VARCHAR(80) NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE IF NOT EXISTS esquemas_atributos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo_laboratorio VARCHAR(20) NOT NULL REFERENCES tipos_laboratorio(codigo) ON DELETE RESTRICT,
  version_esquema INTEGER NOT NULL CHECK (version_esquema > 0),
  esquema JSONB NOT NULL,
  creado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT uq_esquema_version UNIQUE (tipo_laboratorio, version_esquema)
);
ALTER TABLE laboratorios
  ADD COLUMN tipo_laboratorio VARCHAR(20) REFERENCES tipos_laboratorio(codigo) ON DELETE RESTRICT;

-- ------------------------------------------------------------------------------
-- 2. Activo: tres ejes de estado, identidad estable y custodia (RF-007 a RF-017)
-- ------------------------------------------------------------------------------

-- Categoría como referencia al catálogo (RN-ACT-12).
UPDATE activos SET categoria = upper(categoria) WHERE categoria <> upper(categoria);
INSERT INTO categorias_activo (codigo, nombre)
  SELECT DISTINCT categoria, categoria FROM activos ON CONFLICT (codigo) DO NOTHING;
ALTER TABLE activos
  ADD CONSTRAINT fk_activos_categoria FOREIGN KEY (categoria) REFERENCES categorias_activo(codigo) ON DELETE RESTRICT;

-- RF-009: código institucional legible, estable frente a traslados (RN-ACT-08).
ALTER TABLE activos RENAME COLUMN codigo_patrimonial_unsch TO codigo_institucional;
UPDATE activos SET codigo_institucional = upper(codigo_institucional) WHERE codigo_institucional <> upper(codigo_institucional);
ALTER TABLE activos
  ADD CONSTRAINT ck_activos_codigo_formato CHECK (codigo_institucional ~ '^[A-Z0-9][A-Z0-9-]{2,49}$');

-- RF-039, sdd_rules §2.6: la columna de concurrencia se llama version.
ALTER TABLE activos RENAME COLUMN version_registro TO version;

-- modelos-estado.md §1: los tres ejes con dominio cerrado. RESERVADO queda fuera del MVP.
UPDATE activos SET condicion_tecnica = 'OPERATIVO'
  WHERE condicion_tecnica NOT IN ('OPERATIVO', 'EN_FALLA', 'EN_MANTENIMIENTO');
ALTER TABLE activos
  ADD CONSTRAINT ck_activos_condicion CHECK (condicion_tecnica IN ('OPERATIVO', 'EN_FALLA', 'EN_MANTENIMIENTO')),
  ADD COLUMN disponibilidad VARCHAR(20) DEFAULT 'DISPONIBLE' NOT NULL
    CHECK (disponibilidad IN ('DISPONIBLE', 'PRESTADO', 'EN_TRASLADO')),
  ADD CONSTRAINT ck_activos_situacion CHECK (situacion_patrimonial IN ('ACTIVO', 'BAJA_EN_TRAMITE', 'DE_BAJA')),
  -- INV-ACT-01: un activo DE_BAJA no puede estar prestado ni en traslado.
  ADD CONSTRAINT ck_activos_baja_sin_movimiento CHECK (situacion_patrimonial <> 'DE_BAJA' OR disponibilidad = 'DISPONIBLE');

-- Custodio, posición física (RF-013), token público opaco del QR (RF-010, RF-047),
-- código patrimonial SBN de 12 dígitos (RF-069, RN-PAT-01) y tipo de laboratorio (RF-060).
ALTER TABLE activos
  ADD COLUMN responsable_custodio_id UUID REFERENCES usuarios(id) ON DELETE RESTRICT,
  ADD COLUMN posicion_fisica VARCHAR(100),
  ADD COLUMN token_publico_qr VARCHAR(64) NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex'),
  ADD COLUMN codigo_patrimonial_sbn CHAR(12) CHECK (codigo_patrimonial_sbn ~ '^[0-9]{12}$'),
  ADD COLUMN esquema_atributos_id UUID REFERENCES esquemas_atributos(id) ON DELETE RESTRICT,
  ADD COLUMN lote_importacion_id UUID;
CREATE UNIQUE INDEX IF NOT EXISTS uq_activos_token_qr ON activos(token_publico_qr);
CREATE UNIQUE INDEX IF NOT EXISTS uq_activos_codigo_sbn ON activos(codigo_patrimonial_sbn) WHERE codigo_patrimonial_sbn IS NOT NULL;

-- C-20, RN-ACT-14, RN-ACT-63: la serie es única por marca tras normalizarla (mayúsculas,
-- sin espacios ni guiones). Una serie vacía o «S/N», «N/A», «SIN SERIE» no participa.
ALTER TABLE activos ALTER COLUMN numero_serie DROP NOT NULL;
CREATE OR REPLACE FUNCTION fn_normalizar_serie(serie TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN serie IS NULL THEN NULL
    WHEN upper(regexp_replace(serie, '[\s/-]', '', 'g')) IN ('', 'SN', 'NA', 'SINSERIE') THEN NULL
    ELSE upper(regexp_replace(serie, '[\s-]', '', 'g'))
  END;
$$;
ALTER TABLE activos
  ADD COLUMN serie_normalizada VARCHAR(100) GENERATED ALWAYS AS (fn_normalizar_serie(numero_serie)) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS uq_activos_marca_serie
  ON activos (upper(btrim(marca)), serie_normalizada) WHERE serie_normalizada IS NOT NULL;

-- RF-016, RF-017: búsqueda sin distinción de mayúsculas y filtros por ámbito.
CREATE INDEX IF NOT EXISTS idx_activos_busqueda_codigo ON activos (lower(codigo_institucional) text_pattern_ops);
CREATE INDEX IF NOT EXISTS idx_activos_busqueda_marca_modelo ON activos (lower(marca), lower(modelo));
CREATE INDEX IF NOT EXISTS idx_activos_filtros ON activos (laboratorio_id, categoria, condicion_tecnica, disponibilidad);
CREATE INDEX IF NOT EXISTS idx_activos_custodio ON activos (responsable_custodio_id);

-- RN-ACT-06, RN-ACT-07, RN-ACT-08: identidad inmutable.
CREATE OR REPLACE FUNCTION fn_activo_identidad_inmutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'IMMUTABLE_PRIMARY_KEY' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.codigo_institucional IS DISTINCT FROM OLD.codigo_institucional THEN
    RAISE EXCEPTION 'El código institucional % es inmutable (RN-ACT-08)', OLD.codigo_institucional
      USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.situacion_patrimonial = 'DE_BAJA' AND NEW.situacion_patrimonial <> 'DE_BAJA' THEN
    RAISE EXCEPTION 'DE_BAJA es terminal (RN-ACT-01)' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_activos_identidad BEFORE UPDATE ON activos
  FOR EACH ROW EXECUTE FUNCTION fn_activo_identidad_inmutable();
CREATE TRIGGER trg_activos_actualizado BEFORE UPDATE ON activos
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

-- ------------------------------------------------------------------------------
-- 3. Carga masiva atómica prevalidada (RF-041)
-- ------------------------------------------------------------------------------

-- RN-ACT-57: la prevalidación solo escribe este lote, nunca activos.
-- RN-ACT-58: el hash vence a los 15 minutos. RN-ACT-61: confirmar dos veces devuelve el mismo resultado.
CREATE TABLE IF NOT EXISTS lotes_importacion (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hash_lote CHAR(64) NOT NULL UNIQUE,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  nombre_archivo VARCHAR(200) NOT NULL,
  total_filas INTEGER NOT NULL CHECK (total_filas >= 0),
  filas_validadas JSONB NOT NULL,
  estado VARCHAR(20) DEFAULT 'PREVALIDADO' NOT NULL CHECK (estado IN ('PREVALIDADO', 'CONFIRMADO')),
  expira_en TIMESTAMP WITH TIME ZONE NOT NULL,
  confirmado_en TIMESTAMP WITH TIME ZONE,
  resultado JSONB,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT ck_lote_confirmado CHECK (estado = 'PREVALIDADO' OR (confirmado_en IS NOT NULL AND resultado IS NOT NULL))
);
ALTER TABLE activos
  ADD CONSTRAINT fk_activos_lote FOREIGN KEY (lote_importacion_id) REFERENCES lotes_importacion(id) ON DELETE RESTRICT;

-- ------------------------------------------------------------------------------
-- 4. Telemetría de equipos (RF-056)
-- ------------------------------------------------------------------------------

-- RN-ACT-38: token de máquina por laboratorio; solo se guarda su hash SHA-256.
CREATE TABLE IF NOT EXISTS tokens_ingesta (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  hash_token CHAR(64) NOT NULL UNIQUE,
  descripcion VARCHAR(120) NOT NULL,
  creado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  revocado_en TIMESTAMP WITH TIME ZONE
);
-- RN-ACT-40: sin datos personales; solo hardware, red, sistema operativo y serie de BIOS.
CREATE TABLE IF NOT EXISTS telemetria_lecturas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  activo_id UUID REFERENCES activos(id) ON DELETE RESTRICT,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  bios_serial VARCHAR(100) NOT NULL,
  hardware_specs JSONB NOT NULL,
  red_specs JSONB NOT NULL,
  sistema_operativo VARCHAR(120) NOT NULL,
  recibido_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_telemetria_activo ON telemetria_lecturas(activo_id, recibido_en DESC);
CREATE INDEX IF NOT EXISTS idx_telemetria_bios ON telemetria_lecturas(bios_serial);

-- ------------------------------------------------------------------------------
-- 5. Conciliación patrimonial anual bajo la Directiva MEF (RF-069)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS conciliaciones_patrimoniales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ejercicio_fiscal INTEGER NOT NULL CHECK (ejercicio_fiscal BETWEEN 2000 AND 2100),
  laboratorio_id UUID REFERENCES laboratorios(id) ON DELETE RESTRICT,
  estado VARCHAR(20) DEFAULT 'BORRADOR' NOT NULL CHECK (estado IN ('BORRADOR', 'SUSCRITA')),
  resultado JSONB NOT NULL,
  hash_acta CHAR(64),
  creado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  suscrita_en TIMESTAMP WITH TIME ZONE,
  CONSTRAINT ck_conciliacion_suscrita CHECK (estado = 'BORRADOR' OR (hash_acta IS NOT NULL AND suscrita_en IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_conciliacion_suscrita
  ON conciliaciones_patrimoniales (ejercicio_fiscal, COALESCE(laboratorio_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE estado = 'SUSCRITA';

-- RN-PAT-02: el acta suscrita es inmutable.
CREATE OR REPLACE FUNCTION fn_conciliacion_inmutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.estado = 'SUSCRITA' THEN
    RAISE EXCEPTION 'El acta de conciliación suscrita es inmutable (RN-PAT-02)' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
CREATE TRIGGER trg_conciliacion_inmutable BEFORE UPDATE OR DELETE ON conciliaciones_patrimoniales
  FOR EACH ROW EXECUTE FUNCTION fn_conciliacion_inmutable();

-- ------------------------------------------------------------------------------
-- 6. Consumibles e insumos: kardex por lote (RF-078)
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS insumos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  codigo VARCHAR(30) NOT NULL CHECK (codigo = upper(codigo)),
  nombre VARCHAR(150) NOT NULL,
  unidad_medida VARCHAR(20) NOT NULL,
  stock_minimo NUMERIC(12, 3) DEFAULT 0 NOT NULL CHECK (stock_minimo >= 0),
  version INTEGER DEFAULT 1 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT uq_insumo_laboratorio UNIQUE (laboratorio_id, codigo)
);
CREATE TRIGGER trg_insumos_actualizado BEFORE UPDATE ON insumos
  FOR EACH ROW EXECUTE FUNCTION fn_set_actualizado_en();

CREATE TABLE IF NOT EXISTS insumo_lotes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  insumo_id UUID NOT NULL REFERENCES insumos(id) ON DELETE RESTRICT,
  lote_codigo VARCHAR(40) NOT NULL,
  fecha_vencimiento DATE,
  saldo NUMERIC(12, 3) DEFAULT 0 NOT NULL CHECK (saldo >= 0),
  version INTEGER DEFAULT 1 NOT NULL,
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT uq_insumo_lote UNIQUE (insumo_id, lote_codigo)
);
-- RN-MAT-01: PEPS por vencimiento más próximo.
CREATE INDEX IF NOT EXISTS idx_lotes_peps ON insumo_lotes(insumo_id, fecha_vencimiento NULLS LAST) WHERE saldo > 0;

-- El kardex es append-only: el saldo del lote se actualiza en la misma transacción.
CREATE TABLE IF NOT EXISTS kardex_movimientos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lote_id UUID NOT NULL REFERENCES insumo_lotes(id) ON DELETE RESTRICT,
  tipo_movimiento VARCHAR(20) NOT NULL CHECK (tipo_movimiento IN ('INGRESO', 'SALIDA', 'DEVOLUCION', 'AJUSTE', 'MERMA')),
  cantidad NUMERIC(12, 3) NOT NULL CHECK (cantidad > 0),
  saldo_resultante NUMERIC(12, 3) NOT NULL CHECK (saldo_resultante >= 0),
  referencia_sesion_id UUID,
  motivo TEXT,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  registrado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT ck_kardex_motivo CHECK (tipo_movimiento NOT IN ('AJUSTE', 'MERMA') OR motivo IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_kardex_lote ON kardex_movimientos(lote_id, registrado_en);
CREATE TRIGGER trg_kardex_append_only BEFORE UPDATE OR DELETE ON kardex_movimientos
  FOR EACH ROW EXECUTE FUNCTION fn_bloquear_mutacion();

INSERT INTO schema_migrations (version) VALUES ('003_activos')
ON CONFLICT (version) DO NOTHING;

COMMIT;
