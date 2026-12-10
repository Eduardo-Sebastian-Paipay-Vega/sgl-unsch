'use client';

import React, { useEffect, useRef } from 'react';
import type { IllustrationKind } from '../types';
import {
  MotionController,
  type MdesState,
  type MdesVisualConfig
} from './mdes-controller';

export interface StateIllustrationProps {
  kind: IllustrationKind;
  className?: string;
  speed?: number;
  progress?: number | null;
  visual?: MdesVisualConfig;
}

function getModifierClass(kind: IllustrationKind): string {
  switch (kind) {
    case 'loader':
      return 'mdes--loader';
    case 'empty-first-use':
    case '404':
    case 'force-update':
      return 'mdes--float';
    case 'empty-no-results':
      return 'mdes--search';
    case 'empty-zero-inbox':
    case 'success':
      return 'mdes--success';
    case 'background-processing':
      return 'mdes--processing';
    case '400':
    case '401':
    case '403':
    case '500':
      return 'mdes--error-once';
    case '429':
      return 'mdes--cooldown';
    case '502':
    case '504':
    case 'offline':
      return 'mdes--pulse';
    case '503':
      return 'mdes--gears';
  }
}

function getMdesState(kind: IllustrationKind): MdesState {
  switch (kind) {
    case 'loader':
    case 'background-processing':
    case '503':
      return 'processing';
    case 'empty-zero-inbox':
    case 'success':
      return 'success';
    case '429':
      return 'paused';
    case '400':
    case '401':
    case '403':
    case '500':
    case '502':
    case '504':
    case 'offline':
      return 'error';
    case 'empty-first-use':
    case 'empty-no-results':
    case '404':
    case 'force-update':
      return 'idle';
  }
}

export function StateIllustration({
  kind,
  className = '',
  speed = 1,
  progress = null,
  visual
}: StateIllustrationProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<MotionController | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const resolvedTheme = visual?.theme ?? 'brand';
    const ctrl = new MotionController(el, {
      id: `sgl-unsch-state-${kind}`,
      initialState: getMdesState(kind),
      speed,
      pauseWhenHidden: true,
      reducedMotion: 'static',
      visual: { theme: resolvedTheme, ...visual }
    });
    ctrl.setProgress(
      typeof progress === 'number' && Number.isFinite(progress)
        ? Math.max(0, Math.min(1, progress / 100))
        : null
    );
    controllerRef.current = ctrl;

    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
  }, [kind, speed, progress, visual]);

  return (
    <div
      ref={rootRef}
      data-motion-theme={visual?.theme ?? 'brand'}
      className={`mdes ${getModifierClass(kind)} ${className}`.trim()}
      aria-hidden="true"
    >
      <svg viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        {renderGraphic(kind)}
      </svg>
    </div>
  );
}

function renderGraphic(kind: IllustrationKind): React.ReactNode {
  switch (kind) {
    case 'loader':
      return (
        <>
          <circle
            cx="80"
            cy="60"
            r="34"
            stroke="var(--motion-secondary)"
            strokeOpacity="0.18"
            strokeWidth="6"
          />
          <g data-part="ring">
            <path
              d="M80 26 A34 34 0 0 1 114 60"
              stroke="var(--motion-primary)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="114" cy="60" r="4" fill="var(--motion-accent)" />
          </g>
        </>
      );

    case 'empty-first-use':
      return (
        <g data-part="hero">
          <rect
            x="30"
            y="34"
            width="100"
            height="66"
            rx="10"
            fill="var(--motion-surface)"
            stroke="var(--motion-stroke)"
            strokeWidth="2.5"
          />
          <path
            d="M30 46 H70 L78 34"
            stroke="var(--motion-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="80" cy="68" r="14" fill="var(--motion-primary)" fillOpacity="0.12" />
          <path
            d="M80 61 V75 M73 68 H87"
            stroke="var(--motion-primary)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      );

    case 'empty-no-results':
      return (
        <>
          <rect
            x="34"
            y="24"
            width="76"
            height="72"
            rx="8"
            fill="var(--motion-surface)"
            stroke="var(--motion-neutral)"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
          <line x1="48" y1="44" x2="94" y2="44" stroke="var(--motion-neutral)" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
          <line x1="48" y1="58" x2="82" y2="58" stroke="var(--motion-neutral)" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
          <g data-part="lens">
            <circle
              cx="96"
              cy="72"
              r="18"
              fill="var(--motion-surface)"
              stroke="var(--motion-secondary)"
              strokeWidth="3"
            />
            <line
              x1="109"
              y1="85"
              x2="122"
              y2="98"
              stroke="var(--motion-accent)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        </>
      );

    case 'empty-zero-inbox':
    case 'success':
      return (
        <g data-part="badge">
          <circle
            cx="80"
            cy="60"
            r="36"
            fill="var(--motion-success)"
            fillOpacity="0.12"
            stroke="var(--motion-success)"
            strokeWidth="3"
          />
          <path
            d="M64 60 L75 71 L98 48"
            stroke="var(--motion-success)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'background-processing':
      return (
        <>
          <rect
            x="48"
            y="34"
            width="64"
            height="52"
            rx="10"
            fill="var(--motion-surface)"
            stroke="var(--motion-secondary)"
            strokeWidth="2.5"
          />
          <line x1="60" y1="52" x2="100" y2="52" stroke="var(--motion-primary)" strokeOpacity="0.45" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="60" y1="66" x2="88" y2="66" stroke="var(--motion-primary)" strokeOpacity="0.45" strokeWidth="3.5" strokeLinecap="round" />
          <g data-part="orbit">
            <circle
              cx="80"
              cy="60"
              r="42"
              stroke="var(--motion-primary)"
              strokeOpacity="0.25"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <circle cx="80" cy="18" r="5" fill="var(--motion-accent)" />
          </g>
        </>
      );

    case '400':
      return (
        <g data-part="hero">
          <path
            d="M80 22 L124 96 H36 Z"
            fill="var(--motion-warning)"
            fillOpacity="0.12"
            stroke="var(--motion-warning)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="80" y1="48" x2="80" y2="70" stroke="var(--motion-warning)" strokeWidth="4" strokeLinecap="round" />
          <circle cx="80" cy="82" r="2.8" fill="var(--motion-warning)" />
        </g>
      );

    case '401':
      return (
        <g data-part="hero">
          <path
            d="M60 54 V42 A20 20 0 0 1 100 42 V54"
            stroke="var(--motion-secondary)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect
            x="48"
            y="54"
            width="64"
            height="44"
            rx="10"
            fill="var(--motion-surface)"
            stroke="var(--motion-secondary)"
            strokeWidth="3"
          />
          <circle cx="80" cy="73" r="5" fill="var(--motion-accent)" />
          <line x1="80" y1="78" x2="80" y2="87" stroke="var(--motion-accent)" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case '403':
      return (
        <g data-part="hero">
          <path
            d="M80 20 L118 34 V62 C118 82 101 96 80 104 C59 96 42 82 42 62 V34 Z"
            fill="var(--motion-danger)"
            fillOpacity="0.1"
            stroke="var(--motion-danger)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M68 50 L92 74 M92 50 L68 74"
            stroke="var(--motion-danger)"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
        </g>
      );

    case '404':
      return (
        <g data-part="hero">
          <circle
            cx="80"
            cy="60"
            r="36"
            fill="var(--motion-surface)"
            stroke="var(--motion-secondary)"
            strokeWidth="3"
          />
          <polygon
            points="80,34 88,60 80,86 72,60"
            fill="var(--motion-primary)"
            fillOpacity="0.2"
            stroke="var(--motion-primary)"
            strokeWidth="2"
          />
          <circle cx="80" cy="60" r="4" fill="var(--motion-accent)" />
        </g>
      );

    case '429':
      return (
        <>
          <circle
            cx="80"
            cy="62"
            r="34"
            fill="var(--motion-warning)"
            fillOpacity="0.1"
            stroke="var(--motion-warning)"
            strokeWidth="3"
          />
          <line x1="68" y1="20" x2="92" y2="20" stroke="var(--motion-secondary)" strokeWidth="4" strokeLinecap="round" />
          <g data-part="hand">
            <line x1="80" y1="62" x2="80" y2="38" stroke="var(--motion-warning)" strokeWidth="3.5" strokeLinecap="round" />
          </g>
          <circle cx="80" cy="62" r="4" fill="var(--motion-secondary)" />
        </>
      );

    case '500':
      return (
        <g data-part="hero">
          <rect
            x="44"
            y="24"
            width="72"
            height="32"
            rx="6"
            fill="var(--motion-surface)"
            stroke="var(--motion-secondary)"
            strokeWidth="2.5"
          />
          <rect
            x="44"
            y="64"
            width="72"
            height="32"
            rx="6"
            fill="var(--motion-surface)"
            stroke="var(--motion-secondary)"
            strokeWidth="2.5"
          />
          <circle cx="58" cy="40" r="4" fill="var(--motion-danger)" />
          <circle cx="58" cy="80" r="4" fill="var(--motion-danger)" />
          <line x1="72" y1="40" x2="104" y2="40" stroke="var(--motion-neutral)" strokeOpacity="0.5" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="72" y1="80" x2="104" y2="80" stroke="var(--motion-neutral)" strokeOpacity="0.5" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case '502':
    case '504':
      return (
        <>
          <rect x="26" y="42" width="32" height="36" rx="6" fill="var(--motion-surface)" stroke="var(--motion-secondary)" strokeWidth="2.5" />
          <rect x="102" y="42" width="32" height="36" rx="6" fill="var(--motion-surface)" stroke="var(--motion-secondary)" strokeWidth="2.5" />
          <g data-part="signal">
            <line x1="62" y1="60" x2="74" y2="60" stroke="var(--motion-warning)" strokeWidth="3" strokeLinecap="round" />
            <line x1="86" y1="60" x2="98" y2="60" stroke="var(--motion-warning)" strokeWidth="3" strokeLinecap="round" />
            <path d="M76 52 L84 68 M84 52 L76 68" stroke="var(--motion-danger)" strokeWidth="3" strokeLinecap="round" />
          </g>
        </>
      );

    case '503':
      return (
        <>
          <g data-part="gear-main">
            <circle cx="68" cy="64" r="22" fill="var(--motion-primary)" fillOpacity="0.12" stroke="var(--motion-primary)" strokeWidth="3.5" strokeDasharray="8 5" />
            <circle cx="68" cy="64" r="8" fill="var(--motion-surface)" stroke="var(--motion-primary)" strokeWidth="2.5" />
          </g>
          <g data-part="gear-sub">
            <circle cx="106" cy="46" r="14" fill="var(--motion-accent)" fillOpacity="0.2" stroke="var(--motion-secondary)" strokeWidth="3" strokeDasharray="6 4" />
            <circle cx="106" cy="46" r="5" fill="var(--motion-surface)" stroke="var(--motion-secondary)" strokeWidth="2" />
          </g>
        </>
      );

    case 'offline':
      return (
        <>
          <path
            d="M46 82 H112 C121 82 128 75 128 66 C128 58 122 52 114 51 C111 37 99 28 84 28 C70 28 58 37 55 50 C45 51 36 59 36 69 C36 76 40 82 46 82 Z"
            fill="var(--motion-surface)"
            stroke="var(--motion-secondary)"
            strokeWidth="2.8"
          />
          <g data-part="signal">
            <line
              x1="44"
              y1="26"
              x2="116"
              y2="94"
              stroke="var(--motion-danger)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        </>
      );

    case 'force-update':
      return (
        <g data-part="hero">
          <rect
            x="52"
            y="22"
            width="56"
            height="76"
            rx="10"
            fill="var(--motion-surface)"
            stroke="var(--motion-secondary)"
            strokeWidth="3"
          />
          <path
            d="M80 74 V46 M68 58 L80 46 L92 58"
            stroke="var(--motion-primary)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="86" r="3" fill="var(--motion-accent)" />
        </g>
      );
  }
}
