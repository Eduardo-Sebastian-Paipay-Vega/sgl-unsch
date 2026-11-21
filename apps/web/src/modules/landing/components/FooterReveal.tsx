'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Revelado del pie (wordmark scale .82→1 y decoración .4→1) al entrar en el
 * viewport — patrón `.footer:not(.revealed)` de la referencia. Sin JS el pie
 * se muestra completo (mejora progresiva).
 */
export function FooterReveal({
  children,
  className,
  footerClassName,
  hiddenClassName
}: {
  children: ReactNode;
  className: string;
  footerClassName: string;
  hiddenClassName: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.85) return;
    setHidden(true);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHidden(false);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <footer ref={ref} className={`${className} ${footerClassName} ${hidden ? hiddenClassName : ''}`}>
      {children}
    </footer>
  );
}
