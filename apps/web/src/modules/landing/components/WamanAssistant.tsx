'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import s from './waman-assistant.module.css';

/* Botón flotante de Waman, el asistente de UNSCH Labs.
   Por ahora es solo la mascota viva: la conversación con la IA llegará después. Los sprites viven en
   public/mascot/waman/ (nunca se importan al bundle) y se montan tras el primer momento de inactividad
   para no competir con el hero. Con prefers-reduced-motion queda quieto en reposo. */

type Pose = 'flying' | 'idle' | 'greeting' | 'explaining' | 'thinking';

const SPRITES: Record<Exclude<Pose, 'flying'>, { src: string; alt: string }> = {
  idle: { src: '/mascot/waman/idle.webp', alt: '' },
  greeting: { src: '/mascot/waman/greeting.webp', alt: '' },
  explaining: { src: '/mascot/waman/explaining.webp', alt: '' },
  thinking: { src: '/mascot/waman/thinking.webp', alt: '' }
};

const FLIGHT_MS = 1700;
const GREET_MS = 2800;
const IDLE_MIN_MS = 7000;
const IDLE_SPREAD_MS = 6000;
const ACTION_MS = 2600;

export function WamanAssistant() {
  const [mounted, setMounted] = useState(false);
  const [pose, setPose] = useState<Pose>('flying');
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const reduced = useRef(false);
  const openRef = useRef(false);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  /* Montaje diferido: primero el contenido, luego la mascota. */
  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setMounted(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  /* Guion de vida: vuela, saluda, y luego alterna reposo con gestos ocasionales. */
  useEffect(() => {
    if (!mounted) return;
    if (reduced.current) {
      setPose('idle');
      return;
    }
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => {
      timers.push(window.setTimeout(fn, ms));
    };
    const loop = (turn: number) => {
      later(() => {
        if (document.hidden || openRef.current) return loop(turn);
        setPose(turn % 2 === 0 ? 'greeting' : 'explaining');
        later(() => {
          setPose('idle');
          loop(turn + 1);
        }, ACTION_MS);
      }, IDLE_MIN_MS + Math.random() * IDLE_SPREAD_MS);
    };
    later(() => {
      setPose('greeting');
      later(() => {
        setPose('idle');
        loop(1);
      }, GREET_MS);
    }, FLIGHT_MS);
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [mounted]);

  const toggle = useCallback(() => {
    setOpen((value) => !value);
    setSeen(true);
    setPose((current) => (current === 'flying' ? current : 'greeting'));
  }, []);

  if (!mounted) return null;

  const shown: Exclude<Pose, 'flying'> = open ? 'thinking' : pose === 'flying' ? 'idle' : pose;
  const classes = `${s.button} ${pose === 'flying' && !open ? s.flying : s[open ? 'thinking' : pose]}`;

  return (
    <div className={s.dock} data-waman-assistant>
      {open ? (
        <div className={s.bubble} role="dialog" aria-label="Asistente Waman">
          <button type="button" className={s.close} onClick={toggle} aria-label="Cerrar">×</button>
          <strong>¡Hola! Soy Waman</strong>
          <p>Pronto podrás conversar conmigo para resolver tus dudas sobre los laboratorios. Estoy en preparación.</p>
        </div>
      ) : null}
      <button type="button" className={classes} onClick={toggle} aria-expanded={open} aria-label="Waman, asistente de UNSCH Labs (próximamente)">
        <span className={s.shadow} aria-hidden="true" />
        <span className={s.flyer} aria-hidden="true"><i /></span>
        <span className={s.stage} aria-hidden="true">
          {(Object.keys(SPRITES) as Array<keyof typeof SPRITES>).map((key) => (
            <Image key={key} className={s.sprite} data-on={shown === key} src={SPRITES[key].src} alt={SPRITES[key].alt} width={340} height={305} unoptimized draggable={false} />
          ))}
        </span>
        {!seen && pose !== 'flying' ? <span className={s.badge} aria-hidden="true" /> : null}
      </button>
    </div>
  );
}
