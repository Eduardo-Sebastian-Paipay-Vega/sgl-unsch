import { VolumeX } from 'lucide-react';
import { FEATURES } from '../content';
import { MacWindow, ScreenMock, cx, vars } from './primitives';
import s from '../landing.module.css';

/** Barras de onda de voz (11 barras, extremos atenuados) — patrón `.feat-wave`. */
const WAVES: Array<Array<[number, number]>> = [
  [[8, 0.12], [8, 0.4], [8, 1], [8, 1], [8, 1], [12, 1], [16, 1], [8, 1], [16, 0.55], [12, 0.35], [8, 0.12]],
  [[8, 0.15], [16, 0.5], [8, 1], [8, 1], [8, 1], [12, 1], [8, 1], [12, 1], [8, 1], [16, 0.5], [16, 0.12]],
  [[8, 0.12], [8, 0.5], [12, 1], [8, 1], [8, 1], [8, 1], [12, 1], [16, 1], [8, 0.4], [16, 0.55], [8, 0.12]]
];

const POINTERS = [
  { '--px': '64%', '--py': '30%', '--rx': '28%', '--ry': '22%', '--rw': '44%', '--rh': '60%' },
  { '--px': '70%', '--py': '26%', '--rx': '22%', '--ry': '28%', '--rw': '56%', '--rh': '18%' },
  { '--px': '66%', '--py': '20%', '--rx': '30%', '--ry': '22%', '--rw': '40%', '--rh': '22%' }
];

function Bubble({ text }: { text: string }) {
  return (
    <span className={s.bubble}>
      <svg className={s.bubbleTail} viewBox="0 0 18 14" aria-hidden="true">
        <path d="M1 0c1 5 4 9 16 13C9 13 4 10 0 4z" fill="#fde9e6" stroke="#5e0000" strokeWidth="1" />
      </svg>
      <span>{text}</span>
    </span>
  );
}

export function Features({ brandShort }: { brandShort: string }) {
  return (
    <section id="modulos" className={cx(s.section, s.feat)} aria-label="Módulos principales">
      <div className={s.featRows}>
        {FEATURES.map((f, idx) => (
          <article key={f.id} className={cx(s.featRow, f.align === 'right' && s.featRowRight)}>
            <div className={s.featTrans}>
              <div className={s.featWave} aria-hidden="true">
                <span className={s.wbars}>
                  {WAVES[idx % WAVES.length].map(([h, o], k) => (
                    <i key={k} style={vars({ '--h': h, '--o': o })} />
                  ))}
                </span>
              </div>
              <div className={s.featMid}>
                <Bubble text={brandShort} />
              </div>
              <div className={s.featCopy}>
                <h2 className={s.featH}>{f.title}</h2>
                <p className={s.featD}>{f.description}</p>
              </div>
            </div>

            <div className={s.featWin} aria-hidden="true">
              <div className={s.featDesktop}>
                <MacWindow title={f.windowTitle} className={s.featFig} showClose={false}>
                  <div style={vars(POINTERS[idx % POINTERS.length])}>
                    <ScreenMock kind={f.screen} fs={12.5} annotate />
                  </div>
                  <VolumeX className={s.vol} />
                </MacWindow>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
