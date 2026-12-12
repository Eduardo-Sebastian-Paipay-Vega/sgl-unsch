import type { HyperdriveBinding, SqlPoolLike } from '../../../shared/hyperdrive-db';

/** Tipos de aviso que acepta la cola `sgl-unsch-notifications-*` (CHG-0008, C-01). */
export const NOTIFICATION_KINDS = ['PASSWORD_RESET', 'WARRANTY_EXPIRING', 'CALIBRATION_DUE', 'STOCK_LOW'] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export type NotificationData = Record<string, string | number>;

export interface NotificationMessage {
  /** Clave de idempotencia: el mismo `id` no se envía dos veces en la ventana de KV. */
  id: string;
  kind: NotificationKind;
  tenantId: string;
  /** Destinatarios explícitos (recuperación de contraseña). */
  to?: string[];
  /** Destinatarios por rol y ámbito (avisos): se resuelven en el consumidor. */
  audience?: { laboratorioId: string };
  data: NotificationData;
}

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

/** Binding `send_email` (Email Service). Se tipa de forma mínima para poder simularlo en pruebas. */
export interface EmailBindingLike {
  send(message: {
    to: string | string[];
    from: string | { email: string; name: string };
    subject: string;
    html?: string;
    text?: string;
    headers?: Record<string, string>;
  }): Promise<{ messageId?: string } | void>;
}

export interface KvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface QueueProducerLike {
  send(msg: unknown): Promise<void>;
  sendBatch?(msgs: Array<{ body: unknown }>): Promise<void>;
}

export interface NotificationsEnv {
  DEFAULT_TENANT_ID: string;
  MAIL_FROM: string;
  MAIL_FROM_NAME?: string;
  /** Solo se envía a este dominio (ALLOWED_JIT_DOMAIN del resto de Workers). */
  MAIL_ALLOWED_DOMAIN: string;
  EMAIL: EmailBindingLike;
  CONFIG_KV?: KvLike;
  NOTIFICATIONS_QUEUE?: QueueProducerLike;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
}

export interface QueueMessageLike<T = unknown> {
  body: T;
  attempts: number;
  ack(): void;
  retry(options?: { delaySeconds?: number }): void;
}
