-- Contrato relacional base (docs/requirements/03-system-software/contracts/schema.sql)
CREATE TABLE IF NOT EXISTS service_requests (
  id UUID PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  requester_id UUID NOT NULL,
  status VARCHAR(24) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
