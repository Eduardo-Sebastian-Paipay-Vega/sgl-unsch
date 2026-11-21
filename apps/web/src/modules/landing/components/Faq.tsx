'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { FAQS } from '../content';
import { ScreenMock, cx } from './primitives';
import s from '../landing.module.css';

/** Acordeón — patrón `.faq` (grid-template-rows 0fr→1fr, primer ítem abierto). */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className={cx(s.section, s.faq)} aria-labelledby="faq-title">
      <div className={s.stroke} style={{ top: 0 }} aria-hidden="true" />
      <span className={cx(s.plabel, s.faqLabel)}>faq</span>
      <h2 id="faq-title" className={s.faqTitle}>
        preguntas frecuentes
      </h2>
      <p className={s.faqSub}>lo que necesitas saber sobre unsch labs, privacidad y cómo empezar.</p>

      <ul className={s.faqList}>
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <li key={f.q} className={cx(s.faqItem, isOpen && s.faqOpen)}>
              <button type="button" className={s.faqBtn} aria-expanded={isOpen} aria-controls={`faq-a-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                <span className={s.faqText}>
                  <span className={s.faqQ}>{f.q}</span>
                  <span id={`faq-a-${i}`} className={s.faqAWrap} role="region" aria-hidden={!isOpen}>
                    <span className={s.faqAClip}>
                      <span className={s.faqA} style={{ display: 'block' }}>
                        {f.a}
                      </span>
                    </span>
                  </span>
                </span>
                <Plus className={s.faqIcon} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <span className={s.faqGif} aria-hidden="true">
        <ScreenMock kind="scan" fs={6} />
      </span>
    </section>
  );
}
