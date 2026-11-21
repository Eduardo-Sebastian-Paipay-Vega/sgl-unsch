import Link from 'next/link';
import { Folder, Trash, vars } from './primitives';
import { FooterReveal } from './FooterReveal';
import s from '../landing.module.css';

/* Tipografía pixelada propia de 5x7 celdas (minúsculas) para el wordmark de carpetas. */
const GLYPHS: Record<string, string[]> = {
  u: ['....', '....', '#..#', '#..#', '#..#', '#..#', '.###'],
  n: ['....', '....', '###.', '#..#', '#..#', '#..#', '#..#'],
  s: ['....', '....', '.###', '#...', '.##.', '...#', '###.'],
  c: ['....', '....', '.###', '#...', '#...', '#...', '.###'],
  h: ['#...', '#...', '###.', '#..#', '#..#', '#..#', '#..#'],
  l: ['##..', '.#..', '.#..', '.#..', '.#..', '.#..', '.##.'],
  a: ['....', '....', '.##.', '...#', '.###', '#..#', '.###'],
  b: ['#...', '#...', '###.', '#..#', '#..#', '#..#', '###.'],
  ' ': ['..', '..', '..', '..', '..', '..', '..']
};

const CELL = 20;
const ROW = 26; // filas más altas: el wordmark ocupa el alto de la caja como en la referencia

function FolderWordmark({ word }: { word: string }) {
  const cells: Array<{ x: number; y: number; k: string }> = [];
  let col = 0;
  for (const ch of word.toLowerCase()) {
    const g = GLYPHS[ch];
    if (!g) continue;
    g.forEach((row, r) => {
      [...row].forEach((v, c) => {
        if (v === '#') cells.push({ x: (col + c) * CELL, y: r * ROW, k: `${col + c}-${r}` });
      });
    });
    col += g[0].length + 1;
  }
  // Carpetas más anchas que la celda para que se solapen (trazo grueso, como la referencia).
  const FW = CELL * 1.5;
  const FH = ROW * 1.12;
  cells.sort((p, q) => p.y - q.y || p.x - q.x);
  const w = (col - 1) * CELL + FW - CELL;
  const h = 6 * ROW + FH;
  return (
    <svg viewBox={`-2 -4 ${w + 4} ${h + 8}`} role="img" aria-label={word}>
      <defs>
        <linearGradient id="fw-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9bd8fc" />
          <stop offset="1" stopColor="#58b2f2" />
        </linearGradient>
      </defs>
      <symbol id="fw-folder" viewBox="0 0 20 18" preserveAspectRatio="none">
        <path d="M1 3.5a1.5 1.5 0 0 1 1.5-1.5h5l1.6 1.6h8.4a1.5 1.5 0 0 1 1.5 1.5v10.4a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 1 15.5z" fill="#6fbff6" />
        <path d="M1 6a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 19 6v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 1 15.5z" fill="url(#fw-body)" stroke="#3f9ae0" strokeWidth="0.5" />
        <path d="M2 5.2h16" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.6" />
      </symbol>
      {cells.map((c) => (
        <use key={c.k} href="#fw-folder" x={c.x} y={c.y} width={FW} height={FH} />
      ))}
    </svg>
  );
}

const COLS = [
  {
    head: 'producto',
    links: [
      { href: '#modulos', label: 'módulos' },
      { href: '#impacto', label: 'antes y después' },
      { href: '/laboratorios', label: 'laboratorios' },
      { href: '/login', label: 'ingresar' }
    ]
  },
  {
    head: 'recursos',
    links: [
      { href: '#faq', label: 'preguntas' },
      { href: '/activos', label: 'activos' },
      { href: '/incidencias', label: 'incidencias' },
      { href: '/analitica', label: 'analítica' }
    ]
  }
];

export function Footer({ contactEmail, legalName, year }: { contactEmail: string; legalName: string; year: number }) {
  return (
    <FooterReveal className={s.section} hiddenClassName={s.hidden} footerClassName={s.footer}>
      <nav className={s.footLinks} aria-label="Pie de página">
        {COLS.map((c) => (
          <div key={c.head} className={s.footCol}>
            <p className={s.footHead}>{c.head}</p>
            {c.links.map((l) =>
              l.href.startsWith('/') ? (
                <Link key={l.href} href={l.href} className={s.footLink}>
                  {l.label}
                </Link>
              ) : (
                <a key={l.href} href={l.href} className={s.footLink}>
                  {l.label}
                </a>
              )
            )}
          </div>
        ))}
        <div className={s.footCol}>
          <p className={s.footHead}>contacto</p>
          <a href={`mailto:${contactEmail}`} className={s.footLink}>
            correo de soporte
          </a>
          <a href="https://www.unsch.edu.pe" className={s.footLink} target="_blank" rel="noopener noreferrer">
            unsch.edu.pe
          </a>
          <a href="#contacto" className={s.footLink}>
            convenios
          </a>
        </div>
        <div className={s.footCol}>
          <p className={s.footHead}>aviso</p>
          <p className={s.footDisc}>*unsch labs solo trata datos institucionales y registra cada acceso conforme a la ley n.º 29733*</p>
        </div>
      </nav>

      <span className={s.footDecor} style={vars({ '--x': 28, '--y': 316 })} aria-hidden="true">
        <Trash size={52} />
      </span>
      <span className={s.footDecor} style={vars({ '--x': 1296, '--y': 312 })} aria-hidden="true">
        <Folder size={68} />
      </span>
      <div className={s.mark}>
        <FolderWordmark word="unsch labs" />
      </div>
      <p className={s.copy}>
        © {legalName} · {year}
      </p>
    </FooterReveal>
  );
}
