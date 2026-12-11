'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import d from './directory.module.css';

const SECTION_ID = 'directorio-publico';

const PublicLabDirectoryLoader = dynamic(() => import('./PublicLabDirectoryLoader'), { ssr: false });

/**
 * Directorio público con carga diferida (plan de rendimiento F2.4 / F3.2).
 *
 * Es la única sección del landing con PrimeReact y está al final de la página: su JavaScript y el tema
 * de PrimeReact se descargan cuando la sección queda a ~1,5 pantallas o cuando se navega a
 * `#directorio-publico`. Mientras tanto se pinta un marcador con el mismo `id` y el mismo título, así
 * los enlaces «Directorio» y «Explorar» siguen llevando a su sitio.
 */
export function LazyLabDirectory({ contactEmail }: { contactEmail: string }) {
  const placeholder = useRef<HTMLElement>(null);
  const [load, setLoad] = useState(false);

  useEffect(() => {
    if (load) return;
    const wantsDirectory = () => window.location.hash === `#${SECTION_ID}`;
    if (wantsDirectory()) {
      setLoad(true);
      return;
    }
    const onHash = () => {
      if (wantsDirectory()) setLoad(true);
    };
    window.addEventListener('hashchange', onHash);
    const node = placeholder.current;
    let observer: IntersectionObserver | undefined;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) setLoad(true);
        },
        { rootMargin: '150% 0px' }
      );
      observer.observe(node);
    } else {
      setLoad(true);
    }
    return () => {
      window.removeEventListener('hashchange', onHash);
      observer?.disconnect();
    };
  }, [load]);

  if (load) return <PublicLabDirectoryLoader contactEmail={contactEmail} />;

  return (
    <section
      ref={placeholder}
      id={SECTION_ID}
      aria-labelledby={`${SECTION_ID}-heading`}
      aria-busy="true"
      className={d.section}
      style={{ minHeight: '56rem' }}
    >
      <div className={d.head}>
        <div className={d.headText}>
          <span className={d.tag}>
            UNSCH Labs <b>Directorio</b>
          </span>
          <h2 id={`${SECTION_ID}-heading`}>Encuentra el laboratorio que necesitas.</h2>
        </div>
      </div>
    </section>
  );
}
