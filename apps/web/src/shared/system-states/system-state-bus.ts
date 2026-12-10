'use client';

export interface BlockingLoaderState {
  active: boolean;
  message?: string;
  progress?: number | null;
}

export interface ForceUpdateEvent {
  requiredVersion: string;
  currentVersion: string;
}

type NetworkListener = (offline: boolean) => void;
type ForceUpdateListener = (event: ForceUpdateEvent) => void;
type BlockingLoaderListener = (state: BlockingLoaderState) => void;

const networkListeners = new Set<NetworkListener>();
const forceUpdateListeners = new Set<ForceUpdateListener>();
const blockingLoaderListeners = new Set<BlockingLoaderListener>();

export const CURRENT_APP_VERSION =
  process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0';

export function subscribeNetworkError(listener: NetworkListener): () => void {
  networkListeners.add(listener);
  return () => {
    networkListeners.delete(listener);
  };
}

export function emitNetworkStatus(offline: boolean): void {
  networkListeners.forEach((listener) => listener(offline));
}

export function subscribeForceUpdate(
  listener: ForceUpdateListener
): () => void {
  forceUpdateListeners.add(listener);
  return () => {
    forceUpdateListeners.delete(listener);
  };
}

export function emitForceUpdate(requiredVersion: string): void {
  const event: ForceUpdateEvent = {
    requiredVersion,
    currentVersion: CURRENT_APP_VERSION
  };
  forceUpdateListeners.forEach((listener) => listener(event));
}

export function subscribeBlockingLoader(
  listener: BlockingLoaderListener
): () => void {
  blockingLoaderListeners.add(listener);
  return () => {
    blockingLoaderListeners.delete(listener);
  };
}

export function setGlobalBlockingLoader(state: BlockingLoaderState): void {
  blockingLoaderListeners.forEach((listener) => listener(state));
}

/**
 * Compara versiones semánticas simples (major.minor.patch).
 * Retorna true si `current` es estrictamente menor que `required`.
 */
export function isVersionOutdated(current: string, required: string): boolean {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);

  const a = parse(current);
  const b = parse(required);
  const len = Math.max(a.length, b.length);

  for (let i = 0; i < len; i++) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left < right) return true;
    if (left > right) return false;
  }
  return false;
}
