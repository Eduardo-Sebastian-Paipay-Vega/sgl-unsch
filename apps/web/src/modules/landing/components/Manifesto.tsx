import Image from 'next/image';
import { FlaskConical, Microscope } from 'lucide-react';
import { MANIFESTO } from '../content';
import { Dots, Folder, ScreenMock, Trash, cx, vars } from './primitives';
import s from '../landing.module.css';

interface Pt {
  x: number;
  y: number;
}

/**
 * Arcos de carpetas apiladas con degradado arcoíris (dibujo SVG propio que
 * reinterpreta el video `man-arches` de la referencia: dos "V" laterales).
 */
function arm(from: Pt, to: Pt, steps: number, hueFrom: number, hueTo: number, key: string) {
  const items = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const h = hueFrom + (hueTo - hueFrom) * t;
    items.push({ x, y, h, k: `${key}-${i}` });
  }
  return items;
}

function Arches() {
  const left = [
    ...arm({ x: -30, y: 40 }, { x: 140, y: 400 }, 18, 255, 290, 'l1'),
    ...arm({ x: 380, y: 60 }, { x: 150, y: 420 }, 18, 335, 300, 'l2')
  ];
  const right = [
    ...arm({ x: 1400, y: 40 }, { x: 1230, y: 400 }, 18, 58, 70, 'r1'),
    ...arm({ x: 990, y: 60 }, { x: 1220, y: 420 }, 18, 115, 85, 'r2')
  ];
  const all = [...left, ...right].sort((a, b) => a.y - b.y);
  return (
    <svg viewBox="0 0 1440 511" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="arch-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      {all.map((f) => (
        <g key={f.k} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})`}>
          <path d="M0 6a4 4 0 0 1 4-4h20l4 4h40a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4z" fill={`hsl(${f.h} 85% 72%)`} stroke={`hsl(${f.h} 60% 52%)`} strokeWidth="1" />
          <path d="M0 6a4 4 0 0 1 4-4h20l4 4h40a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4z" fill="url(#arch-shade)" />
        </g>
      ))}
    </svg>
  );
}

export function Manifesto() {
  const last = MANIFESTO.paragraphs.length - 1;
  return (
    <section className={cx(s.section, s.man)} aria-labelledby="man-title">
      <span id="man-title" className={cx(s.plabel, s.manLabel)}>
        {MANIFESTO.label}
      </span>
      <div className={s.arches}>
        <Arches />
      </div>
      <div className={s.sideFade} aria-hidden="true" />

      <article className={s.manifesto}>
        <div className={s.manBar}>
          <Dots />
          <span className={s.manTitle}>
            <span className={s.noteIco} aria-hidden="true" />
            {MANIFESTO.windowTitle}
          </span>
        </div>
        <div className={s.doc}>
          {MANIFESTO.paragraphs.map((p, i) => (
            <p key={i} className={s.txt}>
              {'ink' in p ? (
                <>
                  {p.before}
                  <span className={s.ink}>{p.ink}</span>
                  {p.after}
                </>
              ) : (
                p.text
              )}
              {i === last ? <span className={s.caret} aria-hidden="true" /> : null}
            </p>
          ))}
          <div className={s.sign}>
            <div className={s.who}>
              <span className={s.whoAv} aria-hidden="true">
                SGL
              </span>
              <span className={s.whoName}>
                <span>{MANIFESTO.signName}</span>
                <span>{MANIFESTO.signRole}</span>
              </span>
            </div>
            <Image src="/brand/unsch-labs.png" alt="UNSCH Labs" width={190} height={62} className={s.signMark} style={{ height: 'auto' }} />
          </div>
        </div>
      </article>

      <span className={s.manDecor} style={vars({ '--x': 989, '--y': 227 })} aria-hidden="true">
        <Folder size={64} />
      </span>
      <span className={s.manDecor} style={vars({ '--x': 337, '--y': 138 })} aria-hidden="true">
        <span className={s.tile} style={vars({ '--s': 88, '--r': '-8deg', background: 'linear-gradient(160deg,#f5f5f7,#c9c9cf)', color: '#5e0000' })}>
          <Microscope />
        </span>
      </span>
      <span className={s.manDecor} style={vars({ '--x': 234, '--y': 493 })} aria-hidden="true">
        <Trash size={48} />
      </span>
      <span className={s.manDecor} style={vars({ '--x': 1087, '--y': 538 })} aria-hidden="true">
        <span style={{ position: 'relative', display: 'block', width: 'calc(var(--u) * 132)', height: 'calc(var(--u) * 92)', rotate: '6deg', borderRadius: 6, overflow: 'hidden', border: '1px solid rgba(0,0,0,.2)', boxShadow: '0 6px 16px rgba(0,0,0,.18)' }}>
          <ScreenMock kind="kardex" fs={4.6} />
        </span>
        <FlaskConical style={{ position: 'absolute', right: -14, top: -18, width: 34, height: 34, color: '#5e0000', rotate: '18deg' }} />
      </span>
    </section>
  );
}
