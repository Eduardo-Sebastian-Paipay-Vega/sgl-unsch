'use client';

/**
 * CMP-002 — QrBarcodeScannerViewport (RF-065).
 *  - Visor de cámara con la API nativa `BarcodeDetector` (detección por capacidad) +
 *    `getUserMedia`; las pistas se detienen al pausar y al desmontar. Si no hay soporte,
 *    se muestra un mensaje claro y se usa el campo de texto.
 *  - Siempre disponible: `InputText` de 48 px (fuente ≥ 16 px, autoFocus) para lector
 *    láser HID o ingreso manual; envía con Enter. Validación en Enter/onBlur y
 *    re-validación onChange tras error.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Card } from 'primereact/card';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Camera, CameraOff, CornerDownLeft } from 'lucide-react';

interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorInstance {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}
interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
  getSupportedFormats?: () => Promise<string[]>;
}

function getBarcodeDetector(): BarcodeDetectorCtor | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector ?? null;
}

const WANTED_FORMATS = ['qr_code', 'code_128', 'code_39', 'ean_13', 'data_matrix'];
const SAME_CODE_COOLDOWN_MS = 2500;

export function QrBarcodeScannerViewport({
  disabled,
  disabledReason,
  onCode
}: {
  disabled: boolean;
  disabledReason?: string;
  /** Procesa una lectura (cámara o teclado). */
  onCode: (raw: string) => Promise<void> | void;
}) {
  const inputId = useId();
  const errId = `${inputId}-error`;
  const helpId = `${inputId}-help`;
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopRef = useRef<number | null>(null);
  const lastRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraMsg, setCameraMsg] = useState<string | null>(null);
  const [detectorSupported, setDetectorSupported] = useState<boolean | null>(null);

  useEffect(() => {
    setDetectorSupported(getBarcodeDetector() !== null && !!navigator.mediaDevices?.getUserMedia);
  }, []);

  const stopCamera = useCallback(() => {
    if (loopRef.current !== null) {
      window.clearTimeout(loopRef.current);
      loopRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);
  useEffect(() => {
    if (disabled) stopCamera();
  }, [disabled, stopCamera]);

  const startCamera = async () => {
    const Ctor = getBarcodeDetector();
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) {
      setCameraMsg('Este navegador no soporta lectura de códigos por cámara (BarcodeDetector). Use el lector láser o escriba el código.');
      return;
    }
    setCameraBusy(true);
    setCameraMsg(null);
    try {
      const supported = (await Ctor.getSupportedFormats?.()) ?? WANTED_FORMATS;
      const formats = WANTED_FORMATS.filter((f) => supported.includes(f));
      const detector = new Ctor(formats.length ? { formats } : undefined);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      setCameraOn(true);
      const tick = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          if (videoRef.current.readyState >= 2) {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue?.trim();
            const now = Date.now();
            if (raw && !(raw === lastRef.current.code && now - lastRef.current.at < SAME_CODE_COOLDOWN_MS)) {
              lastRef.current = { code: raw, at: now };
              await onCodeRef.current(raw);
            }
          }
        } catch {
          /* fotograma ilegible: se reintenta */
        }
        if (streamRef.current) loopRef.current = window.setTimeout(() => void tick(), 250);
      };
      void tick();
    } catch (e) {
      const denied = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
      setCameraMsg(
        denied
          ? 'Permiso de cámara denegado. Habilítelo en el navegador o use el lector láser / ingreso manual.'
          : 'No se pudo iniciar la cámara. Use el lector láser o el ingreso manual.'
      );
      stopCamera();
    } finally {
      setCameraBusy(false);
    }
  };

  const validate = (v: string): string | null => {
    const t = v.trim();
    if (!t) return 'Escanee o escriba un código.';
    if (t.length < 4) return 'El código es demasiado corto (mínimo 4 caracteres).';
    if (t.length > 200) return 'El código excede 200 caracteres.';
    return null;
  };

  const submit = async () => {
    const msg = validate(value);
    setError(msg);
    if (msg) return;
    const code = value;
    setValue('');
    await onCode(code);
    inputRef.current?.focus();
  };

  return (
    <Card
      className="!bg-gray-800 !text-accent-ivory !shadow-none border border-gray-700"
      pt={{ body: { className: 'p-4' }, content: { className: 'p-0' } }}
      aria-labelledby={`${inputId}-title`}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id={`${inputId}-title`} className="font-heading text-base font-semibold text-accent-ivory">
            Lectura de etiquetas
          </h2>
          <Button
            type="button"
            label={cameraOn ? 'Pausar cámara' : 'Activar cámara'}
            icon={cameraOn ? <CameraOff className="mr-2 h-5 w-5" aria-hidden="true" /> : <Camera className="mr-2 h-5 w-5" aria-hidden="true" />}
            outlined
            onClick={() => (cameraOn ? stopCamera() : void startCamera())}
            loading={cameraBusy}
            disabled={disabled || cameraBusy || detectorSupported === false}
            aria-pressed={cameraOn}
            className="min-h-[54px] !border-gold !text-gold"
          />
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-brand border border-gray-700 bg-gray-black">
          <video ref={videoRef} className={`h-full w-full object-cover ${cameraOn ? '' : 'hidden'}`} muted playsInline aria-label="Visor de cámara para códigos QR y de barras" />
          {cameraOn ? (
            <div className="pointer-events-none absolute inset-[18%] rounded-brand border-2 border-gold" aria-hidden="true" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
              <Camera className="h-10 w-10 text-gray-400" aria-hidden="true" />
              <p className="text-base font-medium text-accent-ivory">
                {disabled ? disabledReason ?? 'Lectura no disponible' : 'Cámara lista para escanear etiquetas'}
              </p>
              <p className="text-sm text-gray-300">
                {detectorSupported === false
                  ? 'Cámara no soportada en este navegador: use el lector láser o el teclado.'
                  : 'Active la cámara o use el lector láser en el campo inferior.'}
              </p>
            </div>
          )}
        </div>
        {cameraMsg ? <Message severity="warn" text={cameraMsg} className="w-full justify-start" /> : null}

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="flex flex-col gap-1.5"
        >
          <label htmlFor={inputId} className="text-sm font-medium text-accent-ivory">
            Código institucional o token QR (lector láser / manual)
          </label>
          <div className="flex gap-2">
            <InputText
              id={inputId}
              ref={inputRef}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(validate(e.target.value));
              }}
              onBlur={() => {
                if (value) setError(validate(value));
              }}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="send"
              inputMode="text"
              placeholder="UNSCH-IS101-0001"
              disabled={disabled}
              invalid={!!error}
              aria-invalid={!!error}
              aria-describedby={error ? errId : helpId}
              className="h-12 min-w-0 flex-1 text-base tabular-nums"
            />
            <Button
              type="submit"
              aria-label="Registrar lectura"
              icon={<CornerDownLeft className="h-5 w-5" aria-hidden="true" />}
              severity="secondary"
              disabled={disabled}
              className="h-12 w-14 shrink-0"
            />
          </div>
          {error ? (
            <small id={errId} role="alert" className="text-sm text-utility-warning">
              {error}
            </small>
          ) : (
            <small id={helpId} className="text-sm text-gray-300">
              El lector láser envía Enter automáticamente. Funciona sin conexión.
            </small>
          )}
        </form>
      </div>
    </Card>
  );
}
