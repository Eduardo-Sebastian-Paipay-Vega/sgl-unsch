'use client';

/**
 * Feedback multisensorial de la terminal (SCR-037 · CMP-002/CMP-006):
 * vibración háptica (`navigator.vibrate`) y pitido corto con WebAudio (tono distinto
 * para error y duplicado). Todo se detecta por capacidad; si no existe, se omite.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export type FeedbackKind = 'ok' | 'duplicate' | 'error';

const TONES: Record<FeedbackKind, { freq: number; ms: number; type: OscillatorType; vibrate: number | number[] }> = {
  ok: { freq: 1046, ms: 110, type: 'sine', vibrate: 60 },
  duplicate: { freq: 660, ms: 90, type: 'triangle', vibrate: [40, 60, 40] },
  error: { freq: 220, ms: 280, type: 'square', vibrate: [120, 80, 120] }
};

type AudioCtor = typeof AudioContext;

export function useScanFeedback(): (kind: FeedbackKind) => void {
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(
    () => () => {
      void ctxRef.current?.close().catch(() => undefined);
      ctxRef.current = null;
    },
    []
  );

  return useCallback((kind: FeedbackKind) => {
    const tone = TONES[kind];
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(tone.vibrate);
    } catch {
      /* vibración no disponible */
    }
    try {
      const Ctor: AudioCtor | undefined =
        typeof window !== 'undefined'
          ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext
          : undefined;
      if (!Ctor) return;
      ctxRef.current ??= new Ctor();
      const ctx = ctxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.value = tone.freq;
      const t = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.ms / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + tone.ms / 1000 + 0.02);
    } catch {
      /* audio bloqueado por el navegador */
    }
  }, []);
}

/** Estado de red escuchando los eventos `online` / `offline`. */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

/**
 * Normaliza una lectura: recorta espacios y, si el QR contiene una URL pública
 * (p. ej. https://…/qr/<token>), extrae el último segmento como token.
 */
export function normalizeScan(raw: string): string {
  const value = raw.trim();
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const last = url.pathname.split('/').filter(Boolean).pop();
      return last ? decodeURIComponent(last) : value;
    } catch {
      return value;
    }
  }
  return value;
}
