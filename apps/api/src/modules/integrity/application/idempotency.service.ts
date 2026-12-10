import { ConflictException, Injectable } from '@nestjs/common';
import type { Transaction } from 'kysely';
import type { Database } from '../../../infrastructure/database/database.types';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { hashPayloadCanonical } from '../domain/integrity.types';
import { KyselyIntegrityRepository } from '../infrastructure/kysely-integrity.repository';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TTL_24H_SECONDS = 86_400;

export interface IdempotencyCheckResult<T> {
  hit: boolean;
  cachedStatus?: number;
  cachedBody?: T;
  hashPeticion: string;
}

/**
 * Idempotencia híbrida (RF-038, ADR-002 §3.4):
 * - Modo 'durable': PostgreSQL `idempotencia_operaciones` (24 h) + caché Redis.
 * - Modo 'redis': Redis `idempotency:{userId}:{operacion}:{key}` (24 h).
 */
@Injectable()
export class IdempotencyService {
  constructor(
    private readonly repo: KyselyIntegrityRepository,
    private readonly redis: RedisService
  ) {}

  async executeDurable<T extends Record<string, unknown>>(
    trx: Transaction<Database>,
    params: { key?: string; usuarioId: string; operacion: string; payload: unknown; statusOnCreate?: number },
    runner: () => Promise<T>
  ): Promise<{ replayed: boolean; body: T }> {
    const key = params.key?.trim();
    if (!key) {
      const body = await runner();
      return { replayed: false, body };
    }
    if (!UUID_RE.test(key)) {
      throw new ConflictException({
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'Idempotency-Key debe ser un UUID válido'
      });
    }
    const hashPeticion = hashPayloadCanonical(params.payload);
    const existing = await this.repo.findIdempotencyRecord(key);
    if (existing) {
      if (existing.hash_peticion !== hashPeticion) {
        throw new ConflictException({
          code: 'IDEMPOTENCY_KEY_PAYLOAD_MISMATCH',
          message: 'La clave Idempotency-Key ya fue usada con un payload diferente'
        });
      }
      if (existing.estado === 'COMPLETADA' && existing.cuerpo_respuesta) {
        return { replayed: true, body: existing.cuerpo_respuesta as T };
      }
      throw new ConflictException({
        code: 'IDEMPOTENCY_IN_PROGRESS',
        message: 'La operación con esta Idempotency-Key ya se encuentra en proceso'
      });
    }

    const expiraEn = new Date(Date.now() + TTL_24H_SECONDS * 1000);
    await this.repo.insertIdempotencyProcessing(trx, {
      clave: key,
      usuarioId: params.usuarioId,
      operacion: params.operacion,
      hashPeticion,
      expiraEn
    });

    const body = await runner();
    await this.repo.completeIdempotency(trx, key, params.statusOnCreate ?? 201, body);
    return { replayed: false, body };
  }

  async checkRedis<T>(userId: string, operacion: string, key: string | undefined, payload: unknown): Promise<IdempotencyCheckResult<T>> {
    const hashPeticion = hashPayloadCanonical(payload);
    if (!key || !this.redis.isConfigured) {
      return { hit: false, hashPeticion };
    }
    const redisKey = `idempotency:${userId}:${operacion}:${key}`;
    const cached = await this.redis.getJson<{ hash: string; status: number; body: T }>(redisKey);
    if (!cached) {
      return { hit: false, hashPeticion };
    }
    if (cached.hash !== hashPeticion) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_PAYLOAD_MISMATCH',
        message: 'La clave Idempotency-Key ya fue usada con un payload diferente'
      });
    }
    return { hit: true, cachedStatus: cached.status, cachedBody: cached.body, hashPeticion };
  }

  async saveRedis(userId: string, operacion: string, key: string | undefined, hashPeticion: string, status: number, body: unknown): Promise<void> {
    if (!key || !this.redis.isConfigured) return;
    const redisKey = `idempotency:${userId}:${operacion}:${key}`;
    await this.redis.setJson(redisKey, { hash: hashPeticion, status, body }, TTL_24H_SECONDS).catch(() => undefined);
  }
}
