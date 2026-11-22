'use client';

export type MdesState = 'idle' | 'processing' | 'success' | 'error' | 'paused';
export type MdesTheme = 'light' | 'dark' | 'brand';
export type MdesReducedMotion = 'static' | 'minimal' | 'off';

export interface MdesVisualConfig {
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  dangerColor?: string;
  surfaceColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  scale?: number;
  theme?: MdesTheme;
}

export interface MdesControllerOptions {
  id?: string;
  initialState?: MdesState;
  speed?: number;
  reducedMotion?: MdesReducedMotion;
  pauseWhenHidden?: boolean;
  visual?: MdesVisualConfig;
}

const COLOR_TOKENS: Record<keyof MdesVisualConfig, string | undefined> = {
  primaryColor: '--motion-primary',
  secondaryColor: '--motion-secondary',
  accentColor: '--motion-accent',
  dangerColor: '--motion-danger',
  surfaceColor: '--motion-surface',
  strokeColor: '--motion-stroke',
  strokeWidth: undefined,
  scale: undefined,
  theme: undefined
};

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Controlador MDES (Motion Design Engineering System) para ilustraciones SVG + CSS.
 * Gestiona ciclo de vida, pausa automática fuera de viewport/pestaña oculta,
 * prefers-reduced-motion en vivo, estados y limpieza garantizada con destroy().
 */
export class MotionController {
  private readonly root: HTMLElement;
  private speed: number;
  private readonly reducedMotionPolicy: MdesReducedMotion;
  private userPaused = false;
  private autoPaused = false;
  private destroyed = false;
  private readonly cleanupFns: Array<() => void> = [];
  private io?: IntersectionObserver;

  constructor(root: HTMLElement, options: MdesControllerOptions = {}) {
    this.root = root;
    this.speed = options.speed ?? 1;
    this.reducedMotionPolicy = options.reducedMotion ?? 'static';

    root.classList.add('mdes');
    if (options.id) {
      root.dataset.mdesId = options.id;
    }

    if (options.visual) {
      this.setColors(options.visual);
      if (options.visual.theme) {
        this.setTheme(options.visual.theme);
      }
    }

    this.setState(options.initialState ?? 'idle');

    const onAnimStart = () => this.sync();
    root.addEventListener('animationstart', onAnimStart);
    this.cleanupFns.push(() =>
      root.removeEventListener('animationstart', onAnimStart)
    );

    this.resolveReducedMotion();
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onMqChange = () => this.resolveReducedMotion();
      mq.addEventListener('change', onMqChange);
      this.cleanupFns.push(() => mq.removeEventListener('change', onMqChange));
    }

    if (options.pauseWhenHidden !== false && typeof document !== 'undefined') {
      const onVisChange = () => this.setAutoPaused(document.hidden);
      document.addEventListener('visibilitychange', onVisChange);
      this.cleanupFns.push(() =>
        document.removeEventListener('visibilitychange', onVisChange)
      );

      if (typeof IntersectionObserver !== 'undefined') {
        this.io = new IntersectionObserver(([entry]) => {
          if (entry) {
            this.setAutoPaused(!entry.isIntersecting);
          }
        });
        this.io.observe(root);
      }
    }

    this.sync();
  }

  public get animations(): Animation[] {
    return typeof this.root.getAnimations === 'function'
      ? this.root.getAnimations({ subtree: true })
      : [];
  }

  public get isPlaying(): boolean {
    return !this.userPaused && !this.autoPaused;
  }

  public play(): this {
    this.userPaused = false;
    this.sync();
    return this;
  }

  public pause(): this {
    this.userPaused = true;
    this.sync();
    return this;
  }

  public restart(): this {
    for (const anim of this.animations) {
      anim.cancel();
      anim.play();
    }
    this.userPaused = false;
    this.sync();
    return this;
  }

  public setSpeed(speed: number): this {
    if (Number.isFinite(speed) && speed > 0 && speed <= 4) {
      this.speed = speed;
      this.sync();
    }
    return this;
  }

  public setColors(colors: MdesVisualConfig): this {
    for (const [key, value] of Object.entries(colors)) {
      const token = COLOR_TOKENS[key as keyof MdesVisualConfig];
      if (token && typeof value === 'string') {
        this.root.style.setProperty(token, value);
      }
    }
    if (typeof colors.scale === 'number' && colors.scale > 0) {
      this.root.style.setProperty('--motion-scale', String(colors.scale));
    }
    return this;
  }

  public setTheme(theme: MdesTheme): this {
    this.root.dataset.motionTheme = theme;
    return this;
  }

  public setSize(width: number, height?: number): this {
    if (width > 0) {
      this.root.style.setProperty('--motion-width', `${width}px`);
      if (height && height > 0) {
        this.root.style.setProperty('--motion-aspect', `${width} / ${height}`);
      }
    }
    return this;
  }

  public setProgress(value: number | null | undefined): this {
    if (value === null || value === undefined) {
      this.root.dataset.progressMode = 'indeterminate';
      this.root.style.removeProperty('--motion-progress');
      return this;
    }
    if (Number.isFinite(value) && value >= 0 && value <= 1) {
      this.root.dataset.progressMode = 'determinate';
      this.root.style.setProperty('--motion-progress', String(value));
    }
    return this;
  }

  public setState(state: MdesState): this {
    this.root.dataset.motionState = state;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => this.sync());
    }
    return this;
  }

  public destroy(): void {
    if (this.destroyed) return;
    for (const anim of this.animations) {
      anim.cancel();
    }
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns.length = 0;
    this.io?.disconnect();
    this.destroyed = true;
  }

  private setAutoPaused(paused: boolean): void {
    this.autoPaused = paused;
    this.sync();
  }

  private resolveReducedMotion(): void {
    if (prefersReducedMotion()) {
      this.root.dataset.motionReduced = this.reducedMotionPolicy;
    } else {
      delete this.root.dataset.motionReduced;
    }
  }

  private sync(): void {
    if (this.destroyed) return;
    const shouldRun = this.isPlaying;
    for (const anim of this.animations) {
      if (anim.playbackRate !== this.speed) {
        if (typeof anim.updatePlaybackRate === 'function') {
          anim.updatePlaybackRate(this.speed);
        } else {
          anim.playbackRate = this.speed;
        }
      }
      if (shouldRun && anim.playState === 'paused') {
        anim.play();
      }
      if (!shouldRun && anim.playState === 'running') {
        anim.pause();
      }
    }
    this.root.dataset.motionPlayState = shouldRun ? 'running' : 'paused';
  }
}
