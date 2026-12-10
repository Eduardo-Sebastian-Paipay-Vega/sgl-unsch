'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Tag } from 'primereact/tag';
import { CheckCircle2, Eraser, Maximize2, PenTool } from 'lucide-react';

/**
 * Implementación determinística de SHA-256 en JS puro como fallback
 * cuando `window.crypto.subtle` no está disponible (p. ej. contexto HTTP no seguro).
 */
function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

  const W = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, W[i - 15]) ^ rotr(18, W[i - 15]) ^ (W[i - 15] >>> 3);
      const s1 = rotr(17, W[i - 2]) ^ rotr(19, W[i - 2]) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H, (word) => word.toString(16).padStart(8, '0')).join('');
}

async function computeSha256Hex(payload: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256FallbackHex(payload);
}

function getStrokeColorFromTokens(): string {
  // El lienzo de firma siempre usa fondo blanco papel para exportar PNG legible
  return '#202020';
}

interface CanvasPadSurfaceProps {
  onStrokeComplete: (dataUrl: string) => void;
  clearSignal: number;
  heightClass: string;
  disabled?: boolean;
  ariaLabel: string;
}

function CanvasPadSurface({
  onStrokeComplete,
  clearSignal,
  heightClass,
  disabled,
  ariaLabel
}: CanvasPadSurfaceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasInkRef = useRef(false);

  const setupCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
    }
  }, []);

  useEffect(() => {
    setupCanvasSize();
    const onResize = () => setupCanvasSize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setupCanvasSize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    hasInkRef.current = false;
  }, [clearSignal]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    setupCanvasSize();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    hasInkRef.current = true;

    const { x, y } = getLocalPoint(e);
    ctx.strokeStyle = getStrokeColorFromTokens();
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getLocalPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && hasInkRef.current) {
      onStrokeComplete(canvas.toDataURL('image/png'));
    }
  };

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      style={{ touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      className={`w-full ${heightClass} cursor-crosshair rounded-brand border border-dashed ${
        disabled ? 'border-border bg-muted opacity-60' : 'border-border bg-accent-ivory dark:bg-card'
      }`}
    />
  );
}

export interface SignatureTouchPadProps {
  valueHash: string;
  onChangeHash: (hash: string) => void;
  error?: string;
  disabled?: boolean;
}

/**
 * CMP-003 FirmaTactilCanvas:
 * Captura trazo táctil o con mouse (`PointerEvents`, `touch-action: none`),
 * genera huella real SHA-256 (64 caracteres hex) y ofrece modo ampliado fullscreen para móvil/tablet.
 */
export function SignatureTouchPad({
  valueHash,
  onChangeHash,
  error,
  disabled = false
}: SignatureTouchPadProps) {
  const [clearCount, setClearCount] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [modalClearCount, setModalClearCount] = useState(0);
  const [modalPendingDataUrl, setModalPendingDataUrl] = useState<string | null>(null);

  const handleStrokeComplete = useCallback(
    async (dataUrl: string) => {
      const hash = await computeSha256Hex(dataUrl);
      onChangeHash(hash);
    },
    [onChangeHash]
  );

  const handleClear = () => {
    setClearCount((c) => c + 1);
    onChangeHash('');
  };

  const handleConfirmFullscreen = async () => {
    if (modalPendingDataUrl) {
      const hash = await computeSha256Hex(modalPendingDataUrl);
      onChangeHash(hash);
    }
    setFullscreenOpen(false);
    setModalPendingDataUrl(null);
  };

  const hasValidHash = /^[a-f0-9]{64}$/i.test(valueHash);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
          <PenTool className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
          <span>Firme dentro del recuadro con el dedo o puntero</span>
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            label="Limpiar firma"
            icon={<Eraser className="mr-1.5 h-4 w-4" aria-hidden="true" />}
            size="small"
            outlined
            severity="secondary"
            disabled={disabled || !hasValidHash}
            onClick={handleClear}
            className="min-h-[44px]"
          />
          <Button
            type="button"
            label="Ampliar firma"
            icon={<Maximize2 className="mr-1.5 h-4 w-4" aria-hidden="true" />}
            size="small"
            outlined
            disabled={disabled}
            onClick={() => {
              setModalPendingDataUrl(null);
              setModalClearCount((c) => c + 1);
              setFullscreenOpen(true);
            }}
            className="min-h-[44px]"
          />
        </div>
      </div>

      <CanvasPadSurface
        onStrokeComplete={handleStrokeComplete}
        clearSignal={clearCount}
        heightClass="h-36"
        disabled={disabled}
        ariaLabel="Lienzo de firma táctil del receptor"
      />

      {hasValidHash ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-brand border border-gray-200 bg-accent-ivory px-3 py-2">
          <Tag
            severity="success"
            value={
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Huella SHA-256 activa</span>
              </span>
            }
          />
          <code
            className="font-mono text-xs text-gray-700 tabular-nums"
            title={valueHash}
          >
            {valueHash.slice(0, 12)}…{valueHash.slice(-8)}
          </code>
        </div>
      ) : (
        <p className="text-xs text-gray-500">
          Aún no se registra un trazo válido. Se requiere huella SHA-256 (64 hex).
        </p>
      )}

      {error ? (
        <small className="text-utility-error" role="alert">
          {error}
        </small>
      ) : null}

      <Dialog
        visible={fullscreenOpen}
        onHide={() => setFullscreenOpen(false)}
        header="Captura de Firma Táctil Ampliada"
        modal
        maximized
        draggable={false}
        resizable={false}
        dismissableMask={false}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Limpiar trazo"
              outlined
              severity="secondary"
              icon={<Eraser className="mr-2 h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setModalClearCount((c) => c + 1);
                setModalPendingDataUrl(null);
              }}
            />
            <Button
              type="button"
              label="Cancelar"
              outlined
              onClick={() => setFullscreenOpen(false)}
            />
            <Button
              type="button"
              label="Confirmar firma"
              icon={<CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />}
              disabled={!modalPendingDataUrl}
              onClick={handleConfirmFullscreen}
            />
          </div>
        }
      >
        <div className="flex h-full flex-col gap-3">
          <p className="text-sm text-gray-700">
            Solicite al receptor trazar su firma de conformidad. Al confirmar se calculará la huella
            criptográfica SHA-256 de 64 caracteres.
          </p>
          <CanvasPadSurface
            onStrokeComplete={(dataUrl) => setModalPendingDataUrl(dataUrl)}
            clearSignal={modalClearCount}
            heightClass="min-h-[280px] flex-1"
            disabled={disabled}
            ariaLabel="Lienzo de firma táctil en pantalla completa"
          />
        </div>
      </Dialog>
    </div>
  );
}
