import Link from 'next/link';
import { Heart, Repeat2, UserPlus } from 'lucide-react';
import { TESTIMONIALS, type Testimonial } from '../content';
import { Dots, ScreenMock, cx, vars } from './primitives';
import s from '../landing.module.css';

function initials(name: string) {
  const stop = new Set(['de', 'la', 'del', 'y', 'lab']);
  return name
    .replace(/[^a-záéíóúñ\s]/gi, '')
    .split(/\s+/)
    .filter((w) => w && !stop.has(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
}

function Card({ t }: { t: Testimonial }) {
  return (
    <figure className={s.card} style={vars({ '--tint': t.tint })}>
      <div className={s.cardBar} aria-hidden="true">
        <Dots />
        <svg className={s.winX} viewBox="0 0 10 10" aria-hidden="true">
          <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
      <div className={s.cardBody}>
        <figcaption className={s.cardHead}>
          <span className={s.av} style={vars({ '--av': t.avatar })} aria-hidden="true">
            {initials(t.name)}
          </span>
          <span className={s.whoCol}>
            <span>{t.name}</span>
            <span className={s.handle}>{t.handle}</span>
          </span>
          <span className={s.follow} aria-hidden="true">
            <UserPlus />
          </span>
        </figcaption>
        <blockquote className={s.cardText} style={{ margin: 0 }}>
          {t.text}
        </blockquote>
        <span className={s.cardTime}>{t.time}</span>
        {t.reposts || t.likes ? (
          <span className={s.stats} aria-hidden="true">
            {t.reposts ? (
              <span>
                <Repeat2 /> {t.reposts}
              </span>
            ) : null}
            {t.likes ? (
              <span>
                <Heart /> {t.likes}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
    </figure>
  );
}

/** Sello circular arcoíris propio (sustituye el sticker "No Regrets!"). */
function RainbowSticker() {
  return (
    <svg className={s.fbSticker} viewBox="0 0 162 120" aria-hidden="true">
      <defs>
        <linearGradient id="rb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5f9e" />
          <stop offset="0.3" stopColor="#febc2e" />
          <stop offset="0.55" stopColor="#28c840" />
          <stop offset="0.8" stopColor="#2db7ff" />
          <stop offset="1" stopColor="#8a5cff" />
        </linearGradient>
      </defs>
      <ellipse cx="81" cy="62" rx="76" ry="52" fill="url(#rb)" stroke="#fff" strokeWidth="5" />
      <ellipse cx="81" cy="62" rx="58" ry="36" fill="#fff" />
      <text x="81" y="58" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="21" fill="#111">
        ¡cero
      </text>
      <text x="81" y="80" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="21" fill="#111">
        papeleo!
      </text>
    </svg>
  );
}

export function Feedback({ facultyCount }: { facultyCount: number }) {
  const phrase = 'lo usan todos los días';
  return (
    <section id="testimonios" className={cx(s.section, s.fb)} aria-labelledby="fb-title">
      <div className={s.stroke} style={{ top: 'calc(var(--u) * -8)' }} aria-hidden="true" />
      <span className={cx(s.plabel, s.fbLabel)}>testimonios</span>
      <div className={s.marquee}>
        <h2 id="fb-title" className={s.srOnly}>
          {phrase}
        </h2>
        <p className={s.marqueeTrack} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i === 2 ? s.on : undefined}>
              {phrase}
            </span>
          ))}
        </p>
      </div>
      <RainbowSticker />

      <div className={s.wall}>
        {TESTIMONIALS.map((col, i) => (
          <div key={i} className={s.wallCol}>
            {col.map((t) => (
              <Card key={t.handle} t={t} />
            ))}
          </div>
        ))}
      </div>

      <div className={s.banner}>
        <span className={s.bannerThumb} aria-hidden="true">
          <ScreenMock kind="seats" fs={6} />
        </span>
        <div className={s.bannerInner}>
          <p className={s.bannerText}>
            {facultyCount} facultades, un solo sistema.{' '}
            <Link href="/laboratorios" className={s.bannerLink}>
              ver laboratorios
            </Link>
          </p>
        </div>
      </div>
      <p className={s.demoNote}>* testimonios ilustrativos con roles genéricos para esta demostración.</p>
    </section>
  );
}
