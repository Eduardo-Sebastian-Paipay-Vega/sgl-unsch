import { createHmac, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  PayloadTooLargeException,
  ServiceUnavailableException,
  UnsupportedMediaTypeException
} from '@nestjs/common';
import type {
  PresignDownloadResponseDto,
  PresignUploadRequestDto,
  PresignUploadResponseDto,
  StorageCategory
} from '@sgl-unsch/contracts';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';

const DEFAULT_TENANT_ID = '00000000-0000-4000-8000-000000000001';
const PRESIGN_TTL_SECONDS = 300; // 5 min

interface CategoryPolicy {
  allowedMimes: readonly string[];
  maxBytes: number;
}

const CATEGORY_POLICIES: Record<StorageCategory, CategoryPolicy> = {
  EVIDENCIA_INCIDENCIA: {
    allowedMimes: ['image/webp', 'image/jpeg', 'image/png'],
    maxBytes: 2 * 1024 * 1024 // 2 MB (RN-MNT-20, RF-059)
  },
  HOJA_MSDS: {
    allowedMimes: ['application/pdf'],
    maxBytes: 15 * 1024 * 1024
  },
  CERTIFICADO_METROLOGIA: {
    allowedMimes: ['application/pdf'],
    maxBytes: 15 * 1024 * 1024
  },
  DOSSIER_ACREDITACION: {
    allowedMimes: ['application/pdf'],
    maxBytes: 15 * 1024 * 1024
  }
};

/**
 * Servicio de URLs firmadas para Cloudflare R2 con aislamiento por tenant y validación RNF-SEG-04 (IMP-10).
 */
@Injectable()
export class R2StorageService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  createPresignedUpload(
    tenantId: string | undefined,
    req: PresignUploadRequestDto
  ): PresignUploadResponseDto {
    const policy = CATEGORY_POLICIES[req.categoria];
    if (!policy) {
      throw new BadRequestException({ code: 'INVALID_STORAGE_CATEGORY', message: 'Categoría de archivo inválida' });
    }

    const mime = req.mimeType.trim().toLowerCase();
    if (!policy.allowedMimes.includes(mime)) {
      throw new UnsupportedMediaTypeException({
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: `Tipo MIME no permitido para ${req.categoria}: ${mime}`
      });
    }

    if (!Number.isFinite(req.sizeBytes) || req.sizeBytes <= 0 || req.sizeBytes > policy.maxBytes) {
      throw new PayloadTooLargeException({
        code: 'PAYLOAD_TOO_LARGE',
        message: `El archivo supera el límite máximo de ${policy.maxBytes} bytes`
      });
    }

    const safeTenant = this.normalizeTenant(tenantId);
    const safeExt = this.safeExtension(req.fileName, mime);
    const now = new Date();
    const yyyyMm = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const objectKey = `tenants/${safeTenant}/${req.categoria.toLowerCase()}/${yyyyMm}/${randomUUID()}.${safeExt}`;

    const exp = Math.floor(Date.now() / 1000) + PRESIGN_TTL_SECONDS;
    const sig = this.sign('PUT', objectKey, exp, mime, policy.maxBytes);
    const base = (this.config.R2_PUBLIC_EDGE_URL ?? 'https://edge.sgl-unsch.local').replace(/\/+$/, '');
    const uploadUrl = `${base}/api/v1/storage/r2/${encodeURIComponent(objectKey)}?exp=${exp}&mime=${encodeURIComponent(mime)}&max=${policy.maxBytes}&sig=${sig}`;

    return {
      objectKey,
      uploadUrl,
      expiresAt: new Date(exp * 1000).toISOString(),
      maxSizeBytes: policy.maxBytes
    };
  }

  createPresignedDownload(tenantId: string | undefined, objectKey: string): PresignDownloadResponseDto {
    if (!objectKey || objectKey.includes('..') || objectKey.startsWith('/')) {
      throw new BadRequestException({ code: 'INVALID_OBJECT_KEY', message: 'Clave de objeto inválida' });
    }
    const safeTenant = this.normalizeTenant(tenantId);
    const expectedPrefix = `tenants/${safeTenant}/`;
    if (!objectKey.startsWith(expectedPrefix)) {
      throw new ForbiddenException({
        code: 'TENANT_STORAGE_FORBIDDEN',
        message: 'No tiene permisos para acceder a archivos de otro tenant'
      });
    }

    const exp = Math.floor(Date.now() / 1000) + PRESIGN_TTL_SECONDS;
    const sig = this.sign('GET', objectKey, exp, '', 0);
    const base = (this.config.R2_PUBLIC_EDGE_URL ?? 'https://edge.sgl-unsch.local').replace(/\/+$/, '');
    const downloadUrl = `${base}/api/v1/storage/r2/${encodeURIComponent(objectKey)}?exp=${exp}&sig=${sig}`;

    return {
      objectKey,
      downloadUrl,
      expiresAt: new Date(exp * 1000).toISOString()
    };
  }

  /** Hay un edge-gateway con R2 al que firmar peticiones (en local, sin él, se usa otro almacén). */
  isEdgeConfigured(): boolean {
    return Boolean(this.config.R2_PUBLIC_EDGE_URL);
  }

  /**
   * URL firmada de uso interno del servidor (sin prefijo de tenant), para objetos que la propia API
   * gestiona, como las imágenes públicas del landing (`public/landing/...`).
   */
  createInternalSignedUrl(method: 'PUT' | 'GET', objectKey: string, mime = '', maxBytes = 0): string {
    if (!objectKey || objectKey.includes('..') || objectKey.startsWith('/')) {
      throw new BadRequestException({ code: 'INVALID_OBJECT_KEY', message: 'Clave de objeto inválida' });
    }
    const exp = Math.floor(Date.now() / 1000) + PRESIGN_TTL_SECONDS;
    const sig = this.sign(method, objectKey, exp, mime, maxBytes);
    const base = (this.config.R2_PUBLIC_EDGE_URL ?? 'https://edge.sgl-unsch.local').replace(/\/+$/, '');
    const query = new URLSearchParams({ exp: String(exp) });
    if (mime) query.set('mime', mime);
    if (maxBytes > 0) query.set('max', String(maxBytes));
    query.set('sig', sig);
    return `${base}/api/v1/storage/r2/${encodeURIComponent(objectKey)}?${query.toString()}`;
  }

  private sign(method: 'PUT' | 'GET', objectKey: string, exp: number, mime: string, maxBytes: number): string {
    if (this.config.NODE_ENV === 'production' && !this.config.R2_SIGNING_SECRET) {
      throw new ServiceUnavailableException({ code: 'R2_SIGNING_SECRET_NOT_CONFIGURED', message: 'Almacenamiento no configurado' });
    }
    const secret =
      this.config.R2_SIGNING_SECRET ?? this.config.JWT_SECRET ?? 'dev-r2-signing-secret-unsch-2026-min32';
    const payload = `${method}\n${objectKey}\n${exp}\n${mime}\n${maxBytes}`;
    return createHmac('sha256', secret).update(payload).digest('hex');
  }

  private normalizeTenant(tenantId?: string): string {
    const t = tenantId?.trim() || DEFAULT_TENANT_ID;
    if (!/^[0-9a-f-]{36}$/i.test(t)) {
      throw new BadRequestException({ code: 'INVALID_TENANT_ID', message: 'Identificador de tenant inválido' });
    }
    return t.toLowerCase();
  }

  private safeExtension(fileName: string, mime: string): string {
    const extByMime: Record<string, string> = {
      'image/webp': 'webp',
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'application/pdf': 'pdf'
    };
    if (extByMime[mime]) return extByMime[mime];
    const clean = fileName.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase();
    return clean || 'bin';
  }
}
