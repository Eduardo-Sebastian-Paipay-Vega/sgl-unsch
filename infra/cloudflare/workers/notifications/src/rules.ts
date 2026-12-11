import { NOTIFICATION_KINDS, type NotificationData, type NotificationKind, type NotificationMessage } from './types';

/** Umbrales de aviso en días (D-EM-02). Cada tramo avisa una sola vez. */
export const DUE_BUCKETS = [30, 15, 7, 0] as const;

/** Tramo al que pertenece `dias`; `null` si aún falta más de 30 días. 0 = vence hoy o ya venció. */
export function dueBucket(dias: number): number | null {
  if (!Number.isFinite(dias) || dias > 30) return null;
  if (dias <= 0) return 0;
  if (dias <= 7) return 7;
  if (dias <= 15) return 15;
  return 30;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Valida el cuerpo de un mensaje de la cola; devuelve `null` si no es utilizable (se descarta). */
export function parseNotificationMessage(body: unknown): NotificationMessage | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (typeof b.id !== 'string' || b.id.length === 0 || b.id.length > 200) return null;
  if (typeof b.kind !== 'string' || !(NOTIFICATION_KINDS as readonly string[]).includes(b.kind)) return null;
  if (typeof b.tenantId !== 'string' || !UUID.test(b.tenantId)) return null;
  if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) return null;
  const data: NotificationData = {};
  for (const [k, v] of Object.entries(b.data as Record<string, unknown>)) {
    if (typeof v === 'string' || typeof v === 'number') data[k] = v;
  }
  const msg: NotificationMessage = { id: b.id, kind: b.kind as NotificationKind, tenantId: b.tenantId, data };
  if (Array.isArray(b.to)) {
    const to = b.to.filter((x): x is string => typeof x === 'string' && EMAIL.test(x)).map((x) => x.toLowerCase());
    if (to.length === 0 || to.length > 10) return null;
    msg.to = to;
  }
  const aud = b.audience as { laboratorioId?: unknown } | undefined;
  if (aud && typeof aud.laboratorioId === 'string' && UUID.test(aud.laboratorioId)) {
    msg.audience = { laboratorioId: aud.laboratorioId };
  }
  if (!msg.to && !msg.audience) return null;
  return msg;
}

/** Solo se escribe a cuentas del dominio institucional. */
export function isAllowedRecipient(email: string, allowedDomain: string): boolean {
  return email.toLowerCase().endsWith(`@${allowedDomain.toLowerCase()}`);
}

const EVENT_KIND: Record<string, NotificationKind> = {
  GARANTIA_POR_VENCER: 'WARRANTY_EXPIRING',
  CALIBRACION_POR_VENCER: 'CALIBRATION_DUE',
  STOCK_BAJO_MINIMO: 'STOCK_LOW'
};

/**
 * Convierte un evento de dominio (cola `domain-events`) en un aviso. Devuelve `null` si el tipo no
 * genera avisos o si el evento no trae el laboratorio y los campos de la plantilla.
 */
export function eventToNotification(event: unknown): NotificationMessage | null {
  if (!event || typeof event !== 'object') return null;
  const e = event as { eventId?: unknown; tenantId?: unknown; type?: unknown; payload?: unknown };
  if (typeof e.type !== 'string' || typeof e.eventId !== 'string' || typeof e.tenantId !== 'string') return null;
  const kind = EVENT_KIND[e.type];
  if (!kind) return null;
  const payload = (e.payload ?? {}) as Record<string, unknown>;
  const datos = (payload.datos && typeof payload.datos === 'object' ? payload.datos : payload) as Record<string, unknown>;
  const laboratorioId = datos.laboratorioId;
  if (typeof laboratorioId !== 'string') return null;
  const data: NotificationData = {};
  for (const [k, v] of Object.entries(datos)) {
    if (k !== 'laboratorioId' && (typeof v === 'string' || typeof v === 'number')) data[k] = v;
  }
  return parseNotificationMessage({ id: `evt:${e.eventId}`, kind, tenantId: e.tenantId, audience: { laboratorioId }, data });
}
