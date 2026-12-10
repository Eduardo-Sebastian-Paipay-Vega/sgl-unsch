# Arquitectura de Tiempo Real (`REALTIME_ARCHITECTURE.md`)

> **Estado:** **PROPUESTA** — diseño de WebSockets y sincronización en vivo sobre Cloudflare Durable Objects.
> **Fecha:** 2026-12-06

---

## 1. Nivel de criticidad y alcance

La importancia del tiempo real en SGL-UNSCH es **Normal**: actualización de dashboards operativos (`RF-033`, `RF-036`) y notificaciones de soporte/mantenimiento (`RF-044`). El objetivo provisional en [`RNF-REN-07`](../../requirements/catalogo-rnf.md) es una propagación **p95 ≤ 1 s** para `50` clientes suscritos.

> [!IMPORTANT]
> Un mensaje WebSocket **nunca** es fuente de verdad ni confirmación de escritura. Toda mutación (incidencia, traslado, asignación de puesto) se confirma primero en PostgreSQL y se propaga vía Outbox + Queues.

---

## 2. Topología con Durable Objects + WebSocket Hibernation

Se prohíbe usar un único Durable Object global para toda la plataforma. La coordinación se particiona por ámbito lógico:
- **Clave de sala (`LabRoomDO`):** `tenant:{tenant_id}:lab:{laboratorio_id}` (para paneles de laboratorio y mapa 2D `RF-058`).
- **Clave de usuario (`UserNotifyDO`):** `tenant:{tenant_id}:user:{usuario_id}` (para alertas personales de asignación o cierre).

Se utiliza la **WebSocket Hibernation API** de Cloudflare:
- Cloudflare mantiene las conexiones TCP/WebSocket abiertas en el borde mientras el Durable Object hiberna sin consumir memoria ni duración cuando no hay tráfico.
- El DO despierta únicamente cuando recibe un mensaje del cliente (p. ej. `ping` o cambio de suscripción) o un `POST /internal/broadcast` desde el consumidor de Cloudflare Queues.

---

## 3. Flujo de actualización en vivo y reconexión

```mermaid
sequenceDiagram
  participant C as Cliente Next.js (Dashboard)
  participant W as Worker (Gateway)
  participant DO as LabRoomDO (Hibernation)
  participant Q as Queue Consumer

  C->>W: GET /api/v1/realtime/labs/{labId} (Upgrade: websocket + cookie sgl_sid)
  W->>W: Valida sesión y ámbito RBAC (HTTP 403 si fuera de ámbito)
  W->>DO: Reenvía Upgrade WebSocket (state.acceptWebSocket)
  Note over DO: Hiberna mientras no haya eventos
  Q->>DO: POST /broadcast { eventId, seq, type, payload }
  DO-->>C: Push JSON (seq, type, payload)
  Note over C: Si hay desconexión, reconecta con ?lastSeq=N o hace refetch REST
```

### Recuperación ante desconexiones
1. Cada evento emitido por `LabRoomDO` lleva un número de secuencia monótono (`seq`) y `eventId`.
2. Si el cliente pierde conexión, aplica *backoff* exponencial con *jitter* y al reconectar solicita el estado actualizado mediante `GET /api/v1/analytics/dashboard` (`RF-033`), garantizando que nunca quede desincronizado tras una caída de red.
