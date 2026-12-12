-- ==============================================================================
-- SGL-UNSCH — Migración 009: Recuperación de contraseña (CHG-0008, C-01)
-- Tokens de un solo uso. Solo se guarda el SHA-256 del token; el valor original
-- viaja únicamente en el correo. Sin RLS por tenant: se consulta antes de conocer
-- al usuario (la API accede con el contexto de búsqueda de sistema).
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS recuperacion_contrasena (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expira_en TIMESTAMP WITH TIME ZONE NOT NULL,
  usado_en TIMESTAMP WITH TIME ZONE,
  direccion_ip VARCHAR(64),
  creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_recuperacion_contrasena_usuario
  ON recuperacion_contrasena (usuario_id, creado_en DESC);

COMMENT ON TABLE recuperacion_contrasena IS 'Tokens de restablecimiento de contraseña de un solo uso; guarda solo el hash SHA-256.';
COMMENT ON COLUMN recuperacion_contrasena.token_hash IS 'SHA-256 hexadecimal del token enviado por correo.';
COMMENT ON COLUMN recuperacion_contrasena.usado_en IS 'Marca de uso o de invalidación; un token con valor ya no sirve.';

INSERT INTO schema_migrations (version)
VALUES ('009_recuperacion_contrasena')
ON CONFLICT (version) DO NOTHING;

COMMIT;
