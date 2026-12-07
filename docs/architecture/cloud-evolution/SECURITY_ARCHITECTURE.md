# Arquitectura de Seguridad y Aislamiento Multi-Tenant (`SECURITY_ARCHITECTURE.md`)

> **Estado:** **PROPUESTA** — controles perimetrales, sesiones, RBAC por ámbito y aislamiento multi-tenant.
> **Fecha:** 2026-12-06

---

## 1. Capas de seguridad

| Capa | Mecanismo | Qué protege |
|---|---|---|
| **1. Edge (Cloudflare)** | DNS + WAF + DDoS + Rate Limiting | Mitiga abuso en `/qr/[codigo]` (`RF-047`, 60 req/min/IP) y `/api/v1/auth/login` |
| **2. API Gateway Worker** | Validación Zod, `Helmet`-equivalente (CSP, `X-Frame-Options: DENY`), CORS estricto | Bloquea payloads malformados y orígenes no autorizados (`laboratorios.unsch.edu.pe`) |
| **3. Autenticación y Sesión** | Cookie `sgl_sid` (`HttpOnly`, `Secure`, `SameSite=Strict`) + `X-CSRF-Token` | Sesiones almacenadas en **Durable Object (`SessionDO`)** con consistencia fuerte y revocación inmediata (nunca en Workers KV) |
| **4. Autenticación Máquina** | Cabecera `X-Telemetry-Token` (hash SHA-256 contra `tokens_ingesta`) | Agentes de telemetría (`RF-056`) y sensores IoT (`RF-089`) acotados a su `laboratorio_id` |
| **5. Autorización (RBAC + Ámbito)** | Roles (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) | Verifica pertenencia a `tenant_id`, `facultad_id` y `laboratorio_id`; HTTP 403 fuera de ámbito |
| **6. Base de Datos (RLS)** | PostgreSQL Row-Level Security (`app.tenant_id`, `app.facultad_id`) | Defensa en profundidad: aunque un query omita un filtro `WHERE`, PostgreSQL impide leer otro tenant/facultad |
| **7. Integridad y Trazabilidad** | `If-Match` (concurrencia), `Idempotency-Key`, `auditoria_eventos` en la misma transacción | Evita pérdida de actualizaciones, duplicación en reintentos y alteración de bitácora |

---

## 2. Aislamiento Multi-Tenant (Facultades e Instituciones)

- **Regla de oro:** el cliente **nunca** define su `tenant_id` mediante cabeceras o cuerpo JSON confiables. El `API Gateway Worker` extrae `tenant_id` y `ambitos[]` directamente del `SessionDO` (o de `tokens_ingesta` en máquinas).
- **Propagación a PostgreSQL:** cada transacción en Kysely abre con:
  ```sql
  SET LOCAL app.tenant_id = '<uuid>';
  SET LOCAL app.rol = '<rol>';
  ```
- **Política RLS en tablas de negocio:**
  ```sql
  ALTER TABLE activos ENABLE ROW LEVEL SECURITY;
  CREATE POLICY activos_tenant_isolation ON activos
    USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
  ```

---

## 3. Datos personales, adjuntos y secretos

- **Ley 29733 / D.S. 016-2024-JUS (`RNF-SEG-05`):** resolución pendiente de `PM-04` (DNI en `usuarios`) y `P-08` (retención 5 años post-baja). La ficha pública QR (`RF-047`) expone un DTO cerrado sin IP, MAC, serie ni costos.
- **Adjuntos en R2 (`RNF-SEG-04`):** el bucket R2 no es público directo; los Workers validan tipo MIME, tamaño máximo y emiten URLs firmadas de corta duración por `tenant_id`.
- **Secretos:** gestionados vía `wrangler secret` (nunca en código ni variables planas); conexión privada a PostgreSQL OTIC protegida por **Cloudflare Tunnel**.
