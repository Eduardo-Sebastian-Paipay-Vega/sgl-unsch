'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import s from './laptop.module.css';

/** Capturas reales del sistema (sesión ADMIN con la semilla demo), en public/brand/modulos/. */
const screens = [
  { key: 'inventario', label: 'Inventario', path: 'sgl.unsch.edu.pe/activos', src: '/brand/modulos/inventario.webp', alt: 'Inventario general de activos del SGL con filtros y tabla de bienes' },
  { key: 'soporte', label: 'Soporte', path: 'sgl.unsch.edu.pe/incidencias', src: '/brand/modulos/soporte.webp', alt: 'Bandeja de incidencias del SGL con indicadores por estado' },
  { key: 'laboratorios', label: 'Laboratorios', path: 'sgl.unsch.edu.pe/laboratorios', src: '/brand/modulos/laboratorios.webp', alt: 'Directorio de laboratorios del SGL en vista de grilla' },
  { key: 'analitica', label: 'Analítica', path: 'sgl.unsch.edu.pe/reportes', src: '/brand/modulos/analitica.webp', alt: 'Centro de reportes estructurados del SGL con plantillas oficiales' }
];

const SLIDE_MS = 4200;

/**
 * Laptop de presentación sobre la galería de módulos. La tapa se abre al entrar en pantalla
 * (variable --lid ligada al scroll) y la pantalla recorre las capturas del sistema.
 * Con movimiento reducido: tapa abierta y sin cambio automático; las pestañas siguen activas.
 */
export function LaptopShowcase() {
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Apertura de la tapa ligada al scroll (listener pasivo directo, sin rAF).
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    if (reduced) {
      node.style.setProperty('--lid', '0deg');
      node.style.setProperty('--lift', '0');
      return;
    }
    const update = () => {
      const rect = node.getBoundingClientRect();
      const viewport = window.innerHeight;
      // 0 cuando el borde superior entra por abajo; 1 cuando el centro llega al 55 % de la pantalla.
      const raw = (viewport - rect.top) / (viewport * 0.45 + rect.height * 0.5);
      const t = Math.max(0, Math.min(1, raw));
      const eased = 1 - Math.pow(1 - t, 3);
      node.style.setProperty('--lid', `${(1 - eased) * -78}deg`);
      node.style.setProperty('--lift', `${eased}`);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [reduced]);

  // Recorrido automático de pantallas.
  useEffect(() => {
    if (reduced || paused) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % screens.length), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [active, paused, reduced]);

  const current = screens[active];

  return (
    <div
      ref={stage}
      className={s.stage}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={s.laptop}>
        <div className={s.lid}>
          <div className={s.bezel}>
            <span className={s.camera} aria-hidden="true" />
            <div className={s.screen}>
              <div className={s.browserBar} aria-hidden="true">
                <span className={s.dots}><i /><i /><i /></span>
                <span className={s.url}>{current.path}</span>
              </div>
              <div className={s.viewport} role="tabpanel" id="laptop-panel" aria-label={current.label}>
                {screens.map((screen, i) => (
                  <div key={screen.key} className={`${s.shot} ${i === active ? s.shotActive : ''}`} aria-hidden={i !== active}>
                    <Image src={screen.src} alt={i === active ? screen.alt : ''} fill sizes="(max-width: 768px) 92vw, 860px" className={s.shotImage} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className={s.base} aria-hidden="true"><span className={s.notch} /></div>
        <div className={s.floorShadow} aria-hidden="true" />
      </div>

      <div className={s.tabs} role="tablist" aria-label="Módulos del sistema">
        {screens.map((screen, i) => (
          <button
            key={screen.key}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls="laptop-panel"
            className={`${s.tab} ${i === active ? s.tabActive : ''}`}
            onClick={() => setActive(i)}
          >
            {screen.label}
            <span
              className={s.progress}
              aria-hidden="true"
              style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused || reduced ? 'paused' : 'running' }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
