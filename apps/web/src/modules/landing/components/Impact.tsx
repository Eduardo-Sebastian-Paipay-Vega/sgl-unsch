'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FlaskConical, Sparkles } from 'lucide-react';
import { IMPACT, type Era } from '../content';
import { CheckDot, CrossDot, Dots, cx } from './primitives';
import s from '../landing.module.css';

const ERAS: { id: Era; label: string }[] = [
  { id: 'antes', label: 'antes' },
  { id: 'despues', label: 'con unsch labs' }
];

/**
 * Antes y después — conserva el patrón visual `.pr` de la referencia (cielo
 * degradado, toggle de vidrio, 3 tarjetas ventana, banner terminal), pero el
 * selector compara el día a día sin y con el sistema. Solo interfaz.
 */
export function Impact({ contactEmail }: { contactEmail: string }) {
  const [era, setEra] = useState<Era>('despues');
  const before = era === 'antes';

  return (
    <section id="impacto" className={cx(s.section, s.pr)} aria-labelledby="pr-title">
      <div className={s.sky} aria-hidden="true">
        <div className={s.skyClouds} />
      </div>
      <div className={s.skyOverlay} aria-hidden="true" />

      <header className={s.prHeader}>
        <span className={s.plabel}>antes y después</span>
        <h2 id="pr-title" className={s.prTitle}>
          lo que cambia en tu laboratorio
        </h2>
        <p className={s.prSub}>el mismo día a día, rol por rol, sin y con unsch labs.</p>
      </header>

      <div className={s.toggle} role="radiogroup" aria-label="Comparar el laboratorio">
        {ERAS.map((e) => (
          <button key={e.id} type="button" role="radio" aria-checked={era === e.id} className={cx(s.seg, era === e.id && s.segOn)} onClick={() => setEra(e.id)}>
            <span>{e.label}</span>
            {e.id === 'despues' ? <Sparkles className={s.segIcon} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>

      <span className={s.capSticker} aria-hidden="true">
        <FlaskConical className={s.capIcon} strokeWidth={2.2} />
        <span className={s.capText}>¡por fin!</span>
      </span>

      <div className={s.cards} aria-live="polite">
        {IMPACT.map((c) => (
          <article key={c.id} className={cx(s.prCard, c.featured && s.prCardPop, before && s.prCardBefore)} aria-labelledby={`impact-${c.id}`}>
            {c.badge ? <span className={s.badge}>{c.badge}</span> : null}
            <div className={s.prBar} aria-hidden="true">
              <Dots />
            </div>
            <div className={s.prBody}>
              <div className={s.prHead}>
                <h3 id={`impact-${c.id}`} className={s.prName}>
                  {c.name}
                </h3>
              </div>
              <div className={s.prTag}>
                <p className={s.prTagline}>{c.tagline}</p>
                <p className={s.prBest}>{c.who}</p>
              </div>
              <div className={s.divider} aria-hidden="true" />
              <div className={s.priceBlock}>
                <span className={s.priceRow}>
                  <span key={`${c.id}-${era}`} className={cx(s.price, s.priceAnim)}>
                    {c.value[era]}
                  </span>
                  {!before && c.tag ? <span className={s.save}>{c.tag}</span> : null}
                </span>
                <p className={s.priceNote}>{c.note[era]}</p>
                <Link href={c.ctaHref} className={cx(s.btn, s.prCta, c.featured ? s.btnBrand : s.btnNeutral)}>
                  <span>{c.cta}</span>
                </Link>
              </div>
              <div className={s.divider} aria-hidden="true" />
              <div className={s.inc}>
                <p className={s.incLabel}>{before ? 'hoy, sin sistema' : 'con unsch labs'}</p>
                <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                  {c.points[era].map((it) => (
                    <li key={`${era}-${it}`} className={s.incRow}>
                      {before ? <CrossDot className={s.check} /> : <CheckDot className={s.check} />}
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
        <p className={s.builderFoot}>* &ldquo;con unsch labs&rdquo; describe el alcance funcional del sistema; el piloto inicia en los laboratorios la-18 y la-30.</p>
      </div>
    </section>
  );
}
