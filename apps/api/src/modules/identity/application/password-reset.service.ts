import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, HttpStatus, HttpException, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { sql } from 'kysely';
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/env.schema';
import { hashPassword } from '../../../common/security/password-hasher';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import { DEFAULT_TENANT_ID } from '../../../infrastructure/database/tenant-context';
import { SessionStoreService } from '../../../infrastructure/session/session-store.service';
import { AuditWriterService } from '../../integrity/application/audit-writer.service';
import { normalizeEmailLower } from '../domain/identity.policies';

export const RESET_TOKEN_TTL_MINUTES = 30;
const MAX_ACTIVE_TOKENS = 3;

export interface ResetRequestMeta {
  ip?: string | null;
  userAgent?: string | null;
  correlationId?: string | null;
}

export function hashResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Recuperación de contraseña (CHG-0008, C-01). La solicitud responde igual exista o no la cuenta;
 * el correo lo envía el Worker `notifications` desde la cola, nunca esta API.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly dbService: DatabaseService,
    private readonly auditWriter: AuditWriterService,
    @Optional() private readonly sessionStore?: SessionStoreService
  ) {}

  private withLookup<T>(fn: () => Promise<T>): Promise<T> {
    return typeof this.dbService.withSystemLookup === 'function' ? this.dbService.withSystemLookup(fn) : fn();
  }

  get isConfigured(): boolean {
    return Boolean(this.config.NOTIFICATIONS_INGEST_URL && this.config.EDGE_INTERNAL_SECRET && this.config.PASSWORD_RESET_BASE_URL);
  }

  async requestReset(emailRaw: string, meta: ResetRequestMeta = {}): Promise<void> {
    if (!this.isConfigured) {
      throw new HttpException(
        { code: 'PASSWORD_RESET_UNAVAILABLE', message: 'La recuperación de contraseña no está disponible por ahora' },
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
    const email = normalizeEmailLower(emailRaw);

    const issued = await this.withLookup(() =>
      this.dbService.transaction(async (trx) => {
        const user = await trx
          .selectFrom('usuarios')
          .select(['id', 'tenant_id', 'nombre_completo', 'estado_cuenta'])
          .where('email', '=', email)
          .executeTakeFirst();
        if (!user || user.estado_cuenta !== 'ACTIVO') return null;

        const active = await trx
          .selectFrom('recuperacion_contrasena')
          .select(sql<number>`count(*)::int`.as('n'))
          .where('usuario_id', '=', user.id)
          .where('usado_en', 'is', null)
          .where('expira_en', '>', sql<Date>`now()`)
          .executeTakeFirstOrThrow();
        if (active.n >= MAX_ACTIVE_TOKENS) return null;

        const token = randomBytes(32).toString('base64url');
        const row = await trx
          .insertInto('recuperacion_contrasena')
          .values({
            usuario_id: user.id,
            token_hash: hashResetToken(token),
            expira_en: sql<Date>`now() + make_interval(mins => ${RESET_TOKEN_TTL_MINUTES})`,
            direccion_ip: meta.ip ?? null
          })
          .returning('id')
          .executeTakeFirstOrThrow();

        await this.auditWriter.record(trx, {
          usuarioId: user.id,
          actorSistema: null,
          accion: 'PASSWORD_RESET_REQUESTED',
          entidad: 'USUARIO',
          entidadId: user.id,
          detalles: { tokenId: row.id },
          direccionIp: meta.ip ?? null,
          agenteUsuario: meta.userAgent ?? null,
          correlationId: meta.correlationId ?? null
        });
        return { token, tokenId: row.id, userId: user.id, tenantId: user.tenant_id ?? DEFAULT_TENANT_ID, nombre: user.nombre_completo };
      })
    );
    if (!issued) return;

    // El token va en el fragmento (#) para que no quede en registros de servidores ni en `Referer`.
    const enlace = `${this.config.PASSWORD_RESET_BASE_URL}#token=${issued.token}`;
    try {
      const res = await fetch(this.config.NOTIFICATIONS_INGEST_URL!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Edge-Secret': this.config.EDGE_INTERNAL_SECRET! },
        body: JSON.stringify({
          id: `pwreset:${issued.tokenId}`,
          kind: 'PASSWORD_RESET',
          tenantId: issued.tenantId,
          to: [email],
          data: { nombre: issued.nombre, enlace, minutosVigencia: RESET_TOKEN_TTL_MINUTES }
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      // No se revela al solicitante; el token sin enviar caduca solo.
      this.logger.warn(`No se pudo encolar el correo de recuperación: ${(err as Error).message}`);
    }
  }

  async resetPassword(token: string, newPassword: string, meta: ResetRequestMeta = {}): Promise<void> {
    const invalid = () =>
      new BadRequestException({ code: 'RESET_TOKEN_INVALID', message: 'El enlace no es válido o ya venció' });
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) throw invalid();
    const passwordHash = await hashPassword(newPassword);

    const userId = await this.withLookup(() =>
      this.dbService.transaction(async (trx) => {
        // Consumo atómico: solo un solicitante gana la carrera por el mismo token.
        const consumed = await trx
          .updateTable('recuperacion_contrasena')
          .set({ usado_en: sql<Date>`now()` })
          .where('token_hash', '=', hashResetToken(token))
          .where('usado_en', 'is', null)
          .where('expira_en', '>', sql<Date>`now()`)
          .returning('usuario_id')
          .executeTakeFirst();
        if (!consumed) return null;

        const updated = await trx
          .updateTable('usuarios')
          .set({ password_hash: passwordHash })
          .where('id', '=', consumed.usuario_id)
          .where('estado_cuenta', '=', 'ACTIVO')
          .returning('id')
          .executeTakeFirst();
        if (!updated) return null;

        await trx
          .updateTable('recuperacion_contrasena')
          .set({ usado_en: sql<Date>`now()` })
          .where('usuario_id', '=', consumed.usuario_id)
          .where('usado_en', 'is', null)
          .execute();

        await this.auditWriter.record(trx, {
          usuarioId: consumed.usuario_id,
          actorSistema: null,
          accion: 'PASSWORD_RESET_COMPLETED',
          entidad: 'USUARIO',
          entidadId: consumed.usuario_id,
          detalles: {},
          direccionIp: meta.ip ?? null,
          agenteUsuario: meta.userAgent ?? null,
          correlationId: meta.correlationId ?? null
        });
        return consumed.usuario_id;
      })
    );
    if (!userId) throw invalid();
    await this.sessionStore?.revokeAllUserSessions(userId).catch(() => undefined);
  }
}
