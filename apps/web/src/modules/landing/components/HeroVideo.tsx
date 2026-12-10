'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { landingMono, landingSans } from '../fonts';
import { ScreenMock, cx } from './primitives';
import s from '../landing.module.css';

function PlayIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M6 3.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2A.8.8 0 0 0 6 3.8z" />
    </svg>
  );
}

/**
 * Ventana principal 800x440 del hero. La referencia reproduce un video; aquí se
 * muestra un recorrido estático del tablero y un modal local (sin red ni datos).
 */
export function HeroVideo() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // El botón que abrió el diálogo recupera el foco al cerrarlo.
    const trigger = triggerRef.current;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      trigger?.focus();
    };
  }, [open]);

  return (
    <div className={s.bigWrap}>
      <button ref={triggerRef} type="button" className={s.bigVideo} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="Ver recorrido del tablero">
        <ScreenMock kind="dashboard" fs={13} annotate subtitle="así se ve tu facultad hoy" />
        <span className={s.playCta}>
          <PlayIcon />
          <span>ver recorrido</span>
        </span>
      </button>
      <span className={s.caption}>recorrido.mov</span>

      {open
        ? createPortal(
            <div className={cx(s.root, s.modalBackdrop, landingSans.variable, landingMono.variable)} onClick={() => setOpen(false)} style={{ minHeight: 0, background: 'rgba(0,0,0,.45)' }}>
              <div role="dialog" aria-modal="true" aria-label="Recorrido del tablero" className={cx(s.win, s.modalWin)} onClick={(e) => e.stopPropagation()}>
                <div className={s.bar}>
                  <span className={s.dots}>
                    <button ref={closeRef} type="button" className={cx(s.dot, s.dotClose, s.dotBtn)} aria-label="Cerrar" onClick={() => setOpen(false)} />
                    <i className={cx(s.dot, s.dotMin)} />
                    <i className={cx(s.dot, s.dotZoom)} />
                  </span>
                  <span className={s.winTitle}>recorrido.mov — demostración</span>
                  <span />
                </div>
                <div className={cx(s.screen, s.modalScreen)}>
                  <ScreenMock kind="dashboard" fs={12} annotate subtitle="demo sin datos reales" />
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
