'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FlaskConical, GraduationCap } from 'lucide-react';
import { PLANS } from '../content';
import { CheckDot, Dots, cx } from './primitives';
import s from '../landing.module.css';

type Scope = 'facultad' | 'universidad';

const SAVE: Record<string, string | undefined> = {
  cloud: 'sla 24 h',
  onprem: 'sin límite'
};

/**
 * Modalidades de despliegue — patrón `.pr` (cielo degradado, toggle de vidrio,
 * 3 tarjetas glass, banner terminal). Solo interfaz: ningún CTA envía datos.
 */
export function Pricing({ contactEmail }: { contactEmail: string }) {
  const [scope, setScope] = useState<Scope>('facultad');

  return (
    <section id="planes" className={cx(s.section, s.pr)} aria-labelledby="pr-title">
      <div className={s.sky} aria-hidden="true">
        <div className={s.skyClouds} />
      </div>
      <div className={s.skyOverlay} aria-hidden="true" />

      <header className={s.prHeader}>
        <span className={s.plabel}>modalidades</span>
        <h2 id="pr-title" className={s.prTitle}>
          unsch labs, a tu medida
        </h2>
        <p className={s.prSub}>tres formas de empezar, sin letra pequeña.</p>
      </header>

      <div className={s.toggle} role="radiogroup" aria-label="Alcance del despliegue">
        {(['facultad', 'universidad'] as Scope[]).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={scope === v} className={cx(s.seg, scope === v && s.segOn)} onClick={() => setScope(v)}>
            <span>{v}</span>
            {v === 'facultad' ? <span className={s.chip}>×1</span> : null}
          </button>
        ))}
      </div>

      <span className={s.capSticker} aria-hidden="true">
        <GraduationCap className={s.capIcon} strokeWidth={2.2} />
        <span className={s.capText}>¡a tu ritmo!</span>
      </span>

      <div className={s.cards}>
        {PLANS.map((p) => (
          <article key={p.id} className={cx(s.prCard, p.popular && s.prCardPop)} aria-labelledby={`plan-${p.id}`}>
            {p.badge ? <span className={s.badge}>{p.badge}</span> : null}
            <div className={s.prBar} aria-hidden="true">
              <Dots />
            </div>
            <div className={s.prBody}>
              <div className={s.prHead}>
                <h3 id={`plan-${p.id}`} className={cx(s.prName, p.id === 'onprem' && s.prNameBold)}>
                  {p.name}
                </h3>
              </div>
              <div className={s.prTag}>
                <p className={s.prTagline}>{p.tagline}</p>
                <p className={s.prBest}>{p.best}</p>
              </div>
              <div className={s.divider} aria-hidden="true" />
              <div className={s.priceBlock}>
                <span className={s.priceRow}>
                  <span key={`${p.id}-${scope}`} className={cx(s.price, s.priceAnim)}>
                    {p.labs[scope]}
                  </span>
                  {SAVE[p.id] ? <span className={s.save}>{SAVE[p.id]}</span> : null}
                </span>
                <p className={s.priceNote}>{p.id === 'piloto' ? p.note : `${p.note}${scope === 'universidad' ? ' · multi-sede' : ''}`}</p>
                <Link href={p.ctaHref} className={cx(s.btn, s.prCta, p.popular ? s.btnBrand : s.btnNeutral)}>
                  <span>{p.cta}</span>
                </Link>
              </div>
              <div className={s.divider} aria-hidden="true" />
              <div className={s.inc}>
                <p className={s.incLabel}>{p.includesLabel}</p>
                <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                  {p.includes.map((it) => (
                    <li key={it} className={s.incRow}>
                      <CheckDot className={s.check} />
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div id="contacto" className={s.builderWrap}>
        <span className={s.shipSticker} aria-hidden="true">
          ¡a producción!
        </span>
        <div className={s.builder}>
          <div className={s.builderBar} aria-hidden="true">
            <Dots />
          </div>
          <div className={s.builderPanel}>
            <div className={s.builderRow}>
              <div className={s.builderCopy}>
                <p className={s.builderTitle}>
                  &lt; convenio académico &gt;
                  <span className={s.builderCaret} aria-hidden="true" />
                </p>
                <p className={s.builderSub}>si eres una universidad pública peruana, escríbenos con tu oficio institucional y te acompañamos durante todo el piloto *</p>
              </div>
              <a href={`mailto:${contactEmail}?subject=${encodeURIComponent('Convenio UNSCH Labs')}`} className={cx(s.btn, s.btnNeutral, s.btnMono, s.prCta)} style={{ marginTop: 0 }}>
                <span>escríbenos</span>
              </a>
            </div>
            <FlaskConical className={s.builderIcon} aria-hidden="true" />
          </div>
        </div>
        <p className={s.builderFoot}>* cifras referenciales: laboratorios incluidos por modalidad. las condiciones se definen por convenio.</p>
      </div>
    </section>
  );
}
