/**
 * Manejador Edge de Cloudflare R2 con verificación HMAC-SHA256 en tiempo constante
 * y streaming directo sin cargar archivos completos en memoria (límite 128 MB, IMP-10).
 */

export interface R2BucketLike {
  put(
    key: string,
    value: ReadableStream<Uint8Array> | ArrayBuffer | string | null,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(
    key: string
  ): Promise<{ body: ReadableStream<Uint8Array>; httpMetadata?: { contentType?: string }; httpEtag?: string } | null>;
}

export interface R2Env {
  EVIDENCE_R2?: R2BucketLike;
  R2_SIGNING_SECRET?: string;
}

export async function handleR2StorageRequest(request: Request, env: R2Env): Promise<Response> {
  const url = new URL(request.url);
  const rawKey = url.pathname.replace(/^\/api\/v1\/storage\/r2\//, '');
  const objectKey = decodeURIComponent(rawKey);
  if (!objectKey || objectKey.includes('..') || objectKey.startsWith('/')) {
    return Response.json({ success: false, error: 'Clave de objeto inválida' }, { status: 400 });
  }

  const expStr = url.searchParams.get('exp');
  const sig = url.searchParams.get('sig');
  const mime = url.searchParams.get('mime') ?? '';
  const maxStr = url.searchParams.get('max') ?? '0';
  const exp = Number(expStr);
  const maxBytes = Number(maxStr);

  if (!expStr || !sig || !Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) {
    return Response.json({ success: false, error: 'URL firmada expirada o incompleta' }, { status: 403 });
  }

  const method = request.method.toUpperCase();
  if (method !== 'PUT' && method !== 'GET') {
    return Response.json({ success: false, error: 'Método no permitido' }, { status: 405 });
  }

  if (!env.R2_SIGNING_SECRET) {
    return Response.json({ success: false, error: 'Firma R2 no configurada' }, { status: 503 });
  }
  const secret = env.R2_SIGNING_SECRET;
  const expectedSig = await hmacSha256Hex(secret, `${method}\n${objectKey}\n${exp}\n${mime}\n${maxBytes}`);
  if (!timingSafeHexEqual(expectedSig, sig)) {
    return Response.json({ success: false, error: 'Firma HMAC inválida' }, { status: 403 });
  }

  if (!env.EVIDENCE_R2) {
    return Response.json({ success: false, error: 'Bucket EVIDENCE_R2 no configurado' }, { status: 503 });
  }

  if (method === 'PUT') {
    const contentType = (request.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (mime && contentType !== mime) {
      return Response.json({ success: false, error: 'Content-Type no coincide con la firma' }, { status: 415 });
    }
    const contentLength = Number(request.headers.get('content-length') ?? '0');
    if (maxBytes > 0 && contentLength > maxBytes) {
      return Response.json({ success: false, error: 'Archivo excede el tamaño máximo firmado' }, { status: 413 });
    }

    await env.EVIDENCE_R2.put(objectKey, request.body, {
      httpMetadata: { contentType: mime || contentType || 'application/octet-stream' }
    });
    return Response.json({ success: true, data: { objectKey } }, { status: 201 });
  }

  const obj = await env.EVIDENCE_R2.get(objectKey);
  if (!obj) {
    return Response.json({ success: false, error: 'Objeto no encontrado en R2' }, { status: 404 });
  }
  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': 'private, max-age=300'
    }
  });
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign'
  ]);
  const buf = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
