import Link from 'next/link';
import { Cpu, LogIn, Microscope, Server, Wrench } from 'lucide-react';
import { HERO_KAOMOJI, HERO_WINDOWS } from '../content';
import { HeroVideo } from './HeroVideo';
import { Folder, MacWindow, Nametag, ScreenMock, Trash, cx, vars } from './primitives';
import s from '../landing.module.css';

/** Posición absoluta en la escena de 1440px (+ posición opcional en móvil). */
function pos(x: number, y: number, i: number, m?: { mx: string; my: string }) {
  return vars({ '--x': x, '--y': y, '--d': `${0.11 + i * 0.016}s`, ...(m ? { '--mx': m.mx, '--my': m.my } : {}) });
}

export function Hero({ brand }: { brand: string }) {
  let i = 0;
  return (
    <section className={cx(s.section, s.hero)} aria-labelledby="hero-title">
      {/* Decoración de escritorio — composición medida en la referencia, recursos propios */}
      <span className={s.abs} style={pos(467, 87, i++)} aria-hidden="true">
        <span className={s.tile} style={vars({ '--s': 72, '--r': '-4deg', background: 'linear-gradient(135deg,#7a1414,#2b0606)' })}>
          <Cpu />
        </span>
      </span>
      <span className={s.abs} style={pos(1205, 535, i++)} aria-hidden="true">
        <span className={s.tile} style={vars({ '--s': 56, '--r': '6deg', background: 'linear-gradient(135deg,#0e5f8a,#06283b)' })}>
          <Server />
        </span>
      </span>
      <span className={s.abs} style={pos(20, 73, i++)} aria-hidden="true">
        <span style={{ position: 'relative', display: 'block', width: 'calc(var(--u) * 114)', height: 'calc(var(--u) * 69)', borderRadius: 4, overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,.2)', rotate: '-3deg' }}>
          <ScreenMock kind="dashboard" fs={4} />
        </span>
      </span>
      <span className={s.abs} style={pos(41, 274, i++)} aria-hidden="true">
        <Trash size={44} />
      </span>
      <span className={cx(s.abs, s.absMobile)} style={pos(310, 220, i++, { mx: '62%', my: '30px' })} aria-hidden="true">
        <Folder size={40} />
      </span>
      <span className={s.abs} style={pos(1153, 472, i++)} aria-hidden="true">
        <Folder size={44} />
      </span>
      <span className={cx(s.abs, s.absMobile)} style={pos(802, 191, i++, { mx: '3%', my: '14px' })} aria-hidden="true">
        <span className={s.ball} />
      </span>
      <span className={s.abs} style={pos(182, 586, i++)} aria-hidden="true">
        <span className={s.tile} style={vars({ '--s': 92, '--r': '22deg', background: 'linear-gradient(160deg,#f5f5f7,#c9c9cf)', color: '#5e0000' })}>
          <Microscope />
        </span>
      </span>
      <span className={s.abs} style={pos(1323, 41, i++)} aria-hidden="true">
        <span style={{ position: 'relative', display: 'block', width: 'calc(var(--u) * 103)', height: 'calc(var(--u) * 39)', borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,.2)' }}>
          <ScreenMock kind="seats" fs={3.4} />
        </span>
      </span>
      <span className={s.abs} style={pos(861, 113, i++)} aria-hidden="true">
        <span className={s.tile} style={vars({ '--s': 46, '--r': '0deg' })}>
          <Wrench />
        </span>
      </span>
      {HERO_KAOMOJI.map((k) => (
        <span key={k.text} className={cx(s.abs, s.kao)} style={{ ...pos(k.x, k.y, i++), ...vars({ '--fs': k.size, '--r': `${k.rotate}deg` }) }} aria-hidden="true">
          {k.text}
        </span>
      ))}
      <span className={cx(s.abs, s.absMobile)} style={pos(1230, 135, i++, { mx: '84%', my: '28px' })} aria-hidden="true">
        <Nametag text="unsch labs" rotate={-7.5} />
      </span>
      <span className={cx(s.abs, s.absMobile)} style={pos(314, 22, i++, { mx: '14%', my: '4px' })} aria-hidden="true">
        <Nametag text="labs" blue rotate={4} />
      </span>
      {HERO_WINDOWS.map((w) => (
        <div key={w.id} className={cx(s.abs, s.winWrap)} style={pos(w.x, w.y, i++)} aria-hidden="true">
          <MacWindow style={{ width: `calc(var(--u) * ${w.w})`, height: `calc(var(--u) * ${w.h})` }}>
            <ScreenMock kind={w.screen} fs={Math.max(4.2, w.w / 34)} />
          </MacWindow>
          <span className={s.caption}>{w.caption}</span>
        </div>
      ))}

      <HeroVideo />

      <div className={s.headWrap}>
        <div className={s.headGroup}>
          <h1 id="hero-title" className={s.headline}>
            {brand}
          </h1>
          <p className={s.subtitle}>tus laboratorios, en un solo lugar</p>
        </div>
        <div className={s.btns}>
          <div className={s.btnCol}>
            <Link href="/login" className={cx(s.btn, s.btnBrand)}>
              <LogIn aria-hidden="true" />
              <span>ingresar al sistema</span>
            </Link>
            <span className={s.btnSub}>con tu correo institucional</span>
          </div>
          <div className={s.btnCol}>
            <Link href="/laboratorios" className={cx(s.btn, s.btnNeutral)}>
              <Microscope aria-hidden="true" />
              <span>ver laboratorios</span>
            </Link>
            <span className={s.btnSub}>disponibilidad en tiempo real</span>
          </div>
        </div>
      </div>
    </section>
  );
}
