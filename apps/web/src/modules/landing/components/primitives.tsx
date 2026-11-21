import type { CSSProperties, ReactNode } from 'react';
import { X } from 'lucide-react';
import type { ScreenKind } from '../content';
import s from '../landing.module.css';

/** Permite pasar custom properties CSS tipadas en `style`. */
export const vars = (o: Record<string, string | number>): CSSProperties => o as CSSProperties;

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

/** Semáforo de ventana (dibujado en CSS, sin assets de terceros). */
export function Dots({ className }: { className?: string }) {
  return (
    <span className={cx(s.dots, className)} aria-hidden="true">
      <i className={cx(s.dot, s.dotClose)} />
      <i className={cx(s.dot, s.dotMin)} />
      <i className={cx(s.dot, s.dotZoom)} />
    </span>
  );
}

interface MacWindowProps {
  title?: string;
  children: ReactNode;
  className?: string;
  screenClassName?: string;
  style?: CSSProperties;
  showClose?: boolean;
}

/** Ventana de escritorio con cromo degradado — patrón `.win` de la referencia. */
export function MacWindow({ title, children, className, screenClassName, style, showClose = true }: MacWindowProps) {
  return (
    <div className={cx(s.win, className)} style={style}>
      <div className={s.bar}>
        <Dots />
        {title ? <span className={s.winTitle}>{title}</span> : null}
        {showClose ? <X className={s.winX} strokeWidth={3} aria-hidden="true" /> : <span />}
      </div>
      <div className={cx(s.screen, screenClassName)}>{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ Screen mocks */

/** Patrón QR determinista 21x21 con patrones de posición (decorativo, no codifica datos). */
function qrCells(seed: number): boolean[] {
  const n = 21;
  const out: boolean[] = [];
  let x = seed;
  const finderAt = (r: number, c: number, r0: number, c0: number) => {
    const dr = r - r0;
    const dc = c - c0;
    if (dr < -1 || dr > 7 || dc < -1 || dc > 7) return null;
    if (dr === -1 || dr === 7 || dc === -1 || dc === 7) return false; // separador
    const edge = dr === 0 || dr === 6 || dc === 0 || dc === 6;
    const core = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
    return edge || core;
  };
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const f = finderAt(r, c, 0, 0) ?? finderAt(r, c, 0, n - 7) ?? finderAt(r, c, n - 7, 0);
      if (f !== null) {
        out.push(f);
        continue;
      }
      if (r === 6 || c === 6) {
        out.push((r + c) % 2 === 0);
        continue;
      }
      x = (x * 1103515245 + 12345) & 0x7fffffff;
      out.push(((x >> 16) & 1) === 1);
    }
  }
  return out;
}

const SEAT_COLORS = ['#28c840', '#28c840', '#d8d6d4', '#28c840', '#febc2e', '#28c840', '#d8d6d4', '#28c840', '#ff5f57'];

interface ScreenMockProps {
  kind: ScreenKind;
  /** Tamaño de fuente base en unidades --u. */
  fs?: number;
  annotate?: boolean;
  subtitle?: string;
}

/**
 * Pantallas de producto dibujadas con HTML/CSS: sustituyen los videos y
 * fotografías propietarias de la referencia manteniendo su función compositiva.
 */
export function ScreenMock({ kind, fs = 8, annotate = false, subtitle }: ScreenMockProps) {
  const style = vars({ '--mfs': fs });
  const overlay = (
    <>
      {annotate ? (
        <>
          <span className={s.ring} />
          <svg className={s.pointer} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 2l14 9-6.5 1.5L15 20l-3 1.5-3.5-7.5L4 18z" fill="currentColor" stroke="#000" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        </>
      ) : null}
      {subtitle ? <span className={s.subtitleBar}>{subtitle}</span> : null}
    </>
  );

  if (kind === 'qr' || kind === 'scan') {
    const cells = qrCells(kind === 'qr' ? 7 : 19);
    return (
      <div className={cx(s.mock, s.mockDark)} style={style} aria-hidden="true">
        <div className={s.qrBox}>
          {cells.map((on, i) => (
            <i key={i} style={on ? undefined : { background: 'transparent' }} />
          ))}
        </div>
        {kind === 'scan' ? <span className={s.scanLine} /> : null}
        <div className={s.qrMeta}>
          <div>
            <b>{kind === 'qr' ? 'PAT-0472-2026' : 'puesto L3-14'}</b>
            <span>{kind === 'qr' ? 'microscopio · lab. biología' : 'escaneando…'}</span>
          </div>
          <span className={s.mockPill}>operativo</span>
        </div>
        {overlay}
      </div>
    );
  }

  if (kind === 'seats') {
    return (
      <div className={s.mock} style={style} aria-hidden="true">
        <div className={s.mockMain}>
          <div className={s.mockHeader}>
            <span>sala L3 · cómputo</span>
            <span className={s.mockPill}>24/32</span>
          </div>
          <div className={s.seatGrid}>
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i} style={vars({ '--c': SEAT_COLORS[(i * 5 + 3) % SEAT_COLORS.length] })} />
            ))}
          </div>
        </div>
        {overlay}
      </div>
    );
  }

  if (kind === 'tickets' || kind === 'kardex') {
    const rows =
      kind === 'tickets'
        ? [
            ['#ff5f57', 'pc L2-07 no enciende', 'alta'],
            ['#febc2e', 'proyector aula 204', 'media'],
            ['#28c840', 'licencia matlab', 'resuelto'],
            ['#febc2e', 'switch lab. redes', 'media'],
            ['#28c840', 'teclado L1-03', 'resuelto'],
            ['#ff5f57', 'osciloscopio fís-02', 'alta']
          ]
        : [
            ['#2db7ff', 'ácido clorhídrico 37%', '2,5 L'],
            ['#febc2e', 'etanol absoluto', '4 L'],
            ['#ff5f57', 'hidróxido de sodio', '500 g'],
            ['#28c840', 'agar nutritivo', '1 kg'],
            ['#2db7ff', 'acetona', '1 L']
          ];
    return (
      <div className={s.mock} style={style} aria-hidden="true">
        <div className={s.mockSide}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className={s.mockMain}>
          <div className={s.mockHeader}>
            <span>{kind === 'tickets' ? 'mesa de ayuda' : 'kardex de reactivos'}</span>
            <span className={cx(s.mockPill, kind === 'tickets' && s.mockPillWarn)}>{kind === 'tickets' ? '6 abiertos' : 'msds ✓'}</span>
          </div>
          <div className={s.mockCard}>
            {rows.map(([c, t, e]) => (
              <div key={t} className={s.mockRow}>
                <span className={s.mockSq} style={vars({ '--c': c })} />
                <span>{t}</span>
                <em>{e}</em>
              </div>
            ))}
          </div>
        </div>
        {overlay}
      </div>
    );
  }

  if (kind === 'chart') {
    return (
      <div className={s.mock} style={style} aria-hidden="true">
        <div className={s.mockSide}>
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className={s.mockMain}>
          <div className={s.mockHeader}>
            <span>horas de uso · 2026-II</span>
            <span className={s.mockPill}>icacit ✓</span>
          </div>
          <div className={s.mockKpis}>
            <div className={s.mockKpi}>
              <b>1 284</b>
              <span>horas</span>
            </div>
            <div className={s.mockKpi}>
              <b>92%</b>
              <span>disponibilidad</span>
            </div>
            <div className={s.mockKpi}>
              <b>1,4</b>
              <span>pc / estudiante</span>
            </div>
          </div>
          <div className={s.mockCard}>
            <svg className={s.chartSvg} viewBox="0 0 200 60" preserveAspectRatio="none">
              <defs>
                <linearGradient id="lg-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#a3201f" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#a3201f" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 48 L20 40 L40 44 L60 30 L80 34 L100 22 L120 26 L140 14 L160 18 L180 8 L200 10 L200 60 L0 60Z" fill="url(#lg-area)" />
              <path d="M0 48 L20 40 L40 44 L60 30 L80 34 L100 22 L120 26 L140 14 L160 18 L180 8 L200 10" fill="none" stroke="#a3201f" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        </div>
        {overlay}
      </div>
    );
  }

  // dashboard
  return (
    <div className={s.mock} style={style} aria-hidden="true">
      <div className={s.mockSide}>
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={s.mockMain}>
        <div className={s.mockHeader}>
          <span>laboratorios · facultad de ingeniería</span>
          <span className={s.mockPill}>en línea</span>
        </div>
        <div className={s.mockKpis}>
          <div className={s.mockKpi}>
            <b>42</b>
            <span>laboratorios</span>
          </div>
          <div className={s.mockKpi}>
            <b>1 316</b>
            <span>activos con qr</span>
          </div>
          <div className={s.mockKpi}>
            <b>6</b>
            <span>tickets abiertos</span>
          </div>
        </div>
        <div className={s.mockCard}>
          <div className={s.mockBars}>
            {[42, 58, 50, 72, 64, 88, 76, 94, 70, 82, 60, 78].map((h, i) => (
              <i key={i} style={vars({ '--h': `${h}%` })} />
            ))}
          </div>
        </div>
      </div>
      {overlay}
    </div>
  );
}

/* ------------------------------------------------------------------ Decor */

export function Folder({ size }: { size: number }) {
  return <span className={s.folder} style={vars({ '--s': size })} aria-hidden="true" />;
}

export function Trash({ size }: { size: number }) {
  return <span className={s.trash} style={vars({ '--s': size })} aria-hidden="true" />;
}

export function Nametag({ text, blue = false, rotate = 0 }: { text: string; blue?: boolean; rotate?: number }) {
  return (
    <span className={cx(s.nametag, blue && s.nametagBlue)} style={vars({ '--r': `${rotate}deg` })} aria-hidden="true">
      <span className={s.nametagHdr}>
        <span className={s.nametagBig}>hola</span>
        <span className={s.nametagSm}>me llamo</span>
      </span>
      <span className={s.nametagBody}>{text}</span>
      <span className={s.nametagFtr} />
    </span>
  );
}

/** Check circular de la lista de inclusiones (SVG propio). */
export function CheckDot({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#000" />
      <path d="M4.6 8.3l2.2 2.2 4.6-4.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CrossDot({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="rgba(0,0,0,.45)" />
      <path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
