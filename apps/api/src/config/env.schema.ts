import { z } from 'zod';

/** Cadena opcional: una variable vacía cuenta como ausente. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === 'string' && value.trim() === '' ? undefined : value), schema.optional());

/**
 * Variables de entorno de la API. Se validan al arrancar: una configuración inválida
 * detiene el proceso con un mensaje que nombra la variable, nunca su valor.
 *
 * DATABASE_URL y JWT_SECRET son obligatorias en producción. REDIS_URL también, salvo que las
 * sesiones vivan en Cloudflare Durable Objects (`SESSION_DO_BASE_URL` + `EDGE_INTERNAL_SECRET`):
 * entonces Redis es opcional y solo actúa como caché. En desarrollo y en pruebas todas son
 * opcionales para que la API arranque sin PostgreSQL ni Redis; entonces `/health/ready`
 * responde 503 con la dependencia marcada `not_configured`.
 */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    API_PREFIX: z
      .string()
      .default('api/v1')
      .transform((value) => value.replace(/^\/+|\/+$/g, '')),
    CORS_ORIGIN: optional(z.string()),
    // El aislamiento RLS fija `app.tenant_id` con set_config a nivel de sesión (TenantAwareDriver).
    // Un pooler en modo transacción (Neon `-pooler`, PgBouncer) reparte la sesión entre clientes y
    // filtraría el tenant de una petición a otra: la API exige el endpoint directo de Neon.
    DATABASE_URL: optional(
      z
        .string()
        .regex(/^postgres(ql)?:\/\//, 'debe empezar por postgresql://')
        .refine((value) => !/@[^/?#]*-pooler\./i.test(value), {
          message: 'no debe usar el endpoint pooled de Neon (-pooler): usar el host directo por el aislamiento RLS'
        })
    ),
    REDIS_URL: optional(z.string().regex(/^rediss?:\/\//, 'debe empezar por redis://')),
    JWT_SECRET: optional(z.string().min(32, 'debe tener al menos 32 caracteres')),
    LOG_LEVEL: optional(z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])),
    THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
    THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),
    APP_VERSION: z.string().default('1.0.0'),
    SESSION_DO_BASE_URL: optional(z.string().url()),
    QUEUE_INGEST_URL: optional(z.string().url()),
    NOTIFICATIONS_INGEST_URL: optional(z.string().url()),
    PASSWORD_RESET_BASE_URL: optional(z.string().url()),
    EDGE_INTERNAL_SECRET: optional(z.string().min(16)),
    // Token de /health/metrics (T-04/T-05). Sin él, el endpoint responde 404.
    METRICS_TOKEN: optional(z.string().min(24)),
    R2_PUBLIC_EDGE_URL: optional(z.string().url()),
    R2_SIGNING_SECRET: optional(z.string().min(16)),
    TURNSTILE_SECRET: optional(z.string()),
    TURNSTILE_HOSTNAMES: optional(z.string())
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    const sessionsOnDurableObjects = Boolean(env.SESSION_DO_BASE_URL && env.EDGE_INTERNAL_SECRET);
    const required = sessionsOnDurableObjects
      ? (['DATABASE_URL', 'JWT_SECRET'] as const)
      : (['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET'] as const);
    for (const key of required) {
      if (!env[key]) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'es obligatoria en producción' });
      }
    }
  });

export type AppConfig = z.infer<typeof envSchema>;

export class InvalidConfigError extends Error {
  constructor(issues: string[]) {
    super(`Configuración de entorno inválida:\n  - ${issues.join('\n  - ')}`);
    this.name = 'InvalidConfigError';
  }
}

/** Valida las variables de entorno; lanza InvalidConfigError sin revelar valores. */
export function parseConfig(source: NodeJS.ProcessEnv): AppConfig {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new InvalidConfigError(
      result.error.issues.map((issue) => `${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
    );
  }
  return result.data;
}
