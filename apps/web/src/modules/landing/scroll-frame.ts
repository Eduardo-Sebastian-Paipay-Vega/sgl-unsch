/**
 * Planificador compartido de las animaciones ligadas al scroll del landing (plan de rendimiento F1.1–F1.2).
 *
 * - Un único listener pasivo de `scroll`/`resize` marca trabajo pendiente y un solo `requestAnimationFrame`
 *   ejecuta todas las tareas una vez por fotograma (antes: cada componente actualizaba en cada evento).
 * - Las posiciones se miden solo cuando cambia el layout (`resize` o `ResizeObserver` sobre el documento),
 *   no en cada fotograma: las tareas calculan su progreso con `scrollY` y medidas en caché.
 */

type Task = (layoutChanged: boolean) => void;

const tasks = new Set<Task>();
let queued = false;
let layoutDirty = true;
let resizeObserver: ResizeObserver | null = null;

function run() {
  queued = false;
  const changed = layoutDirty;
  layoutDirty = false;
  tasks.forEach((task) => task(changed));
}

function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(run);
}

function onLayout() {
  layoutDirty = true;
  schedule();
}

function start() {
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', onLayout);
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(onLayout);
    resizeObserver.observe(document.body);
  }
}

function stop() {
  window.removeEventListener('scroll', schedule);
  window.removeEventListener('resize', onLayout);
  resizeObserver?.disconnect();
  resizeObserver = null;
}

/** Registra una tarea por fotograma; `layoutChanged` indica que hay que volver a medir. */
export function onScrollFrame(task: Task): () => void {
  if (tasks.size === 0) start();
  tasks.add(task);
  layoutDirty = true;
  schedule();
  return () => {
    tasks.delete(task);
    if (tasks.size === 0) stop();
  };
}

/** Posición de un elemento respecto del documento (no del viewport); solo se llama al cambiar el layout. */
export function measureInDocument(node: HTMLElement): { top: number; height: number } {
  const rect = node.getBoundingClientRect();
  return { top: rect.top + window.scrollY, height: rect.height };
}
