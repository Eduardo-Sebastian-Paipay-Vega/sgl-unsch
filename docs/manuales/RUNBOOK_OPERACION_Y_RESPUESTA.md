# Runbook de Operación, Monitoreo y Respuesta a Incidentes (`F5-08`)

- **Sistema:** SGL-UNSCH (OTIC — UNSCH)
- **Objetivos de recuperación:** `RPO <= 24 h` · `RTO <= 4 h`
- **Referencia de despliegue:** [`docs/deployment/guia-despliegue.md`](../deployment/guia-despliegue.md)

---

## 1. Sondas de Salud y Umbrales Operativos
- **`GET /health/live`:** Liveness del proceso (`p99 < 200 ms`, `RNF-REN-05`). Si no responde `200`, reiniciar el contenedor o Worker.
- **`GET /health/ready`:** Readiness real contra PostgreSQL 16 y Redis 7. Responde `503` si alguna dependencia falla o no está configurada.
- **Verificación rápida en vivo:**
  ```bash
  node scripts/run-live-qa-f5.mjs --live-url http://localhost:3001
  ```

---

## 2. Copias de Respaldo y Restauración (`F6-03`)
- **Backup diario PostgreSQL:**
  ```bash
  pg_dump -Fc -U sgl_user -h 127.0.0.1 sgl_unsch > /var/backups/sgl/sgl_unsch_$(date +%F).dump
  ```
- **Restauración verificada:**
  ```bash
  pg_restore -c -U sgl_user -h 127.0.0.1 -d sgl_unsch /var/backups/sgl/sgl_unsch_<FECHA>.dump
  ```

---

## 3. Contingencia *Strangler Fig* (Edge Gateway ↔ Origen NestJS)
- Si un Domain Worker en `infra/cloudflare/workers/` devuelve `404` con cabecera `X-Strangler-Unhandled: 1`, `edge-gateway` reenvía automáticamente la petición (conservando el cuerpo de `POST`/`PATCH`/`PUT`) hacia `ORIGIN_API_URL` mediante `forwardToOrigin`.
- Para revertir un módulo completo al origen NestJS sin afectar los demás, retirar temporalmente su Service Binding o prefijo en `infra/cloudflare/edge-gateway/src/index.ts` y redesplegar `edge-gateway`.

---

## 4. Diagnóstico de Incidentes Frecuentes

| Síntoma | Causa probable | Acción correctiva |
|---|---|---|
| `pnpm db:migrate:check` falla con error de password para `sgl_user` | Credenciales locales en `.env` no coinciden con el rol en PostgreSQL 16 (`localhost:5432`) | Actualizar `DATABASE_URL` en `.env` o ejecutar `ALTER USER sgl_user WITH PASSWORD '...'` y reintentar `pnpm db:migrate`. |
| `403 CSRF_TOKEN_INVALID` en cliente web | Falta cookie `sgl_csrf` o cabecera `X-CSRF-Token` en mutación | Renovar sesión en `/login` y verificar `credentials: 'include'` en `apiFetch`. |
| `409` o `412 PRECONDITION_FAILED` | Edición concurrente (`If-Match`) o regla `INV-ACT-06` / `RN-STU-02` | Recargar el recurso (`version` actualizada) o cerrar ticket/sesión en conflicto antes de reintentar. |
| `429 Too Many Requests` en `/auth/login` o QR | Superado límite `@Throttle` (10 req/min por IP) | Esperar ventana de 60 s (`Retry-After`) o verificar IP real detrás del proxy (`trust proxy`). |
