'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BatteryCharging, Headphones, LogIn, Server, SlidersHorizontal, Wifi, X } from 'lucide-react';
import { ThemeToggle } from '@/shared/components/theme-toggle';
import { NAV_LINKS } from '../content';
import { cx } from './primitives';
import s from '../landing.module.css';

function useClock() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('es-PE', { hour: 'numeric', minute: '2-digit' });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

/** Barra de menú tipo sistema operativo — patrón `.menubar` (sticky, 52px). */
export function Menubar({ brand }: { brand: string }) {
  const time = useClock();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className={s.menubar}>
        <div className={s.menubarRow}>
          <nav className={s.menuLeft} aria-label="Principal">
            <div className={s.menuItems}>
              <Link href="/" className={s.navBrand}>
                {brand}
              </Link>
              {NAV_LINKS.map((l) => (
                <a key={l.href} href={l.href}>
                  {l.label}
                </a>
              ))}
            </div>
          </nav>

          <div className={s.menuCenter}>
            <Link href="/" className={s.logoLink} aria-label={`${brand} — inicio`}>
              <Image src="/brand/unsch-labs.png" alt="" width={80} height={26} className={s.logoImg} style={{ width: 'auto', height: 26 }} priority />
            </Link>
          </div>

          <div className={s.menuRight}>
            <span className={s.statusLive} title="Estado del sistema (demostrativo)">
              <span className={s.statusDot} aria-hidden="true" />
              operativo
            </span>
            <span className={s.statusIcons} aria-hidden="true">
              <Wifi strokeWidth={2.2} />
              <Headphones strokeWidth={2.2} />
              <Server strokeWidth={2.2} />
            </span>
            <span className={s.time} suppressHydrationWarning>
              {time}
            </span>
            <ThemeToggle variant="icon" className={s.themeToggleBtn} />
            <Link href="/login" className={s.getLink}>
              ingresar
            </Link>
            <button
              type="button"
              className={s.menuToggle}
              aria-expanded={open}
              aria-controls="landing-mcc"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={18} /> : <SlidersHorizontal size={16} />}
            </button>
          </div>
        </div>
      </header>

      <div id="landing-mcc" className={cx(s.mcc, open && s.mccOpen)} aria-hidden={!open} inert={!open}>
        <div className={s.mccStatus}>
          <span suppressHydrationWarning>{time}</span>
          <BatteryCharging size={18} aria-hidden="true" />
        </div>
        <nav className={s.mccGrid} aria-label="Menú móvil">
          <span className={cx(s.mccTile, s.mccPill)}>
            <Wifi size={18} aria-hidden="true" /> red unsch
          </span>
          <span className={cx(s.mccTile, s.mccPill)}>
            <Headphones size={18} aria-hidden="true" /> otic en línea
          </span>
          <div className={cx(s.mccTile, s.mccWide)}>
            <ThemeToggle variant="segmented" className="w-full" />
          </div>
          <Link href="/login" className={cx(s.mccTile, s.mccPill, s.mccCta, s.mccWide)} onClick={close}>
            <LogIn size={16} aria-hidden="true" /> ingresar al sistema
          </Link>
          <a href="#" className={s.mccTile} onClick={close}>
            inicio
          </a>
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className={s.mccTile} onClick={close}>
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}
