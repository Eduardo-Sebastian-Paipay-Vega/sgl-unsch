import { resolveHyperdrivePool, withHyperdriveTenantTx } from '../../../shared/hyperdrive-db';
import { isAllowedRecipient, parseNotificationMessage } from './rules';
import { resolveRecipients, scanAllTenants } from './scan';
import { renderNotification, TemplateDataError } from './templates';
import type { NotificationMessage, NotificationsEnv, QueueMessageLike } from './types';

export type { NotificationsEnv } from './types';

const SENT_TTL_SECONDS = 40 * 86_400;
const PASSWORD_RESET_MAX_ATTEMPTS = 3;

/** Códigos de Email Service que no mejoran al reintentar (el mensaje se descarta). */
const PERMANENT_ERRORS = new Set([
  'E_VALIDATION_ERROR', 'E_FIELD_MISSING', 'E_TOO_MANY_RECIPIENTS', 'E_SENDER_NOT_VERIFIED', 'E_SENDER_DOMAIN_NOT_AVAILABLE',
  'E_SENDER_DOMAIN_NOT_CONFIGURED', 'E_RECIPIENT_NOT_ALLOWED', 'E_RECIPIENT_PLAN_RESTRICTED', 'E_RECIPIENT_SUPPRESSED',
  'E_CONTENT_TOO_LARGE', 'E_HEADER_NOT_ALLOWED', 'E_HEADER_USE_API_FIELD', 'E_HEADER_VALUE_INVALID'
]);

function log(level: 'info' | 'warn' | 'error', event: string, fields: Record<string, unknown> = {}): void {
  // Nunca se registran correos completos ni enlaces: solo el tipo, el id del aviso y el código.
  // Solo warn/error están permitidos por ESLint; los avisos informativos salen como warn.
  const line = JSON.stringify({ level, event, ...fields });
  if (level === 'error') console.error(line);
  else console.warn(line);
}

export function backoffSeconds(attempts: number): number {
  return Math.min(3600, 30 * 2 ** Math.max(0, attempts - 1));
}

async function recipientsFor(msg: NotificationMessage, env: NotificationsEnv): Promise<Array<{ email: string; nombre: string }>> {
  if (msg.to) return msg.to.map((email) => ({ email, nombre: String(msg.data.nombre ?? '') }));
  const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);
  if (!pool) throw Object.assign(new Error('DATABASE_NOT_CONFIGURED'), { code: 'DATABASE_NOT_CONFIGURED' });
  return withHyperdriveTenantTx(pool, msg.tenantId, (c) => resolveRecipients(c, msg.audience!.laboratorioId));
}

/** Procesa un mensaje. Devuelve `'ack'` o `'retry'`. Exportado para pruebas. */
export async function processMessage(msg: QueueMessageLike, env: NotificationsEnv): Promise<'ack' | 'retry'> {
  const parsed = parseNotificationMessage(msg.body);
  if (!parsed) {
    log('warn', 'NOTIFICATION_DROPPED_INVALID');
    return 'ack';
  }
  let rendered;
  try {
    rendered = renderNotification(parsed);
  } catch (err) {
    if (err instanceof TemplateDataError) {
      log('warn', 'NOTIFICATION_DROPPED_TEMPLATE', { id: parsed.id, kind: parsed.kind });
      return 'ack';
    }
    throw err;
  }

  try {
    const recipients = (await recipientsFor(parsed, env)).filter((r) => isAllowedRecipient(r.email, env.MAIL_ALLOWED_DOMAIN));
    if (recipients.length === 0) {
      log('warn', 'NOTIFICATION_NO_RECIPIENTS', { id: parsed.id, kind: parsed.kind });
      return 'ack';
    }
    const from = env.MAIL_FROM_NAME ? { email: env.MAIL_FROM, name: env.MAIL_FROM_NAME } : env.MAIL_FROM;
    let transient = false;
    for (const r of recipients) {
      const key = `notif:sent:${parsed.id}:${r.email}`;
      if (env.CONFIG_KV && (await env.CONFIG_KV.get(key))) continue;
      try {
        await env.EMAIL.send({ to: r.email, from, subject: rendered.subject, text: rendered.text, html: rendered.html });
        if (env.CONFIG_KV) await env.CONFIG_KV.put(key, '1', { expirationTtl: SENT_TTL_SECONDS });
        log('info', 'NOTIFICATION_SENT', { id: parsed.id, kind: parsed.kind });
      } catch (err) {
        const code = (err as { code?: string }).code ?? 'UNKNOWN';
        if (PERMANENT_ERRORS.has(code)) {
          log('warn', 'NOTIFICATION_RECIPIENT_REJECTED', { id: parsed.id, kind: parsed.kind, code });
        } else {
          transient = true;
          log('error', 'NOTIFICATION_SEND_FAILED', { id: parsed.id, kind: parsed.kind, code });
        }
      }
    }
    if (!transient) return 'ack';
  } catch (err) {
    log('error', 'NOTIFICATION_PROCESS_FAILED', { id: parsed.id, kind: parsed.kind, code: (err as { code?: string }).code ?? 'UNKNOWN' });
  }

  // El token de recuperación viaja en el mensaje: tras 3 intentos se descarta en lugar de pasar a la DLQ (CHG-0008 §3).
  if (parsed.kind === 'PASSWORD_RESET' && msg.attempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
    log('warn', 'NOTIFICATION_DROPPED_EXPIRED', { id: parsed.id, kind: parsed.kind });
    return 'ack';
  }
  return 'retry';
}

/** Encola los avisos del barrido diario en tramos de 100 (límite de `sendBatch`). */
export async function enqueueScan(env: NotificationsEnv): Promise<{ queued: number }> {
  const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);
  if (!pool || !env.NOTIFICATIONS_QUEUE) throw new Error('NOTIFICATIONS_SCAN_NOT_CONFIGURED');
  const messages = await scanAllTenants(pool);
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    if (env.NOTIFICATIONS_QUEUE.sendBatch) await env.NOTIFICATIONS_QUEUE.sendBatch(chunk.map((body) => ({ body })));
    else for (const body of chunk) await env.NOTIFICATIONS_QUEUE.send(body);
  }
  return { queued: messages.length };
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'GET' && new URL(request.url).pathname === '/health/live') {
      return Response.json({ status: 'ok', worker: 'notifications' });
    }
    return Response.json({ success: false, code: 'QUEUE_ONLY_WORKER' }, { status: 404 });
  },

  async queue(batch: { messages: QueueMessageLike[] }, env: NotificationsEnv): Promise<void> {
    for (const msg of batch.messages) {
      let result: 'ack' | 'retry';
      try {
        result = await processMessage(msg, env);
      } catch (err) {
        log('error', 'NOTIFICATION_UNEXPECTED', { code: (err as { code?: string }).code ?? 'UNKNOWN' });
        result = 'retry';
      }
      if (result === 'ack') msg.ack();
      else msg.retry({ delaySeconds: backoffSeconds(msg.attempts) });
    }
  },

  async scheduled(_event: unknown, env: NotificationsEnv): Promise<void> {
    const stats = await enqueueScan(env);
    log('info', 'NOTIFICATIONS_SCAN_DONE', stats);
  }
};
