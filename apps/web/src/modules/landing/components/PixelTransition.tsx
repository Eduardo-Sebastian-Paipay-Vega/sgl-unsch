/* Transición pixelada entre el hero y el contenido: una franja borgoña sólida
   que se disuelve hacia abajo en píxeles (patrón determinista, sin Math.random,
   para que el render del servidor y del cliente coincidan). */

const CELL = 10;
const COLUMNS = 160;
const SOLID_ROWS = 4;
const DENSITY = [0.92, 0.8, 0.66, 0.52, 0.4, 0.28, 0.18, 0.1, 0.05];
const ROWS = SOLID_ROWS + DENSITY.length;

function noise(x: number, y: number) {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function buildPath() {
  let d = `M0 0h${COLUMNS * CELL}v${SOLID_ROWS * CELL}h-${COLUMNS * CELL}z`;
  DENSITY.forEach((density, index) => {
    const row = SOLID_ROWS + index;
    for (let col = 0; col < COLUMNS; col += 1) {
      /* Sesgo de tablero de ajedrez para el aspecto "dither" del recurso. */
      const checker = (col + row) % 2 === 0 ? 0.12 : -0.12;
      if (noise(col, row) < density + checker) d += `M${col * CELL} ${row * CELL}h${CELL}v${CELL}h-${CELL}z`;
    }
  });
  return d;
}

const path = buildPath();

export function PixelTransition({ color = '#4f000b', className }: { color?: string; className?: string }) {
  return <div className={className} aria-hidden="true" style={{ lineHeight: 0, marginTop: -1 }}>
    <svg
      viewBox={`0 0 ${COLUMNS * CELL} ${ROWS * CELL}`}
      preserveAspectRatio="xMidYMin slice"
      shapeRendering="crispEdges"
      style={{ display: 'block', width: '100%', height: 'clamp(72px, 8.2vw, 160px)' }}
    >
      <path d={path} fill={color} />
    </svg>
  </div>;
}
